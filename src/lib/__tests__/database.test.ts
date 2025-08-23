import { WordAppDatabase } from '../database'

// Mock Dexie
jest.mock('dexie')

describe('WordAppDatabase', () => {
  let db: WordAppDatabase

  beforeEach(() => {
    db = new WordAppDatabase()
  })

  it('should create database instance', () => {
    expect(db).toBeInstanceOf(WordAppDatabase)
    expect(db.name).toBe('WordAppDatabase')
  })

  it('should initialize database', async () => {
    const mockOpen = jest.fn().mockResolvedValue(undefined)
    db.open = mockOpen

    await db.initialize()
    expect(mockOpen).toHaveBeenCalled()
  })

  it('should handle initialization errors', async () => {
    const mockOpen = jest.fn().mockRejectedValue(new Error('DB Error'))
    db.open = mockOpen

    await expect(db.initialize()).rejects.toThrow('DB Error')
  })
})