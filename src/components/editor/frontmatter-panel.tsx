import { useState } from "react"
import {
  FileText as FileTextIcon,
  FileSpreadsheet,
  FileJson,
  FileCode,
  FileImage,
  Film,
  Music,
  File as FileIcon,
  ArrowUpRight,
  AlertTriangle,
  Layers,
  Calendar,
  Tag as TagIcon,
  BookOpen,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Users,
  Clock,
  Loader2,
} from "lucide-react"
import type { FrontmatterValue } from "@/lib/frontmatter"
import { getWikiTypeStyle } from "@/lib/wiki-type-style"
import {
  resolveRelatedSlug,
  resolveSourceName,
  unwrapWikilink,
} from "@/lib/wiki-page-resolver"
import { useWikiStore } from "@/stores/wiki-store"
import { normalizePath } from "@/lib/path-utils"

interface FrontmatterPanelProps {
  data: Record<string, FrontmatterValue>
}

const TOP_LEVEL_KEYS = new Set([
  "title",
  "type",
  "tags",
  "created",
  "description",
  "sources",
  "related",
  "origin",
  // CS paper fields
  "abstract",
  "key_contributions",
  "problem",
  "methodology",
  "results",
  "limitations",
  "future_work",
  "code_url",
  "reading_status",
  "authors",
  "year",
  "venue",
  "arxiv_id",
  "citation_count",
  "cited_by",
  "citation_type",
  "pages",
  "doi",
  "bibtex_key",
  "citation_format",
  // CS algorithm fields
  "complexity_time",
  "complexity_space",
  "paradigm",
  // CS formula fields
  "formula_latex",
  "intuition",
  "derivation",
  "applications",
  "difficulty",
  // CS architecture fields
  "scalability",
  "trade_offs",
  // CS tool fields
  "language",
  "license",
  "repo_url",
  "version",
  // CS benchmark fields
  "dataset",
  "metrics",
  "sota_score",
])

