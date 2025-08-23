"use client";

"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Home,
  RotateCcw,
  Trophy,
  Clock,
  Target,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { db } from "@/lib/database";
import { Card as CardType } from "@/types";

function StudyResultInner() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId");

  const [cards, setCards] = useState<CardType[]>([]);
  const [resultsMap, setResultsMap] = useState<
    Record<number, { correct: boolean; attempts: number }>
  >({});
  const [loading, setLoading] = useState<boolean>(!!sessionId);

  const correct = parseInt(searchParams.get("correct") || "0", 10);
  const incorrect = parseInt(searchParams.get("incorrect") || "0", 10);
  const total = parseInt(searchParams.get("total") || "0", 10);
  const time = parseInt(searchParams.get("time") || "0", 10);

  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const minutes = Math.floor(time / 60);
  const seconds = time % 60;

  const getGradeMessage = (accuracy: number) => {
    if (accuracy >= 90)
      return { message: "すばらしい！", emoji: "🎉", color: "text-green-600" };
    if (accuracy >= 80)
      return {
        message: "よくできました！",
        emoji: "👏",
        color: "text-blue-600",
      };
    if (accuracy >= 70)
      return { message: "もう少し！", emoji: "💪", color: "text-orange-600" };
    return { message: "復習しましょう", emoji: "📚", color: "text-red-600" };
  };

  const grade = getGradeMessage(accuracy);

  // セッション読み込み（カード一覧用）
  useEffect(() => {
    const loadSession = async () => {
      if (!sessionId) return;
      try {
        const raw = localStorage.getItem(`study_session_${sessionId}`);
        if (!raw) return;
        const snapshot = JSON.parse(raw) as {
          sessionId: string;
          cardIds: number[];
          results: Array<{
            cardId: number;
            correct: boolean;
            attempts: number;
          }>;
        };
        await db.initialize();
        const cardsData = await db.cards
          .where("id")
          .anyOf(snapshot.cardIds)
          .toArray();
        // 元の順序を保持
        const ordered = snapshot.cardIds
          .map((id) => cardsData.find((c) => c.id === id))
          .filter(Boolean) as CardType[];
        setCards(ordered);
        const map: Record<number, { correct: boolean; attempts: number }> = {};
        snapshot.results.forEach((r) => {
          map[r.cardId] = { correct: r.correct, attempts: r.attempts };
        });
        setResultsMap(map);
      } catch (e) {
        console.error("結果ページのセッション読み込みに失敗:", e);
      } finally {
        setLoading(false);
      }
    };
    loadSession();
  }, [sessionId]);

  const handleToggleCheck = async (card: CardType) => {
    try {
      await db.cards.update(card.id!, {
        checked: !card.checked,
        updatedAt: new Date(),
      });
      setCards((prev) =>
        prev.map((c) =>
          c.id === card.id
            ? { ...c, checked: !c.checked, updatedAt: new Date() }
            : c
        )
      );
    } catch (e) {
      console.error("チェック更新失敗:", e);
    }
  };

  // 正誤はセッション情報を表示のみ

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      {loading && <div className="text-center mb-6">読み込み中...</div>}
      <div className="text-center mb-8">
        <div className="text-6xl mb-4">{grade.emoji}</div>
        <h1 className={`text-3xl font-bold mb-2 ${grade.color}`}>
          {grade.message}
        </h1>
        <p className="text-muted-foreground">学習セッションが完了しました</p>
      </div>

      <div className="grid gap-6 mb-8">
        {/* 正答率 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5" />
              正答率
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-3xl font-bold">{accuracy}%</div>
              <div className="text-right text-sm text-muted-foreground">
                <div>
                  {correct} / {total} 問正解
                </div>
                <div>{incorrect} 問不正解</div>
              </div>
            </div>
            <div className="w-full bg-secondary rounded-full h-3 mt-3">
              <div
                className="bg-primary h-3 rounded-full transition-all duration-500"
                style={{ width: `${accuracy}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* 学習時間 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" />
              学習時間
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {minutes > 0 ? `${minutes}分 ${seconds}秒` : `${seconds}秒`}
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              1問あたり約 {total > 0 ? Math.round(time / total) : 0}秒
            </div>
          </CardContent>
        </Card>

        {/* 統計サマリー */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5" />
              統計
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {correct}
                </div>
                <div className="text-sm text-muted-foreground">正解</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {incorrect}
                </div>
                <div className="text-sm text-muted-foreground">不正解</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 直近のセッションカード一覧 */}
      {sessionId && cards.length > 0 && (
        <Card className="mb-8">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">カードごとの結果</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {cards.map((card) => {
                const res = resultsMap[card.id!];
                const isCorrect = res?.correct ?? false;
                const hasAnswer = (res?.attempts || 0) > 0;
                return (
                  <div key={card.id} className="border rounded-md p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="text-sm font-medium mb-1">問題</div>
                        <div className="text-sm mb-2">{card.question}</div>
                        <div className="text-xs text-muted-foreground mb-2">
                          答え: {card.answer}
                        </div>
                        <div className="text-xs mb-2">
                          結果:{" "}
                          {hasAnswer ? (
                            <span
                              className={
                                isCorrect ? "text-green-600" : "text-red-600"
                              }
                            >
                              {isCorrect ? "正解" : "不正解"}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          正解: {card.stats.correct}回 / 不正解:{" "}
                          {card.stats.incorrect}回
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleCheck(card)}
                          className={
                            card.checked
                              ? "text-green-600"
                              : "text-muted-foreground"
                          }
                        >
                          {card.checked ? "チェック解除" : "チェック"}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* アクションボタン */}
      <div className="flex flex-col gap-3">
        <Link href="/study">
          <Button size="lg" className="w-full">
            <RotateCcw className="h-4 w-4 mr-2" />
            もう一度学習する
          </Button>
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/manage">
            <Button variant="outline" size="lg" className="w-full">
              単語帳管理
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="lg" className="w-full">
              <Home className="h-4 w-4 mr-2" />
              ホーム
            </Button>
          </Link>
        </div>
      </div>

      {/* 励ましメッセージ */}
      <div className="mt-8 p-4 bg-muted rounded-lg text-center">
        <div className="text-sm text-muted-foreground">
          {accuracy >= 90 && "完璧です！この調子で頑張りましょう 🌟"}
          {accuracy >= 80 &&
            accuracy < 90 &&
            "とても良い成績です！継続して学習しましょう 📈"}
          {accuracy >= 70 &&
            accuracy < 80 &&
            "良い調子です！不正解だった問題を復習してみましょう 📖"}
          {accuracy < 70 && "お疲れさまでした！復習して再挑戦してみましょう 💪"}
        </div>
      </div>
    </div>
  );
}

export default function StudyResultPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8 text-center">
          読み込み中...
        </div>
      }
    >
      <StudyResultInner />
    </Suspense>
  );
}
