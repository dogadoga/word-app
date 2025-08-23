import Dexie, { Table } from "dexie";
import { Folder, Deck, Card, StudyHistory } from "@/types";

export class WordAppDatabase extends Dexie {
  folders!: Table<Folder>;
  decks!: Table<Deck>;
  cards!: Table<Card>;
  studyHistory!: Table<StudyHistory>;

  constructor() {
    super("WordAppDatabase");

    this.version(1).stores({
      folders: "++id, name, createdAt, updatedAt",
      decks: "++id, folderId, name, createdAt, updatedAt",
      cards:
        "++id, deckId, question, answer, checked, createdAt, updatedAt, stats.lastAnsweredAt",
      studyHistory: "++id, scopeType, scopeId, date, createdAt",
    });

    // データベースが準備完了した時のフック
    this.on("ready", () => {
      console.log("WordApp database ready");
    });
  }

  // データベースの初期化
  async initialize() {
    try {
      await this.open();
      console.log("Database initialized successfully");
    } catch (error) {
      console.error("Failed to initialize database:", error);
      throw error;
    }
  }

  // データベースをクリア（開発・テスト用）
  async clearAll() {
    await this.transaction(
      "rw",
      this.folders,
      this.decks,
      this.cards,
      this.studyHistory,
      async () => {
        await Promise.all([
          this.folders.clear(),
          this.decks.clear(),
          this.cards.clear(),
          this.studyHistory.clear(),
        ]);
      }
    );
  }

  // フォルダーとその配下のデッキ・カードを削除
  async deleteFolder(folderId: number) {
    await this.transaction(
      "rw",
      this.folders,
      this.decks,
      this.cards,
      async () => {
        const decks = await this.decks
          .where("folderId")
          .equals(folderId)
          .toArray();
        const deckIds = decks.map((deck) => deck.id!);

        // カードを削除
        await this.cards.where("deckId").anyOf(deckIds).delete();
        // デッキを削除
        await this.decks.where("folderId").equals(folderId).delete();
        // フォルダーを削除
        await this.folders.delete(folderId);
      }
    );
  }

  // デッキとその配下のカードを削除
  async deleteDeck(deckId: number) {
    await this.transaction("rw", this.decks, this.cards, async () => {
      // カードを削除
      await this.cards.where("deckId").equals(deckId).delete();
      // デッキを削除
      await this.decks.delete(deckId);
    });
  }
}

// シングルトンインスタンス
export const db = new WordAppDatabase();
