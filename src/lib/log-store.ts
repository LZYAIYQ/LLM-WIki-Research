/**
 * Persistent log storage for ingest operations, LLM calls, and system events.
 * Logs are stored in <project>/.llm-wiki/logs.json.
 */

import { readFile, writeFile, createDirectory } from "@/commands/fs"
import { normalizePath } from "@/lib/path-utils"

// ── Types ─────────────────────────────────────────────────────────────────

export type LogCategory = "ingest" | "llm" | "system" | "error"
export type LogLevel = "info" | "warn" | "error"
export type IngestStatus = "success" | "failure" | "cancelled"
export type LlmCallType = "analysis" | "generation" | "review" | "chat" | "caption"

export interface LogEntry {
  id: string
  timestamp: number
  category: LogCategory
  level: LogLevel
  message: string
  details?: Record<string, unknown>
}

export interface IngestDetails {
  sourceFile: string
  startTime: number
  endTime: number
  duration: number
  status: IngestStatus
  pagesGenerated: string[]
  errorMessage?: string
}

export interface LlmDetails {
  callType: LlmCallType
  model: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  duration: number
  costEstimate?: number
}

export interface IngestStats {
  totalFiles: number
  successCount: number
  failureCount: number
  cancelledCount: number
  totalDuration: number
  avgDuration: number
  totalPages: number
}

export interface LlmStats {
  totalCalls: number
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalDuration: number
  avgTokensPerCall: number
  byModel: Record<string, { calls: number; tokens: number }>
  byCallType: Record<string, { calls: number; tokens: number }>
}

// ── Constants ─────────────────────────────────────────────────────────────

const MAX_LOG_ENTRIES = 1000
const LOG_DIR = ".llm-wiki"
const LOG_FILE = "logs.json"

// ── Module state ──────────────────────────────────────────────────────────

let cachedLogs: LogEntry[] | null = null
let cachedProjectPath: string | null = null

// ── Helpers ───────────────────────────────────────────────────────────────

