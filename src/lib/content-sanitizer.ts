/**
 * Content sanitizer for wiki pages.
 * Detects and fixes garbled text, validates language, and ensures bilingual content.
 */

// ── Types ─────────────────────────────────────────────────────────────────

export interface SanitizeResult {
  content: string
  wasFixed: boolean
  issues: string[]
}

// ── Constants ─────────────────────────────────────────────────────────────

// Greek character ranges (common garbled text pattern)
const GREEK_PATTERN = /[Ͱ-Ͽἀ-῿]/g

// Cyrillic character ranges
const CYRILLIC_PATTERN = /[Ѐ-ӿ]/g

// Arabic character ranges
const ARABIC_PATTERN = /[؀-ۿ]/g

// Hebrew character ranges
const HEBREW_PATTERN = /[֐-׿]/g

// Common garbled patterns
const GARBLED_PATTERNS = [
  /Περιγραφή/g,  // Greek "Description"
  /Πλαίσιο/g,    // Greek "Framework"
  /Χαρακτηριστικά/g, // Greek "Characteristics"
  /Γλώσσα/g,     // Greek "Language"
  /Άδεια/g,      // Greek "License"
  /Αποθετήριο/g, // Greek "Repository"
  /Χρήση/g,      // Greek "Usage"
  /Σχετικές/g,   // Greek "Related"
  /Σελίδες/g,    // Greek "Pages"
]

// ── Core API ──────────────────────────────────────────────────────────────

/**
 * Sanitize wiki page content.
 * Detects and fixes garbled text, validates language.
 */
export function sanitizeContent(content: string): SanitizeResult {
  const issues: string[] = []
  let sanitized = content
  let wasFixed = false

  // Check for Greek characters (garbled text)
  const greekMatches = content.match(GREEK_PATTERN)
  if (greekMatches && greekMatches.length > 5) {
    issues.push(`Detected ${greekMatches.length} Greek characters (likely garbled)`)
    // Remove Greek characters from non-frontmatter content
    sanitized = removeGarbledFromContent(sanitized, GREEK_PATTERN)
    wasFixed = true
  }

  // Check for Cyrillic characters (if not expected)
  const cyrillicMatches = content.match(CYRILLIC_PATTERN)
  if (cyrillicMatches && cyrillicMatches.length > 10) {
    issues.push(`Detected ${cyrillicMatches.length} Cyrillic characters`)
    sanitized = removeGarbledFromContent(sanitized, CYRILLIC_PATTERN)
    wasFixed = true
  }

  // Check for Arabic characters (if not expected)
  const arabicMatches = content.match(ARABIC_PATTERN)
  if (arabicMatches && arabicMatches.length > 10) {
    issues.push(`Detected ${arabicMatches.length} Arabic characters`)
    sanitized = removeGarbledFromContent(sanitized, ARABIC_PATTERN)
    wasFixed = true
  }

  // Check for common garbled patterns
  for (const pattern of GARBLED_PATTERNS) {
    if (pattern.test(content)) {
      issues.push(`Detected garbled pattern: ${pattern.source}`)
      sanitized = sanitized.replace(pattern, "")
      wasFixed = true
    }
  }

  // Validate frontmatter title
  sanitized = validateFrontmatterTitle(sanitized, issues)

  return { content: sanitized, wasFixed, issues }
}

/**
 * Remove garbled characters from content (preserving frontmatter).
 */
function removeGarbledFromContent(content: string, pattern: RegExp): string {
  // Split into frontmatter and body
  const fmMatch = content.match(/^(---\n[\s\S]*?\n---\n?)([\s\S]*)$/)
  if (!fmMatch) {
    // No frontmatter, clean entire content
    return content.replace(pattern, "")
  }

  const [, frontmatter, body] = fmMatch
  // Only clean the body, preserve frontmatter
  const cleanBody = body.replace(pattern, "")
  return frontmatter + cleanBody
}

/**
 * Validate and fix frontmatter title.
 */
function validateFrontmatterTitle(content: string, issues: string[]): string {
  const titleMatch = content.match(/^(---\n[\s\S]*?^title:\s*["']?(.+?)["']?\s*\n)/m)
  if (!titleMatch) return content

  const fullMatch = titleMatch[0]
  const title = titleMatch[2]

  // Check if title contains garbled characters
  const hasGarbled = GREEK_PATTERN.test(title) ||
    CYRILLIC_PATTERN.test(title) ||
    ARABIC_PATTERN.test(title) ||
    HEBREW_PATTERN.test(title)

  if (hasGarbled) {
    issues.push(`Title contains garbled characters: "${title}"`)
    // Try to extract a clean title from the filename or content
    const cleanTitle = extractCleanTitle(content)
    if (cleanTitle) {
      const newTitleLine = `title: "${cleanTitle}"`
      return content.replace(fullMatch, fullMatch.replace(`title: "${title}"`, newTitleLine).replace(`title: ${title}`, newTitleLine))
    }
  }

  return content
}

/**
 * Extract a clean title from content or filename.
 */
function extractCleanTitle(content: string): string | null {
  // Try to find a heading in the content
  const headingMatch = content.match(/^#\s+(.+)$/m)
  if (headingMatch) {
    const heading = headingMatch[1].trim()
    // Check if heading is clean (no garbled characters)
    if (!GREEK_PATTERN.test(heading) && !CYRILLIC_PATTERN.test(heading)) {
      return heading
    }
  }

  // Try to find English text in the content
  const englishMatch = content.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g)
  if (englishMatch && englishMatch.length > 0) {
    // Use the longest English phrase as title
    return englishMatch.sort((a, b) => b.length - a.length)[0]
  }

  return null
}

/**
 * Check if content is bilingual (has both English and Chinese).
 */
export function isBilingual(content: string): boolean {
  const hasChinese = /[一-鿿]/.test(content)
  const hasEnglish = /[a-zA-Z]{3,}/.test(content)
  return hasChinese && hasEnglish
}

/**
 * Add Chinese translation to content if missing.
 */
export function ensureBilingual(content: string): string {
  // If already bilingual, return as-is
  if (isBilingual(content)) return content

  // Check if content has Chinese characters
  const hasChinese = /[一-鿿]/.test(content)

  if (hasChinese) {
    // Content is Chinese-only, add English summary marker
    const englishMarker = `\n\n## English Summary\n[English translation to be added]\n`
    return content + englishMarker
  } else {
    // Content is English-only, add Chinese summary marker
    const chineseMarker = `\n\n## 中文描述\n[待添加中文翻译]\n`
    return content + chineseMarker
  }
}