const READING_STATUS_STYLES: Record<string, { label: string; className: string }> = {
  "to-read": { label: "To Read", className: "bg-slate-500/15 text-slate-700 dark:text-slate-300" },
  "reading": { label: "Reading", className: "bg-blue-500/15 text-blue-700 dark:text-blue-300" },
  "completed": { label: "Completed", className: "bg-green-500/15 text-green-700 dark:text-green-300" },
  "skimmed": { label: "Skimmed", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
}

export function FrontmatterPanel({ data }: FrontmatterPanelProps) {
  const project = useWikiStore((s) => s.project)
  const fileTree = useWikiStore((s) => s.fileTree)
  const setSelectedFile = useWikiStore((s) => s.setSelectedFile)

  const title = stringValue(data.title)
  const type = stringValue(data.type)
  const created = stringValue(data.created)
  const description = stringValue(data.description)
  const origin = stringValue(data.origin)
  const tags = arrayValue(data.tags)
  const sources = arrayValue(data.sources)
  const related = arrayValue(data.related)

  // CS paper fields
  const abstract = stringValue(data.abstract)
  const keyContributions = arrayValue(data.key_contributions)
  const problem = stringValue(data.problem)
  const methodology = stringValue(data.methodology)
  const results = stringValue(data.results)
  const limitations = arrayValue(data.limitations)
  const futureWork = stringValue(data.future_work)
  const codeUrl = stringValue(data.code_url)
  const readingStatus = stringValue(data.reading_status)
  const authors = arrayValue(data.authors)
  const year = stringValue(data.year)
  const venue = stringValue(data.venue)
  const arxivId = stringValue(data.arxiv_id)
  const citationCount = stringValue(data.citation_count)
  const pages = stringValue(data.pages)
  const doi = stringValue(data.doi)
  const bibtexKey = stringValue(data.bibtex_key)
  const citationFormat = stringValue(data.citation_format)

  // CS algorithm fields
  const complexityTime = stringValue(data.complexity_time)
  const complexitySpace = stringValue(data.complexity_space)
  const paradigm = stringValue(data.paradigm)

  // CS formula fields
  const formulaLatex = stringValue(data.formula_latex)
  const intuition = stringValue(data.intuition)
  const difficulty = stringValue(data.difficulty)

  const extras = Object.entries(data).filter(([k, v]) => {
    if (TOP_LEVEL_KEYS.has(k)) return false
    if (Array.isArray(v) && v.length === 0) return false
    if (v === "") return false
    return true
  })

  const projectPath = project ? normalizePath(project.path) : null
  const wikiRoot = projectPath ? `${projectPath}/wiki` : null
  const sourcesRoot = projectPath ? `${projectPath}/raw/sources` : null

  const typeStyle = getWikiTypeStyle(type)
  const TypeIcon = typeStyle.icon

  const isPaper = type === "paper"
  const isAlgorithm = type === "algorithm"
  const isFormula = type === "formula"

  const hasIdentity = title || type || tags.length > 0 || created
  const hasRelations = sources.length > 0 || related.length > 0
  const hasCSContent = isPaper || isAlgorithm || isFormula
  const hasContent =
    hasIdentity || description || origin || hasRelations || extras.length > 0 || hasCSContent
  if (!hasContent) return null

  function handleNavigate(path: string | null) {
    if (!path) return
    setSelectedFile(path)
  }

  return (
    <div className="not-prose mb-5 overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-muted/40 to-muted/10 shadow-sm">
      {/* Identity strip */}
      <div className="flex items-start gap-3 px-4 pt-4">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${typeStyle.chipClass}`}
          title={typeStyle.label}
        >
          <TypeIcon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          {title && (
            <div className="truncate text-base font-semibold leading-tight text-foreground">
              {title}
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            {type && (
              <span
                className={`rounded px-1.5 py-0.5 font-medium uppercase tracking-wide ${typeStyle.chipClass}`}
              >
                {typeStyle.label}
              </span>
            )}
            {readingStatus && READING_STATUS_STYLES[readingStatus] && (
              <span className={`rounded px-1.5 py-0.5 font-medium ${READING_STATUS_STYLES[readingStatus].className}`}>
                {READING_STATUS_STYLES[readingStatus].label}
              </span>
            )}
            {created && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {created}
              </span>
            )}
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-muted-foreground"
              >
                <TagIcon className="h-3 w-3" />
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Paper metadata: authors, year, venue */}
      {isPaper && (authors.length > 0 || year || venue) && (
        <div className="px-4 pt-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {authors.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" />
                {authors.join(", ")}
              </span>
            )}
            {year && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {year}
              </span>
            )}
            {venue && (
              <span className="rounded bg-muted px-1.5 py-0.5 font-medium">
                {venue}
              </span>
            )}
            {arxivId && (
              <span className="font-mono text-muted-foreground/70">
                arXiv:{arxivId}
              </span>
            )}
            {citationCount && Number(citationCount) > 0 && (
              <span className="text-muted-foreground/70">
                Cited {citationCount}x
              </span>
            )}
          </div>
        </div>
      )}

      {/* Paper abstract */}
      {isPaper && abstract && (
        <CollapsibleSection title="Abstract" icon={BookOpen}>
          <p className="text-xs leading-relaxed text-foreground/80">{abstract}</p>
        </CollapsibleSection>
      )}

      {/* Paper key contributions */}
      {isPaper && keyContributions.length > 0 && (
        <div className="px-4 pt-3">
          <div className="mb-1.5 text-xs font-medium text-muted-foreground">Key Contributions</div>
          <ol className="list-decimal list-inside space-y-0.5 text-xs text-foreground/80">
            {keyContributions.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Paper problem & methodology */}
      {isPaper && (problem || methodology) && (
        <div className="px-4 pt-3 space-y-2">
          {problem && (
            <div>
              <div className="text-xs font-medium text-muted-foreground">Problem</div>
              <p className="text-xs text-foreground/80">{problem}</p>
            </div>
          )}
          {methodology && (
            <div>
              <div className="text-xs font-medium text-muted-foreground">Methodology</div>
              <p className="text-xs text-foreground/80">{methodology}</p>
            </div>
          )}
        </div>
      )}

      {/* Paper results & limitations */}
      {isPaper && (results || limitations.length > 0 || futureWork) && (
        <CollapsibleSection title="Results & Limitations" icon={BookOpen}>
          {results && <p className="text-xs text-foreground/80 mb-2">{results}</p>}
          {limitations.length > 0 && (
            <div className="mb-2">
              <div className="text-xs font-medium text-muted-foreground mb-0.5">Limitations</div>
              <ul className="list-disc list-inside space-y-0.5 text-xs text-foreground/80">
                {limitations.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
          )}
          {futureWork && (
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-0.5">Future Work</div>
              <p className="text-xs text-foreground/80">{futureWork}</p>
            </div>
          )}
        </CollapsibleSection>
      )}

      {/* Paper code URL */}
      {isPaper && codeUrl && (
        <div className="px-4 pt-2">
          <a
            href={codeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            Code
          </a>
        </div>
      )}

      {/* Paper pages & doi */}
      {isPaper && (pages || doi) && (
        <div className="px-4 pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {pages && <span>pp. {pages}</span>}
          {doi && (
            <a
              href={`https://doi.org/${doi}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              DOI: {doi}
            </a>
          )}
        </div>
      )}

      {/* Paper citation format */}
      {isPaper && citationFormat && (
        <CollapsibleSection title="Citation" icon={BookOpen}>
          <div className="rounded border border-border/40 bg-background/50 px-3 py-2 text-xs text-foreground/80 leading-relaxed">
            {citationFormat}
          </div>
        </CollapsibleSection>
      )}

      {/* Paper BibTeX */}
      {isPaper && (bibtexKey || citationFormat) && (
        <CollapsibleSection title="BibTeX" icon={BookOpen}>
          <BibTeXBlock data={data} />
        </CollapsibleSection>
      )}

      {/* Paper Summary Button */}
      {isPaper && (
        <PaperSummaryButton paperPath={(data._path as string) ?? undefined} />
      )}

      {/* Algorithm: complexity & paradigm */}
      {isAlgorithm && (complexityTime || complexitySpace || paradigm) && (
        <div className="px-4 pt-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {complexityTime && (
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground/80">
                Time: {complexityTime}
              </span>
            )}
            {complexitySpace && (
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground/80">
                Space: {complexitySpace}
              </span>
            )}
            {paradigm && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-foreground/80">
                {paradigm}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Formula: formula_latex, intuition, difficulty */}
      {isFormula && formulaLatex && (
        <div className="px-4 pt-3">
          <div className="rounded-lg border border-border/40 bg-background/50 px-3 py-2">
            <div className="font-mono text-sm text-foreground">$$${formulaLatex}$$</div>
            {intuition && (
              <p className="mt-1 text-xs text-muted-foreground">{intuition}</p>
            )}
            {difficulty && (
              <span className={`mt-1.5 inline-block rounded px-1.5 py-0.5 text-xs font-medium ${
                difficulty === "beginner" ? "bg-green-500/15 text-green-700 dark:text-green-300" :
                difficulty === "intermediate" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" :
                "bg-red-500/15 text-red-700 dark:text-red-300"
              }`}>
                {difficulty}
              </span>
            )}
          </div>
        </div>
      )}

      {description && (
        <div className="px-4 pt-2 text-sm italic leading-relaxed text-muted-foreground">
          {description}
        </div>
      )}

      {origin && (
        <div className="mx-4 mt-3 rounded border-l-2 border-primary/40 bg-primary/5 px-3 py-1.5 text-xs text-foreground/80">
          <span className="font-medium text-muted-foreground">Origin: </span>
          {origin}
        </div>
      )}

      {/* Sources card row */}
      {sources.length > 0 && (
        <div className="px-4 pt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Layers className="h-3.5 w-3.5" />
            Sources
            <span className="text-muted-foreground/60">({sources.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {sources.map((source) => {
              const { slug, label } = unwrapWikilink(source)
              const path = sourcesRoot
                ? resolveSourceName(fileTree, slug, sourcesRoot)
                : null
              return (
                <SourceCard
                  key={source}
                  name={label}
                  resolved={!!path}
                  onClick={() => handleNavigate(path)}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* Related chips */}
      {related.length > 0 && (
        <div className="px-4 pt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <ArrowUpRight className="h-3.5 w-3.5" />
            Related
            <span className="text-muted-foreground/60">({related.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {related.map((entry) => {
              const { slug, label } = unwrapWikilink(entry)
              const path = wikiRoot
                ? resolveRelatedSlug(fileTree, slug, wikiRoot)
                : null
              return (
                <RelatedChip
                  key={entry}
                  slug={label}
                  resolved={!!path}
                  onClick={() => handleNavigate(path)}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* Extras */}
      {extras.length > 0 && (
        <div className="mx-4 mt-4 rounded border border-border/40 bg-background/50 px-3 py-2 text-xs">
          <div className="mb-1 font-medium text-muted-foreground/80">More</div>
          <div className="space-y-0.5">
            {extras.map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <span className="shrink-0 font-mono text-muted-foreground">
                  {k}:
                </span>
                <span className="text-foreground/80">
                  {Array.isArray(v) ? v.join(", ") : String(v)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="h-4" />
    </div>
  )
}

function CollapsibleSection({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: typeof BookOpen
  children: React.ReactNode
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="px-4 pt-3">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        <Icon className="h-3 w-3" />
        {title}
      </button>
      {expanded && <div className="mt-1.5">{children}</div>}
    </div>
  )
}

function BibTeXBlock({ data }: { data: Record<string, FrontmatterValue> }) {
  const [copied, setCopied] = useState(false)
  const bibtex = generateBibtexFromData(data)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bibtex)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: select text for manual copy
      const el = document.createElement("textarea")
      el.value = bibtex
      document.body.appendChild(el)
      el.select()
      document.execCommand("copy")
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="relative">
      <pre className="rounded border border-border/40 bg-background/50 px-3 py-2 text-xs font-mono text-foreground/80 overflow-x-auto whitespace-pre-wrap">
        {bibtex}
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        className={`absolute top-2 right-2 rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
          copied
            ? "bg-green-500/20 text-green-600 dark:text-green-400"
            : "bg-muted text-muted-foreground hover:bg-muted/80"
        }`}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  )
}

function PaperSummaryButton({ paperPath }: { paperPath?: string }) {
  const [generating, setGenerating] = useState(false)
  const [status, setStatus] = useState("")

  const handleGenerate = async () => {
    if (!paperPath) return
    setGenerating(true)
    setStatus("正在生成总结...")

    try {
      const { generatePaperSummary } = await import("@/lib/paper-summary")
      const { useWikiStore } = await import("@/stores/wiki-store")
      const project = useWikiStore.getState().project
      const llmConfig = useWikiStore.getState().llmConfig

      if (!project) {
        setStatus("未打开项目")
        return
      }

      const result = await generatePaperSummary(
        project.path,
        paperPath,
        llmConfig,
        (s) => setStatus(s),
      )

      if (result.success) {
        setStatus("生成完成！")
        // Refresh file tree
        const { listDirectory } = await import("@/commands/fs")
        const { normalizePath } = await import("@/lib/path-utils")
        const tree = await listDirectory(normalizePath(project.path))
        useWikiStore.getState().setFileTree(tree)
        useWikiStore.getState().bumpDataVersion()
      } else {
        setStatus(`生成失败: ${result.error}`)
      }
    } catch (err) {
      setStatus(`错误: ${err instanceof Error ? err.message : "未知错误"}`)
    } finally {
      setTimeout(() => {
        setGenerating(false)
        setStatus("")
      }, 3000)
    }
  }

  return (
    <div className="px-4 pt-3">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={generating || !paperPath}
        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
          generating
            ? "bg-muted text-muted-foreground cursor-wait"
            : "bg-primary/10 text-primary hover:bg-primary/20"
        }`}
      >
        {generating ? (
          <>
            <Loader2 className="h-3 w-3 animate-spin" />
            {status || "生成中..."}
          </>
        ) : (
          <>
            <FileTextIcon className="h-3 w-3" />
            生成论文总结
          </>
        )}
      </button>
      {!generating && status && (
        <span className="ml-2 text-xs text-muted-foreground">{status}</span>
      )}
    </div>
  )
}

function SourceCard({
  name,
  resolved,
  onClick,
}: {
  name: string
  resolved: boolean
  onClick: () => void
}) {
  const Icon = iconForSource(name)
  return (
    <button
      type="button"
      onClick={resolved ? onClick : undefined}
      title={resolved ? `Open ${name}` : `Source not found in raw/sources/: ${name}`}
      className={`group flex min-w-0 max-w-[200px] items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
        resolved
          ? "border-border/60 bg-background hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
          : "border-dashed border-border/50 bg-muted/20 text-muted-foreground/70 cursor-default"
      }`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${resolved ? "text-foreground/70" : "text-muted-foreground/60"}`} />
      <span className="truncate">{name}</span>
      {!resolved && <AlertTriangle className="h-3 w-3 shrink-0 text-amber-500/70" />}
    </button>
  )
}

function RelatedChip({
  slug,
  resolved,
  onClick,
}: {
  slug: string
  resolved: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={resolved ? onClick : undefined}
      title={resolved ? `Open ${slug}` : `Related page not found: ${slug}`}
      className={`group inline-flex max-w-[260px] items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
        resolved
          ? "border-border/60 bg-background hover:border-primary/50 hover:bg-primary/10 cursor-pointer"
          : "border-dashed border-border/50 bg-muted/20 text-muted-foreground/70 cursor-default"
      }`}
    >
      <span className="truncate">{slug}</span>
      {resolved ? (
        <ArrowUpRight className="h-3 w-3 shrink-0 opacity-60 group-hover:opacity-100" />
      ) : (
        <AlertTriangle className="h-3 w-3 shrink-0 text-amber-500/70" />
      )}
    </button>
  )
}

function iconForSource(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  switch (ext) {
    case "pdf":
      return FileTextIcon
    case "xlsx":
    case "xls":
    case "csv":
    case "tsv":
    case "ods":
      return FileSpreadsheet
    case "json":
    case "jsonl":
    case "yaml":
    case "yml":
    case "ndjson":
      return FileJson
    case "py":
    case "js":
    case "ts":
    case "tsx":
    case "jsx":
    case "rs":
    case "go":
    case "java":
    case "c":
    case "cpp":
    case "rb":
    case "php":
      return FileCode
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "bmp":
    case "svg":
      return FileImage
    case "mp4":
    case "webm":
    case "mov":
    case "avi":
    case "mkv":
      return Film
    case "mp3":
    case "wav":
    case "ogg":
    case "flac":
    case "m4a":
      return Music
    case "md":
    case "mdx":
    case "txt":
    case "rtf":
    case "html":
    case "htm":
    case "xml":
    case "docx":
    case "doc":
    case "pptx":
    case "ppt":
      return FileTextIcon
    default:
      return FileIcon
  }
}

function stringValue(v: FrontmatterValue | undefined): string | null {
  return typeof v === "string" && v.trim() !== "" ? v : null
}

function arrayValue(v: FrontmatterValue | undefined): string[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === "string" && x.trim() !== "")
}

function generateBibtexFromData(data: Record<string, FrontmatterValue>): string {
  const title = typeof data.title === "string" ? data.title : ""
  const authors = Array.isArray(data.authors) ? data.authors.filter((a): a is string => typeof a === "string") : []
  const year = typeof data.year === "string" ? data.year : ""
  const venue = typeof data.venue === "string" ? data.venue : ""
  const pages = typeof data.pages === "string" ? data.pages : ""
  const doi = typeof data.doi === "string" ? data.doi : ""
  const arxivId = typeof data.arxiv_id === "string" ? data.arxiv_id : ""
  const citationType = typeof data.citation_type === "string" ? data.citation_type : "inproceedings"
  const bibtexKey = typeof data.bibtex_key === "string" ? data.bibtex_key : ""

  if (!title && authors.length === 0) return ""

  const key = bibtexKey || generateDefaultBibtexKey(title, authors, year)
  const lines: string[] = [`@${citationType}{${key},`]
  if (title) lines.push(`  title = {${title}},`)
  if (authors.length > 0) lines.push(`  author = {${authors.join(" and ")}},`)
  if (year) lines.push(`  year = {${year}},`)
  if (venue) {
    if (citationType === "article") {
      lines.push(`  journal = {${venue}},`)
    } else {
      lines.push(`  booktitle = {${venue}},`)
    }
  }
  if (pages) lines.push(`  pages = {${pages}},`)
  if (doi) lines.push(`  doi = {${doi}},`)
  if (arxivId) {
    lines.push(`  eprint = {${arxivId}},`)
    lines.push(`  archivePrefix = {arXiv},`)
  }
  lines.push(`}`)
  return lines.join("\n")
}

function generateDefaultBibtexKey(title: string, authors: string[], year: string): string {
  const firstAuthor = authors[0] ?? "unknown"
  const lastName = firstAuthor.includes(",")
    ? firstAuthor.split(",")[0].trim().toLowerCase()
    : firstAuthor.trim().split(/\s+/).pop()?.toLowerCase() ?? "unknown"
  const titleWords = title.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/)
    .filter((w) => w.length > 2 && !["the", "for", "and", "with", "from"].includes(w))
  const firstWord = titleWords[0] ?? "untitled"
  const yearStr = year.replace(/[^0-9]/g, "").slice(0, 4)
  return `${lastName}${yearStr}${firstWord}`
}
