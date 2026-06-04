/**
 * BibTeX generation and citation formatting utilities.
 */

export interface PaperMetadata {
  title: string
  authors: string[]
  year: string
  venue: string
  pages?: string
  doi?: string
  arxiv_id?: string
  citation_type?: string
  bibtex_key?: string
  organization?: string
}

/**
 * Generate a BibTeX key from paper metadata.
 * Format: first-author-lastname-year-first-word-of-title
 * Example: zhang2021causal
 */
export function generateBibtexKey(title: string, authors: string[], year: string): string {
  const firstAuthor = authors[0] ?? "unknown"
  // Extract last name (handle both "Zhang, Y." and "Y. Zhang" formats)
  const lastName = firstAuthor.includes(",")
    ? firstAuthor.split(",")[0].trim().toLowerCase()
    : firstAuthor.trim().split(/\s+/).pop()?.toLowerCase() ?? "unknown"

  // Extract first meaningful word from title
  const titleWords = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["the", "for", "and", "with", "from", "that", "this", "are", "was", "were"].includes(w))
  const firstWord = titleWords[0] ?? "untitled"

  const yearStr = year.replace(/[^0-9]/g, "").slice(0, 4)

  return `${lastName}${yearStr}${firstWord}`
}

/**
 * Generate BibTeX string from paper metadata.
 */
export function generateBibtex(meta: PaperMetadata): string {
  const bibType = meta.citation_type || inferBibType(meta.venue)
  const key = meta.bibtex_key || generateBibtexKey(meta.title, meta.authors, meta.year)

  const lines: string[] = [`@${bibType}{${key},`]
  lines.push(`  title = {${meta.title}},`)
  lines.push(`  author = {${meta.authors.join(" and ")}},`)
  lines.push(`  year = {${meta.year}},`)

  if (meta.venue) {
    if (bibType === "article") {
      lines.push(`  journal = {${meta.venue}},`)
    } else if (bibType === "inproceedings" || bibType === "incollection") {
      lines.push(`  booktitle = {${meta.venue}},`)
    } else {
      lines.push(`  howpublished = {${meta.venue}},`)
    }
  }

  if (meta.pages) {
    lines.push(`  pages = {${meta.pages}},`)
  }

  if (meta.doi) {
    lines.push(`  doi = {${meta.doi}},`)
  }

  if (meta.arxiv_id) {
    lines.push(`  eprint = {${meta.arxiv_id}},`)
    lines.push(`  archivePrefix = {arXiv},`)
  }

  if (meta.organization) {
    lines.push(`  organization = {${meta.organization}},`)
  }

  lines.push(`}`)

  return lines.join("\n")
}

/**
 * Generate a human-readable citation format (APA-like).
 * Example: Zhang, Y., Feng, F., He, X., Wei, T., Song, C., Ling, G., & Zhang, Y. (2021).
 *          Causal intervention for leveraging popularity bias in recommendation.
 *          In Proceedings of the 44th international ACM SIGIR conference on research and
 *          development in information retrieval (pp. 11-20). ACM.
 */
export function generateCitationFormat(meta: PaperMetadata): string {
  const parts: string[] = []

  // Authors
  if (meta.authors.length > 0) {
    const authorStr = meta.authors.length <= 6
      ? meta.authors.join(", ")
      : meta.authors.slice(0, 6).join(", ") + ", et al."
    parts.push(`${authorStr}.`)
  }

  // Year
  if (meta.year) {
    parts.push(`(${meta.year}).`)
  }

  // Title
  if (meta.title) {
    parts.push(`${meta.title}.`)
  }

  // Venue
  if (meta.venue) {
    parts.push(`In ${meta.venue}.`)
  }

  // Pages
  if (meta.pages) {
    parts.push(`(pp. ${meta.pages}).`)
  }

  return parts.join(" ")
}

/**
 * Infer BibTeX type from venue string.
 */
function inferBibType(venue: string): string {
  const lower = venue.toLowerCase()
  if (lower.includes("proceedings") || lower.includes("conference") || lower.includes("symposium") || lower.includes("workshop")) {
    return "inproceedings"
  }
  if (lower.includes("journal") || lower.includes("transactions") || lower.includes("letters")) {
    return "article"
  }
  if (lower.includes("arxiv") || lower.includes("preprint")) {
    return "misc"
  }
  return "inproceedings"
}

/**
 * Parse a citation string into structured metadata.
 * Handles formats like:
 * - "Y. Zhang, F. Feng, X. He, T. Wei, C. Song, G. Ling, and Y. Zhang, "Causal intervention for leveraging popularity bias in recommendation," in Proceedings of the 44th international ACM SIGIR conference on research and development in information retrieval, 2021, pp. 11–20."
 */
export function parseCitationString(citation: string): Partial<PaperMetadata> | null {
  const result: Partial<PaperMetadata> = {}

  // Extract title (between quotes)
  const titleMatch = citation.match(/"([^"]+)"/)
  if (titleMatch) {
    result.title = titleMatch[1].trim()
  }

  // Extract year (4-digit number)
  const yearMatch = citation.match(/\b(19|20)\d{2}\b/)
  if (yearMatch) {
    result.year = yearMatch[0]
  }

  // Extract pages (pp. X-Y or pp. X–Y)
  const pagesMatch = citation.match(/pp\.\s*(\d+[\-–]\d+)/)
  if (pagesMatch) {
    result.pages = pagesMatch[1].replace("–", "--")
  }

  // Extract venue (after "in" or "In")
  const venueMatch = citation.match(/\b[Ii]n\s+(.+?)(?:,\s*\d{4}|,\s*pp\.|$)/)
  if (venueMatch) {
    result.venue = venueMatch[1].trim()
  }

  // Extract authors (before the title)
  const authorMatch = citation.match(/^([^"]+?)(?=\s*"|\s*"|\s*,\s*")/)
  if (authorMatch) {
    const authorStr = authorMatch[1].trim()
    // Split by "and" or ","
    const authors = authorStr
      .split(/\s+and\s+|\s*,\s*/)
      .map((a) => a.trim())
      .filter((a) => a.length > 0)
    result.authors = authors
  }

  return result.title ? result : null
}
