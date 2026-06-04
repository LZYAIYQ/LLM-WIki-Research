/**
 * Paper organization and reorganization utilities.
 * Manages topic-based classification of papers in wiki/papers/ directory.
 */

import { readFile, writeFile, createDirectory, deleteFile, fileExists, listDirectory } from "@/commands/fs"
import { normalizePath } from "@/lib/path-utils"
import { useWikiStore } from "@/stores/wiki-store"
import type { FileNode } from "@/types/wiki"

// ── Types ─────────────────────────────────────────────────────────────────

export interface TopicInfo {
  label: string
  description: string
  papers: string[]
}

export interface TopicsIndex {
  version: number
  topics: Record<string, TopicInfo>
  paperTopics: Record<string, string[]>
}

export interface OrganizeResult {
  moved: number
  errors: string[]
  updatedTopics: string[]
}

export interface ReorganizeSuggestion {
  paperSlug: string
  currentTopic: string
  suggestedTopic: string
  reason: string
}

// ── Constants ─────────────────────────────────────────────────────────────

const TOPICS_FILE = "_topics.json"
const PAPERS_DIR = "wiki/papers"

// Known topic keywords for automatic classification
const TOPIC_KEYWORDS: Record<string, string[]> = {
  "deepfake": ["deepfake", "face-swap", "face-manipulation", "face-forensic"],
  "transformer": ["transformer", "attention-is-all", "self-attention", "multi-head"],
  "mllm": ["multimodal-llm", "mllm", "large-language-model", "vision-language-model"],
  "vision-language": ["vision-language", "clip", "blip", "visual-question", "image-caption"],
  "gan": ["gan", "generative-adversarial", "stylegan", "progan"],
  "diffusion": ["diffusion", "stable-diffusion", "ddpm", "ddim", "denoising"],
  "nerf": ["nerf", "neural-radiance", "volume-rendering"],
  "reinforcement-learning": ["reinforcement", "policy-gradient", "q-learning", "actor-critic"],
  "graph-neural-network": ["graph-neural", "gcn", "gat", "message-passing"],
  "optimization": ["optimization", "adam", "sgd", "learning-rate", "gradient-descent"],
  "object-detection": ["object-detection", "yolo", "faster-rcnn", "anchor-free"],
  "segmentation": ["segmentation", "mask-rcnn", "unet", "semantic-segmentation"],
  "3d-vision": ["3d-reconstruction", "point-cloud", "mesh", "3d-generation"],
  "nlp": ["language-model", "bert", "gpt", "text-classification", "sentiment"],
  "medical-imaging": ["medical", "ct-scan", "mri", "x-ray", "diagnosis"],
}

// ── Helpers ───────────────────────────────────────────────────────────────

function topicsFilePath(projectPath: string): string {
  return `${normalizePath(projectPath)}/${PAPERS_DIR}/${TOPICS_FILE}`
}

function flattenMdFiles(nodes: readonly FileNode[]): FileNode[] {
  const files: FileNode[] = []
  for (const node of nodes) {
    if (node.is_dir && node.children) {
      files.push(...flattenMdFiles(node.children))
    } else if (!node.is_dir && node.name.endsWith(".md")) {
      files.push(node)
    }
  }
  return files
}

