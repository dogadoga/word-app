'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { BookOpen, Folder, MoreHorizontal, Upload, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FolderCreateDialog } from '@/components/FolderCreateDialog'
import { DeckCreateDialog } from '@/components/DeckCreateDialog'
import { Breadcrumb } from '@/components/ui/breadcrumb'
import { db } from '@/lib/database'
import { Folder as FolderType, Deck } from '@/types'

// テストヘルパーをインポート（開発環境のみ）
if (process.env.NODE_ENV === 'development') {
  import('@/utils/test-helpers')
}

export default function ManagePage() {
  const [folders, setFolders] = useState<FolderType[]>([])
  const [decks, setDecks] = useState<Deck[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      await db.initialize()
      const [foldersData, decksData] = await Promise.all([
        db.folders.orderBy('updatedAt').reverse().toArray(),
        db.decks.orderBy('updatedAt').reverse().toArray()
      ])
      setFolders(foldersData)
      setDecks(decksData)
    } catch (error) {
      console.error('データの読み込みに失敗しました:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredFolders = folders.filter(folder =>
    folder.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredDecks = decks.filter(deck =>
    deck.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (deck.description && deck.description.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const getFolderName = (folderId?: number) => {
    if (!folderId) return 'フォルダなし'
    return folders.find(f => f.id === folderId)?.name || '不明なフォルダ'
  }

  const handleFolderCreated = (folder: FolderType) => {
    setFolders(prev => [folder, ...prev])
  }

  const handleDeckCreated = (deck: Deck) => {
    setDecks(prev => [deck, ...prev])
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Breadcrumb items={[{ label: '単語帳管理' }]} />
      
      <header className="mb-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">単語帳管理</h1>
          <p className="text-muted-foreground">フォルダと単語帳を整理して効率的に学習しましょう</p>
        </div>
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="フォルダや単語帳を検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <FolderCreateDialog onFolderCreated={handleFolderCreated} />
            <DeckCreateDialog onDeckCreated={handleDeckCreated} />
            <Link href="/import">
              <Button variant="outline" className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                <span className="hidden sm:inline">インポート/エクスポート</span>
                <span className="sm:hidden">データ</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="space-y-8">
        {/* フォルダ一覧 */}
        <section>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Folder className="h-5 w-5" />
            フォルダ ({filteredFolders.length})
          </h2>
          {filteredFolders.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center text-muted-foreground">
                  {searchQuery ? 'フォルダが見つかりませんでした' : 'フォルダがありません'}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredFolders.map((folder) => (
                <Card key={folder.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Folder className="h-4 w-4" />
                        {folder.name}
                      </CardTitle>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-muted-foreground">
                      {decks.filter(d => d.folderId === folder.id).length} 個の単語帳
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      更新: {new Date(folder.updatedAt).toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 単語帳一覧 */}
        <section>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            単語帳 ({filteredDecks.length})
          </h2>
          {filteredDecks.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center text-muted-foreground">
                  {searchQuery ? '単語帳が見つかりませんでした' : '単語帳がありません'}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredDecks.map((deck) => (
                <Link key={deck.id} href={`/manage/deck/${deck.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <BookOpen className="h-4 w-4" />
                          {deck.name}
                        </CardTitle>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={(e) => e.preventDefault()}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {deck.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {deck.description}
                        </p>
                      )}
                      <div className="text-sm text-muted-foreground">
                        フォルダ: {getFolderName(deck.folderId)}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        更新: {new Date(deck.updatedAt).toLocaleDateString()}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}