function generateId(): string {
  return `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function logFilePath(projectPath: string): string {
  return `${normalizePath(projectPath)}/${LOG_DIR}/${LOG_FILE}`
}

// ── Core API ──────────────────────────────────────────────────────────────

/**
 * Load logs from disk. Returns cached if same project.
 */
export async function loadLogs(projectPath: string): Promise<LogEntry[]> {
  if (cachedLogs && cachedProjectPath === normalizePath(projectPath)) {
    return cachedLogs
  }

  try {
    const raw = await readFile(logFilePath(projectPath))
    cachedLogs = JSON.parse(raw) as LogEntry[]
    cachedProjectPath = normalizePath(projectPath)
    return cachedLogs
  } catch {
    cachedLogs = []
    cachedProjectPath = normalizePath(projectPath)
    return []
  }
}

/**
 * Save logs to disk.
 */
async function saveLogs(projectPath: string, logs: LogEntry[]): Promise<void> {
  const dir = `${normalizePath(projectPath)}/${LOG_DIR}`
  try {
    await createDirectory(dir)
  } catch {
    // directory may already exist
  }
  await writeFile(logFilePath(projectPath), JSON.stringify(logs, null, 2))
}

/**
 * Add a log entry. Automatically trims to MAX_LOG_ENTRIES.
 */
export async function addLog(
  projectPath: string,
  entry: Omit<LogEntry, "id" | "timestamp">,
): Promise<void> {
  const logs = await loadLogs(projectPath)
  const newEntry: LogEntry = {
    ...entry,
    id: generateId(),
    timestamp: Date.now(),
  }
  logs.unshift(newEntry) // newest first
  if (logs.length > MAX_LOG_ENTRIES) {
    logs.length = MAX_LOG_ENTRIES
  }
  cachedLogs = logs
  await saveLogs(projectPath, logs)
}

/**
 * Add an ingest log entry.
 */
export async function addIngestLog(
  projectPath: string,
  details: IngestDetails,
): Promise<void> {
  const statusEmoji = details.status === "success" ? "✅" : details.status === "failure" ? "❌" : "⏹️"
  const message = `${statusEmoji} ${details.sourceFile} → ${details.pagesGenerated.length} pages (${details.duration.toFixed(1)}s)`

  await addLog(projectPath, {
    category: "ingest",
    level: details.status === "failure" ? "error" : "info",
    message,
    details: details as unknown as Record<string, unknown>,
  })
}

/**
 * Add an LLM call log entry.
 */
export async function addLlmLog(
  projectPath: string,
  details: LlmDetails,
): Promise<void> {
  const tokenStr = details.totalTokens >= 1000
    ? `${(details.totalTokens / 1000).toFixed(1)}k`
    : details.totalTokens.toString()
  const message = `[${details.callType}] ${details.model} — ${tokenStr} tokens (${details.duration.toFixed(1)}s)`

  await addLog(projectPath, {
    category: "llm",
    level: "info",
    message,
    details: details as unknown as Record<string, unknown>,
  })
}

/**
 * Add a system event log entry.
 */
export async function addSystemLog(
  projectPath: string,
  message: string,
  details?: Record<string, unknown>,
): Promise<void> {
  await addLog(projectPath, {
    category: "system",
    level: "info",
    message,
    details,
  })
}

/**
 * Add an error log entry.
 */
export async function addErrorLog(
  projectPath: string,
  message: string,
  details?: Record<string, unknown>,
): Promise<void> {
  await addLog(projectPath, {
    category: "error",
    level: "error",
    message,
    details,
  })
}

/**
 * Get logs filtered by category.
 */
export async function getLogs(
  projectPath: string,
  category?: LogCategory,
): Promise<LogEntry[]> {
  const logs = await loadLogs(projectPath)
  if (!category) return logs
  return logs.filter((l) => l.category === category)
}

/**
 * Get ingest statistics.
 */
export async function getIngestStats(projectPath: string): Promise<IngestStats> {
  const logs = await loadLogs(projectPath)
  const ingestLogs = logs.filter((l) => l.category === "ingest") as LogEntry[]

  let totalFiles = 0
  let successCount = 0
  let failureCount = 0
  let cancelledCount = 0
  let totalDuration = 0
  let totalPages = 0

  for (const log of ingestLogs) {
    const d = log.details as unknown as IngestDetails
    if (!d) continue
    totalFiles++
    if (d.status === "success") successCount++
    else if (d.status === "failure") failureCount++
    else if (d.status === "cancelled") cancelledCount++
    totalDuration += d.duration ?? 0
    totalPages += d.pagesGenerated?.length ?? 0
  }

  return {
    totalFiles,
    successCount,
    failureCount,
    cancelledCount,
    totalDuration,
    avgDuration: totalFiles > 0 ? totalDuration / totalFiles : 0,
    totalPages,
  }
}

/**
 * Get LLM call statistics.
 */
export async function getLlmStats(projectPath: string): Promise<LlmStats> {
  const logs = await loadLogs(projectPath)
  const llmLogs = logs.filter((l) => l.category === "llm") as LogEntry[]

  let totalCalls = 0
  let totalInputTokens = 0
  let totalOutputTokens = 0
  let totalDuration = 0
  const byModel: Record<string, { calls: number; tokens: number }> = {}
  const byCallType: Record<string, { calls: number; tokens: number }> = {}

  for (const log of llmLogs) {
    const d = log.details as unknown as LlmDetails
    if (!d) continue
    totalCalls++
    totalInputTokens += d.inputTokens ?? 0
    totalOutputTokens += d.outputTokens ?? 0
    totalDuration += d.duration ?? 0

    if (d.model) {
      if (!byModel[d.model]) byModel[d.model] = { calls: 0, tokens: 0 }
      byModel[d.model].calls++
      byModel[d.model].tokens += d.totalTokens ?? 0
    }

    if (d.callType) {
      if (!byCallType[d.callType]) byCallType[d.callType] = { calls: 0, tokens: 0 }
      byCallType[d.callType].calls++
      byCallType[d.callType].tokens += d.totalTokens ?? 0
    }
  }

  return {
    totalCalls,
    totalInputTokens,
    totalOutputTokens,
    totalTokens: totalInputTokens + totalOutputTokens,
    totalDuration,
    avgTokensPerCall: totalCalls > 0 ? (totalInputTokens + totalOutputTokens) / totalCalls : 0,
    byModel,
    byCallType,
  }
}

/**
 * Clear all logs for a project.
 */
export async function clearLogs(projectPath: string): Promise<void> {
  cachedLogs = []
  await saveLogs(projectPath, [])
}

/**
 * Export logs as JSON string.
 */
export async function exportLogs(projectPath: string): Promise<string> {
  const logs = await loadLogs(projectPath)
  return JSON.stringify(logs, null, 2)
}

/**
 * Invalidate cache (call when project changes).
 */
export function invalidateLogCache(): void {
  cachedLogs = null
  cachedProjectPath = null
}
