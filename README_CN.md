# LLM-Wiki-NPU-IOPEN

<p align="center">
  <img src="CS.png" width="100%" alt="LLM-Wiki-NPU-IOPEN — 计算机科学模板">
</p>

<p align="center">
  <strong>AI 驱动的计算机/人工智能论文写作助手</strong><br>
  基于 <a href="https://github.com/nashsu/llm_wiki">nashsu/llm_wiki</a> 的定制分支，专为计算机科学研究打造。
</p>

<p align="center">
  <a href="#概述">概述</a> •
  <a href="#计算机科学模板">CS 模板</a> •
  <a href="#相比原版的改进">改进</a> •
  <a href="#安装">安装</a> •
  <a href="#致谢">致谢</a> •
  <a href="#许可证">许可证</a>
</p>

<p align="center">
  <a href="README.md">English</a> | 中文 | <a href="README_JA.md">日本語</a>
</p>

---

## 概述

本项目是 [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) 的 **fork**，一个跨平台桌面应用，能将文档自动转化为有组织、相互关联的知识库。原版项目实现了 [Andrej Karpathy 的 LLM Wiki 方法论](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) —— 一套构建持久化、自我维护的 Wiki 的模式，而非传统的 RAG 系统。

本 fork 专注于 **计算机科学和人工智能研究**，新增了一个专用的 **计算机科学模板**，包含针对学术论文阅读、算法分析、系统架构文档和研究工作流管理的页面类型。

> **说明：** 原版 LLM Wiki 的所有核心功能（两步摄入、知识图谱、深度研究、Chrome 扩展、向量搜索等）全部保留。本 fork 在此基础上增加了 CS 专属结构。

---

## 计算机科学模板

本 fork 的核心是 **计算机科学模板**，在创建新 Wiki 项目时可选。它在原版的页面类型系统基础上，新增了六个 CS 专属页面类型，每个类型都有丰富的学术元数据（YAML frontmatter）。

### 页面类型

| 类型 | 目录 | 图标 | 用途 |
|------|------|------|------|
| `algorithm` | `wiki/algorithms/` | Cpu | 算法、数据结构和计算技术 |
| `architecture` | `wiki/architectures/` | Layers | 系统架构、设计模式和基础设施 |
| `paper` | `wiki/papers/<topic>/` | ScrollText | 按研究主题组织的学术论文 |
| `tool` | `wiki/tools/` | Wrench | 开发工具、框架、库和平台 |
| `benchmark` | `wiki/benchmarks/` | BarChart3 | 性能基准、评估和排行榜 |
| `formula` | `wiki/formulas/` | Sigma | 关键数学公式及直觉和推导 |

这些类型在原版的基础类型（`entity`、`concept`、`source`、`query`、`comparison`、`synthesis`、`overview`）之上新增。

### CS 专属 Frontmatter

每个 CS 页面类型都携带结构化元数据，使 Wiki 机器可导航且具有学术意义：

**Paper 页面** —— 最详细的类型，专为系统性文献综述设计：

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

**Algorithm 页面** —— 追踪复杂度和范式：

```yaml
---
type: algorithm
complexity_time: "O(n log n)"
complexity_space: "O(n)"
paradigm: divide-and-conquer
---
```

**Formula 页面** —— 桥接符号和直觉：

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

**Architecture 页面** —— 记录权衡：

```yaml
---
type: architecture
scalability: horizontal
trade_offs: ["Consistency vs availability", "Latency vs throughput"]
---
```

**Benchmark 页面** —— 追踪 SOTA 演进：

```yaml
---
type: benchmark
dataset: "ImageNet"
metrics: ["Top-1 Accuracy", "Top-5 Accuracy"]
sota_score: "91.1% top-1"
---
```

**Tool 页面** —— 对比技术选型：

```yaml
---
type: tool
language: "Python"
license: "BSD-3"
repo_url: "https://github.com/pytorch/pytorch"
version: "2.x"
---
```

### 论文组织方式

论文按研究主题子目录组织在 `wiki/papers/` 下：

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

主题是代表论文主要研究领域的 kebab-case 关键词。不确定时使用 `general` 作为兜底。

