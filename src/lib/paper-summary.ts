/**
 * Paper summary generation module.
 * Generates comprehensive summaries and mind maps for academic papers.
 */

import { readFile, writeFile, createDirectory, fileExists, listDirectory } from "@/commands/fs"
import { streamChat } from "@/lib/llm-client"
import type { LlmConfig } from "@/stores/wiki-store"
import { useWikiStore } from "@/stores/wiki-store"
import { normalizePath } from "@/lib/path-utils"

// ── Types ─────────────────────────────────────────────────────────────────

export interface PaperSummary {
  paperSlug: string
  paperTitle: string
  generatedAt: number
  oneLiner: string
  mindmap: string  // Mermaid format
  detailedSummary: string
  academicFramework: AcademicFramework
  keyQuestions: string[]
}

export interface AcademicFramework {
  painPoints: string[]
  coreInnovation: string[]
  technicalDetails: string[]
  experimentalResults: string[]
  conclusion: string[]
}

export interface SummaryResult {
  summaryPath: string
  mindmapPath: string
  success: boolean
  error?: string
}

// ── Constants ─────────────────────────────────────────────────────────────

const SUMMARY_DIR = "wiki/summaries"
const MINDMAP_DIR = "wiki/mindmaps"

// ── Core API ──────────────────────────────────────────────────────────────

/**
 * Generate a comprehensive summary for a paper.
 */
