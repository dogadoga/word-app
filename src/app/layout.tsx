import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ErrorMonitoringProvider } from '@/components/ErrorMonitoringProvider'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ThemeToggle } from '@/components/ThemeToggle'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '単語帳アプリ',
  description: 'AWS クラウドプラクティショナー対策用の単語帳アプリ',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: '単語帳アプリ',
  },
  icons: [
    {
      rel: 'icon',
      type: 'image/svg+xml',
      url: '/favicon.svg',
    },
    {
      rel: 'apple-touch-icon',
      sizes: '192x192',
      url: '/icon-192x192.svg',
    }
  ]
}

export function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    userScalable: false,
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: '#ffffff' },
      { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
    ]
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider>
          <ErrorBoundary>
            <ErrorMonitoringProvider>
              <div className="min-h-screen bg-background text-foreground">
                {/* Fixed header with theme toggle */}
                <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
                  <div className="container mx-auto px-4 py-3 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                        <span className="text-primary-foreground font-bold text-sm">単</span>
                      </div>
                      <span className="font-semibold text-lg">単語帳アプリ</span>
                    </div>
                    <ThemeToggle />
                  </div>
                </header>
                
                {/* Main content with top padding for fixed header */}
                <main className="pt-16 min-h-screen bg-background">
                  {children}
                </main>
              </div>
            </ErrorMonitoringProvider>
          </ErrorBoundary>
        </ThemeProvider>
      </body>
    </html>
  )
}