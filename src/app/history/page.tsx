"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  TrendingUp,
  Trophy,
  Clock,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { db } from "@/lib/database";
import { StudyHistory, Deck, Folder } from "@/types";

interface HistoryWithDetails extends StudyHistory {
  deckName?: string;
  folderName?: string;
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryWithDetails[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date" | "accuracy" | "duration">(
    "date"
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      await db.initialize();

      const [historyData, decksData, foldersData] = await Promise.all([
        db.studyHistory.orderBy("date").reverse().toArray(),
        db.decks.toArray(),
        db.folders.toArray(),
      ]);

      // 履歴にデッキ名とフォルダ名を追加
      const historyWithDetails: HistoryWithDetails[] = historyData.map(
        (record) => {
          let deckName = "";
          let folderName = "";

          if (record.scopeType === "deck") {
            const deck = decksData.find((d) => d.id === record.scopeId);
            if (deck) {
              deckName = deck.name;
              if (deck.folderId) {
                const folder = foldersData.find((f) => f.id === deck.folderId);
                if (folder) {
                  folderName = folder.name;
                }
              }
            }
          } else if (record.scopeType === "folder") {
            const folder = foldersData.find((f) => f.id === record.scopeId);
            if (folder) {
              folderName = folder.name;
            }
          }

          return {
            ...record,
            deckName,
            folderName,
          };
        }
      );

      setHistory(historyWithDetails);
      setDecks(decksData);
      setFolders(foldersData);
    } catch (error) {
      console.error("学習履歴の読み込みに失敗しました:", error);
    } finally {
      setLoading(false);
    }
  };

  // 期間でフィルター
  const getFilteredHistory = () => {
    if (filterPeriod === "all") return history;

    const now = new Date();
    const filterDate = new Date();

    switch (filterPeriod) {
      case "week":
        filterDate.setDate(now.getDate() - 7);
        break;
      case "month":
        filterDate.setMonth(now.getMonth() - 1);
        break;
      case "quarter":
        filterDate.setMonth(now.getMonth() - 3);
        break;
      default:
        return history;
    }

    return history.filter((record) => new Date(record.date) >= filterDate);
  };

  // ソート
  const getSortedHistory = () => {
    const filtered = getFilteredHistory();

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "date":
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case "accuracy":
          const totalA = a.correct + a.incorrect;
          const totalB = b.correct + b.incorrect;
          const accuracyA = totalA > 0 ? (a.correct / totalA) * 100 : 0;
          const accuracyB = totalB > 0 ? (b.correct / totalB) * 100 : 0;
          return accuracyB - accuracyA;
        case "duration":
          return (b.studyTimeSec || 0) - (a.studyTimeSec || 0);
        default:
          return 0;
      }
    });
  };

  // 統計計算
  const getStats = () => {
    const filtered = getFilteredHistory();

    if (filtered.length === 0) {
      return {
        totalSessions: 0,
        totalQuestions: 0,
        averageAccuracy: 0,
        totalTime: 0,
        streak: 0,
      };
    }

    const totalSessions = filtered.length;
    const totalQuestions = filtered.reduce(
      (sum, record) => sum + (record.correct + record.incorrect),
      0
    );
    const totalCorrect = filtered.reduce(
      (sum, record) => sum + record.correct,
      0
    );
    const averageAccuracy =
      totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    const totalTime = filtered.reduce(
      (sum, record) => sum + (record.studyTimeSec || 0),
      0
    );

    // 連続学習日数の計算（簡易版）
    const uniqueDates = [
      ...new Set(filtered.map((record) => record.date.split("T")[0])),
    ];
    let streak = 0;
    const today = new Date().toISOString().split("T")[0];
    let currentDate = new Date(today);

    while (uniqueDates.includes(currentDate.toISOString().split("T")[0])) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    }

    return {
      totalSessions,
      totalQuestions,
      averageAccuracy,
      totalTime, // 秒
      streak,
    };
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}分${remainingSeconds}秒`;
  };

  const formatAccuracy = (correct: number, total: number) => {
    if (total === 0) return "0%";
    return `${Math.round((correct / total) * 100)}%`;
  };

  const sortedHistory = getSortedHistory();
  const stats = getStats();

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">学習履歴</h1>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <Select value={filterPeriod} onValueChange={setFilterPeriod}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="期間を選択" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">すべて</SelectItem>
              <SelectItem value="week">過去1週間</SelectItem>
              <SelectItem value="month">過去1ヶ月</SelectItem>
              <SelectItem value="quarter">過去3ヶ月</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(value: "date" | "accuracy" | "duration") =>
              setSortBy(value)
            }
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="並び順" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">日付順</SelectItem>
              <SelectItem value="accuracy">正答率順</SelectItem>
              <SelectItem value="duration">学習時間順</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* 統計サマリー */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mb-8">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              <div>
                <div className="text-2xl font-bold">{stats.totalSessions}</div>
                <div className="text-xs text-muted-foreground">
                  学習セッション
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">{stats.totalQuestions}</div>
                <div className="text-xs text-muted-foreground">総問題数</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <div>
                <div className="text-2xl font-bold">
                  {Math.round(stats.averageAccuracy)}%
                </div>
                <div className="text-xs text-muted-foreground">平均正答率</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-purple-500" />
              <div>
                <div className="text-2xl font-bold">
                  {formatDuration(stats.totalTime)}
                </div>
                <div className="text-xs text-muted-foreground">総学習時間</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">{stats.streak}</div>
                <div className="text-xs text-muted-foreground">連続学習日</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 履歴一覧 */}
      <div className="space-y-4">
        {sortedHistory.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                学習履歴がありません
              </div>
            </CardContent>
          </Card>
        ) : (
          sortedHistory.map((record) => {
            const totalQuestions = record.correct + record.incorrect;
            const correctAnswers = record.correct;
            const durationSec = record.studyTimeSec;
            return (
              <Card key={record.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {new Date(record.date).toLocaleDateString("ja-JP", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="mb-3">
                        <div className="text-lg font-semibold">
                          {record.scopeType === "deck" && record.deckName && (
                            <>📖 {record.deckName}</>
                          )}
                          {record.scopeType === "folder" &&
                            record.folderName && <>📁 {record.folderName}</>}
                          {/* 'all' scopeType is not part of StudyHistory; remove unsupported branch */}
                        </div>
                        {record.folderName && record.scopeType === "deck" && (
                          <div className="text-sm text-muted-foreground">
                            フォルダ: {record.folderName}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="text-muted-foreground">問題数</div>
                          <div className="font-medium">{totalQuestions}問</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">正答率</div>
                          <div className="font-medium">
                            {formatAccuracy(correctAnswers, totalQuestions)}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">学習時間</div>
                          <div className="font-medium">
                            {durationSec ? formatDuration(durationSec) : "不明"}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            正解/不正解
                          </div>
                          <div className="font-medium">
                            {correctAnswers} / {totalQuestions - correctAnswers}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
