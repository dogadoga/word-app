'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Save, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { db } from '@/lib/database'
import { Folder, Deck, Card as CardType } from '@/types'

export default function CreatePage() {
  const [folders, setFolders] = useState<Folder[]>([])
  const [decks, setDecks] = useState<Deck[]>([])
  const [selectedDeckId, setSelectedDeckId] = useState<string>('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState('')
  const [difficulty, setDifficulty] = useState<string>('3')
  const [isLoading, setIsLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      await db.initialize()
      const [foldersData, decksData] = await Promise.all([
        db.folders.orderBy('name').toArray(),
        db.decks.orderBy('name').toArray()
      ])
      setFolders(foldersData)
      setDecks(decksData)
    } catch (error) {
      console.error('データの読み込みに失敗しました:', error)
    } finally {
      setLoadingData(false)
    }
  }

  const getFolderName = (folderId?: number) => {
    if (!folderId) return ''
    return folders.find(f => f.id === folderId)?.name || ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDeckId || !question.trim() || !answer.trim() || isLoading) return

    setIsLoading(true)
    try {
      const now = new Date()
      const card: CardType = {
        deckId: parseInt(selectedDeckId, 10),
        question: question.trim(),
        answer: answer.trim(),
        description: description.trim() || undefined,
        tags: tags.trim() ? tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
        difficulty: parseInt(difficulty, 10) as 1 | 2 | 3 | 4 | 5,
        checked: false,
        createdAt: now,
        updatedAt: now,
        stats: {
          correct: 0,
          incorrect: 0,
        },
      }

      await db.cards.add(card)
      
      // フォームをリセット
      setQuestion('')
      setAnswer('')
      setDescription('')
      setTags('')
      setDifficulty('3')
      
      alert('カードが作成されました')
    } catch (error) {
      console.error('カードの作成に失敗しました:', error)
      alert('カードの作成に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  if (loadingData) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <header className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">新しいカードを作成</h1>
        </div>
      </header>

      {decks.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                カードを作成するには、まず単語帳を作成してください。
              </p>
              <Link href="/manage">
                <Button>単語帳管理へ</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              カード作成
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-2">
                <label htmlFor="deck-select" className="text-sm font-medium">
                  単語帳 <span className="text-destructive">*</span>
                </label>
                <Select value={selectedDeckId} onValueChange={setSelectedDeckId} required>
                  <SelectTrigger>
                    <SelectValue placeholder="単語帳を選択してください" />
                  </SelectTrigger>
                  <SelectContent>
                    {decks.map((deck) => (
                      <SelectItem key={deck.id} value={String(deck.id)}>
                        {deck.name} {getFolderName(deck.folderId) && `(${getFolderName(deck.folderId)})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <label htmlFor="question" className="text-sm font-medium">
                  問題文 <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="例: EC2とは何ですか？"
                  required
                  disabled={isLoading}
                  rows={3}
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="answer" className="text-sm font-medium">
                  答え <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="例: Amazon Elastic Compute Cloud の略で、AWSが提供する仮想サーバーサービス"
                  required
                  disabled={isLoading}
                  rows={4}
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="description" className="text-sm font-medium">
                  詳細説明（任意）
                </label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="補足説明や覚えるためのヒントなど..."
                  disabled={isLoading}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label htmlFor="tags" className="text-sm font-medium flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    タグ（任意）
                  </label>
                  <Input
                    id="tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="例: AWS,コンピューティング"
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground">
                    カンマ区切りで複数のタグを設定できます
                  </p>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="difficulty" className="text-sm font-medium">
                    難易度
                  </label>
                  <Select value={difficulty} onValueChange={setDifficulty} disabled={isLoading}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - とても簡単</SelectItem>
                      <SelectItem value="2">2 - 簡単</SelectItem>
                      <SelectItem value="3">3 - 普通</SelectItem>
                      <SelectItem value="4">4 - 難しい</SelectItem>
                      <SelectItem value="5">5 - とても難しい</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button 
                  type="submit" 
                  disabled={!selectedDeckId || !question.trim() || !answer.trim() || isLoading}
                  className="flex-1"
                >
                  {isLoading ? (
                    <>作成中...</>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      カードを作成
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setQuestion('')
                    setAnswer('')
                    setDescription('')
                    setTags('')
                    setDifficulty('3')
                  }}
                  disabled={isLoading}
                >
                  リセット
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}