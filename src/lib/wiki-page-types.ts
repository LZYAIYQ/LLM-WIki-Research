export const GENERATION_WIKI_TYPES = [
  "source",
  "entity",
  "concept",
  "comparison",
  "query",
  "synthesis",
  "thesis",
  "methodology",
  "finding",
  "algorithm",
  "architecture",
  "paper",
  "tool",
  "benchmark",
  "formula",
] as const

const WIKI_TYPE_DIRS: Array<{ dir: string; type: string }> = [
  { dir: "entities", type: "entity" },
  { dir: "concepts", type: "concept" },
  { dir: "sources", type: "source" },
  { dir: "queries", type: "query" },
  { dir: "comparisons", type: "comparison" },
  { dir: "synthesis", type: "synthesis" },
  { dir: "findings", type: "finding" },
  { dir: "thesis", type: "thesis" },
  { dir: "methodology", type: "methodology" },
  { dir: "algorithms", type: "algorithm" },
  { dir: "architectures", type: "architecture" },
  { dir: "papers", type: "paper" },
  { dir: "tools", type: "tool" },
  { dir: "benchmarks", type: "benchmark" },
  { dir: "formulas", type: "formula" },
]

export function inferWikiTypeFromPath(path: string, fileName?: string): string | null {
  const normalized = path.replace(/\\/g, "/").toLowerCase()
  for (const { dir, type } of WIKI_TYPE_DIRS) {
    if (normalized.includes(`/wiki/${dir}/`) || normalized.includes(`/${dir}/`) || normalized.startsWith(`wiki/${dir}/`)) {
      return type
    }
  }
  const name = (fileName ?? normalized.split("/").pop() ?? "").toLowerCase()
  if (name === "overview.md" || normalized.includes("/overview.md")) return "overview"
  return null
}

export function wikiTypeLabel(type: string): string {
  if (type === "thesis") return "Thesis"
  if (type === "methodology") return "Methodology"
  if (type === "finding") return "Finding"
  if (type === "algorithm") return "Algorithm"
  if (type === "architecture") return "Architecture"
  if (type === "paper") return "Paper"
  if (type === "tool") return "Tool"
  if (type === "benchmark") return "Benchmark"
  if (type === "formula") return "Formula"
  return type.charAt(0).toUpperCase() + type.slice(1)
}
