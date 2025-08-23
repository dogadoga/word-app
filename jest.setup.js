import '@testing-library/jest-dom'

// Mock IndexedDB for tests
const mockIndexedDB = {
  open: jest.fn(() => ({
    result: {
      createObjectStore: jest.fn(),
      transaction: jest.fn(() => ({
        objectStore: jest.fn(() => ({
          add: jest.fn(),
          get: jest.fn(),
          getAll: jest.fn(() => []),
          put: jest.fn(),
          delete: jest.fn(),
        })),
      })),
    },
    onsuccess: null,
    onerror: null,
  })),
}

global.indexedDB = mockIndexedDB

// Mock Dexie for tests
jest.mock('dexie', () => {
  return {
    __esModule: true,
    default: class MockDexie {
      constructor(name) {
        this.name = name
      }
      version() {
        return {
          stores: () => this,
        }
      }
      on() {
        return this
      }
      open() {
        return Promise.resolve()
      }
    },
  }
})

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useSearchParams: () => ({
    get: jest.fn(),
    entries: () => [],
  }),
}))

// Mock window.location
delete window.location
window.location = {
  href: '',
  assign: jest.fn(),
  replace: jest.fn(),
  reload: jest.fn(),
}