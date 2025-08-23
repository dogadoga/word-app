export interface Folder {
  id?: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Deck {
  id?: number;
  folderId?: number;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CardStats {
  correct: number;
  incorrect: number;
  lastAnsweredAt?: Date;
}

export interface Card {
  id?: number;
  deckId: number;
  question: string;
  answer: string;
  description?: string;
  tags: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  checked: boolean;
  createdAt: Date;
  updatedAt: Date;
  stats: CardStats;
}

export interface StudyHistory {
  id?: number;
  scopeType: 'deck' | 'folder';
  scopeId: number;
  date: string; // YYYY-MM-DD
  correct: number;
  incorrect: number;
  studyTimeSec: number;
}

export interface StudySession {
  cards: Card[];
  currentIndex: number;
  results: Array<{
    cardId: number;
    correct: boolean;
    attempts: number;
  }>;
  startTime: Date;
  endTime?: Date;
}

export interface ImportExportCard {
  question: string;
  answer: string;
  description?: string;
  tags?: string;
  difficulty?: number;
  checked?: boolean;
}

export interface ExportData {
  version: 1;
  deck: {
    name: string;
    description?: string;
  };
  cards: ImportExportCard[];
}

export type SortOrder = 'asc' | 'desc';
export type SortBy = 'createdAt' | 'updatedAt' | 'difficulty' | 'question';
export type StudyOrder = 'shuffle' | 'created' | 'updated' | 'difficulty';

export interface FilterOptions {
  search?: string;
  tags?: string[];
  difficultyMin?: number;
  difficultyMax?: number;
  checked?: boolean;
}

export interface StudyOptions {
  count: number;
  order: StudyOrder;
  retryIncorrect: boolean;
}