import { createContext, useContext, useEffect, useReducer, useRef } from "react"
import { modes, defaultMode, supportsVision } from "../utils/modeConfig"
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

let nextId = 1
function generateId() {
  return `msg_${Date.now()}_${nextId++}`
}

function generateTitle(text) {
  const cleaned = text.replace(/\n/g, " ").trim()
  return cleaned.length > 40 ? cleaned.slice(0, 40) + "..." : cleaned
}

const initialState = {
  sessions: [],
  currentSession: null,
  currentMode: defaultMode,
  isLoading: false,
  streamingMessage: "",
  safetyWarning: null,
  error: null,
  replyTo: null,
}

function reducer(state, action) {
  switch (action.type) {
    case "SET_SESSIONS":
      return { ...state, sessions: action.payload }
    case "ADD_SESSION":
      return { ...state, sessions: [action.payload, ...state.sessions] }
    case "UPDATE_SESSION":
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === action.payload.id ? action.payload : s
        ),
        currentSession:
          state.currentSession?.id === action.payload.id
            ? action.payload
            : state.currentSession,
      }
    case "REMOVE_SESSION":
      return {
        ...state,
        sessions: state.sessions.filter((s) => s.id !== action.payload),
        currentSession:
          state.currentSession?.id === action.payload
            ? null
            : state.currentSession,
      }
    case "SET_CURRENT_SESSION":
      return { ...state, currentSession: action.payload }
    case "SET_CURRENT_MODE":
      return { ...state, currentMode: action.payload }
    case "SET_LOADING":
      return { ...state, isLoading: action.payload }
    case "SET_STREAMING":
      return { ...state, streamingMessage: action.payload }
    case "SET_SAFETY_WARNING":
      return { ...state, safetyWarning: action.payload }
    case "SET_ERROR":
      return { ...state, error: action.payload }
    case "SET_REPLY_TO":
      return { ...state, replyTo: action.payload }
    default:
      return state
  }
}

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const abortRef = useRef(null)

  useEffect(() => {
    async function loadSessions() {
      try {
        const data = await getAllSessions()
        dispatch({ type: "SET_SESSIONS", payload: data })
      } catch (err) {
        dispatch({ type: "SET_ERROR", payload: "Failed to load sessions" })
        console.error(err)
      }
    }
    loadSessions()
  }, [])

  async function newChat(mode = state.currentMode) {
    const config = modes[mode]
    try {
      const session = await createSession("New Chat", mode, config.model)
      dispatch({ type: "ADD_SESSION", payload: session })
      dispatch({ type: "SET_CURRENT_SESSION", payload: session })
      dispatch({ type: "SET_CURRENT_MODE", payload: mode })
      dispatch({ type: "SET_SAFETY_WARNING", payload: null })
      dispatch({ type: "SET_REPLY_TO", payload: null })
      dispatch({ type: "SET_ERROR", payload: null })
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: "Failed to create new chat" })
      console.error(err)
    }
  }

  function loadSession(session) {
    dispatch({ type: "SET_CURRENT_SESSION", payload: session })
    dispatch({ type: "SET_CURRENT_MODE", payload: session.mode })
    dispatch({ type: "SET_SAFETY_WARNING", payload: null })
    dispatch({ type: "SET_REPLY_TO", payload: null })
    dispatch({ type: "SET_ERROR", payload: null })
  }

  function changeMode(mode) {
    dispatch({ type: "SET_CURRENT_MODE", payload: mode })
    dispatch({ type: "SET_SAFETY_WARNING", payload: null })
  }

  function cancelStream() {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    dispatch({ type: "SET_LOADING", payload: false })
    dispatch({ type: "SET_STREAMING", payload: "" })
  }

  async function handleSendMessage(text, file = null) {
    if (!text.trim() || state.isLoading) return
    const safetyResult = checkSafety(text)
    if (!safetyResult.isSafe) {
      dispatch({ type: "SET_SAFETY_WARNING", payload: safetyResult.reason })
      return
    }
    dispatch({ type: "SET_SAFETY_WARNING", payload: null })
    dispatch({ type: "SET_ERROR", payload: null })

    let session = state.currentSession
    if (!session) {
      const config = modes[state.currentMode]
      try {
        session = await createSession(generateTitle(text), state.currentMode, config.model)
        dispatch({ type: "ADD_SESSION", payload: session })
        dispatch({ type: "SET_CURRENT_SESSION", payload: session })
      } catch {
        dispatch({ type: "SET_ERROR", payload: "Failed to create session" })
        return
      }
    }

    let userContent = text
    let userMessageMeta = {}

    if (file) {
      const actualFile = file.file || file
      const fileType = file.type || (actualFile.type === "application/pdf" ? "pdf" : "image")

      if (fileType === "pdf") {
        try {
          const pdfText = await extractPdfText(actualFile)
          userContent = `${text}\n\nAttached PDF: ${actualFile.name}\n\`\`\`\n${pdfText.slice(0, 6000)}\n\`\`\``
          userMessageMeta = { attachmentName: actualFile.name, attachmentType: "pdf" }
        } catch {
          dispatch({ type: "SET_ERROR", payload: "Failed to read PDF" })
          return
        }
      } else if (fileType === "image") {
        const config = modes[state.currentMode]
        if (config && !supportsVision(config.model)) {
          dispatch({ type: "SET_ERROR", payload: `"${actualFile.name}" is an image, but the ${config.label} mode uses a text-only model. Try uploading a PDF instead, or switch to a mode with a vision-capable model.` })
          return
        }
        try {
          const base64 = await fileToBase64(actualFile)
          userMessageMeta = { attachmentName: actualFile.name, attachmentType: "image", attachmentUrl: base64 }
        } catch {
          dispatch({ type: "SET_ERROR", payload: "Failed to read image" })
          return
        }
      }
    }

    const userMessage = {
      id: generateId(),
      role: "user",
      content: userContent,
      ...userMessageMeta,
    }

    const apiUserMessage =
      userMessageMeta.attachmentType === "image" && userMessageMeta.attachmentUrl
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

    if (!trimmedMessages.find((m) => m.id === userMessage.id) || isMessageTooLarge(userContent)) {
      dispatch({ type: "SET_ERROR", payload: "This message is too large for the current token limit. Try shortening it or using a smaller file." })
      return
    }

    if (estimateMessagesTokens(trimmedMessages) >= TOKEN_LIMIT) {
      dispatch({ type: "SET_ERROR", payload: "This conversation is at the token limit. Start a new chat or shorten the context." })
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

    dispatch({ type: "SET_CURRENT_SESSION", payload: { ...session, messages: updatedMessages } })
    dispatch({ type: "SET_LOADING", payload: true })
    dispatch({ type: "SET_STREAMING", payload: "" })

    const controller = new AbortController()
    abortRef.current = controller

    try {
      let fullReply = ""

      await sendMessage(apiMessages, state.currentMode, (token, full) => {
        fullReply = full
        dispatch({ type: "SET_STREAMING", payload: full })
      }, controller.signal)

      if (controller.signal.aborted) return

      dispatch({ type: "SET_STREAMING", payload: "" })

      const assistantMessage = { id: generateId(), role: "assistant", content: fullReply }
      const finalMessages = [...updatedMessages, assistantMessage]

      const shouldRename = session.title === "New Chat"
      const title = shouldRename ? generateTitle(text) : undefined
      const saved = await updateSession(session.id, finalMessages, title)
      dispatch({ type: "UPDATE_SESSION", payload: saved })
    } catch (err) {
      if (err.name === "AbortError") return
      const msg = err.message || ""
      if (msg.includes("does not support image input")) {
        dispatch({ type: "SET_ERROR", payload: "This model does not support images. Attach a PDF instead or use a vision-capable model." })
      } else {
        dispatch({ type: "SET_ERROR", payload: msg || "Failed to get response" })
      }
      console.error(err)
      dispatch({ type: "SET_STREAMING", payload: "" })
      dispatch({ type: "SET_CURRENT_SESSION", payload: session })
    } finally {
      abortRef.current = null
      dispatch({ type: "SET_LOADING", payload: false })
    }
  }

  async function handleGenerateImage(prompt) {
    if (!prompt.trim() || state.isLoading) return
    dispatch({ type: "SET_SAFETY_WARNING", payload: null })
    dispatch({ type: "SET_ERROR", payload: null })

    let session = state.currentSession
    if (!session) {
      try {
        session = await createSession(generateTitle(prompt), "image", modes.image.model)
        dispatch({ type: "ADD_SESSION", payload: session })
        dispatch({ type: "SET_CURRENT_SESSION", payload: session })
      } catch {
        dispatch({ type: "SET_ERROR", payload: "Failed to create session" })
        return
      }
    }

    const userMessage = { id: generateId(), role: "user", content: `Image prompt: ${prompt}` }
    const updatedMessages = [...(session.messages || []), userMessage]
    dispatch({ type: "SET_CURRENT_SESSION", payload: { ...session, messages: updatedMessages } })
    dispatch({ type: "SET_LOADING", payload: true })

    try {
      const imageUrl = await generateImage(prompt)
      const imageMessage = { id: generateId(), role: "assistant", content: imageUrl, type: "image" }
      const finalMessages = [...updatedMessages, imageMessage]
      const saved = await updateSession(session.id, finalMessages)
      dispatch({ type: "UPDATE_SESSION", payload: saved })
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message || "Failed to generate image. Please try again." })
      console.error(err)
    } finally {
      dispatch({ type: "SET_LOADING", payload: false })
    }
  }

  async function handleDeleteSession(id) {
    try {
      await deleteSession(id)
      dispatch({ type: "REMOVE_SESSION", payload: id })
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: "Failed to delete session" })
      console.error(err)
    }
  }

  return (
    <ChatContext.Provider
      value={{
        sessions: state.sessions,
        currentSession: state.currentSession,
        currentMode: state.currentMode,
        isLoading: state.isLoading,
        streamingMessage: state.streamingMessage,
        safetyWarning: state.safetyWarning,
        error: state.error,
        replyTo: state.replyTo,
        setReplyTo: (payload) => dispatch({ type: "SET_REPLY_TO", payload }),
        setSafetyWarning: (payload) => dispatch({ type: "SET_SAFETY_WARNING", payload }),
        setError: (payload) => dispatch({ type: "SET_ERROR", payload }),
        newChat,
        loadSession,
        changeMode,
        handleSendMessage,
        handleGenerateImage,
        handleDeleteSession,
        cancelStream,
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