export async function generatePaperSummary(
  projectPath: string,
  paperPath: string,
  llmConfig: LlmConfig,
  onProgress?: (status: string) => void,
): Promise<SummaryResult> {
  const pp = normalizePath(projectPath)

  // Read paper content
  const content = await readFile(paperPath)
  const paperSlug = paperPath.split("/").pop()?.replace(/\.md$/, "") ?? "unknown"

  // Extract title from frontmatter
  const titleMatch = content.match(/^---\n[\s\S]*?^title:\s*["']?(.+?)["']?\s*$/m)
  const paperTitle = titleMatch ? titleMatch[1].trim() : paperSlug.replace(/-/g, " ")

  // Create directories
  const summaryDir = `${pp}/${SUMMARY_DIR}`
  const mindmapDir = `${pp}/${MINDMAP_DIR}`
  await createDirectory(summaryDir)
  await createDirectory(mindmapDir)

  const summaryPath = `${SUMMARY_DIR}/${paperSlug}-summary.md`
  const mindmapPath = `${MINDMAP_DIR}/${paperSlug}-mindmap.md`

  try {
    onProgress?.("正在生成论文总结...")

    // Generate summary using LLM
    const summaryPrompt = buildSummaryPrompt(content, paperTitle)
    let summaryOutput = ""

    await streamChat(
      llmConfig,
      [
        { role: "system", content: summaryPrompt },
        { role: "user", content: `请为以下论文生成完整的结构化总结：\n\n${content}` },
      ],
      {
        onToken: (token) => { summaryOutput += token },
        onDone: () => {},
        onError: (err) => { throw err },
      },
      undefined,
      { temperature: 0.1, reasoning: { mode: "off" }, max_tokens: 8192 },
    )

    // Parse the output
    const summary = parseSummaryOutput(summaryOutput, paperSlug, paperTitle)

    // Generate mind map
    onProgress?.("正在生成思维导图...")
    const mindmapContent = generateMindmap(summary)

    // Write summary file
    const summaryContent = formatSummaryAsMarkdown(summary)
    await writeFile(`${pp}/${summaryPath}`, summaryContent)

    // Write mind map file
    const mindmapFileContent = `---
type: mindmap
title: "${paperTitle} - 思维导图"
paper: ${paperSlug}
created: ${new Date().toISOString().slice(0, 10)}
---

# ${paperTitle} - 思维导图

\`\`\`mermaid
${mindmapContent}
\`\`\`
`
    await writeFile(`${pp}/${mindmapPath}`, mindmapFileContent)

    // Refresh file tree
    const tree = await listDirectory(pp)
    useWikiStore.getState().setFileTree(tree)
    useWikiStore.getState().bumpDataVersion()

    return { summaryPath, mindmapPath, success: true }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error"
    return { summaryPath, mindmapPath, success: false, error: errorMessage }
  }
}

/**
 * Build the summary prompt for the LLM.
 */
function buildSummaryPrompt(_content: string, title: string): string {
  return `你是一个学术论文分析专家。请为论文《${title}》生成一个全面、结构化的总结。

## 输出要求

请严格按照以下格式输出：

### 一句话总览
[用一句话概括论文的核心贡献，不超过50字]

### 详细总结
[200-300字的详细总结，涵盖研究背景、方法、结果和意义]

### 学术框架提取

#### 痛点/背景
- [现有技术的问题1]
- [现有技术的问题2]
- [现有技术的问题3]

#### 核心创新
- [提出的新方法/新模型1]
- [提出的新方法/新模型2]
- [关键技术突破]

#### 技术细节
- [模型结构概述]
- [关键算法/公式（简化版）]
- [数据处理方法]

#### 实验结果
- [关键数据/指标]
- [对比SOTA的提升]
- [最有说服力的数字]

#### 结论/价值
- [解决了什么问题]
- [能用来做什么]
- [未来方向]

### 关键问题
1. [为什么需要这个方法？]
2. [和传统方法差在哪？]
3. [有什么局限性？]
4. [可以如何改进？]

## 写作要求
- 精简语言，兼顾专业度和可读性
- 去掉冗余公式、附录细节
- 学术术语通俗化（如「注意力稀释」→「注意力分散」）
- 用表格、对比数据展示性能提升
- 严格对应原文内容，不添加额外信息
- 不篡改核心结论`
}

/**
 * Parse the LLM output into structured summary.
 */
function parseSummaryOutput(output: string, paperSlug: string, paperTitle: string): PaperSummary {
  const now = Date.now()

  // Extract one-liner
  const oneLinerMatch = output.match(/### 一句话总览\s*\n(.+?)(?:\n|$)/)
  const oneLiner = oneLinerMatch ? oneLinerMatch[1].trim() : "论文总结"

  // Extract detailed summary
  const detailedMatch = output.match(/### 详细总结\s*\n([\s\S]*?)(?=\n### |$)/)
  const detailedSummary = detailedMatch ? detailedMatch[1].trim() : ""

  // Extract academic framework
  const painPoints = extractListItems(output, "痛点/背景")
  const coreInnovation = extractListItems(output, "核心创新")
  const technicalDetails = extractListItems(output, "技术细节")
  const experimentalResults = extractListItems(output, "实验结果")
  const conclusion = extractListItems(output, "结论/价值")

  // Extract key questions
  const questionsMatch = output.match(/### 关键问题\s*\n([\s\S]*?)(?=\n###|$)/)
  const keyQuestions: string[] = []
  if (questionsMatch) {
    const lines = questionsMatch[1].split("\n")
    for (const line of lines) {
      const qMatch = line.match(/^\d+\.\s*(.+)$/)
      if (qMatch) keyQuestions.push(qMatch[1].trim())
    }
  }

  return {
    paperSlug,
    paperTitle,
    generatedAt: now,
    oneLiner,
    mindmap: "",  // Will be generated separately
    detailedSummary,
    academicFramework: {
      painPoints,
      coreInnovation,
      technicalDetails,
      experimentalResults,
      conclusion,
    },
    keyQuestions,
  }
}

/**
 * Extract list items from a section.
 */
function extractListItems(text: string, sectionName: string): string[] {
  const items: string[] = []
  const sectionMatch = text.match(new RegExp(`#### ${sectionName}\\s*\\n([\\s\\S]*?)(?=\\n#### |$)`))
  if (sectionMatch) {
    const lines = sectionMatch[1].split("\n")
    for (const line of lines) {
      const itemMatch = line.match(/^[-*]\s*(.+)$/)
      if (itemMatch) items.push(itemMatch[1].trim())
    }
  }
  return items
}

/**
 * Generate Mermaid mind map from summary.
 */
function generateMindmap(summary: PaperSummary): string {
  const lines: string[] = []
  lines.push(`mindmap`)
  lines.push(`  root((${summary.paperTitle}))`)

  // One-liner
  lines.push(`    ${summary.oneLiner}`)

  // Academic framework
  lines.push(`    学术框架`)

  if (summary.academicFramework.painPoints.length > 0) {
    lines.push(`      痛点/背景`)
    for (const item of summary.academicFramework.painPoints.slice(0, 3)) {
      lines.push(`        ${truncate(item, 20)}`)
    }
  }

  if (summary.academicFramework.coreInnovation.length > 0) {
    lines.push(`      核心创新`)
    for (const item of summary.academicFramework.coreInnovation.slice(0, 3)) {
      lines.push(`        ${truncate(item, 20)}`)
    }
  }

  if (summary.academicFramework.technicalDetails.length > 0) {
    lines.push(`      技术细节`)
    for (const item of summary.academicFramework.technicalDetails.slice(0, 3)) {
      lines.push(`        ${truncate(item, 20)}`)
    }
  }

  if (summary.academicFramework.experimentalResults.length > 0) {
    lines.push(`      实验结果`)
    for (const item of summary.academicFramework.experimentalResults.slice(0, 3)) {
      lines.push(`        ${truncate(item, 20)}`)
    }
  }

  if (summary.academicFramework.conclusion.length > 0) {
    lines.push(`      结论/价值`)
    for (const item of summary.academicFramework.conclusion.slice(0, 3)) {
      lines.push(`        ${truncate(item, 20)}`)
    }
  }

  // Key questions
  if (summary.keyQuestions.length > 0) {
    lines.push(`    关键问题`)
    for (const q of summary.keyQuestions.slice(0, 4)) {
      lines.push(`      ${truncate(q, 20)}`)
    }
  }

  return lines.join("\n")
}

/**
 * Truncate text to specified length.
 */
function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text
  return text.slice(0, maxLen - 3) + "..."
}

/**
 * Format summary as markdown.
 */
function formatSummaryAsMarkdown(summary: PaperSummary): string {
  const lines: string[] = []

  lines.push(`---`)
  lines.push(`type: summary`)
  lines.push(`title: "${summary.paperTitle} - 总结"`)
  lines.push(`paper: ${summary.paperSlug}`)
  lines.push(`created: ${new Date(summary.generatedAt).toISOString().slice(0, 10)}`)
  lines.push(`---`)
  lines.push(``)
  lines.push(`# ${summary.paperTitle} - 总结`)
  lines.push(``)
  lines.push(`## 一句话总览`)
  lines.push(``)
  lines.push(summary.oneLiner)
  lines.push(``)
  lines.push(`## 详细总结`)
  lines.push(``)
  lines.push(summary.detailedSummary)
  lines.push(``)
  lines.push(`## 学术框架提取`)
  lines.push(``)

  lines.push(`### 痛点/背景`)
  lines.push(``)
  for (const item of summary.academicFramework.painPoints) {
    lines.push(`- ${item}`)
  }
  lines.push(``)

  lines.push(`### 核心创新`)
  lines.push(``)
  for (const item of summary.academicFramework.coreInnovation) {
    lines.push(`- ${item}`)
  }
  lines.push(``)

  lines.push(`### 技术细节`)
  lines.push(``)
  for (const item of summary.academicFramework.technicalDetails) {
    lines.push(`- ${item}`)
  }
  lines.push(``)

  lines.push(`### 实验结果`)
  lines.push(``)
  for (const item of summary.academicFramework.experimentalResults) {
    lines.push(`- ${item}`)
  }
  lines.push(``)

  lines.push(`### 结论/价值`)
  lines.push(``)
  for (const item of summary.academicFramework.conclusion) {
    lines.push(`- ${item}`)
  }
  lines.push(``)

  lines.push(`## 关键问题`)
  lines.push(``)
  for (let i = 0; i < summary.keyQuestions.length; i++) {
    lines.push(`${i + 1}. ${summary.keyQuestions[i]}`)
  }
  lines.push(``)

  return lines.join("\n")
}

/**
 * Check if a summary already exists for a paper.
 */
export async function hasSummary(projectPath: string, paperSlug: string): Promise<boolean> {
  const pp = normalizePath(projectPath)
  const summaryPath = `${pp}/${SUMMARY_DIR}/${paperSlug}-summary.md`
  return fileExists(summaryPath)
}

/**
 * Load an existing summary.
 */
export async function loadSummary(projectPath: string, paperSlug: string): Promise<string | null> {
  const pp = normalizePath(projectPath)
  const summaryPath = `${pp}/${SUMMARY_DIR}/${paperSlug}-summary.md`
  try {
    return await readFile(summaryPath)
  } catch {
    return null
  }
}

/**
 * Load an existing mind map.
 */
export async function loadMindmap(projectPath: string, paperSlug: string): Promise<string | null> {
  const pp = normalizePath(projectPath)
  const mindmapPath = `${pp}/${MINDMAP_DIR}/${paperSlug}-mindmap.md`
  try {
    return await readFile(mindmapPath)
  } catch {
    return null
  }
}
