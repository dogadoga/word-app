"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Upload, FileText, Download } from "lucide-react";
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
import { db } from "@/lib/database";
import { Deck, Card as CardType } from "@/types";

interface ImportData {
  decks?: Array<{
    name: string;
    description?: string;
    folderId?: number;
    cards: Array<{
      question: string;
      answer: string;
      description?: string;
      tags?: string[];
      difficulty?: 1 | 2 | 3 | 4 | 5;
    }>;
  }>;
}

export default function ImportPage() {
  const [importMethod, setImportMethod] = useState<"json" | "csv">("json");
  const [selectedDeck, setSelectedDeck] = useState<string>("");
  const [decks, setDecks] = useState<Deck[]>([]);
  const [csvText, setCsvText] = useState("");
  const [jsonText, setJsonText] = useState("");
  const [importing, setImporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");
  const [exportDeck, setExportDeck] = useState<string>("");

  const loadDecks = async () => {
    try {
      await db.initialize();
      const deckData = await db.decks.toArray();
      setDecks(deckData);
    } catch (error) {
      console.error("デッキの読み込みに失敗しました:", error);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (file.name.endsWith(".json")) {
        setJsonText(content);
        setImportMethod("json");
      } else if (file.name.endsWith(".csv")) {
        setCsvText(content);
        setImportMethod("csv");
      }
    };
    reader.readAsText(file);
  };

  const parseCsvData = (csvText: string): CardType[] => {
    const lines = csvText.split("\n").filter((line) => line.trim());
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());

    const cards: CardType[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i]
        .split(",")
        .map((v) => v.trim().replace(/^"|"$/g, ""));

      const questionIndex = headers.findIndex(
        (h) => h.includes("question") || h.includes("問題")
      );
      const answerIndex = headers.findIndex(
        (h) => h.includes("answer") || h.includes("答え")
      );
      const descriptionIndex = headers.findIndex(
        (h) => h.includes("description") || h.includes("説明")
      );
      const tagsIndex = headers.findIndex(
        (h) => h.includes("tags") || h.includes("タグ")
      );
      const difficultyIndex = headers.findIndex(
        (h) => h.includes("difficulty") || h.includes("難易度")
      );

      if (
        questionIndex >= 0 &&
        answerIndex >= 0 &&
        values[questionIndex] &&
        values[answerIndex]
      ) {
        cards.push({
          deckId: 0, // Will be set later
          question: values[questionIndex],
          answer: values[answerIndex],
          description: descriptionIndex >= 0 ? values[descriptionIndex] : "",
          tags:
            tagsIndex >= 0
              ? values[tagsIndex].split("|").filter((t) => t.trim())
              : [],
          difficulty:
            difficultyIndex >= 0
              ? (Math.min(
                  5,
                  Math.max(1, parseInt(values[difficultyIndex]) || 3)
                ) as 1 | 2 | 3 | 4 | 5)
              : 3,
          checked: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          stats: {
            correct: 0,
            incorrect: 0,
            lastAnsweredAt: undefined,
          },
        });
      }
    }

    return cards;
  };

  const parseJsonData = (jsonText: string): ImportData => {
    return JSON.parse(jsonText);
  };

  const handleImport = async () => {
    if (!importMethod) return;

    setImporting(true);

    try {
      await db.initialize();

      if (importMethod === "csv") {
        if (!csvText.trim()) {
          alert("CSVデータを入力してください");
          return;
        }

        if (!selectedDeck) {
          alert("インポート先のデッキを選択してください");
          return;
        }

        const deckId = parseInt(selectedDeck, 10);
        const cards = parseCsvData(csvText);

        for (const card of cards) {
          card.deckId = deckId;
          await db.cards.add(card);
        }

        alert(`${cards.length}件のカードをインポートしました`);
        setCsvText("");
      } else if (importMethod === "json") {
        if (!jsonText.trim()) {
          alert("JSONデータを入力してください");
          return;
        }

        const importData = parseJsonData(jsonText);

        if (importData.decks) {
          for (const deckData of importData.decks) {
            // デッキを作成
            const deckId = await db.decks.add({
              name: deckData.name,
              description: deckData.description || "",
              folderId: deckData.folderId,
              createdAt: new Date(),
              updatedAt: new Date(),
            });

            // カードを追加
            for (const cardData of deckData.cards) {
              await db.cards.add({
                deckId,
                question: cardData.question,
                answer: cardData.answer,
                description: cardData.description || "",
                tags: cardData.tags || [],
                difficulty: cardData.difficulty || 3,
                checked: false,
                createdAt: new Date(),
                updatedAt: new Date(),
                stats: {
                  correct: 0,
                  incorrect: 0,
                  lastAnsweredAt: undefined,
                },
              });
            }
          }

          const totalCards = importData.decks.reduce(
            (sum, deck) => sum + deck.cards.length,
            0
          );
          alert(
            `${importData.decks.length}個のデッキと${totalCards}件のカードをインポートしました`
          );
        }

        setJsonText("");
      }
    } catch (error) {
      console.error("インポートに失敗しました:", error);
      alert("インポートに失敗しました: " + (error as Error).message);
    } finally {
      setImporting(false);
    }
  };

  const exportData = async () => {
    try {
      await db.initialize();

      const [folders, decks, cards] = await Promise.all([
        db.folders.toArray(),
        db.decks.toArray(),
        db.cards.toArray(),
      ]);

      const exportData = {
        folders,
        decks: decks.map((deck) => ({
          ...deck,
          cards: cards.filter((card) => card.deckId === deck.id),
        })),
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataUri =
        "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

      const exportFileDefaultName = `wordapp_export_${
        new Date().toISOString().split("T")[0]
      }.json`;

      const linkElement = document.createElement("a");
      linkElement.setAttribute("href", dataUri);
      linkElement.setAttribute("download", exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error("エクスポートに失敗しました:", error);
      alert("エクスポートに失敗しました");
    }
  };

  const exportDeckToCsv = async () => {
    try {
      if (!exportDeck) {
        alert("エクスポートするデッキを選択してください");
        return;
      }

      await db.initialize();
      const deckId = parseInt(exportDeck, 10);
      const deck = await db.decks.get(deckId);
      if (!deck) {
        alert("デッキが見つかりません");
        return;
      }

      const cards = await db.cards.where("deckId").equals(deckId).toArray();

      const toCsvField = (value: string) => {
        const safe = (value ?? "").replace(/"/g, '""');
        return `"${safe}"`;
      };

      const header = ["問題", "答え", "説明", "タグ", "難易度"];
      const rows = [header.join(",")];

      for (const card of cards) {
        const row = [
          toCsvField(card.question),
          toCsvField(card.answer),
          toCsvField(card.description || ""),
          toCsvField((card.tags || []).join("|")),
          String(card.difficulty ?? 3),
        ];
        rows.push(row.join(","));
      }

      const csv = rows.join("\n");
      const dataUri = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
      const date = new Date().toISOString().split("T")[0];
      const deckNameSafe = (deck.name || "deck").replace(
        /[^\w\-一-龠ぁ-ゔァ-ヴー々〆〤]/g,
        "_"
      );
      const filename = `wordapp_${deckNameSafe}_${date}.csv`;

      const link = document.createElement("a");
      link.setAttribute("href", dataUri);
      link.setAttribute("download", filename);
      link.click();
    } catch (error) {
      console.error("CSVエクスポートに失敗しました:", error);
      alert("CSVエクスポートに失敗しました");
    }
  };

  useEffect(() => {
    loadDecks();
  }, []);

  const csvExample = `問題,答え,説明,タグ,難易度
EC2とは何ですか？,Amazon Elastic Compute Cloud,AWSのクラウド仮想サーバーサービス,AWS|コンピューティング,2
S3とは何ですか？,Amazon Simple Storage Service,AWSのオブジェクトストレージサービス,AWS|ストレージ,2`;

  const jsonExample = {
    decks: [
      {
        name: "AWS基礎",
        description: "AWS Cloud Practitioner向けの基礎知識",
        cards: [
          {
            question: "EC2とは何ですか？",
            answer: "Amazon Elastic Compute Cloud",
            description: "AWSのクラウド仮想サーバーサービス",
            tags: ["AWS", "コンピューティング"],
            difficulty: 2,
          },
        ],
      },
    ],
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
          <h1 className="text-3xl font-bold">インポート/エクスポート</h1>
        </div>
        <p className="text-muted-foreground">
          CSVまたはJSONファイルからカードをインポート、またはデータをエクスポートできます
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {/* インポート */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              インポート
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                インポート形式
              </label>
              <Select
                value={importMethod}
                onValueChange={(value: "json" | "csv") =>
                  setImportMethod(value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV形式</SelectItem>
                  <SelectItem value="json">JSON形式</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                ファイルアップロード
              </label>
              <Input
                type="file"
                accept={importMethod === "csv" ? ".csv" : ".json"}
                onChange={handleFileUpload}
              />
            </div>

            {importMethod === "csv" && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    インポート先デッキ
                  </label>
                  <Select value={selectedDeck} onValueChange={setSelectedDeck}>
                    <SelectTrigger>
                      <SelectValue placeholder="デッキを選択..." />
                    </SelectTrigger>
                    <SelectContent>
                      {decks.map((deck) => (
                        <SelectItem key={deck.id} value={deck.id!.toString()}>
                          {deck.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    CSVデータ
                  </label>
                  <Textarea
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder={csvExample}
                    rows={6}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    ヘッダー行を含めてください。タグは「|」で区切ってください。
                  </p>
                </div>
              </>
            )}

            {importMethod === "json" && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  JSONデータ
                </label>
                <Textarea
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder={JSON.stringify(jsonExample, null, 2)}
                  rows={8}
                />
              </div>
            )}

            <Button
              onClick={handleImport}
              disabled={importing}
              className="w-full"
            >
              {importing ? "インポート中..." : "インポート実行"}
            </Button>
          </CardContent>
        </Card>

        {/* エクスポート */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              エクスポート
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                エクスポート形式
              </label>
              <Select
                value={exportFormat}
                onValueChange={(value: "json" | "csv") =>
                  setExportFormat(value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="json">JSON形式（全データ）</SelectItem>
                  <SelectItem value="csv">CSV形式（デッキ単位）</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {exportFormat === "json" && (
              <>
                <p className="text-sm text-muted-foreground">
                  すべてのフォルダ、デッキ、カードをJSONファイルとしてエクスポートします。
                </p>
                <Button onClick={exportData} className="w-full">
                  <FileText className="h-4 w-4 mr-2" />
                  JSONをエクスポート
                </Button>
                <div className="text-xs text-muted-foreground space-y-2">
                  <p>
                    <strong>エクスポート形式の例:</strong>
                  </p>
                  <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
                    {JSON.stringify(jsonExample, null, 2)}
                  </pre>
                </div>
              </>
            )}

            {exportFormat === "csv" && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    エクスポートするデッキ
                  </label>
                  <Select value={exportDeck} onValueChange={setExportDeck}>
                    <SelectTrigger>
                      <SelectValue placeholder="デッキを選択..." />
                    </SelectTrigger>
                    <SelectContent>
                      {decks.map((deck) => (
                        <SelectItem key={deck.id} value={deck.id!.toString()}>
                          {deck.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <p className="text-sm text-muted-foreground">
                  この形式は列: 問題, 答え, 説明, タグ(|区切り), 難易度
                  を含みます。
                </p>
                <Button onClick={exportDeckToCsv} className="w-full">
                  <FileText className="h-4 w-4 mr-2" />
                  CSVをエクスポート
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
