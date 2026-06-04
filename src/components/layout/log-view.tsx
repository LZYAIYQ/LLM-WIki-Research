import { useState, useEffect, useCallback } from "react"
import {
  BarChart3,
  FileText,
  Cpu,
  Settings,
  Layers,
  Trash2,
  Download,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useWikiStore } from "@/stores/wiki-store"
import { normalizePath } from "@/lib/path-utils"
import {
  getLogs,
  getIngestStats,
  getLlmStats,
  clearLogs,
  exportLogs,
  type LogEntry,
  type IngestStats,
  type LlmStats,
  type IngestDetails,
  type LlmDetails,
} from "@/lib/log-store"

type TabId = "all" | "ingest" | "llm" | "system"

const TABS: { id: TabId; label: string; icon: typeof FileText }[] = [
  { id: "all", label: "All", icon: Layers },
  { id: "ingest", label: "Ingest", icon: FileText },
  { id: "llm", label: "LLM", icon: Cpu },
  { id: "system", label: "System", icon: Settings },
]

export function LogView() {
  const project = useWikiStore((s) => s.project)
  const [activeTab, setActiveTab] = useState<TabId>("all")
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [ingestStats, setIngestStats] = useState<IngestStats | null>(null)
  const [llmStats, setLlmStats] = useState<LlmStats | null>(null)
  const [loading, setLoading] = useState(false)

  const loadAll = useCallback(async () => {
    if (!project) return
    setLoading(true)
    try {
      const pp = normalizePath(project.path)
      const [allLogs, iStats, lStats] = await Promise.all([
        getLogs(pp),
        getIngestStats(pp),
        getLlmStats(pp),
      ])
      setLogs(allLogs)
      setIngestStats(iStats)
      setLlmStats(lStats)
    } catch (err) {
      console.error("Failed to load logs:", err)
    } finally {
      setLoading(false)
    }
  }, [project])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const filteredLogs = activeTab === "all"
    ? logs
    : logs.filter((l) => l.category === activeTab)

  const handleClear = async () => {
    if (!project) return
    await clearLogs(normalizePath(project.path))
    await loadAll()
  }

  const handleExport = async () => {
    if (!project) return
    const json = await exportLogs(normalizePath(project.path))
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `llm-wiki-logs-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!project) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
        No project open
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Logs</h2>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={loadAll} disabled={loading} className="h-7 w-7 p-0">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExport} className="h-7 w-7 p-0" title="Export logs">
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleClear} className="h-7 w-7 p-0 text-destructive" title="Clear logs">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Stats */}
      {ingestStats && llmStats && (
        <div className="border-b px-4 py-3">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <StatCard
              icon={FileText}
              label="Files"
              value={`${ingestStats.successCount}/${ingestStats.totalFiles}`}
              sub={`${ingestStats.failureCount} failed`}
            />
            <StatCard
              icon={Clock}
              label="Avg Time"
              value={`${ingestStats.avgDuration.toFixed(1)}s`}
              sub={`${ingestStats.totalPages} pages`}
            />
            <StatCard
              icon={Zap}
              label="Total Tokens"
              value={formatTokens(llmStats.totalTokens)}
              sub={`${llmStats.totalCalls} calls`}
            />
            <StatCard
              icon={Cpu}
              label="Avg Tokens"
              value={formatTokens(llmStats.avgTokensPerCall)}
              sub="per call"
            />
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? "border-b-2 border-primary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
              {tab.id !== "all" && (
                <span className="rounded bg-muted px-1 py-0.5 text-[10px]">
                  {logs.filter((l) => l.category === tab.id).length}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Log list */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground/30" />
              <p>No logs yet</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredLogs.map((log) => (
                <LogRow key={log.id} log={log} />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof FileText
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className="h-3 w-3" />
        <span className="text-[10px] uppercase tracking-wide">{label}</span>
      </div>
      <div className="mt-0.5 text-sm font-semibold text-foreground">{value}</div>
      <div className="text-[10px] text-muted-foreground">{sub}</div>
    </div>
  )
}

function LogRow({ log }: { log: LogEntry }) {
  const [expanded, setExpanded] = useState(false)
  const time = new Date(log.timestamp).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })

  const categoryColors: Record<string, string> = {
    ingest: "text-blue-500",
    llm: "text-purple-500",
    system: "text-slate-500",
    error: "text-red-500",
  }

  const levelIcons: Record<string, typeof CheckCircle2> = {
    info: CheckCircle2,
    warn: Clock,
    error: XCircle,
  }

  const LevelIcon = levelIcons[log.level] ?? CheckCircle2
  const levelColors: Record<string, string> = {
    info: "text-muted-foreground",
    warn: "text-amber-500",
    error: "text-red-500",
  }

  return (
    <div
      className="rounded-md border border-border/30 bg-background/50 hover:bg-muted/30 cursor-pointer"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-center gap-2 px-3 py-2 text-xs">
        <span className="shrink-0 font-mono text-muted-foreground/70 w-16">{time}</span>
        <LevelIcon className={`h-3.5 w-3.5 shrink-0 ${levelColors[log.level]}`} />
        <span className={`shrink-0 font-medium uppercase tracking-wide ${categoryColors[log.category]}`}>
          {log.category}
        </span>
        <span className="flex-1 truncate text-foreground/80">{log.message}</span>
      </div>
      {expanded && log.details && (
        <div className="border-t border-border/20 px-3 py-2 text-xs">
          <LogDetails log={log} />
        </div>
      )}
    </div>
  )
}

function LogDetails({ log }: { log: LogEntry }) {
  if (log.category === "ingest") {
    const d = log.details as unknown as IngestDetails
    return (
      <div className="space-y-1 text-muted-foreground">
        <div><span className="font-medium">Source:</span> {d.sourceFile}</div>
        <div><span className="font-medium">Duration:</span> {d.duration?.toFixed(1)}s</div>
        <div><span className="font-medium">Status:</span> {d.status}</div>
        <div><span className="font-medium">Pages:</span> {d.pagesGenerated?.length ?? 0}</div>
        {d.pagesGenerated && d.pagesGenerated.length > 0 && (
          <div className="mt-1">
            <div className="font-medium mb-0.5">Generated:</div>
            <ul className="list-disc list-inside">
              {d.pagesGenerated.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
        )}
        {d.errorMessage && (
          <div className="text-red-400"><span className="font-medium">Error:</span> {d.errorMessage}</div>
        )}
      </div>
    )
  }

  if (log.category === "llm") {
    const d = log.details as unknown as LlmDetails
    return (
      <div className="space-y-1 text-muted-foreground">
        <div><span className="font-medium">Type:</span> {d.callType}</div>
        <div><span className="font-medium">Model:</span> {d.model}</div>
        <div><span className="font-medium">Input tokens:</span> {d.inputTokens?.toLocaleString()}</div>
        <div><span className="font-medium">Output tokens:</span> {d.outputTokens?.toLocaleString()}</div>
        <div><span className="font-medium">Total tokens:</span> {d.totalTokens?.toLocaleString()}</div>
        <div><span className="font-medium">Duration:</span> {d.duration?.toFixed(1)}s</div>
        {d.costEstimate && (
          <div><span className="font-medium">Cost:</span> ${d.costEstimate.toFixed(4)}</div>
        )}
      </div>
    )
  }

  // system / error
  return (
    <div className="text-muted-foreground">
      <pre className="whitespace-pre-wrap text-[11px]">
        {JSON.stringify(log.details, null, 2)}
      </pre>
    </div>
  )
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return n.toString()
}