### 命名规范

| 类型 | 格式 | 示例 |
|------|------|------|
| Algorithm | `algorithm-name.md` | `transformer-attention.md` |
| Architecture | `system-name.md` | `microservices.md` |
| Paper | `author-year-slug.md` | `vaswani-2017-attention-is-all-you-need.md` |
| Tool | `tool-name.md` | `pytorch.md` |
| Benchmark | `benchmark-name.md` | `imagenet-classification.md` |
| Formula | `descriptive-slug.md` | `attention-formula.md` |

### 交叉引用规则

CS 模板强制执行学术交叉引用规范：

- **Algorithm 页面** 通过 `related:` 链接相关概念（复杂度类、范式）
- **Architecture 页面** 引用其使用的工具和算法
- **Paper 页面** 链接其引入或评估的算法、架构和基准
- **Tool 页面** 引用其实现的架构和算法
- **Benchmark 页面** 链接定义它们的论文和被评估的工具
- **Formula 页面** 通过 `related:` 链接使用它们的算法和概念

### CS 特定约定

- Algorithm 页面在需要时应包含伪代码或实现草图
- Architecture 页面应描述组件交互和权衡，而不仅仅是结构
- Paper 页面应提取结构化元数据 —— 贡献不仅仅在于摘要
- 追踪 SOTA 演进：当基准的最高结果变化时，在 benchmark 页面记录
- Tool 页面应与替代方案对比，帮助未来的技术决策
- 标签使用 CS 子领域：`[ml, systems, pl, networks, security, databases, etc.]`
- Formula 页面应同时包含 LaTeX 公式和通俗直觉
- 摄入论文时，关键公式会被提取为独立的 formula 页面，附带推导上下文

---

## 相比原版的改进

本 fork 的所有改动都是 **增量的** —— 没有移除或破坏任何原版功能。

### CS 模板系统

- 在 [`src/lib/templates.ts`](src/lib/templates.ts) 中新增 `csTemplate`，包含完整的 schema 和 purpose 定义
- 在 [`src/lib/wiki-page-types.ts`](src/lib/wiki-page-types.ts) 中新增 6 个页面类型（`algorithm`、`architecture`、`paper`、`tool`、`benchmark`、`formula`）
- 在 [`src/lib/wiki-type-style.ts`](src/lib/wiki-type-style.ts) 中为每个类型添加了独特的图标和颜色标签
- 在 [`src/i18n/zh.json`](src/i18n/zh.json) 和 [`src/i18n/en.json`](src/i18n/en.json) 中为知识图谱添加了 CS 节点类型的国际化标签

### 品牌标识

- 应用重命名为 **LLM-Wiki-NPU-IOPEN**
- 标识符：`com.llmwiki.npu.iopen`
- 副标题："AI 驱动的计算机/人工智能论文写作助手"

### 附带参考

- 内置 [llm-wiki-agent](llm-wiki-agent-main/) —— 基于 Python 的独立 agent skill，用于原始 LLM Wiki 模式，作为参考和实验用途

---

## 从原版保留的功能

[nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) 的所有功能完整保留：

- 两步思维链摄入与 SHA256 增量缓存
- 四信号知识图谱与 Louvain 社区检测
- 图谱洞察（惊奇连接、知识空白）
- 深度研究（Tavily / SerpApi / SearXNG）
- 向量语义搜索（LanceDB，可选）
- Chrome 网页剪藏扩展
- 本地 HTTP API（`127.0.0.1:19828`）
- AI Agent Skill 集成（`npx skills add`）
- 多对话聊天与持久化
- KaTeX 数学公式渲染
- 异步审核系统
- 跨平台支持（macOS、Windows、Linux）

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 桌面 | Tauri v2（Rust 后端） |
| 前端 | React 19 + TypeScript + Vite |
| UI | shadcn/ui + Tailwind CSS v4 |
| 编辑器 | Milkdown（基于 ProseMirror 的所见即所得） |
| 图谱 | sigma.js + graphology + ForceAtlas2 |
| 搜索 | 分词搜索 + 图谱关联度 + 可选向量（LanceDB） |
| 国际化 | react-i18next（英文 + 中文） |
| 状态管理 | Zustand |
| LLM | 流式 fetch（OpenAI、Anthropic、Google、Ollama、自定义） |

