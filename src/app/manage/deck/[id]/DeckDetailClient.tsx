"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search, Edit, Trash2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { db } from "@/lib/database";
import { Deck, Card as CardType, SortBy, SortOrder } from "@/types";

export default function DeckDetailClient({ deckId }: { deckId: number }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<CardType[]>([]);
  const [filteredCards, setFilteredCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [filterChecked, setFilterChecked] = useState<string>("all");

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CardType | null>(null);
  const [editForm, setEditForm] = useState({
    question: "",
    answer: "",
  });

  useEffect(() => {
    loadDeckAndCards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [cards, searchQuery, sortBy, sortOrder, filterChecked]);

  const loadDeckAndCards = async () => {
    try {
      await db.initialize();

      const [deckData, cardsData] = await Promise.all([
        db.decks.get(deckId),
        db.cards.where("deckId").equals(deckId).toArray(),
      ]);

      if (!deckData) {
        alert("単語帳が見つかりません");
        return;
      }

      setDeck(deckData);
      setCards(cardsData);
    } catch (error) {
      console.error("データの読み込みに失敗しました:", error);
      alert("データの読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = () => {
    let filtered = [...cards];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (card) =>
          card.question.toLowerCase().includes(query) ||
          card.answer.toLowerCase().includes(query)
      );
    }

    if (filterChecked !== "all") {
      const isChecked = filterChecked === "checked";
      filtered = filtered.filter((card) => card.checked === isChecked);
    }

    // タグ・難易度のフィルタは廃止

    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "createdAt":
          comparison =
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "updatedAt":
          comparison =
            new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        case "question":
          comparison = a.question.localeCompare(b.question);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });

    setFilteredCards(filtered);
  };

  const handleCardToggleCheck = async (cardId: number, checked: boolean) => {
    try {
      await db.cards.update(cardId, {
        checked: !checked,
        updatedAt: new Date(),
      });

      setCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? { ...card, checked: !checked, updatedAt: new Date() }
            : card
        )
      );
    } catch (error) {
      console.error("チェック状態の更新に失敗しました:", error);
      alert("チェック状態の更新に失敗しました");
    }
  };

  const handleCardDelete = async (cardId: number) => {
    if (!confirm("このカードを削除しますか？")) return;

    try {
      await db.cards.delete(cardId);
      setCards((prev) => prev.filter((card) => card.id !== cardId));
    } catch (error) {
      console.error("カードの削除に失敗しました:", error);
      alert("カードの削除に失敗しました");
    }
  };

  const handleCardEdit = (card: CardType) => {
    setEditingCard(card);
    setEditForm({
      question: card.question,
      answer: card.answer,
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingCard) return;

    if (!editForm.question.trim() || !editForm.answer.trim()) {
      alert("問題文と答えは必須項目です");
      return;
    }

    try {
      const updatedCard = {
        ...editingCard,
        question: editForm.question.trim(),
        answer: editForm.answer.trim(),
        updatedAt: new Date(),
      };

      await db.cards.update(editingCard.id!, updatedCard);
      setCards((prev) =>
        prev.map((card) => (card.id === editingCard.id ? updatedCard : card))
      );
      setIsEditDialogOpen(false);
      setEditingCard(null);
    } catch (error) {
      console.error("カードの更新に失敗しました:", error);
      alert("カードの更新に失敗しました");
    }
  };

  const handleEditCancel = () => {
    setIsEditDialogOpen(false);
    setEditingCard(null);
  };

  // タグ機能は廃止

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">単語帳が見つかりません</p>
          <Link href="/manage">
            <Button>管理画面に戻る</Button>
          </Link>
        </div>
      </div>
    );
  }

  // 難易度機能は廃止

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/manage">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{deck.name}</h1>
            {deck.description && (
              <p className="text-muted-foreground">{deck.description}</p>
            )}
          </div>
          <Link href="/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              新しいカード
            </Button>
          </Link>
        </div>

        {/* フィルター・検索 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="カードを検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* 難易度フィルター廃止 */}

          <Select value={filterChecked} onValueChange={setFilterChecked}>
            <SelectTrigger>
              <SelectValue placeholder="チェック状態" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">すべて</SelectItem>
              <SelectItem value="checked">チェック済み</SelectItem>
              <SelectItem value="unchecked">未チェック</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={`${sortBy}-${sortOrder}`}
            onValueChange={(value) => {
              const [newSortBy, newSortOrder] = value.split("-") as [
                SortBy,
                SortOrder
              ];
              setSortBy(newSortBy);
              setSortOrder(newSortOrder);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="並び順" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="updatedAt-desc">更新日(新しい順)</SelectItem>
              <SelectItem value="updatedAt-asc">更新日(古い順)</SelectItem>
              <SelectItem value="createdAt-desc">作成日(新しい順)</SelectItem>
              <SelectItem value="createdAt-asc">作成日(古い順)</SelectItem>
              <SelectItem value="question-asc">問題文(昇順)</SelectItem>
              <SelectItem value="question-desc">問題文(降順)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* タグフィルター廃止 */}

        {/* 統計 */}
        <div className="text-sm text-muted-foreground">
          {filteredCards.length} / {cards.length} 件のカードを表示
        </div>
      </header>

      {/* カード一覧 */}
      <div className="space-y-4">
        {filteredCards.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                {searchQuery || filterChecked !== "all"
                  ? "フィルター条件に一致するカードがありません"
                  : "カードがありません"}
              </div>
            </CardContent>
          </Card>
        ) : (
          filteredCards.map((card) => (
            <Card key={card.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <button
                        onClick={() =>
                          handleCardToggleCheck(card.id!, card.checked)
                        }
                        className={`p-1 rounded transition-colors ${
                          card.checked
                            ? "text-green-600 hover:bg-green-50"
                            : "text-gray-400 hover:bg-gray-50"
                        }`}
                        title={card.checked ? "チェック済み" : "未チェック"}
                      >
                        {card.checked ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <div className="h-4 w-4 border-2 border-gray-300 rounded" />
                        )}
                      </button>
                      {/* 難易度表示廃止 */}
                    </div>

                    <div className="mb-3">
                      <div className="font-medium text-foreground mb-1">
                        問題:
                      </div>
                      <div className="text-foreground">{card.question}</div>
                    </div>

                    <div className="mb-3">
                      <div className="font-medium text-foreground mb-1">
                        答え:
                      </div>
                      <div className="text-foreground">{card.answer}</div>
                    </div>

                    {/* 説明/タグ表示廃止 */}

                    <div className="text-xs text-muted-foreground">
                      作成: {new Date(card.createdAt).toLocaleDateString()} |
                      更新: {new Date(card.updatedAt).toLocaleDateString()} |
                      正解: {card.stats.correct}回 | 不正解:{" "}
                      {card.stats.incorrect}回
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="編集"
                      onClick={() => handleCardEdit(card)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleCardDelete(card.id!)}
                      title="削除"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* カード編集ダイアログ */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>カードを編集</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="edit-question"
                className="block text-sm font-medium mb-2"
              >
                問題文 <span className="text-red-500">*</span>
              </label>
              <Textarea
                id="edit-question"
                value={editForm.question}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, question: e.target.value }))
                }
                placeholder="問題文を入力..."
                rows={3}
              />
            </div>

            <div>
              <label
                htmlFor="edit-answer"
                className="block text-sm font-medium mb-2"
              >
                答え <span className="text-red-500">*</span>
              </label>
              <Textarea
                id="edit-answer"
                value={editForm.answer}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, answer: e.target.value }))
                }
                placeholder="答えを入力..."
                rows={3}
              />
            </div>

            {/* 説明/タグ/難易度の編集欄は廃止 */}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleEditCancel}>
              キャンセル
            </Button>
            <Button onClick={handleEditSave}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
