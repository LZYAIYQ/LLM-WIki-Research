# LLM-Wiki-NPU-IOPEN

<p align="center">
  <img src="CS.png" width="100%" alt="LLM-Wiki-NPU-IOPEN — コンピュータサイエンステンプレート">
</p>

<p align="center">
  <strong>AI 駆動のコンピュータ／人工知能論文執筆アシスタント</strong><br>
  <a href="https://github.com/nashsu/llm_wiki">nashsu/llm_wiki</a> をベースにした、コンピュータサイエンス研究に特化したカスタムブランチ。
</p>

<p align="center">
  <a href="#概要">概要</a> •
  <a href="#コンピュータサイエンステンプレート">CS テンプレート</a> •
  <a href="#原版からの改良点">改良点</a> •
  <a href="#インストール">インストール</a> •
  <a href="#クレジット">クレジット</a> •
  <a href="#ライセンス">ライセンス</a>
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README_CN.md">中文</a> | 日本語
</p>

---

## 概要

本プロジェクトは [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) の **fork** であり、ドキュメントを整理された相互リンク付きの知識ベースに自動変換するクロスプラットフォームのデスクトップアプリです。原版プロジェクトは、従来の RAG システムではなく、永続的で自己維持する Wiki を構築するための方法論である [Andrej Karpathy の LLM Wiki パターン](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) を実装しています。

本 fork は**コンピュータサイエンスおよび AI 研究**に特化し、学術論文の読解、アルゴリズム分析、システムアーキテクチャの文書化、研究ワークフロー管理に合わせた **コンピュータサイエンステンプレート** を追加しています。

> **注:** 原版 LLM Wiki の全コア機能（2 段階インジェスト、知識グラフ、Deep Research、Chrome 拡張、ベクトル検索など）は完全に保持されています。本 fork はその上に CS 固有の構造を追加するものです。

---

## コンピュータサイエンステンプレート

本 fork の中心となるのが **コンピュータサイエンステンプレート** で、新しい Wiki プロジェクト作成時に選択可能です。原版のページタイプシステムを拡張し、6 つの CS 固有ページタイプを追加しています。各タイプには YAML frontmatter に豊富な学術メタデータが含まれています。

### ページタイプ

| タイプ | ディレクトリ | アイコン | 用途 |
|--------|-------------|---------|------|
| `algorithm` | `wiki/algorithms/` | Cpu | アルゴリズム、データ構造、計算手法 |
| `architecture` | `wiki/architectures/` | Layers | システムアーキテクチャ、デザインパターン、インフラ |
| `paper` | `wiki/papers/<topic>/` | ScrollText | 研究トピック別に整理された学術論文 |
| `tool` | `wiki/tools/` | Wrench | 開発ツール、フレームワーク、ライブラリ、プラットフォーム |
| `benchmark` | `wiki/benchmarks/` | BarChart3 | 性能ベンチマーク、評価、リーダーボード |
| `formula` | `wiki/formulas/` | Sigma | 直感と導出付きの重要な数式 |

これらは原版の基本タイプ（`entity`、`concept`、`source`、`query`、`comparison`、`synthesis`、`overview`）に加えて追加されます。

### CS 固有の Frontmatter

各 CS ページタイプは構造化メタデータを持ち、Wiki をマシンナビゲーション可能で学術的に意味のあるものにします。

**Paper ページ** — 最も詳細なタイプ。体系的な文献レビュー向けに設計：

```yaml
---
type: paper
title: "Attention Is All You Need"
authors: ["Vaswani et al."]
year: 2017
venue: "NeurIPS"
arxiv_id: "1706.03762"
citation_count: 120000
key_contributions: ["Transformer architecture", "Self-attention mechanism"]
problem: "Sequence transduction with parallelizable attention"
methodology: "Encoder-decoder with multi-head self-attention"
results: "SOTA on WMT 2014 EN-DE and EN-FR"
limitations: ["Quadratic complexity in sequence length"]
reading_status: completed
bibtex_key: "vaswani2017attention"
---
```

**Algorithm ページ** — 複雑性とパラダイムを追跡：

```yaml
---
type: algorithm
complexity_time: "O(n log n)"
complexity_space: "O(n)"
paradigm: divide-and-conquer
---
```

**Formula ページ** — 表記と直感を橋渡し：

```yaml
---
type: formula
formula_latex: "Attention(Q,K,V) = softmax(QK^T / sqrt(d_k))V"
intuition: "Scaled dot-product attention computes weighted averages"
derivation: "Dot products grow with dimension; scaling prevents softmax saturation"
applications: ["Transformer", "BERT", "GPT"]
difficulty: intermediate
---
```

**Architecture ページ** — トレードオフを文書化：

```yaml
---
type: architecture
scalability: horizontal
trade_offs: ["Consistency vs availability", "Latency vs throughput"]
---
```

**Benchmark ページ** — SOTA の進化を追跡：

