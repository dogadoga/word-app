"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Folder, Play, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { db } from "@/lib/database";
import { Folder as FolderType, Deck } from "@/types";

export default function StudyPage() {
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedScope, setSelectedScope] = useState<string>("none");
  const [selectedScopeType, setSelectedScopeType] = useState<"deck" | "folder">(
    "deck"
  );
  const [studyCount, setStudyCount] = useState("20");
  const [studyOrder, setStudyOrder] = useState("shuffle");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [checkedFilter, setCheckedFilter] = useState<"all" | "checked">("all");

  useEffect(() => {
    loadData();
    // sessionStorage の設定を反映
    try {
      if (typeof window !== "undefined") {
        const raw = sessionStorage.getItem("study_settings");
        if (raw) {
          const s = JSON.parse(raw) as { order?: string; count?: string; checked?: "all" | "checked"; selectedScope?: string; selectedScopeType?: "deck" | "folder" };
          if (s.order) setStudyOrder(s.order);
          if (s.count) setStudyCount(s.count);
          if (s.checked) setCheckedFilter(s.checked);
          if (s.selectedScope) setSelectedScope(s.selectedScope);
          if (s.selectedScopeType) setSelectedScopeType(s.selectedScopeType);
        }
      }
    } catch (e) {
      console.warn("study_settings の読み込みに失敗しました", e);
    }
  }, []);

  const loadData = async () => {
    try {
      await db.initialize();
      const [foldersData, decksData] = await Promise.all([
        db.folders.orderBy("name").toArray(),
        db.decks.orderBy("name").toArray(),
      ]);
      setFolders(foldersData);
      setDecks(decksData);
    } catch (error) {
      console.error("データの読み込みに失敗しました:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredFolders = folders.filter((folder) =>
    folder.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDecks = decks.filter((deck) =>
    deck.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStartStudy = async () => {
    if (selectedScope === "none") {
      alert("学習する範囲を選択してください");
      return;
    }

    try {
      let cards: any[] = [];

      // プレフィックスを除去してIDを取得
      const scopeId = selectedScope.startsWith("deck_")
        ? parseInt(selectedScope.replace("deck_", ""), 10)
        : selectedScope.startsWith("folder_")
        ? parseInt(selectedScope.replace("folder_", ""), 10)
        : 0;

      if (selectedScopeType === "deck") {
        // 特定の単語帳のカードを取得
        cards = await db.cards.where("deckId").equals(scopeId).toArray();
      } else if (selectedScopeType === "folder") {
        // フォルダ内の全単語帳のカードを取得
        const folderDecks = await db.decks
          .where("folderId")
          .equals(scopeId)
          .toArray();
        const deckIds = folderDecks.map((d) => d.id!);
        cards = await db.cards.where("deckId").anyOf(deckIds).toArray();
      }

      // チェック済みのみ
      if (checkedFilter === "checked") {
        cards = cards.filter((c) => c.checked);
      }

      if (cards.length === 0) {
        alert("選択した範囲にカードがありません");
        return;
      }

      // カードをシャッフルまたはソート
      if (studyOrder === "shuffle") {
        cards = cards.sort(() => Math.random() - 0.5);
      } else if (studyOrder === "created") {
        cards = cards.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      } else if (studyOrder === "updated") {
        cards = cards.sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      } else if (studyOrder === "difficulty") {
        cards = cards.sort((a, b) => a.difficulty - b.difficulty);
      }

      // 指定された数に制限
      const count = parseInt(studyCount, 10);
      const studyCards = cards.slice(0, Math.min(count, cards.length));

      // 学習セッションページに遷移
      const cardIds = studyCards.map((c) => c.id).join(",");
      console.log("学習開始:", {
        scopeType: selectedScopeType,
        scopeId: scopeId,
        cardIds: cardIds,
        order: studyOrder,
        studyCards: studyCards.length,
      });

      // 設定を sessionStorage に保存
      try {
        if (typeof window !== "undefined") {
          const settings = {
            order: studyOrder,
            count: studyCount,
            checked: checkedFilter,
            selectedScope,
            selectedScopeType,
          };
          sessionStorage.setItem("study_settings", JSON.stringify(settings));
        }
      } catch (e) {
        console.warn("study_settings の保存に失敗しました", e);
      }

      const params = new URLSearchParams({
        scopeType: selectedScopeType,
        scopeId: scopeId.toString(),
        cardIds: cardIds,
        order: studyOrder,
        count: studyCount,
        checked: checkedFilter,
      });
      const url = `/study/session?${params}`;
      console.log("遷移先URL:", url);
      window.location.href = url;
    } catch (error) {
      console.error("学習開始エラー:", error);
      alert("学習を開始できませんでした");
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    );
  }

  const scopeOptions = [
    ...filteredDecks.map((deck) => ({
      value: `deck_${deck.id}`,
      label: `📖 ${deck.name}`,
      type: "deck" as const,
      id: deck.id!,
    })),
    ...filteredFolders.map((folder) => ({
      value: `folder_${folder.id}`,
      label: `📁 ${folder.name}`,
      type: "folder" as const,
      id: folder.id!,
    })),
  ];

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <header className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">学習を開始</h1>
        </div>
      </header>

      {decks.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                学習するには、まず単語帳とカードを作成してください。
              </p>
              <div className="flex gap-2 justify-center">
                <Link href="/manage">
                  <Button>単語帳管理へ</Button>
                </Link>
                <Link href="/create">
                  <Button variant="outline">カード作成へ</Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              学習設定
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-2">
              <label className="text-sm font-medium">
                検索
              </label>
              <Input
                placeholder="単語帳やフォルダを検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">
                学習範囲 <span className="text-destructive">*</span>
              </label>
              <Select
                value={selectedScope}
                onValueChange={(value) => {
                  setSelectedScope(value);
                  const option = scopeOptions.find(
                    (opt) => opt.value === value
                  );
                  if (option) {
                    setSelectedScopeType(option.type);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="学習する範囲を選択してください" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none" disabled>
                    範囲を選択してください
                  </SelectItem>
                  {scopeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">出題数</label>
                <Select value={studyCount} onValueChange={setStudyCount}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10問</SelectItem>
                    <SelectItem value="20">20問</SelectItem>
                    <SelectItem value="30">30問</SelectItem>
                    <SelectItem value="50">50問</SelectItem>
                    <SelectItem value="100">100問</SelectItem>
                    <SelectItem value="999">全て</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">出題順序</label>
                <Select value={studyOrder} onValueChange={setStudyOrder}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shuffle">シャッフル</SelectItem>
                    <SelectItem value="created">作成順</SelectItem>
                    <SelectItem value="updated">更新順</SelectItem>
                    <SelectItem value="difficulty">難易度昇順</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">対象カード</label>
              <Select
                value={checkedFilter}
                onValueChange={(v) => setCheckedFilter(v as "all" | "checked")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">すべて</SelectItem>
                  <SelectItem value="checked">チェック済みのみ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={handleStartStudy}
              disabled={selectedScope === "none"}
              className="w-full"
              size="lg"
            >
              <Play className="h-4 w-4 mr-2" />
              学習を開始する
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
