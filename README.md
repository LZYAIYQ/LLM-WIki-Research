# LLM-Wiki-NPU-IOPEN

<p align="center">
  <img src="CS.png" width="100%" alt="LLM-Wiki-NPU-IOPEN — Computer Science Template">
</p>

<p align="center">
  <strong>AI-Powered Academic Writing Assistant for CS/AI Research</strong><br>
  基于 <a href="https://github.com/nashsu/llm_wiki">nashsu/llm_wiki</a> 的定制分支，专为计算机科学研究打造。
</p>

<p align="center">
  <a href="#overview">Overview</a> •
  <a href="#computer-science-template">CS Template</a> •
  <a href="#improvements-over-original">Improvements</a> •
  <a href="#installation">Installation</a> •
  <a href="#credits">Credits</a> •
  <a href="#license">License</a>
</p>

<p align="center">
  English | <a href="README_CN.md">中文</a> | <a href="README_JA.md">日本語</a>
</p>

---

## Overview

This is a **fork** of [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki), a cross-platform desktop application that turns documents into organized, interlinked knowledge bases using LLMs. The original project implements [Andrej Karpathy's LLM Wiki methodology](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) — a pattern for building persistent, self-maintaining wikis rather than traditional RAG systems.

This fork specializes the application for **Computer Science and AI research**, adding a dedicated **Computer Science template** with page types tailored for academic paper reading, algorithm analysis, system architecture documentation, and research workflow management.

> **Note:** All core features of the original LLM Wiki (two-step ingest, knowledge graph, deep research, Chrome extension, vector search, etc.) are fully preserved. This fork adds CS-specific structure on top.

---

## Computer Science Template

The centerpiece of this fork is the **Computer Science template**, available when creating a new wiki project. It extends the original's page type system with six CS-specific page types, each with rich academic metadata in YAML frontmatter.

### Page Types

| Type | Directory | Icon | Purpose |
|------|-----------|------|---------|
| `algorithm` | `wiki/algorithms/` | Cpu | Algorithms, data structures, and computational techniques |
| `architecture` | `wiki/architectures/` | Layers | System architectures, design patterns, and infrastructure |
| `paper` | `wiki/papers/<topic>/` | ScrollText | Academic papers organized by research topic |
| `tool` | `wiki/tools/` | Wrench | Development tools, frameworks, libraries, and platforms |
| `benchmark` | `wiki/benchmarks/` | BarChart3 | Performance benchmarks, evaluations, and leaderboards |
| `formula` | `wiki/formulas/` | Sigma | Key mathematical formulas with intuition and derivation |

These are in addition to the original's base types: `entity`, `concept`, `source`, `query`, `comparison`, `synthesis`, `overview`.

### CS-Specific Frontmatter

Each CS page type carries structured metadata that makes the wiki machine-navigable and academically meaningful:

**Paper pages** — the most detailed type, designed for systematic literature review:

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

**Algorithm pages** — track complexity and paradigm:

```yaml
---
type: algorithm
complexity_time: "O(n log n)"
complexity_space: "O(n)"
paradigm: divide-and-conquer
---
```

**Formula pages** — bridge notation and intuition:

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

**Architecture pages** — document trade-offs:

```yaml
---
type: architecture
scalability: horizontal
trade_offs: ["Consistency vs availability", "Latency vs throughput"]
---
```

**Benchmark pages** — track SOTA evolution:

```yaml
---
type: benchmark
dataset: "ImageNet"
metrics: ["Top-1 Accuracy", "Top-5 Accuracy"]
sota_score: "91.1% top-1"
---
```

**Tool pages** — compare technology choices:

```yaml
---
type: tool
language: "Python"
license: "BSD-3"
repo_url: "https://github.com/pytorch/pytorch"
version: "2.x"
---
```

### Paper Organization

Papers are organized by research topic subdirectory under `wiki/papers/`:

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

The topic is a kebab-case keyword representing the paper's main research area. If unclear, `general` is used as fallback.

### Naming Conventions

| Type | Pattern | Example |
|------|---------|---------|
| Algorithm | `algorithm-name.md` | `transformer-attention.md` |
| Architecture | `system-name.md` | `microservices.md` |
| Paper | `author-year-slug.md` | `vaswani-2017-attention-is-all-you-need.md` |
| Tool | `tool-name.md` | `pytorch.md` |
| Benchmark | `benchmark-name.md` | `imagenet-classification.md` |
| Formula | `descriptive-slug.md` | `attention-formula.md` |

### Cross-Referencing Rules

The CS template enforces academic cross-referencing conventions:

- **Algorithm pages** link to related concepts (complexity classes, paradigms) via `related:`
- **Architecture pages** reference the tools and algorithms they employ
- **Paper pages** link to the algorithms, architectures, and benchmarks they introduce or evaluate
- **Tool pages** reference the architectures and algorithms they implement
- **Benchmark pages** link to the papers that define them and the tools evaluated
- **Formula pages** link to the algorithms and concepts that use them

### CS-Specific Conventions

- Algorithm pages should include pseudocode or implementation sketches when clarity demands it
- Architecture pages describe component interactions and trade-offs, not just structure
- Paper pages extract structured metadata — the contribution is more than the summary
- SOTA evolution is tracked: when a benchmark's top result changes, it's noted in the benchmark page
- Tool pages compare with alternatives to help future technology decisions
- Tags use CS subfields: `[ml, systems, pl, networks, security, databases, etc.]`
- Formula pages include both LaTeX and plain-language intuition
- When ingesting papers, key formulas are extracted as separate formula pages with derivation context

---

## Improvements Over Original

All changes in this fork are **additive** — no original features were removed or broken.

### CS Template System

- Added `csTemplate` in [`src/lib/templates.ts`](src/lib/templates.ts) with full schema and purpose definitions
- Added 6 new page types to [`src/lib/wiki-page-types.ts`](src/lib/wiki-page-types.ts) (`algorithm`, `architecture`, `paper`, `tool`, `benchmark`, `formula`)
- Added corresponding type styles with unique icons and color chips in [`src/lib/wiki-type-style.ts`](src/lib/wiki-type-style.ts)
- Added CS-specific node type labels in [`src/i18n/zh.json`](src/i18n/zh.json) and [`src/i18n/en.json`](src/i18n/en.json) for the knowledge graph

### Branding

- Application renamed to **LLM-Wiki-NPU-IOPEN**
- Identifier: `com.llmwiki.npu.iopen`
- Subtitle: "AI-Powered Academic Writing Assistant for CS/AI Research"

### Included Reference

- Bundled [llm-wiki-agent](llm-wiki-agent-main/) — a standalone Python-based agent skill for the original LLM Wiki pattern, included for reference and experimentation

---

## What's Preserved from Original

Everything from [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) is intact:

- Two-step chain-of-thought ingest with SHA256 incremental cache
- 4-signal knowledge graph with Louvain community detection
- Graph insights (surprising connections, knowledge gaps)
- Deep Research with Tavily / SerpApi / SearXNG
- Vector semantic search via LanceDB (optional)
- Chrome Web Clipper extension
- Local HTTP API at `127.0.0.1:19828`
- AI Agent Skill integration (`npx skills add`)
- Multi-conversation chat with persistence
- KaTeX math rendering
- Async review system
- Cross-platform support (macOS, Windows, Linux)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Tauri v2 (Rust backend) |
| Frontend | React 19 + TypeScript + Vite |
| UI | shadcn/ui + Tailwind CSS v4 |
| Editor | Milkdown (ProseMirror-based WYSIWYG) |
| Graph | sigma.js + graphology + ForceAtlas2 |
| Search | Tokenized search + graph relevance + optional vector (LanceDB) |
| i18n | react-i18next (English + Chinese) |
| State | Zustand |
| LLM | Streaming fetch (OpenAI, Anthropic, Google, Ollama, Custom) |

---

## Installation

### Pre-built Binaries

Download from [Releases](https://github.com/nashsu/llm_wiki/releases):

- **macOS**: `.dmg` (Apple Silicon + Intel)
- **Windows**: `.msi`
- **Linux**: `.deb` / `.AppImage`

### Build from Source

```bash
# Prerequisites: Node.js 20+, Rust 1.70+
git clone https://github.com/<your-username>/llm_wiki.git
cd llm_wiki
npm install
npm run tauri dev      # Development
npm run tauri build    # Production build
```

### Chrome Extension

1. Open `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `extension/` directory

---

## Quick Start

1. Launch the app → Create a new project → **Select "Computer Science" template**
2. Go to **Settings** → Configure your LLM provider (API key + model)
3. Go to **Sources** → Import papers (PDF, DOCX, MD, etc.)
4. Watch the **Activity Panel** — LLM automatically builds wiki pages with CS-structured metadata
5. Use **Chat** to query your knowledge base
6. Browse the **Knowledge Graph** to discover connections between papers, algorithms, and concepts
7. Check **Review** for items needing your attention
8. Run **Lint** periodically to maintain wiki health

---

## Project Structure (CS Template)

```
my-cs-wiki/
├── purpose.md              # Research direction, key questions, target venues
├── schema.md               # Wiki structure rules (CS page types defined here)
├── raw/
│   └── sources/            # Uploaded papers and documents (immutable)
├── wiki/
│   ├── index.md            # Content catalog
│   ├── log.md              # Operation history
│   ├── overview.md         # Global summary (auto-updated)
│   ├── entities/           # People, organizations, products
│   ├── concepts/           # Theories, methods, techniques
│   ├── sources/            # Source summaries
│   ├── queries/            # Saved chat answers + research
│   ├── synthesis/          # Cross-source analysis
│   ├── comparisons/        # Side-by-side comparisons
│   ├── algorithms/         # CS-specific: algorithms and data structures
│   ├── architectures/      # CS-specific: system architectures and patterns
│   ├── papers/             # CS-specific: academic papers by topic
│   │   ├── transformer/
│   │   ├── diffusion/
│   │   └── ...
│   ├── tools/              # CS-specific: development tools and frameworks
│   ├── benchmarks/         # CS-specific: performance benchmarks
│   └── formulas/           # CS-specific: mathematical formulas
└── .llm-wiki/              # App config, chat history, review items
```

---

## Local HTTP API + AI Agent Skill

LLM Wiki ships a built-in local HTTP API at `http://127.0.0.1:19828` (token-protected). Enable it in **Settings → API Server**.

```bash
# Install the agent skill for Claude Code / Codex
npx skills add https://github.com/nashsu/llm_wiki_skill.git --skill llm_wiki_skill
```

---

## Credits

This project builds on the work of several people and projects:

**Original LLM Wiki application:**
- [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) — the cross-platform desktop application that this fork is based on. All core architecture, UI, ingest pipeline, knowledge graph, deep research, and Chrome extension features come from this project.

**Foundational methodology:**
- **Andrej Karpathy**'s [llm-wiki.md](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) — the design pattern of using LLMs to incrementally build and maintain a personal wiki. The original document is an abstract pattern; both the upstream project and this fork are concrete implementations.

**Included reference:**
- [llm-wiki-agent](https://github.com/SamurAIGPT/llm-wiki-agent) — a standalone Python-based agent skill for the LLM Wiki pattern, bundled in this repository for reference.

---

## License

This project is licensed under the **GNU General Public License v3.0** — see [LICENSE](LICENSE) for details.

The original [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) is also licensed under GPLv3.