```yaml
---
type: benchmark
dataset: "ImageNet"
metrics: ["Top-1 Accuracy", "Top-5 Accuracy"]
sota_score: "91.1% top-1"
---
```

**Tool ページ** — 技術選定を比較：

```yaml
---
type: tool
language: "Python"
license: "BSD-3"
repo_url: "https://github.com/pytorch/pytorch"
version: "2.x"
---
```

### 論文の整理方法

論文は `wiki/papers/` の下に研究トピックのサブディレクトリで整理されます：

```
wiki/papers/
├── transformer/
│   ├── vaswani-2017-attention-is-all-you-need.md
│   └── devlin-2019-bert.md
├── diffusion/
│   └── ho-2020-denoising-diffusion.md
├── deepfake/
│   └── rossler-2019-faceforensicspp.md
└── general/
    └── goodfellow-2014-generative-adversarial.md
```

トピックは論文の主要研究領域を表す kebab-case のキーワードです。不明な場合は `general` をフォールバックとして使用します。

### 命名規則

| タイプ | パターン | 例 |
|--------|---------|-----|
| Algorithm | `algorithm-name.md` | `transformer-attention.md` |
| Architecture | `system-name.md` | `microservices.md` |
| Paper | `author-year-slug.md` | `vaswani-2017-attention-is-all-you-need.md` |
| Tool | `tool-name.md` | `pytorch.md` |
| Benchmark | `benchmark-name.md` | `imagenet-classification.md` |
| Formula | `descriptive-slug.md` | `attention-formula.md` |

### 相互参照ルール

CS テンプレートは学術的な相互参照規則を適用します：

- **Algorithm ページ** は `related:` を介して関連概念（複雑性クラス、パラダイム）にリンク
- **Architecture ページ** は使用するツールとアルゴリズムを参照
- **Paper ページ** は導入または評価するアルゴリズム、アーキテクチャ、ベンチマークにリンク
- **Tool ページ** は実装するアーキテクチャとアルゴリズムを参照
- **Benchmark ページ** は定義する論文と評価対象のツールにリンク
- **Formula ページ** は `related:` を介して使用するアルゴリズムと概念にリンク

### CS 固有の慣習

- Algorithm ページは明確性が求められる場合、擬似コードまたは実装スケッチを含める
- Architecture ページは構造だけでなく、コンポーネントの相互作用とトレードオフを記述
- Paper ページは構造化メタデータを抽出 — 貢献はサマリーだけではない
- SOTA の進化を追跡：ベンチマークの最高スコアが変わった場合、benchmark ページに記録
- Tool ページは将来の技術判断に役立つよう、代替手段との比較を記載
- タグに CS サブフィールドを使用：`[ml, systems, pl, networks, security, databases, etc.]`
- Formula ページは LaTeX 数式と平易な直感の両方を含める
- 論文のインジェスト時、重要な数式を導出コンテキスト付きの独立した formula ページとして抽出

---

## 原版からの改良点

本 fork のすべての変更は**追加的**です — 原版の機能は削除も破損もしていません。

### CS テンプレートシステム

- [`src/lib/templates.ts`](src/lib/templates.ts) に完全な schema と purpose 定義を含む `csTemplate` を追加
- [`src/lib/wiki-page-types.ts`](src/lib/wiki-page-types.ts) に 6 つの新しいページタイプ（`algorithm`、`architecture`、`paper`、`tool`、`benchmark`、`formula`）を追加
- [`src/lib/wiki-type-style.ts`](src/lib/wiki-type-style.ts) に各タイプ固有のアイコンとカラーチップを追加
- [`src/i18n/zh.json`](src/i18n/zh.json) と [`src/i18n/en.json`](src/i18n/en.json) に知識グラフの CS ノードタイプラベルを追加

### ブランディング

- アプリ名を **LLM-Wiki-NPU-IOPEN** に変更
- 識別子：`com.llmwiki.npu.iopen`
- サブタイトル：「AI-Powered Academic Writing Assistant for CS/AI Research」

### 参考資料の同梱

- [llm-wiki-agent](llm-wiki-agent-main/) を同梱 — 原版 LLM Wiki パターンの Python ベースのスタンドアロン agent skill。参考および実験用

---

## 原版から保持された機能

[nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) のすべての機能が完全に保持されています：

- SHA256 増分キャッシュ付き 2 段階 Chain-of-Thought インジェスト
- Louvain コミュニティ検出付き 4 シグナル知識グラフ
- グラフインサイト（意外な関連、知識の空白）
- Deep Research（Tavily / SerpApi / SearXNG）
- ベクトル意味検索（LanceDB、オプション）
- Chrome Web Clipper 拡張
- ローカル HTTP API（`127.0.0.1:19828`）
- AI Agent Skill 統合（`npx skills add`）
- 永続化対応のマルチ会話チャット
- KaTeX 数式レンダリング
- 非同期レビューシステム
- クロスプラットフォーム対応（macOS、Windows、Linux）

---

## 技術スタック

