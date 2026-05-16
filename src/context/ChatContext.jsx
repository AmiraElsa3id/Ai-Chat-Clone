import { createContext, useContext, useEffect, useState } from "react"
import { modes, defaultMode } from "../utils/modeConfig"
import { checkSafety } from "../utils/promptSafety"
import { sendMessage, extractPdfText, fileToBase64 } from "../api/huggingface"
import { generateImage } from "../api/imageGen"
import { trimHistory } from "../utils/contextWindow"
import { estimateMessagesTokens, isMessageTooLarge, TOKEN_LIMIT } from "../utils/tokenCounter"
import {
  getAllSessions,
  createSession,
  updateSession,
  deleteSession,
} from "../api/sessionsApi"

const ChatContext = createContext(null)
const PDF_TEXT_CHAR_LIMIT = 3600

export function ChatProvider({ children }) {
  const [sessions, setSessions] = useState([])
  const [currentSession, setCurrentSession] = useState(null)
  const [currentMode, setCurrentMode] = useState(defaultMode)
  const [isLoading, setIsLoading] = useState(false)
  const [streamingMessage, setStreamingMessage] = useState("") // ← streaming
  const [safetyWarning, setSafetyWarning] = useState(null)
  const [error, setError] = useState(null)
  const [replyTo, setReplyTo] = useState(null)

  useEffect(() => {
    async function loadSessions() {
      try {
        const data = await getAllSessions()
        setSessions(data)
      } catch (err) {
        setError("Failed to load sessions")
        console.error(err)
      }
    }
    loadSessions()
  }, [])

  async function newChat(mode = currentMode) {
    const config = modes[mode]
    try {
      const session = await createSession("New Chat", mode, config.model)
      setSessions((prev) => [session, ...prev])
      setCurrentSession(session)
      setCurrentMode(mode)
      setSafetyWarning(null)
      setReplyTo(null)
      setError(null)
    } catch (err) {
      setError("Failed to create new chat")
      console.error(err)
    }
  }

  function loadSession(session) {
    setCurrentSession(session)
    setCurrentMode(session.mode)
    setSafetyWarning(null)
    setReplyTo(null)
    setError(null)
  }

  function changeMode(mode) {
    setCurrentMode(mode)
    setSafetyWarning(null)
  }

  // ─── Send message (text + optional file) ──────────────────────────
  async function handleSendMessage(text, attachment = null) {
    if (!text.trim() || isLoading) return

    const { isSafe, reason } = checkSafety(text)
    if (!isSafe) {
      setSafetyWarning(reason)
      return
    }
    setSafetyWarning(null)

    let session = currentSession
    if (!session) {
      const config = modes[currentMode]
      try {
        session = await createSession(text.slice(0, 40), currentMode, config.model)
        setSessions((prev) => [session, ...prev])
        setCurrentSession(session)
      } catch {
        setError("Failed to create session")
        return
      }
    }

    // ── Build user message content ──
    let userContent = text
    let userMessageMeta = {}
    const file = attachment?.file || attachment
    const selectedFileType = attachment?.type || (
      file?.type === "application/pdf" ? "pdf" : file?.type?.startsWith("image/") ? "image" : null
    )

    if (file) {
      if (selectedFileType === "pdf") {
        try {
          const pdf = await extractPdfText(file)
          const wasTruncated = pdf.text.length > PDF_TEXT_CHAR_LIMIT
          const pdfText = wasTruncated
            ? `${pdf.text.slice(0, PDF_TEXT_CHAR_LIMIT)}\n\n[PDF text truncated to fit the chat context.]`
            : pdf.text

          userContent = [
            text,
            "",
            `Attached PDF: ${file.name}`,
            `Pages with extractable text: ${pdf.extractedPageCount}/${pdf.pageCount}`,
            "```",
            pdfText,
            "```",
          ].join("\n")
          userMessageMeta = {
            attachmentName: file.name,
            attachmentType: "pdf",
            attachmentPageCount: pdf.pageCount,
            attachmentExtractedPageCount: pdf.extractedPageCount,
            attachmentTruncated: wasTruncated,
          }
        } catch (err) {
          setError(err.message || "Failed to read PDF")
          return
        }
      } else if (selectedFileType === "image") {
        try {
          const base64 = await fileToBase64(file)
          userMessageMeta = { attachmentName: file.name, attachmentType: "image", attachmentUrl: base64 }
        } catch {
          setError("Failed to read image")
          return
        }
      }
    }

    // ── Build the message for display ──
    const userMessage = {
      role: "user",
      content: userContent,
      ...userMessageMeta,
    }

    // ── Build the message for API (vision uses content array) ──
    const apiUserMessage =
      selectedFileType === "image" && userMessageMeta.attachmentUrl
        ? {
            role: "user",
            content: [
              { type: "text", text },
              {
                type: "image_url",
                image_url: { url: userMessageMeta.attachmentUrl },
              },
            ],
          }
        : { role: "user", content: userContent }

    const prevMessages = session.messages || []
    const updatedMessages = [...prevMessages, userMessage]
    const trimmedMessages = trimHistory(updatedMessages)

    if (!trimmedMessages.includes(userMessage) || isMessageTooLarge(userContent)) {
      setError("This message is too large for the current token limit. Try shortening it or using a smaller file.")
      return
    }

    if (estimateMessagesTokens(trimmedMessages) >= TOKEN_LIMIT) {
      setError("This conversation is at the token limit. Start a new chat or shorten the context.")
      return
    }

    const apiMessages = trimmedMessages.map((m) =>
        m.attachmentType === "image" && m.attachmentUrl
          ? {
              role: m.role,
              content: [
                { type: "text", text: m.content },
                { type: "image_url", image_url: { url: m.attachmentUrl } },
              ],
            }
          : { role: m.role, content: m.content }
      )
    apiMessages[apiMessages.length - 1] = apiUserMessage

    // Optimistic UI
    setCurrentSession({ ...session, messages: updatedMessages })
    setIsLoading(true)
    setStreamingMessage("")
    setError(null)

    try {
      // ── Stream the response ──
      let fullReply = ""

      await sendMessage(apiMessages, currentMode, (token, full) => {
        fullReply = full
        setStreamingMessage(full)
      })

      setStreamingMessage("")

      const assistantMessage = { role: "assistant", content: fullReply }
      const finalMessages = [...updatedMessages, assistantMessage]

      const saved = await updateSession(session.id, finalMessages)
      setCurrentSession(saved)
      setSessions((prev) => prev.map((s) => (s.id === saved.id ? saved : s)))
    } catch (err) {
      setError("Failed to get response. Please try again.")
      console.error(err)
      setStreamingMessage("")
      setCurrentSession(session)
    } finally {
      setIsLoading(false)
    }
  }

  // ─── Generate an image ─────────────────────────────────────────────
  async function handleGenerateImage(prompt) {
    if (!prompt.trim() || isLoading) return
    setSafetyWarning(null)

    let session = currentSession
    if (!session) {
      try {
        session = await createSession(prompt.slice(0, 40), "image", modes.image.model)
        setSessions((prev) => [session, ...prev])
        setCurrentSession(session)
      } catch {
        setError("Failed to create session")
        return
      }
    }

    const userMessage = { role: "user", content: `Image prompt: ${prompt}` }
    const updatedMessages = [...(session.messages || []), userMessage]
    setCurrentSession({ ...session, messages: updatedMessages })
    setIsLoading(true)
    setError(null)

    try {
      const imageUrl = await generateImage(prompt)
      const imageMessage = { role: "assistant", content: imageUrl, type: "image" }
      const finalMessages = [...updatedMessages, imageMessage]
      const saved = await updateSession(session.id, finalMessages)
      setCurrentSession(saved)
      setSessions((prev) => prev.map((s) => (s.id === saved.id ? saved : s)))
    } catch (err) {
      setError("Failed to generate image. Please try again.")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  // ─── Delete a session ──────────────────────────────────────────────
  async function handleDeleteSession(id) {
    try {
      await deleteSession(id)
      setSessions((prev) => prev.filter((s) => s.id !== id))
      if (currentSession?.id === id) setCurrentSession(null)
    } catch (err) {
      setError("Failed to delete session")
      console.error(err)
    }
  }

  return (
    <ChatContext.Provider
      value={{
        sessions,
        currentSession,
        currentMode,
        isLoading,
        streamingMessage,
        safetyWarning,
        error,
        replyTo,
        setReplyTo,
        newChat,
        loadSession,
        changeMode,
        handleSendMessage,
        handleGenerateImage,
        handleDeleteSession,
        setSafetyWarning,
        setError,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (!context) throw new Error("useChat must be used inside ChatProvider")
  return context
}
