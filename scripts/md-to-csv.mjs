#!/usr/bin/env node
// Markdown から「問題,答え」の CSV を生成するユーティリティ
// 使い方:
//   node scripts/md-to-csv.mjs "問題文集める用のfolder"  # 引数省略時は既定フォルダを使用
import fs from "fs";
import path from "path";

// リポジトリルートの絶対パスを求める
const repoRoot = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  ".."
);

// CSV セル用にテキストをエスケープする（ダブルクオートを二重化し全体をクオート）
function escapeCsv(value) {
  const text = (value ?? "").toString();
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}

// Markdown テキストを走査して {question, answer} 配列に変換
// 想定する構造:
// - 見出し行: 先頭が "- " の行 → 問題
//   例) "- S3"
// - 詳細行: 先頭に 2 文字以上の空白 + "- " の行 → 答えの要素（複数可、" / " で結合）
//   例) "  - オブジェクトストレージ"
function parseMarkdownToQA(mdText) {
  const lines = mdText.split(/\r?\n/);
  const qa = [];
  let currentTopic = null;
  let currentDetails = [];

  const flush = () => {
    if (currentTopic) {
      const answer = currentDetails.join(" / ").trim();
      qa.push({ question: currentTopic.trim(), answer });
    }
    currentTopic = null;
    currentDetails = [];
  };

  for (const raw of lines) {
    // タブ → スペースに正規化してから判定
    const line = raw.replace(/\t/g, "    "); // normalize tabs
    // 先頭 "- " の見出しを問題として扱う
    const topMatch = line.match(/^\-\s+(.+?)\s*$/);
    if (topMatch) {
      flush();
      currentTopic = topMatch[1];
      continue;
    }
    // 2 文字以上の空白の後に "- " が続く行は、答えの要素として収集
    const subMatch = line.match(/^\s{2,}\-\s+(.+?)\s*$/);
    if (subMatch) {
      currentDetails.push(subMatch[1]);
      continue;
    }
  }
  flush();
  return qa.filter(({ question }) => question.length > 0);
}

// エントリポイント: 引数のフォルダ配下の .md を全て処理して exports/cards.csv を出力
async function main() {
  const targetDir = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(repoRoot, "問題文集める用のfolder");
  const outDir = path.resolve(repoRoot, "exports");
  fs.mkdirSync(outDir, { recursive: true });

  if (!fs.existsSync(targetDir)) {
    console.error(`Target directory not found: ${targetDir}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(targetDir)
    .filter((f) => f.toLowerCase().endsWith(".md"));
  if (files.length === 0) {
    console.error("No markdown files found in: " + targetDir);
    process.exit(1);
  }

  // すべての .md を読み、QA を平坦化
  const rows = [];
  for (const file of files) {
    const full = path.join(targetDir, file);
    const text = fs.readFileSync(full, "utf8");
    const qa = parseMarkdownToQA(text);
    rows.push(...qa);
  }

  // CSV 行を構築（ヘッダー + 各レコード）
  const header = ["問題", "答え"];
  const csvLines = [header.join(",")];
  for (const { question, answer } of rows) {
    csvLines.push([escapeCsv(question), escapeCsv(answer)].join(","));
  }

  const outPath = path.join(outDir, "cards.csv");
  fs.writeFileSync(outPath, csvLines.join("\n"), "utf8");
  console.log("CSV exported:", outPath, `(${rows.length} rows)`);
}

// 予期せぬエラーを捕捉して非ゼロ終了
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