| レイヤー | 技術 |
|----------|------|
| デスクトップ | Tauri v2（Rust バックエンド） |
| フロントエンド | React 19 + TypeScript + Vite |
| UI | shadcn/ui + Tailwind CSS v4 |
| エディタ | Milkdown（ProseMirror ベースの WYSIWYG） |
| グラフ | sigma.js + graphology + ForceAtlas2 |
| 検索 | トークン化検索 + グラフ関連度 + オプションのベクトル検索（LanceDB） |
| 多言語対応 | react-i18next（英語 + 中国語） |
| 状態管理 | Zustand |
| LLM | ストリーミング fetch（OpenAI、Anthropic、Google、Ollama、カスタム） |

---

## インストール

### ビルド済みバイナリ

[Releases](https://github.com/nashsu/llm_wiki/releases) からダウンロード：

- **macOS**: `.dmg`（Apple Silicon + Intel）
- **Windows**: `.msi`
- **Linux**: `.deb` / `.AppImage`

### ソースからビルド

```bash
# 前提条件: Node.js 20+, Rust 1.70+
git clone https://github.com/<your-username>/llm_wiki.git
cd llm_wiki
npm install
npm run tauri dev      # 開発モード
npm run tauri build    # 本番ビルド
```

### Chrome 拡張

1. `chrome://extensions` を開く
2. 「デベロッパーモード」を有効にする
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. `extension/` ディレクトリを選択

---

## クイックスタート

1. アプリを起動 → 新規プロジェクト作成 → **「Computer Science」テンプレートを選択**
2. **設定** で LLM プロバイダー（API キー + モデル）を構成
3. **ソース** から論文をインポート（PDF、DOCX、MD など）
4. **アクティビティパネル** で CS 構造化メタデータ付きの Wiki ページが自動生成される様子を確認
5. **チャット** で知識ベースに質問
6. **知識グラフ** で論文、アルゴリズム、概念間の関連を発見
7. **レビュー** で対応が必要な項目を確認
8. **Lint** を定期的に実行し、Wiki の健全性を維持

---

## プロジェクト構成（CS テンプレート）

```
my-cs-wiki/
├── purpose.md              # 研究方向、主要な問い、対象カンファレンス
├── schema.md               # Wiki 構造ルール（CS ページタイプはここで定義）
├── raw/
│   └── sources/            # アップロードされた論文と文書（不変）
├── wiki/
│   ├── index.md            # コンテンツ目録
│   ├── log.md              # 操作履歴
│   ├── overview.md         # 全体概要（自動更新）
│   ├── entities/           # 人物、組織、製品
│   ├── concepts/           # 理論、手法、技術
│   ├── sources/            # 資料サマリー
│   ├── queries/            # 保存されたチャット回答 + リサーチ
│   ├── synthesis/          # 資料横断の分析
│   ├── comparisons/        # 比較ページ
│   ├── algorithms/         # CS 固有: アルゴリズムとデータ構造
│   ├── architectures/      # CS 固有: システムアーキテクチャとデザインパターン
│   ├── papers/             # CS 固有: トピック別学術論文
│   │   ├── transformer/
│   │   ├── diffusion/
│   │   └── ...
│   ├── tools/              # CS 固有: 開発ツールとフレームワーク
│   ├── benchmarks/         # CS 固有: 性能ベンチマーク
│   └── formulas/           # CS 固有: 数式
└── .llm-wiki/              # アプリ設定、チャット履歴、レビュー項目
```

---

## ローカル HTTP API + AI Agent Skill

LLM Wiki は組み込みのローカル HTTP API（`http://127.0.0.1:19828`、Token 認証）を提供します。**設定 → API サーバー** から有効化できます。

```bash
# Claude Code / Codex 用の agent skill をインストール
npx skills add https://github.com/nashsu/llm_wiki_skill.git --skill llm_wiki_skill
```

---

## クレジット

本プロジェクトは以下の個人とプロジェクトの成果に基づいています：

**原版 LLM Wiki アプリ：**
- [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) — 本 fork のベースとなったクロスプラットフォームのデスクトップアプリ。すべてのコアアーキテクチャ、UI、インジェストパイプライン、知識グラフ、Deep Research、Chrome 拡張機能はこのプロジェクトに由来します。

**基礎方法論：**
- **Andrej Karpathy** の [llm-wiki.md](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) — LLM を使って個人 Wiki を増分的に構築・維持する設計パターン。元の文書は抽象的な設計パターンであり、上流プロジェクトと本 fork はその具体的な実装です。

**同梱参考资料：**
- [llm-wiki-agent](https://github.com/SamurAIGPT/llm-wiki-agent) — LLM Wiki パターン用の Python ベースのスタンドアロン agent skill。本リポジトリに参考資料として同梱。

---

## ライセンス

このプロジェクトは **GNU General Public License v3.0** でライセンスされています。詳細は [LICENSE](LICENSE) を参照してください。

原版 [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) も GPLv3 ライセンスです。
