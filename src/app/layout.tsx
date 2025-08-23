import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ErrorMonitoringProvider } from '@/components/ErrorMonitoringProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '単語帳アプリ',
  description: 'AWS クラウドプラクティショナー対策用の単語帳アプリ',
  manifest: '/manifest.json',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
  viewport: 'width=device-width, initial-scale=1',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: '単語帳アプリ',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className={inter.className}>
        <ErrorBoundary>
          <ErrorMonitoringProvider>
            <main className="min-h-screen bg-background">
              {children}
            </main>
          </ErrorMonitoringProvider>
        </ErrorBoundary>
      </body>
    </html>
  )
}