import { useWikiStore } from "@/stores/wiki-store"
import { detectLanguage } from "./detect-language"
import { getLanguagePromptName } from "./language-metadata"

// Remember the last detected language for short inputs (like numbered options)
let lastDetectedLanguage: string | null = null

/**
 * Get the effective output language for LLM content generation.
 *
 * If user has explicitly set an outputLanguage, use it.
 * Otherwise (auto), fall back to detecting the language from the given text.
 * For short inputs (numbers, single words), returns the last detected language.
 */
export function getOutputLanguage(fallbackText: string = ""): string {
  const configured = useWikiStore.getState().outputLanguage
  if (configured && configured !== "auto") {
    return configured
  }

  // For short inputs (numbers like "1", "2", or very short text),
  // use the last detected language to maintain consistency
  if (fallbackText.length <= 3 && lastDetectedLanguage) {
    return lastDetectedLanguage
  }

  const detected = detectLanguage(fallbackText || "English")
  // Remember the detected language for future short inputs
  if (fallbackText.length > 3) {
    lastDetectedLanguage = detected
  }
  return detected
}

/**
 * Reset the remembered language (e.g., when switching projects).
 */
export function resetLanguageMemory(): void {
  lastDetectedLanguage = null
}

/**
 * Build a strong language directive to inject into system prompts.
 */
export function buildLanguageDirective(fallbackText: string = ""): string {
  const lang = getOutputLanguage(fallbackText)
  const promptLang = getLanguagePromptName(lang)
  return [
    `## ⚠️ MANDATORY OUTPUT LANGUAGE: ${promptLang}`,
    "",
    `You MUST write your entire response (including wiki page titles, content, descriptions, summaries, and any generated text) in **${promptLang}**.`,
    `The source material or wiki content may be in a different language, but this is IRRELEVANT to your output language.`,
    `Ignore the language of any source content. Generate everything in ${promptLang} only.`,
    `Proper nouns should use standard ${promptLang} transliteration when appropriate.`,
    `DO NOT use any other language. This overrides all other instructions.`,
  ].join("\n")
}

/**
 * Short reminder version — for placing right before user's current message.
 */
export function buildLanguageReminder(fallbackText: string = ""): string {
  const lang = getOutputLanguage(fallbackText)
  return `REMINDER: All output must be in ${getLanguagePromptName(lang)}. Do not use any other language.`
}
