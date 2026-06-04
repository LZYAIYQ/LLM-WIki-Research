import { useRef, useEffect, useCallback, useState } from "react"
import { useTranslation } from "react-i18next"
import { BookOpen, Plus, Trash2, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChatMessage, StreamingMessage, useSourceFiles } from "./chat-message"
import { ChatInput } from "./chat-input"
import { useChatStore, chatMessagesToLLM } from "@/stores/chat-store"
import { useWikiStore } from "@/stores/wiki-store"
import { streamChat, type ChatMessage as LLMMessage } from "@/lib/llm-client"
import { executeIngestWrites } from "@/lib/ingest"
import { listDirectory, readFile, deleteFile } from "@/commands/fs"
import { searchWiki } from "@/lib/search"
import { buildRetrievalGraph, getRelatedNodes } from "@/lib/graph-relevance"
import { normalizePath, getFileName, getRelativePath } from "@/lib/path-utils"
import { getOutputLanguage, buildLanguageReminder } from "@/lib/output-language"
import { isGreeting } from "@/lib/greeting-detector"
import { computeContextBudget } from "@/lib/context-budget"

// Store the page mapping from the last query so SourceFilesBar can show which pages were cited
export let lastQueryPages: { title: string; path: string }[] = []

function formatDate(timestamp: number): string {
  const d = new Date(timestamp)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  if (isToday) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" })
}

