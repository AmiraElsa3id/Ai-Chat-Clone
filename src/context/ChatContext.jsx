import { createContext, useContext, useEffect, useState } from "react"
import { modes, defaultMode } from "../utils/modeConfig"
import { checkSafety } from "../utils/promptSafety"
import { sendMessage, extractPdfText, fileToBase64 } from "../api/huggingface"
import { generateImage } from "../api/imageGen"
import {
  getAllSessions,
  createSession,
  updateSession,
  deleteSession,
} from "../api/sessionsApi"

const ChatContext = createContext(null)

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
  async function handleSendMessage(text, file = null) {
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
      } catch (err) {
        setError("Failed to create session")
        return
      }
    }

    // ── Build user message content ──
    let userContent = text
    let userMessageMeta = {}

    if (file) {
      if (file.type === "application/pdf") {
        // Extract PDF text and append to message
        try {
          const pdfText = await extractPdfText(file)
          userContent = `${text}\n\n📄 **Attached PDF: ${file.name}**\n\`\`\`\n${pdfText.slice(0, 6000)}\n\`\`\``
          userMessageMeta = { attachmentName: file.name, attachmentType: "pdf" }
        } catch (err) {
          setError("Failed to read PDF")
          return
        }
      } else if (file.type.startsWith("image/")) {
        // Convert image to base64 for vision model
        try {
          const base64 = await fileToBase64(file)
          userMessageMeta = { attachmentName: file.name, attachmentType: "image", attachmentUrl: base64 }
        } catch (err) {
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
      file?.type.startsWith("image/") && userMessageMeta.attachmentUrl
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
    const apiMessages = [
      ...prevMessages.map((m) =>
        m.attachmentType === "image" && m.attachmentUrl
          ? {
              role: m.role,
              content: [
                { type: "text", text: m.content },
                { type: "image_url", image_url: { url: m.attachmentUrl } },
              ],
            }
          : { role: m.role, content: m.content }
      ),
      apiUserMessage,
    ]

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
      } catch (err) {
        setError("Failed to create session")
        return
      }
    }

    const userMessage = { role: "user", content: `🖼️ ${prompt}` }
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