---

## 安装

### 预编译二进制文件

从 [Releases](https://github.com/nashsu/llm_wiki/releases) 下载：

- **macOS**：`.dmg`（Apple Silicon + Intel）
- **Windows**：`.msi`
- **Linux**：`.deb` / `.AppImage`

### 从源码构建

```bash
# 前置条件：Node.js 20+, Rust 1.70+
git clone https://github.com/<your-username>/llm_wiki.git
cd llm_wiki
npm install
npm run tauri dev      # 开发模式
npm run tauri build    # 生产构建
```

### Chrome 扩展

1. 打开 `chrome://extensions`
2. 启用「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择 `extension/` 目录

---

## 快速开始

1. 启动应用 → 创建新项目 → **选择「计算机科学」模板**
2. 进入 **设置** → 配置 LLM 提供商（API 密钥 + 模型）
3. 进入 **资料源** → 导入论文（PDF、DOCX、MD 等）
4. 观察 **活动面板** —— LLM 自动构建带有 CS 结构化元数据的 Wiki 页面
5. 使用 **聊天** 查询你的知识库
6. 浏览 **知识图谱** 发现论文、算法和概念之间的关联
7. 查看 **审核** 处理需要你关注的项目
8. 定期运行 **Lint** 维护 Wiki 健康度

---

## 项目结构（CS 模板）

```
my-cs-wiki/
├── purpose.md              # 研究方向、关键问题、目标会议
├── schema.md               # Wiki 结构规则（CS 页面类型在此定义）
├── raw/
│   └── sources/            # 上传的论文和文档（不可变）
├── wiki/
│   ├── index.md            # 内容目录
│   ├── log.md              # 操作历史
│   ├── overview.md         # 全局概要（自动更新）
│   ├── entities/           # 人物、组织、产品
│   ├── concepts/           # 理论、方法、技术
│   ├── sources/            # 资料摘要
│   ├── queries/            # 保存的聊天回答 + 研究
│   ├── synthesis/          # 跨资料分析
│   ├── comparisons/        # 并列对比
│   ├── algorithms/         # CS 专属：算法和数据结构
│   ├── architectures/      # CS 专属：系统架构和设计模式
│   ├── papers/             # CS 专属：按主题组织的学术论文
│   │   ├── transformer/
│   │   ├── diffusion/
│   │   └── ...
│   ├── tools/              # CS 专属：开发工具和框架
│   ├── benchmarks/         # CS 专属：性能基准
│   └── formulas/           # CS 专属：数学公式
└── .llm-wiki/              # 应用配置、聊天历史、审核项
```

---

## 本地 HTTP API + AI Agent Skill

LLM Wiki 内置本地 HTTP API（`http://127.0.0.1:19828`，Token 鉴权）。在 **设置 → API 服务** 中开启。

```bash
# 为 Claude Code / Codex 安装 agent skill
npx skills add https://github.com/nashsu/llm_wiki_skill.git --skill llm_wiki_skill
```

---

## 致谢

本项目基于以下个人和项目的工作：

**原版 LLM Wiki 应用：**
- [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) —— 本 fork 所基于的跨平台桌面应用。所有核心架构、UI、摄入管线、知识图谱、深度研究和 Chrome 扩展功能均来自该项目。

**基础方法论：**
- **Andrej Karpathy** 的 [llm-wiki.md](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) —— 使用 LLM 增量构建和维护个人 Wiki 的设计模式。原始文档是抽象的设计范式；上游项目和本 fork 都是具体实现。

**附带参考：**
- [llm-wiki-agent](https://github.com/SamurAIGPT/llm-wiki-agent) —— 基于 Python 的独立 agent skill，用于 LLM Wiki 模式，内置在本仓库中作为参考。

---

## 许可证

本项目基于 **GNU 通用公共许可证 v3.0** 授权 —— 详见 [LICENSE](LICENSE)。

原版 [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) 同样采用 GPLv3 许可证。