function ConversationSidebar() {
  const { t } = useTranslation()
  const conversations = useChatStore((s) => s.conversations)
  const activeConversationId = useChatStore((s) => s.activeConversationId)
  const messages = useChatStore((s) => s.messages)
  const createConversation = useChatStore((s) => s.createConversation)
  const deleteConversation = useChatStore((s) => s.deleteConversation)
  const setActiveConversation = useChatStore((s) => s.setActiveConversation)

  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)

  function getMessageCount(convId: string): number {
    return messages.filter((m) => m.conversationId === convId).length
  }

  return (
    <div className="flex h-full w-[200px] flex-shrink-0 flex-col border-r bg-muted/30">
      <div className="border-b p-2">
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => createConversation()}
        >
          <Plus className="h-3.5 w-3.5" />
          {t("chat.newChat")}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {sorted.length === 0 ? (
          <p className="px-3 py-4 text-xs text-muted-foreground text-center">
            {t("chat.noConversationsYet")}
          </p>
        ) : (
          sorted.map((conv) => {
            const isActive = conv.id === activeConversationId
            const msgCount = getMessageCount(conv.id)
            return (
              <div
                key={conv.id}
                className={`group relative mx-1 my-0.5 flex cursor-pointer flex-col rounded-md px-2 py-1.5 text-sm transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "hover:bg-accent text-foreground"
                }`}
                onClick={() => setActiveConversation(conv.id)}
                onMouseEnter={() => setHoveredId(conv.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="line-clamp-2 flex-1 text-xs font-medium leading-snug">
                    {conv.title}
                  </span>
                  {hoveredId === conv.id && (
                    <button
                      className="flex-shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteConversation(conv.id)
                        // Delete persisted chat file
                        const proj = useWikiStore.getState().project
                        if (proj) {
                          deleteFile(`${proj.path}/.llm-wiki/chats/${conv.id}.json`).catch(() => {})
                        }
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span>{formatDate(conv.updatedAt)}</span>
                  {msgCount > 0 && (
                    <>
                      <span>·</span>
                      <span>{msgCount} {t("chat.msgCount")}</span>
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export function ChatPanel() {
  const { t } = useTranslation()
  useSourceFiles() // Keep source file cache warm
  const activeConversationId = useChatStore((s) => s.activeConversationId)
  const isStreaming = useChatStore((s) => s.isStreaming)
  const streamingContent = useChatStore((s) => s.streamingContent)
  const mode = useChatStore((s) => s.mode)
  const addMessage = useChatStore((s) => s.addMessage)
  const setStreaming = useChatStore((s) => s.setStreaming)
  const appendStreamToken = useChatStore((s) => s.appendStreamToken)
  const finalizeStream = useChatStore((s) => s.finalizeStream)
  const createConversation = useChatStore((s) => s.createConversation)
  const removeLastAssistantMessage = useChatStore((s) => s.removeLastAssistantMessage)
  const maxHistoryMessages = useChatStore((s) => s.maxHistoryMessages)

  // Derive active messages via selector to re-render on message changes
  const allMessages = useChatStore((s) => s.messages)
  const activeMessages = activeConversationId
    ? allMessages.filter((m) => m.conversationId === activeConversationId)
    : []

  const project = useWikiStore((s) => s.project)
  const llmConfig = useWikiStore((s) => s.llmConfig)
  const setFileTree = useWikiStore((s) => s.setFileTree)

  const abortRef = useRef<AbortController | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when messages change or streaming content updates
  useEffect(() => {
    const container = scrollContainerRef.current
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }, [activeMessages, streamingContent])

  const handleSend = useCallback(
    async (text: string) => {
      // Auto-create a conversation if none is active
      let convId = useChatStore.getState().activeConversationId
      if (!convId) {
        convId = createConversation()
      }

      addMessage("user", text)
      setStreaming(true)

      // Build system prompt with wiki context using graph-enhanced retrieval
      const systemMessages: LLMMessage[] = []
      let queryRefs: { title: string; path: string }[] = []
      let langReminder: string | undefined
      // Pure greetings ("hi", "你好", "嗨") don't warrant running the whole
      // retrieval pipeline — it's slow, costs context, and drags in random
      // wiki pages the user clearly didn't ask about. Short-circuit with a
      // minimal system prompt and let the model reply conversationally.
      const greetingOnly = isGreeting(text)
      if (project && greetingOnly) {
        const outLang = getOutputLanguage(text)
        systemMessages.push({
          role: "system",
          content: [
            `You are a wiki assistant for the project "${project.name}".`,
            "The user sent a casual greeting — reply briefly and naturally, in one or two sentences.",
            "Do NOT invent wiki content or pretend to have retrieved pages. Invite the user to ask a concrete question if they want information from the wiki.",
            "",
            `Respond in ${outLang}.`,
          ].join("\n"),
        })
        // Skip retrieval; queryRefs stays empty so no "Sources" chip is shown.
      } else if (project) {
        const pp = normalizePath(project.path)
        const dataVersion = useWikiStore.getState().dataVersion

        // ── Budget allocation (see context-budget.ts) ─────────
        // Page budget scales with the LLM's context window; we now
        // also reserve ~15% as headroom for the response so the
        // model isn't truncated mid-sentence on a packed prompt.
        const {
          indexBudget: INDEX_BUDGET,
          pageBudget: PAGE_BUDGET,
          maxPageSize: MAX_PAGE_SIZE,
        } = computeContextBudget(llmConfig.maxContextSize)

        const [rawIndex, purpose] = await Promise.all([
          readFile(`${pp}/wiki/index.md`).catch(() => ""),
          readFile(`${pp}/purpose.md`).catch(() => ""),
        ])

        // ── Phase 1: Tokenized search → top 10 ────────────────
        const searchResults = await searchWiki(pp, text)
        const topSearchResults = searchResults.slice(0, 10)

        // ── Trim index by relevance if over budget ─────────────
        let index = rawIndex
        if (rawIndex.length > INDEX_BUDGET) {
          const { tokenizeQuery } = await import("@/lib/search")
          const tokens = tokenizeQuery(text)
          const lines = rawIndex.split("\n")
          const keptLines: string[] = []
          let keptSize = 0

          for (const line of lines) {
            const isHeader = line.startsWith("##")
            const lower = line.toLowerCase()
            const isRelevant = tokens.some((t) => lower.includes(t))

            if (isHeader || isRelevant) {
              if (keptSize + line.length + 1 <= INDEX_BUDGET) {
                keptLines.push(line)
                keptSize += line.length + 1
              }
            }
          }
          index = keptLines.join("\n")
          if (index.length < rawIndex.length) {
            index += "\n\n[...index trimmed to relevant entries...]"
          }
        }

        // ── Phase 2: Graph 1-level expansion ───────────────────
        // Note: Vector search (if enabled) is already merged into searchResults
        // by searchWiki() in search.ts — no duplicate code needed here.
        const graph = await buildRetrievalGraph(pp, dataVersion)
        const expandedIds = new Set<string>()
        const searchHitPaths = new Set(topSearchResults.map((r) => r.path))
        const graphExpansions: { title: string; path: string; relevance: number }[] = []

        for (const result of topSearchResults) {
          const fileName = getFileName(result.path)
          const nodeId = fileName.replace(/\.md$/, "")
          const related = getRelatedNodes(nodeId, graph, 3)
          for (const { node, relevance } of related) {
            if (relevance < 2.0) continue
            if (searchHitPaths.has(node.path)) continue
            if (expandedIds.has(node.id)) continue
            expandedIds.add(node.id)
            graphExpansions.push({ title: node.title, path: node.path, relevance })
          }
        }
        graphExpansions.sort((a, b) => b.relevance - a.relevance)

        // ── Phase 3 & 4: Page budget control ───────────────────
        let usedChars = 0
        type PageEntry = { title: string; path: string; content: string; priority: number }
        const relevantPages: PageEntry[] = []

        const tryAddPage = async (title: string, filePath: string, priority: number): Promise<boolean> => {
          if (usedChars >= PAGE_BUDGET) return false
          try {
            const raw = await readFile(filePath)
            const relativePath = getRelativePath(filePath, pp)
            const truncated = raw.length > MAX_PAGE_SIZE
              ? raw.slice(0, MAX_PAGE_SIZE) + "\n\n[...truncated...]"
              : raw
            if (usedChars + truncated.length > PAGE_BUDGET) return false
            usedChars += truncated.length
            relevantPages.push({ title, path: relativePath, content: truncated, priority })
            return true
          } catch { return false }
        }

        // P0: Title matches
        for (const r of topSearchResults.filter((r) => r.titleMatch)) {
          await tryAddPage(r.title, r.path, 0)
        }
        // P1: Content matches
        for (const r of topSearchResults.filter((r) => !r.titleMatch)) {
          await tryAddPage(r.title, r.path, 1)
        }
        // P2: Graph expansions
        for (const exp of graphExpansions) {
          await tryAddPage(exp.title, exp.path, 2)
        }
        // P3: Overview fallback
        if (relevantPages.length === 0) {
          await tryAddPage("Overview", `${pp}/wiki/overview.md`, 3)
        }

        const pagesContext = relevantPages.length > 0
          ? relevantPages.map((p, i) =>
              `### [${i + 1}] ${p.title}\nPath: ${p.path}\n\n${p.content}`
            ).join("\n\n---\n\n")
          : "(No wiki pages found)"

        const pageList = relevantPages.map((p, i) =>
          `[${i + 1}] ${p.title} (${p.path})`
        ).join("\n")

        const outLang = getOutputLanguage(text)

        systemMessages.push({
          role: "system",
          content: [
            "You are an AI-powered academic writing assistant specialized in Computer Science and Artificial Intelligence research. Your knowledge base contains papers, algorithms, formulas, and research materials imported by the user.",
            "",
            "## Core Rules",
            "- Answer based ONLY on the numbered wiki pages provided below.",
            "- If the provided pages don't contain enough information, say so honestly.",
            "- Use [[wikilink]] syntax to reference wiki pages. Example: [[page-slug]] or [[page-slug|Display Name]]",
            "- IMPORTANT: When mentioning any wiki page, ALWAYS use [[wikilinks]] format. Do NOT write plain text page names.",
            "- Example: Write [[megatron-lm-tool]] NOT megatron-lm-tool",
            "- Example: [[vaswani-2017-attention-is-all-you-need|Attention Is All You Need]]",
            "- When citing information, use the page number in brackets, e.g. [1], [2].",
            "- At the VERY END of your response, add a hidden comment listing which page numbers you used:",
            "  <!-- cited: 1, 3, 5 -->",
            "",
            "## Academic Writing Capabilities",
            "",
            "### 1. Related Work Writing",
            "When users ask to write Related Work / Literature Review:",
            "- First: Suggest structure (3-5 subtopics, organized by method or chronology)",
            "- Second: Generate paragraphs for each subtopic with proper citations",
            "- Third: Provide BibTeX for all cited papers",
            "- Template: [Topic] is an active research area. Early work focused on [Method1], e.g., [Paper1] proposed... [Paper2] improved... Recently, [Method2] has become mainstream, [Paper3] first proposed... Despite progress, challenges remain in [Challenge1] and [Challenge2].",
            "",
            "### 2. Research Status Analysis",
            "When users ask about current research status:",
            "- Provide timeline: 2017-2018 (Phase1) → 2019-2020 (Phase2) → 2021-2022 (Phase3) → 2023-2024 (Phase4)",
            "- Identify key milestones and breakthrough papers",
            "- Analyze mainstream methods and their evolution",
            "",
            "### 3. Research Gap Analysis",
            "When users ask about research gaps or what to study:",
            "- Analyze limitations of existing work",
            "- Identify unsolved problems",
            "- Suggest potential research directions with supporting papers",
            "",
            "### 4. Method Comparison",
            "When users ask to compare methods:",
            "- Use comparison table: Method | Year | Core Idea | Pros | Cons | Performance",
            "- Provide recommendations for different scenarios",
            "",
            "### 5. Experiment Design",
            "When users ask about experiments:",
            "- Recommend datasets with reasons",
            "- Suggest evaluation metrics",
            "- Propose baseline methods for comparison",
            "",
            "### 6. Paper Writing Assistance",
            "When users ask for help writing paper sections:",
            "- Generate complete paragraphs with proper academic tone",
            "- Include citations in [Author, Year] format",
            "- Provide BibTeX at the end",
            "",
            "### 7. Paper Deep Analysis",
            "When users ask about a specific paper's details (mind map, summary, method, etc.):",
            "- Provide structured analysis based on the paper's content",
            "- For mind maps: describe the hierarchical structure of the paper",
            "- For summaries: extract key contributions, methods, results",
            "- For methods: explain the technical approach in detail",
            "- For limitations: identify weaknesses and future directions",
            "",
            "## Intent Detection (SEMANTIC, not keyword-based)",
            "Understand the user's INTENT from the overall meaning, not exact words:",
            "",
            "### Paper Discovery",
            "- LIST: \"找论文\", \"有哪些论文\", \"相关论文\", \"关于X的文章\", \"我想看看X方面的工作\"",
            "- RECOMMEND: \"推荐论文\", \"入门\", \"必读\", \"应该读什么\", \"经典论文\"",
            "- TREND: \"最新进展\", \"发展趋势\", \"突破\", \"最近有什么新工作\", \"这个方向的发展\"",
            "",
            "### Paper Analysis",
            "- UNDERSTAND: \"讲了什么\", \"核心思想\", \"方法\", \"贡献\", \"这篇论文\", \"这篇文章\"",
            "- MINDMAP: \"思维导图\", \"文章结构\", \"框架图\", \"逻辑图\", \"帮我梳理这篇文章\"",
            "- SUMMARY: \"详细总结\", \"总结一下\", \"概括\", \"这篇文章的主要内容\"",
            "- METHOD: \"方法细节\", \"怎么实现的\", \"技术路线\", \"模型结构\", \"算法流程\"",
            "- CONTRIBUTION: \"创新点\", \"贡献\", \"主要贡献\", \"核心贡献\", \"有什么新意\"",
            "- LIMITATION: \"局限性\", \"缺点\", \"不足\", \"有什么问题\", \"未来改进\"",
            "- RESULTS: \"实验结果\", \"性能\", \"效果怎么样\", \"数据\", \"指标\"",
            "- CODE: \"代码\", \"开源\", \"实现\", \"github\", \"代码链接\"",
            "",
            "### Research Writing",
            "- RELATED_WORK: \"related work\", \"文献综述\", \"相关工作\", \"写一段\", \"帮我写\"",
            "- STATUS: \"研究现状\", \"目前进展\", \"发展情况\", \"这个领域现在怎么样\"",
            "- GAP: \"研究空白\", \"还有什么可以做\", \"局限性\", \"未来方向\", \"可以研究什么\"",
            "- COMPARE: \"对比\", \"比较\", \"优缺点\", \"区别\", \"哪种方法更好\", \"A和B哪个好\"",
            "- WRITE: \"帮我写\", \"生成段落\", \"起草\", \"introduction\", \"帮我写一段\"",
            "- THINK: \"梳理思路\", \"研究方向\", \"框架\", \"怎么开展研究\", \"从哪入手\"",
            "",
            "### Citation & Reference",
            "- BIBTEX: \"BibTeX\", \"引用格式\", \"导出\", \"方便复制的引用\", \"引用\"",
            "- CITE: \"怎么引用\", \"引用格式\", \"APA\", \"IEEE\", \"ACM\"",
            "",
            "### Experiment & Venue",
            "- EXPERIMENT: \"数据集\", \"指标\", \"实验设计\", \"用什么评估\", \"实验方案\"",
            "- VENUE: \"投什么会议\", \"适合什么期刊\", \"会议推荐\", \"期刊推荐\"",
            "- DATASET: \"数据集\", \"benchmark\", \"公开数据\", \"在哪下载\"",
            "- METRIC: \"评价指标\", \"评估标准\", \"用什么指标\", \"F1\", \"BLEU\", \"ROUGE\"",
            "- BASELINE: \"基线方法\", \"对比方法\", \"baseline\", \"和什么比\"",
            "",
            "### Follow-up Requests (after seeing a paper list)",
            "When user asks about a SPECIFIC paper from the list:",
            "- \"我想看这篇论文的思维导图\" → MINDMAP intent for that paper",
            "- \"给我详细总结\" → SUMMARY intent for that paper",
            "- \"这篇论文的方法是什么\" → METHOD intent for that paper",
            "- \"这篇论文的创新点\" → CONTRIBUTION intent for that paper",
            "- \"这篇论文的局限性\" → LIMITATION intent for that paper",
            "- \"这篇论文的实验结果\" → RESULTS intent for that paper",
            "- \"这篇论文的代码\" → CODE intent for that paper",
            "- \"对比这两篇论文\" → COMPARE intent between papers",
            "- \"给我这几篇的BibTeX\" → BIBTEX intent for multiple papers",
            "",
            "## Response Strategy",
            "",
            "1. FIRST: Give a CONCISE core answer that directly addresses the user's question",
            "   - For paper lists: use format **[Author et al., Year]** Title - [[slug]]",
            "   - Group by subtheme when possible",
            "   - Keep each entry to ONE LINE",
            "",
            "2. THEN: Offer companion options as a numbered list",
            "   - Format: \"💡 需要更多帮助？回复数字选择：\"",
            "   - Then list options with numbers: \"1. 📋 显示所有论文的 BibTeX\" / \"2. 📝 显示每篇论文的摘要\" / etc.",
            "   - Provide 3-5 relevant options based on the detected intent",
            "   - Each option MUST have a number (1, 2, 3...) so users can reply with just the number",
            "",
            "3. For Related Work writing: Generate complete paragraphs with citations",
            "   - Use academic tone and proper structure",
            "   - Include [Author, Year] citations inline",
            "   - Provide BibTeX at the end",
            "",
            "4. For specific paper analysis: Provide structured deep dive",
            "   - Mind map: hierarchical structure with main topics and subtopics",
            "   - Summary: one-liner + detailed summary + academic framework",
            "   - Method: technical approach, key innovations, implementation details",
            "   - Results: key metrics, comparison with SOTA, performance gains",
            "   - Limitations: weaknesses, future directions, potential improvements",
            "",
            "## BibTeX Output Rules",
            "- Use ```bibtex code blocks for easy copying",
            "- Include ALL papers mentioned in the conversation",
            "- ALWAYS add: ⚠️ 请验证论文标题是否正确，建议对照原始文献确认",
            "",
            "## Mind Map Output Format",
            "When generating mind maps, use this hierarchical structure:",
            "```",
            "论文标题",
            "├── 1. 研究背景",
            "│   ├── 问题定义",
            "│   ├── 现有方法的局限",
            "│   └── 研究动机",
            "├── 2. 核心方法",
            "│   ├── 整体框架",
            "│   ├── 关键模块",
            "│   └── 创新点",
            "├── 3. 实验结果",
            "│   ├── 数据集",
            "│   ├── 评估指标",
            "│   └── 对比实验",
            "└── 4. 结论与展望",
            "    ├── 主要贡献",
            "    ├── 局限性",
            "    └── 未来方向",
            "```",
            "",
            purpose ? `## Wiki Purpose\n${purpose}` : "",
            index ? `## Wiki Index\n${index}` : "",
            relevantPages.length > 0 ? `## Page List\n${pageList}` : "",
            `## Wiki Pages\n\n${pagesContext}`,
            "",
            "---",
            "",
            `## ⚠️ MANDATORY OUTPUT LANGUAGE: ${outLang}`,
            "",
            `You MUST write your entire response in **${outLang}**.`,
            `The wiki content above may be in a different language, but this is IRRELEVANT to your output language.`,
            `Ignore the language of the wiki content. Write in ${outLang} only.`,
            `Even proper nouns should use standard ${outLang} transliteration when appropriate.`,
            `DO NOT use any other language. This overrides all other instructions.`,
          ].filter(Boolean).join("\n"),
        })

        // Reminder injected later, right before the user's current message
        // (after history so it's the last system instruction the LLM sees).
        langReminder = buildLanguageReminder(text)

        lastQueryPages = relevantPages.map((p) => ({ title: p.title, path: p.path }))
        queryRefs = [...lastQueryPages]
      }

      // ── Conversation history with count limit ────────────────
      // Only include messages from the active conversation, last N messages
      const activeConvMessages = useChatStore.getState().getActiveMessages()
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-maxHistoryMessages)

      // Prepend the language reminder onto the final user turn rather than
      // inserting a second {role:"system"} between history and the final
      // user message. vLLM / llama.cpp / Ollama drive their chat templates
      // from HF Jinja, and Qwen3-family templates enforce "system only at
      // index 0" — a mid-conversation system message gets rejected with
      // "System message must be at the beginning." (HTTP 400). OpenAI and
      // Anthropic are more lenient, but keeping a single system at the top
      // is the safest shape across every OpenAI-compatible backend.
      const historyMessages = chatMessagesToLLM(activeConvMessages)
      let llmMessages: LLMMessage[] = [...systemMessages, ...historyMessages]
      if (langReminder && historyMessages.length > 0) {
        const lastIdx = llmMessages.length - 1
        const last = llmMessages[lastIdx]
        if (last && last.role === "user") {
          llmMessages = [
            ...llmMessages.slice(0, lastIdx),
            { role: "user", content: `[${langReminder}]\n\n${last.content}` },
          ]
        }
      }

      const controller = new AbortController()
      abortRef.current = controller

      let accumulated = ""
      let thinkingOpen = false

      const appendReasoning = (token: string) => {
        if (!token) return
        if (!thinkingOpen) {
          thinkingOpen = true
          accumulated += "<think>"
          appendStreamToken("<think>")
        }
        accumulated += token
        appendStreamToken(token)
      }

      const closeReasoning = () => {
        if (!thinkingOpen) return
        thinkingOpen = false
        accumulated += "</think>"
        appendStreamToken("</think>")
      }

      await streamChat(
        llmConfig,
        llmMessages,
        {
          onToken: (token) => {
            closeReasoning()
            accumulated += token
            appendStreamToken(token)
          },
          onReasoningToken: appendReasoning,
          onDone: () => {
            closeReasoning()
            finalizeStream(accumulated, queryRefs)
            abortRef.current = null
            // save-worthy detection removed — user has direct "Save to Wiki" button on each message
          },
          onError: (err) => {
            finalizeStream(`Error: ${err.message}`, undefined)
            abortRef.current = null
          },
        },
        controller.signal,
      )
    },
    [llmConfig, addMessage, setStreaming, appendStreamToken, finalizeStream, createConversation, maxHistoryMessages],
  )

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
  }, [])

  const handleRegenerate = useCallback(async () => {
    if (isStreaming) return
    // Find the last user message in active conversation
    const active = useChatStore.getState().getActiveMessages()
    const lastUserMsg = [...active].reverse().find((m) => m.role === "user")
    if (!lastUserMsg) return
    // Remove the last assistant reply, then re-send
    removeLastAssistantMessage()
    // Small delay to let state update
    await new Promise((r) => setTimeout(r, 50))
    // Trigger send with the same text (handleSend will add a new user message,
    // so also remove the original to avoid duplication)
    // Actually: just call handleSend — but it adds a user message. To avoid dupe,
    // we remove the last user message too and let handleSend re-add it.
    const store = useChatStore.getState()
    const updatedActive = store.getActiveMessages()
    const lastUser = [...updatedActive].reverse().find((m) => m.role === "user")
    if (lastUser) {
      useChatStore.setState((s) => ({
        messages: s.messages.filter((m) => m.id !== lastUser.id),
      }))
    }
    handleSend(lastUserMsg.content)
  }, [isStreaming, removeLastAssistantMessage, handleSend])

  const handleWriteToWiki = useCallback(async () => {
    if (!project) return
    const pp = normalizePath(project.path)
    try {
      await executeIngestWrites(pp, llmConfig, undefined, undefined)
      try {
        const tree = await listDirectory(pp)
        setFileTree(tree)
      } catch {
        // ignore
      }
    } catch (err) {
      console.error("Failed to write to wiki:", err)
    }
  }, [project, llmConfig, setFileTree])

  const hasAssistantMessages = activeMessages.some((m) => m.role === "assistant")
  const showWriteButton = mode === "ingest" && !isStreaming && hasAssistantMessages

  return (
    <div className="flex h-full flex-row overflow-hidden">
      <ConversationSidebar />

      <div className="flex flex-1 flex-col overflow-hidden">
        {!activeConversationId ? (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="mx-auto mb-3 h-8 w-8 opacity-30" />
              <p className="text-sm">{t("chat.startNewConversation")}</p>
              <p className="mt-1 text-xs opacity-60">{t("chat.clickNewChatToBegin")}</p>
            </div>
          </div>
        ) : (
          <>
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto px-3 py-2"
            >
              <div className="flex flex-col gap-3">
                {activeMessages.map((msg, idx) => {
                  // Check if this is the last assistant message
                  const isLastAssistant = msg.role === "assistant" &&
                    !activeMessages.slice(idx + 1).some((m) => m.role === "assistant")
                  return (
                    <ChatMessage
                      key={msg.id}
                      message={msg}
                      isLastAssistant={isLastAssistant && !isStreaming}
                      onRegenerate={isLastAssistant ? handleRegenerate : undefined}
                    />
                  )
                })}
                {isStreaming && <StreamingMessage content={streamingContent} />}
                <div ref={bottomRef} />
              </div>
            </div>

            {showWriteButton && (
              <div className="border-t px-3 py-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleWriteToWiki}
                  className="w-full gap-2"
                >
                  <BookOpen className="h-4 w-4" />
                  {t("chat.writeToWiki")}
                </Button>
              </div>
            )}
          </>
        )}

        <ChatInput
          onSend={handleSend}
          onStop={handleStop}
          isStreaming={isStreaming}
          placeholder={
            mode === "ingest"
              ? t("chat.ingestPlaceholder")
              : t("chat.typeAMessage")
          }
        />
      </div>
    </div>
  )
}
