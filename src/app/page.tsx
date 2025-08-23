import Link from 'next/link'
import { BookOpen, Plus, FolderOpen } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-center mb-2">
          単語帳アプリ
        </h1>
        <p className="text-muted-foreground text-center">
          AWS クラウドプラクティショナー対策
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3 max-w-4xl mx-auto">
        <Link href="/study">
          <div className="p-6 border rounded-lg hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <BookOpen className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-semibold">学習を開始</h2>
            </div>
            <p className="text-muted-foreground">
              既存の単語帳から学習を開始します
            </p>
          </div>
        </Link>

        <Link href="/manage">
          <div className="p-6 border rounded-lg hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <FolderOpen className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-semibold">単語帳管理</h2>
            </div>
            <p className="text-muted-foreground">
              単語帳やフォルダーの管理を行います
            </p>
          </div>
        </Link>

        <Link href="/create">
          <div className="p-6 border rounded-lg hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <Plus className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-semibold">新規作成</h2>
            </div>
            <p className="text-muted-foreground">
              新しい単語帳やカードを作成します
            </p>
          </div>
        </Link>
      </div>

      <div className="mt-12 text-center text-sm text-muted-foreground">
        <p>PWA対応 - オフラインでも利用可能</p>
      </div>
    </div>
  )
}