function extractTitle(content: string): string {
  const fmMatch = content.match(/^---\n[\s\S]*?^title:\s*["']?(.+?)["']?\s*$/m)
  if (fmMatch) return fmMatch[1].trim()
  const headingMatch = content.match(/^#\s+(.+)$/m)
  if (headingMatch) return headingMatch[1].trim()
  return ""
}

function extractTags(content: string): string[] {
  const fmMatch = content.match(/^---\n[\s\S]*?^tags:\s*\[([^\]]*)\]/m)
  if (fmMatch) {
    return fmMatch[1].split(",").map((t) => t.trim().replace(/["']/g, "")).filter(Boolean)
  }
  return []
}

/**
 * Infer topic from paper title using keyword matching.
 */
export function inferTopicFromTitle(title: string): string {
  const lower = title.toLowerCase()

  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return topic
      }
    }
  }

  return "general"
}

/**
 * Update tags in frontmatter, adding newTag if not present.
 */
function updateTagsInFrontmatter(content: string, newTag: string): string {
  const tags = extractTags(content)
  if (!tags.includes(newTag)) {
    tags.push(newTag)
  }

  const tagsStr = `[${tags.join(", ")}]`

  // Replace existing tags line
  if (content.match(/^tags:\s*\[/m)) {
    return content.replace(/^tags:\s*\[[^\]]*\]/m, `tags: ${tagsStr}`)
  }

  // Add tags after type line if no tags exist
  return content.replace(/^(type:\s*.+)$/m, `$1\ntags: ${tagsStr}`)
}

// ── Core API ──────────────────────────────────────────────────────────────

/**
 * Load the topics index from disk.
 */
export async function loadTopicsIndex(projectPath: string): Promise<TopicsIndex> {
  try {
    const raw = await readFile(topicsFilePath(projectPath))
    return JSON.parse(raw) as TopicsIndex
  } catch {
    return { version: 1, topics: {}, paperTopics: {} }
  }
}

/**
 * Save the topics index to disk.
 */
export async function saveTopicsIndex(projectPath: string, index: TopicsIndex): Promise<void> {
  const pp = normalizePath(projectPath)
  const dir = `${pp}/${PAPERS_DIR}`
  try {
    await createDirectory(dir)
  } catch {
    // directory may already exist
  }
  await writeFile(topicsFilePath(projectPath), JSON.stringify(index, null, 2))
}

/**
 * Add a paper to the topics index.
 */
export async function addPaperToIndex(
  projectPath: string,
  paperSlug: string,
  topic: string,
): Promise<void> {
  const index = await loadTopicsIndex(projectPath)

  // Ensure topic exists
  if (!index.topics[topic]) {
    index.topics[topic] = {
      label: topic.charAt(0).toUpperCase() + topic.slice(1).replace(/-/g, " "),
      description: "",
      papers: [],
    }
  }

  // Add paper to topic
  if (!index.topics[topic].papers.includes(paperSlug)) {
    index.topics[topic].papers.push(paperSlug)
  }

  // Add topic to paper
  if (!index.paperTopics[paperSlug]) {
    index.paperTopics[paperSlug] = []
  }
  if (!index.paperTopics[paperSlug].includes(topic)) {
    index.paperTopics[paperSlug].push(topic)
  }

  await saveTopicsIndex(projectPath, index)
}

/**
 * Remove a paper from the topics index.
 */
export async function removePaperFromIndex(
  projectPath: string,
  paperSlug: string,
): Promise<void> {
  const index = await loadTopicsIndex(projectPath)

  // Remove from all topics
  const topics = index.paperTopics[paperSlug] ?? []
  for (const topic of topics) {
    if (index.topics[topic]) {
      index.topics[topic].papers = index.topics[topic].papers.filter((p) => p !== paperSlug)
      // Remove empty topics
      if (index.topics[topic].papers.length === 0) {
        delete index.topics[topic]
      }
    }
  }

  // Remove from paperTopics
  delete index.paperTopics[paperSlug]

  await saveTopicsIndex(projectPath, index)
}

/**
 * Find the current path of a paper by slug.
 */
async function findPaperPath(projectPath: string, paperSlug: string): Promise<string | null> {
  const pp = normalizePath(projectPath)
  const papersDir = `${pp}/${PAPERS_DIR}`

  try {
    const tree = await listDirectory(papersDir)
    const files = flattenMdFiles(tree)
    for (const file of files) {
      if (file.name === `${paperSlug}.md`) {
        return file.path
      }
    }
  } catch {
    // papers directory doesn't exist
  }

  return null
}

/**
 * Move a paper to a new topic folder.
 */
export async function movePaperToTopic(
  projectPath: string,
  paperSlug: string,
  newTopic: string,
): Promise<void> {
  const pp = normalizePath(projectPath)

  // 1. Find current file
  const currentPath = await findPaperPath(pp, paperSlug)
  if (!currentPath) {
    throw new Error(`Paper not found: ${paperSlug}`)
  }

  // 2. Determine target path
  const targetDir = `${pp}/${PAPERS_DIR}/${newTopic}`
  const targetPath = `${targetDir}/${paperSlug}.md`

  // 3. Check if already in target topic
  if (currentPath === targetPath) {
    return // Already there
  }

  // 4. Check if target exists
  if (await fileExists(targetPath)) {
    throw new Error(`Target already exists: ${targetPath}`)
  }

  // 5. Create target directory
  await createDirectory(targetDir)

  // 6. Read and update content
  const content = await readFile(currentPath)
  const updatedContent = updateTagsInFrontmatter(content, newTopic)

  // 7. Write to new location
  await writeFile(targetPath, updatedContent)

  // 8. Delete old file
  await deleteFile(currentPath)

  // 9. Update topics index
  await removePaperFromIndex(pp, paperSlug)
  await addPaperToIndex(pp, paperSlug, newTopic)

  // 10. Refresh system state
  const tree = await listDirectory(pp)
  useWikiStore.getState().setFileTree(tree)
  useWikiStore.getState().bumpDataVersion()
}

/**
 * Merge two topics into one.
 */
export async function mergeTopics(
  projectPath: string,
  sourceTopic: string,
  targetTopic: string,
): Promise<OrganizeResult> {
  const pp = normalizePath(projectPath)
  const index = await loadTopicsIndex(pp)
  const result: OrganizeResult = { moved: 0, errors: [], updatedTopics: [targetTopic] }

  const sourcePapers = index.topics[sourceTopic]?.papers ?? []

  for (const paperSlug of sourcePapers) {
    try {
      await movePaperToTopic(pp, paperSlug, targetTopic)
      result.moved++
    } catch (err) {
      result.errors.push(`Failed to move ${paperSlug}: ${err}`)
    }
  }

  return result
}

/**
 * Rename a topic.
 */
export async function renameTopic(
  projectPath: string,
  oldName: string,
  newName: string,
): Promise<OrganizeResult> {
  const pp = normalizePath(projectPath)
  const result: OrganizeResult = { moved: 0, errors: [], updatedTopics: [newName] }

  // Move directory
  const oldDir = `${pp}/${PAPERS_DIR}/${oldName}`
  const newDir = `${pp}/${PAPERS_DIR}/${newName}`

  if (await fileExists(newDir)) {
    throw new Error(`Target topic already exists: ${newName}`)
  }

  // Move all papers
  try {
    const tree = await listDirectory(oldDir)
    const files = flattenMdFiles(tree)

    await createDirectory(newDir)

    for (const file of files) {
      const content = await readFile(file.path)
      const updatedContent = updateTagsInFrontmatter(content, newName)
      const newPath = `${newDir}/${file.name}`
      await writeFile(newPath, updatedContent)
      await deleteFile(file.path)
      result.moved++
    }

    // Delete old directory if empty
    try {
      await deleteFile(oldDir)
    } catch {
      // Directory might not be empty (has non-md files)
    }
  } catch (err) {
    result.errors.push(`Failed to rename topic: ${err}`)
  }

  // Update index
  const index = await loadTopicsIndex(pp)
  if (index.topics[oldName]) {
    index.topics[newName] = {
      ...index.topics[oldName],
      label: newName.charAt(0).toUpperCase() + newName.slice(1).replace(/-/g, " "),
    }
    delete index.topics[oldName]

    // Update paperTopics
    for (const paperSlug of index.topics[newName].papers) {
      if (index.paperTopics[paperSlug]) {
        index.paperTopics[paperSlug] = index.paperTopics[paperSlug].map(
          (t) => (t === oldName ? newName : t)
        )
      }
    }

    await saveTopicsIndex(pp, index)
  }

  // Refresh system state
  const tree = await listDirectory(pp)
  useWikiStore.getState().setFileTree(tree)
  useWikiStore.getState().bumpDataVersion()

  return result
}

/**
 * Generate reorganization suggestions based on paper titles.
 */
export async function generateReorganizeSuggestions(
  projectPath: string,
): Promise<ReorganizeSuggestion[]> {
  const pp = normalizePath(projectPath)
  const index = await loadTopicsIndex(pp)
  const suggestions: ReorganizeSuggestion[] = []

  for (const [paperSlug, currentTopics] of Object.entries(index.paperTopics)) {
    const currentTopic = currentTopics[0] ?? "general"

    // Read paper title
    const paperPath = await findPaperPath(pp, paperSlug)
    if (!paperPath) continue

    try {
      const content = await readFile(paperPath)
      const title = extractTitle(content)
      if (!title) continue

      const suggestedTopic = inferTopicFromTitle(title)

      if (suggestedTopic !== currentTopic && suggestedTopic !== "general") {
        suggestions.push({
          paperSlug,
          currentTopic,
          suggestedTopic,
          reason: `Title "${title}" suggests topic "${suggestedTopic}"`,
        })
      }
    } catch {
      // Skip unreadable files
    }
  }

  return suggestions
}

/**
 * Apply reorganization suggestions.
 */
export async function applyReorganizeSuggestions(
  projectPath: string,
  suggestions: ReorganizeSuggestion[],
): Promise<OrganizeResult> {
  const result: OrganizeResult = { moved: 0, errors: [], updatedTopics: [] }

  for (const suggestion of suggestions) {
    try {
      await movePaperToTopic(projectPath, suggestion.paperSlug, suggestion.suggestedTopic)
      result.moved++
      if (!result.updatedTopics.includes(suggestion.suggestedTopic)) {
        result.updatedTopics.push(suggestion.suggestedTopic)
      }
    } catch (err) {
      result.errors.push(`Failed to move ${suggestion.paperSlug}: ${err}`)
    }
  }

  return result
}
