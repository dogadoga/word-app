'use client'

import { useState } from 'react'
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
import { FolderPlus } from 'lucide-react'
import { db } from '@/lib/database'
import { Folder } from '@/types'

interface FolderCreateDialogProps {
  onFolderCreated?: (folder: Folder) => void
}

export function FolderCreateDialog({ onFolderCreated }: FolderCreateDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || isLoading) return

    setIsLoading(true)
    console.log('フォルダ作成開始:', { name })

    try {
      await db.initialize()
      console.log('データベース初期化完了')

      const now = new Date()
      const folder: Folder = {
        name: name.trim(),
        createdAt: now,
        updatedAt: now,
      }

      console.log('作成するフォルダ:', folder)
      const id = await db.folders.add(folder)
      console.log('フォルダ作成完了、ID:', id)

      const createdFolder = { ...folder, id }
      console.log('作成されたフォルダ:', createdFolder)

      onFolderCreated?.(createdFolder)
      setName('')
      setIsOpen(false)
      console.log('フォルダ作成成功')
    } catch (error) {
      console.error('フォルダの作成に失敗しました:', error)
      console.error('エラーの詳細:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        name: name.trim(),
      })
      alert(`フォルダの作成に失敗しました: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <FolderPlus className="h-4 w-4 mr-2" />
          新しいフォルダ
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>新しいフォルダを作成</DialogTitle>
            <DialogDescription>
              単語帳をまとめるフォルダを作成します。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="folder-name" className="text-sm font-medium">
                フォルダ名
              </label>
              <Input
                id="folder-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: AWS基礎知識"
                required
                disabled={isLoading}
                autoFocus
              />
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