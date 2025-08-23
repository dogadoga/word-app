"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, X, RotateCcw, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { db } from "@/lib/database";
import { Card as CardType } from "@/types";

export const dynamic = "force-dynamic";

interface StudyResult {
  cardId: number;
  correct: boolean;
  attempts: number;
}

function StudySessionInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [cards, setCards] = useState<CardType[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [results, setResults] = useState<StudyResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [startTime] = useState(new Date());
  // クエリの設定値を保持
  const scopeType = (searchParams.get("scopeType") as "deck" | "folder") || "deck";
  const scopeId = parseInt(searchParams.get("scopeId") || "0", 10);
  const [sessionOrder, setSessionOrder] = useState<string>(searchParams.get("order") || "shuffle");
  const [sessionCount, setSessionCount] = useState<number>(parseInt(searchParams.get("count") || "0", 10));
  const [sessionChecked, setSessionChecked] = useState<"all" | "checked">((searchParams.get("checked") as "all" | "checked") || "all");
  // 直近は再出題キュー機能を無効化（戻ってしまう問題の回避）

  useEffect(() => {
    // sessionStorage の設定を優先
    try {
      if (typeof window !== "undefined") {
        const raw = sessionStorage.getItem("study_settings");
        if (raw) {
          const s = JSON.parse(raw) as { order?: string; count?: string; checked?: "all" | "checked" };
          if (s.order) setSessionOrder(s.order);
          if (s.count) setSessionCount(parseInt(s.count, 10));
          if (s.checked) setSessionChecked(s.checked);
        }
      }
    } catch (e) {
      console.warn("study_settings の読み込みに失敗しました", e);
    }
    loadStudySession();
  }, []);

  // キーボードショートカット
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Enterキー、Spaceキーで答えを表示
      if ((event.key === "Enter" || event.key === " ") && !showAnswer) {
        event.preventDefault();
        setShowAnswer(true);
        return;
      }

      if (showAnswer) {
        // 左矢印キーで「覚えていない」
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          handleAnswer(false);
          return;
        }
        // 右矢印キーで「覚えている」
        if (event.key === "ArrowRight") {
          event.preventDefault();
          handleAnswer(true);
          return;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAnswer, currentIndex, cards]);

  const loadStudySession = async () => {
    try {
      console.log("学習セッション読み込み開始");
      console.log(
        "URL検索パラメータ:",
        Object.fromEntries(searchParams.entries())
      );

      const cardIds = searchParams.get("cardIds");
      console.log("cardIds:", cardIds);

      if (!cardIds) {
        console.error("cardIds が見つかりません");
        router.push("/study");
        return;
      }

      const ids = cardIds.split(",").map((id) => parseInt(id, 10));
      console.log("解析されたID:", ids);

      await db.initialize();
      console.log("データベース初期化完了");

      const cardsData = await db.cards.where("id").anyOf(ids).toArray();
      console.log("取得されたカード:", cardsData);

      // 元の順序を保持
      const orderedCards = ids
        .map((id) => cardsData.find((card) => card.id === id))
        .filter(Boolean) as CardType[];
      console.log("順序付けされたカード:", orderedCards);

      if (orderedCards.length === 0) {
        console.error("有効なカードが見つかりません");
        alert("カードが見つかりませんでした");
        router.push("/study");
        return;
      }

      setCards(orderedCards);
      setResults(
        orderedCards.map((card) => ({
          cardId: card.id!,
          correct: false,
          attempts: 0,
        }))
      );
      console.log("学習セッション読み込み完了");
    } catch (error) {
      console.error("学習セッション読み込みエラー:", error);
      console.error("エラーの詳細:", {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        searchParams: Object.fromEntries(searchParams.entries()),
      });
      alert("学習セッションの読み込みに失敗しました");
      router.push("/study");
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async (correct: boolean) => {
    if (!cards[currentIndex]) return;

    const currentCard = cards[currentIndex];
    const currentResult = results[currentIndex];

    // 統計を更新
    try {
      const updatedStats = {
        ...currentCard.stats,
        correct: correct
          ? currentCard.stats.correct + 1
          : currentCard.stats.correct,
        incorrect: correct
          ? currentCard.stats.incorrect
          : currentCard.stats.incorrect + 1,
        lastAnsweredAt: new Date(),
      };

      await db.cards.update(currentCard.id!, {
        stats: updatedStats,
        updatedAt: new Date(),
      });

      // 結果を更新
      const newResults = [...results];
      newResults[currentIndex] = {
        ...currentResult,
        correct,
        attempts: currentResult.attempts + 1,
      };
      setResults(newResults);

      // 再出題キューは一旦無効化
    } catch (error) {
      console.error("統計更新エラー:", error);
    }

    // 次のカードへ
    moveToNextCard();
  };

  const moveToNextCard = () => {
    setShowAnswer(false);

    // 再出題キューは未使用

    // 通常の次のカードへ
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // セッション完了
      finishSession();
    }
  };

  const finishSession = () => {
    const endTime = new Date();
    const studyTimeSec = Math.floor(
      (endTime.getTime() - startTime.getTime()) / 1000
    );
    const correctCount = results.filter((r) => r.correct).length;
    const incorrectCount = results.length - correctCount;

    // 学習履歴を保存
    saveStudyHistory(correctCount, incorrectCount, studyTimeSec);

    // セッションスナップショットを保存
    try {
      const sessionId = `${Date.now().toString(36)}${Math.random()
        .toString(36)
        .slice(2)}`;
      const snapshot = {
        sessionId,
        cardIds: cards.map((c) => c.id!),
        results: results,
        startTime,
        endTime,
        settings: {
          scopeType,
          scopeId,
          order: sessionOrder,
          count: sessionCount,
          checked: sessionChecked,
        },
      };
      if (typeof window !== "undefined") {
        localStorage.setItem(
          `study_session_${sessionId}`,
          JSON.stringify(snapshot)
        );
      }

      // 結果画面へ（sessionId を付与）
      const params = new URLSearchParams({
        correct: correctCount.toString(),
        incorrect: incorrectCount.toString(),
        total: results.length.toString(),
        time: studyTimeSec.toString(),
        sessionId,
      });
      router.push(`/study/result?${params}`);
      return;
    } catch (e) {
      console.error("セッション保存に失敗しました:", e);
    }

    // 結果画面へ
    const params = new URLSearchParams({
      correct: correctCount.toString(),
      incorrect: incorrectCount.toString(),
      total: results.length.toString(),
      time: studyTimeSec.toString(),
    });
    router.push(`/study/result?${params}`);
  };

  const saveStudyHistory = async (
    correct: number,
    incorrect: number,
    studyTimeSec: number
  ) => {
    try {
      const scopeType = searchParams.get("scopeType") as "deck" | "folder";
      const scopeId = parseInt(searchParams.get("scopeId") || "0", 10);
      const date = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

      await db.studyHistory.add({
        scopeType,
        scopeId,
        date,
        correct,
        incorrect,
        studyTimeSec,
      });
    } catch (error) {
      console.error("学習履歴保存エラー:", error);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">カードが見つかりません</p>
          <Link href="/study">
            <Button>学習画面に戻る</Button>
          </Link>
        </div>
      </div>
    );
  }

  const currentCard = cards[currentIndex];
  const progress = ((currentIndex + 1) / cards.length) * 100;
  const correctCount = results.filter((r) => r.correct).length;
  const answeredCount = results.filter((r) => r.attempts > 0).length;

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <Link href="/study">
            <Button type="button" variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="text-sm text-muted-foreground">
            {currentIndex + 1} / {cards.length} 問 ({correctCount} 正解)
          </div>
        </div>

        <div className="w-full bg-secondary rounded-full h-2 mb-4">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">問題 {currentIndex + 1}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-lg font-medium leading-relaxed">
            {currentCard.question}
          </div>

          {showAnswer && (
            <div className="border-t pt-4">
              <div className="text-sm font-medium text-muted-foreground mb-2">
                答え
              </div>
              <div className="text-base leading-relaxed mb-3">
                {currentCard.answer}
              </div>

              {/* 詳細・タグは廃止 */}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {!showAnswer ? (
          <Button
            type="button"
            onClick={() => setShowAnswer(true)}
            size="lg"
            className="w-full"
          >
            <Eye className="h-4 w-4 mr-2" />
            答えを表示
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <Button
              type="button"
              onClick={() => handleAnswer(false)}
              variant="outline"
              size="lg"
              className="border-red-200 hover:bg-red-50 text-red-700"
            >
              <X className="h-4 w-4 mr-2" />
              覚えていない
            </Button>
            <Button
              type="button"
              onClick={() => handleAnswer(true)}
              size="lg"
              className="bg-green-600 hover:bg-green-700"
            >
              <Check className="h-4 w-4 mr-2" />
              覚えている
            </Button>
          </div>
        )}

        <div className="text-center text-xs text-muted-foreground">
          キーボード: スペース = 答え表示, ← = 覚えていない, → = 覚えている
        </div>
      </div>
    </div>
  );
}

export default function StudySessionPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8 text-center">
          読み込み中...
        </div>
      }
    >
      <StudySessionInner />
    </Suspense>
  );
}
