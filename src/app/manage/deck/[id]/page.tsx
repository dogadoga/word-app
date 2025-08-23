"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Edit,
  Trash2,
  Tag,
  Check,
  X,
} from "lucide-react";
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
import {
  Deck,
  Card as CardType,
  SortBy,
  SortOrder,
  FilterOptions,
} from "@/types";

export default function DeckDetailPage({ params }: any) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<CardType[]>([]);
  const [filteredCards, setFilteredCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [filterChecked, setFilterChecked] = useState<string>("all");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CardType | null>(null);
  const [editForm, setEditForm] = useState({
    question: "",
    answer: "",
    description: "",
    tags: "",
    difficulty: 3 as 1 | 2 | 3 | 4 | 5,
  });

  const deckId = parseInt(params.id, 10);

  useEffect(() => {
    loadDeckAndCards();
  }, [params.id]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [
    cards,
    searchQuery,
    sortBy,
    sortOrder,
    filterDifficulty,
    filterChecked,
    selectedTags,
  ]);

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

    // 検索フィルター
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (card) =>
          card.question.toLowerCase().includes(query) ||
          card.answer.toLowerCase().includes(query) ||
          (card.description &&
            card.description.toLowerCase().includes(query)) ||
          card.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // 難易度フィルター
    if (filterDifficulty !== "all") {
      const difficulty = parseInt(filterDifficulty, 10);
      filtered = filtered.filter((card) => card.difficulty === difficulty);
    }

    // チェック状態フィルター
    if (filterChecked !== "all") {
      const isChecked = filterChecked === "checked";
      filtered = filtered.filter((card) => card.checked === isChecked);
    }

    // タグフィルター
    if (selectedTags.length > 0) {
      filtered = filtered.filter((card) =>
        selectedTags.every((tag) => card.tags.includes(tag))
      );
    }

    // ソート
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
        case "difficulty":
          comparison = a.difficulty - b.difficulty;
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

      // ローカル状態を更新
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
      description: card.description || "",
      tags: card.tags.join(", "),
      difficulty: card.difficulty,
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
        description: editForm.description.trim(),
        tags: editForm.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
        difficulty: editForm.difficulty,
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

  // 全タグを取得
  const allTags = Array.from(
    new Set(cards.flatMap((card) => card.tags))
  ).sort();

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

  const getDifficultyColor = (difficulty: number) => {
    const colors = {
      1: "bg-green-100 text-green-800",
      2: "bg-blue-100 text-blue-800",
      3: "bg-yellow-100 text-yellow-800",
      4: "bg-orange-100 text-orange-800",
      5: "bg-red-100 text-red-800",
    };
    return colors[difficulty as keyof typeof colors] || colors[3];
  };

  const getDifficultyLabel = (difficulty: number) => {
    const labels = {
      1: "とても簡単",
      2: "簡単",
      3: "普通",
      4: "難しい",
      5: "とても難しい",
    };
    return labels[difficulty as keyof typeof labels] || "普通";
  };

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

          <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
            <SelectTrigger>
              <SelectValue placeholder="難易度" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">すべての難易度</SelectItem>
              <SelectItem value="1">1 - とても簡単</SelectItem>
              <SelectItem value="2">2 - 簡単</SelectItem>
              <SelectItem value="3">3 - 普通</SelectItem>
              <SelectItem value="4">4 - 難しい</SelectItem>
              <SelectItem value="5">5 - とても難しい</SelectItem>
            </SelectContent>
          </Select>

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
              <SelectItem value="difficulty-asc">難易度(易しい順)</SelectItem>
              <SelectItem value="difficulty-desc">難易度(難しい順)</SelectItem>
              <SelectItem value="question-asc">問題文(昇順)</SelectItem>
              <SelectItem value="question-desc">問題文(降順)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* タグフィルター */}
        {allTags.length > 0 && (
          <div className="mb-6">
            <label className="text-sm font-medium mb-2 block">
              タグでフィルター:
            </label>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => {
                    setSelectedTags((prev) =>
                      prev.includes(tag)
                        ? prev.filter((t) => t !== tag)
                        : [...prev, tag]
                    );
                  }}
                  className={`px-3 py-1 rounded-full text-xs transition-colors ${
                    selectedTags.includes(tag)
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                >
                  <Tag className="h-3 w-3 inline mr-1" />
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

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
                {searchQuery ||
                filterDifficulty !== "all" ||
                filterChecked !== "all" ||
                selectedTags.length > 0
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
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(
                          card.difficulty
                        )}`}
                      >
                        難易度 {card.difficulty}:{" "}
                        {getDifficultyLabel(card.difficulty)}
                      </span>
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

                    {card.description && (
                      <div className="mb-3">
                        <div className="font-medium text-muted-foreground mb-1">
                          詳細:
                        </div>
                        <div className="text-muted-foreground text-sm">
                          {card.description}
                        </div>
                      </div>
                    )}

                    {card.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {card.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-secondary text-xs rounded"
                          >
                            <Tag className="h-3 w-3 inline mr-1" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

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

            <div>
              <label
                htmlFor="edit-description"
                className="block text-sm font-medium mb-2"
              >
                詳細説明
              </label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="詳細説明を入力..."
                rows={3}
              />
            </div>

            <div>
              <label
                htmlFor="edit-tags"
                className="block text-sm font-medium mb-2"
              >
                タグ（カンマ区切り）
              </label>
              <Input
                id="edit-tags"
                value={editForm.tags}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, tags: e.target.value }))
                }
                placeholder="タグ1, タグ2, タグ3..."
              />
            </div>

            <div>
              <label
                htmlFor="edit-difficulty"
                className="block text-sm font-medium mb-2"
              >
                難易度
              </label>
              <Select
                value={editForm.difficulty.toString()}
                onValueChange={(value) =>
                  setEditForm((prev) => ({
                    ...prev,
                    difficulty: parseInt(value, 10) as 1 | 2 | 3 | 4 | 5,
                  }))
                }
              >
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
