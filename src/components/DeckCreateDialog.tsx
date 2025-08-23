'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Plus } from 'lucide-react'
import { db } from '@/lib/database'
import { Folder, Deck } from '@/types'

interface DeckCreateDialogProps {
  onDeckCreated?: (deck: Deck) => void
}

export function DeckCreateDialog({ onDeckCreated }: DeckCreateDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [folderId, setFolderId] = useState<string>('none')
  const [folders, setFolders] = useState<Folder[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      loadFolders()
    }
  }, [isOpen])

  const loadFolders = async () => {
    try {
      await db.initialize()
      const foldersData = await db.folders.orderBy('name').toArray()
      setFolders(foldersData)
    } catch (error) {
      console.error('フォルダの読み込みに失敗しました:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || isLoading) return

    setIsLoading(true)
    console.log('単語帳作成開始:', { name, description, folderId })

    try {
      await db.initialize()
      console.log('データベース初期化完了')

      const now = new Date()
      const deck: Deck = {
        name: name.trim(),
        description: description.trim() || undefined,
        folderId: folderId && folderId !== 'none' ? parseInt(folderId, 10) : undefined,
        createdAt: now,
        updatedAt: now,
      }

      console.log('作成するデック:', deck)
      const id = await db.decks.add(deck)
      console.log('デック作成完了、ID:', id)

      const createdDeck = { ...deck, id }
      console.log('作成されたデック:', createdDeck)

      onDeckCreated?.(createdDeck)
      setName('')
      setDescription('')
      setFolderId('none')
      setIsOpen(false)
      console.log('単語帳作成成功')
    } catch (error) {
      console.error('単語帳の作成に失敗しました:', error)
      console.error('エラーの詳細:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        name: name.trim(),
        description: description.trim(),
        folderId: folderId,
      })
      alert(`単語帳の作成に失敗しました: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          新しい単語帳
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>新しい単語帳を作成</DialogTitle>
            <DialogDescription>
              新しい単語帳を作成します。フォルダに分類することもできます。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="deck-name" className="text-sm font-medium">
                単語帳名
              </label>
              <Input
                id="deck-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: EC2の基礎"
                required
                disabled={isLoading}
                autoFocus
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="deck-description" className="text-sm font-medium">
                説明（任意）
              </label>
              <Textarea
                id="deck-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="この単語帳の内容について..."
                disabled={isLoading}
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="folder-select" className="text-sm font-medium">
                フォルダ（任意）
              </label>
              <Select value={folderId} onValueChange={setFolderId} disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="フォルダを選択..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">フォルダなし</SelectItem>
                  {folders.map((folder) => (
                    <SelectItem key={folder.id} value={String(folder.id)}>
                      {folder.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isLoading}
            >
              キャンセル
            </Button>
            <Button type="submit" disabled={!name.trim() || isLoading}>
              {isLoading ? '作成中...' : '作成'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}