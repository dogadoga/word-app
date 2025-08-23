import Link from 'next/link'
import { BookOpen, Plus, FolderOpen, History } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-12 text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
          <span className="text-white font-bold text-2xl">単</span>
        </div>
        <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          単語帳アプリ
        </h1>
        <p className="text-lg text-muted-foreground">
          AWS クラウドプラクティショナー対策
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
        <Link href="/study" className="group">
          <div className="p-8 bg-card border rounded-xl hover:shadow-lg transition-all duration-200 cursor-pointer group-hover:border-blue-300 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition-colors">
                <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="text-xl font-semibold text-card-foreground">学習を開始</h2>
            </div>
            <p className="text-muted-foreground">
              既存の単語帳から学習を開始します
            </p>
          </div>
        </Link>

        <Link href="/manage" className="group">
          <div className="p-8 bg-card border rounded-xl hover:shadow-lg transition-all duration-200 cursor-pointer group-hover:border-green-300 group-hover:bg-green-50 dark:group-hover:bg-green-950/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center group-hover:bg-green-200 dark:group-hover:bg-green-800 transition-colors">
                <FolderOpen className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-xl font-semibold text-card-foreground">単語帳管理</h2>
            </div>
            <p className="text-muted-foreground">
              単語帳やフォルダーの管理を行います
            </p>
          </div>
        </Link>

        <Link href="/create" className="group">
          <div className="p-8 bg-card border rounded-xl hover:shadow-lg transition-all duration-200 cursor-pointer group-hover:border-purple-300 group-hover:bg-purple-50 dark:group-hover:bg-purple-950/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-800 transition-colors">
                <Plus className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h2 className="text-xl font-semibold text-card-foreground">新規作成</h2>
            </div>
            <p className="text-muted-foreground">
              新しい単語帳やカードを作成します
            </p>
          </div>
        </Link>

        <Link href="/history" className="group">
          <div className="p-8 bg-card border rounded-xl hover:shadow-lg transition-all duration-200 cursor-pointer group-hover:border-orange-300 group-hover:bg-orange-50 dark:group-hover:bg-orange-950/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center group-hover:bg-orange-200 dark:group-hover:bg-orange-800 transition-colors">
                <History className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <h2 className="text-xl font-semibold text-card-foreground">学習履歴</h2>
            </div>
            <p className="text-muted-foreground">
              過去の学習記録を確認します
            </p>
          </div>
        </Link>
      </div>

      <div className="mt-16 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          PWA対応 - オフラインでも利用可能
        </div>
      </div>
    </div>
  )
}