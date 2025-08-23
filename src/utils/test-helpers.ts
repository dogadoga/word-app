import { db } from '@/lib/database'
import { Folder, Deck, Card } from '@/types'

// テスト用のサンプルデータ作成
export async function createSampleData() {
  try {
    await db.initialize()
    console.log('サンプルデータ作成開始')

    // サンプルフォルダ作成
    const folder1: Folder = {
      name: 'AWS基礎',
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const folderId = await db.folders.add(folder1)
    console.log('サンプルフォルダ作成完了:', folderId)

    // サンプル単語帳作成
    const deck1: Deck = {
      name: 'EC2の基礎',
      description: 'Amazon EC2に関する基本的な質問',
      folderId: Number(folderId),
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const deckId = await db.decks.add(deck1)
    console.log('サンプル単語帳作成完了:', deckId)

    // サンプルカード作成
    const cards: Card[] = [
      {
        deckId: Number(deckId),
        question: 'EC2とは何の略ですか？',
        answer: 'Amazon Elastic Compute Cloud',
        description: 'AWSが提供するクラウド上の仮想サーバーサービス',
        tags: ['AWS', 'コンピューティング'],
        difficulty: 2,
        checked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        stats: { correct: 0, incorrect: 0 },
      },
      {
        deckId: Number(deckId),
        question: 'EC2インスタンスの停止と終了の違いは何ですか？',
        answer: '停止は一時的な停止でデータは保持、終了は完全な削除でデータも消去される',
        tags: ['AWS', 'EC2', 'インスタンス'],
        difficulty: 3,
        checked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        stats: { correct: 0, incorrect: 0 },
      }
    ]

    for (const card of cards) {
      await db.cards.add(card)
    }
    console.log('サンプルカード作成完了:', cards.length, '件')

    return { folderId, deckId, cardsCount: cards.length }
  } catch (error) {
    console.error('サンプルデータ作成エラー:', error)
    throw error
  }
}

// データベースをクリアする（テスト用）
export async function clearDatabase() {
  try {
    await db.initialize()
    await db.clearAll()
    console.log('データベースクリア完了')
  } catch (error) {
    console.error('データベースクリアエラー:', error)
    throw error
  }
}

// データベースの状態をチェック
export async function checkDatabaseStatus() {
  try {
    await db.initialize()
    const [folders, decks, cards] = await Promise.all([
      db.folders.toArray(),
      db.decks.toArray(),
      db.cards.toArray(),
    ])

    const status = {
      folders: folders.length,
      decks: decks.length,
      cards: cards.length,
      data: { folders, decks, cards }
    }

    console.log('データベース状態:', status)
    return status
  } catch (error) {
    console.error('データベース状態チェックエラー:', error)
    throw error
  }
}

// 特定のカードIDでの学習テスト用
export async function startTestStudy() {
  try {
    await checkDatabaseStatus()
    const status = await checkDatabaseStatus()
    
    if (status.cards === 0) {
      console.log('カードがないため、サンプルデータを作成します')
      await createSampleData()
    }
    
    const cards = await db.cards.toArray()
    if (cards.length > 0) {
      const cardIds = cards.slice(0, 3).map(c => c.id).join(',')
      const testUrl = `/study/session?scopeType=deck&scopeId=1&cardIds=${cardIds}&order=shuffle`
      console.log('テスト用学習URL:', testUrl)
      console.log('このURLをブラウザで開いてテストしてください')
      return testUrl
    }
  } catch (error) {
    console.error('テスト学習開始エラー:', error)
  }
}

// ブラウザのコンソールでテスト関数を使用可能にする
if (typeof window !== 'undefined') {
  (window as any).testHelpers = {
    createSampleData,
    clearDatabase,
    checkDatabaseStatus,
    startTestStudy,
  }
  console.log('テスト用関数が window.testHelpers で利用可能になりました')
  console.log('使用例:')
  console.log('- window.testHelpers.createSampleData()')
  console.log('- window.testHelpers.clearDatabase()')
  console.log('- window.testHelpers.checkDatabaseStatus()')
  console.log('- window.testHelpers.startTestStudy()')
}