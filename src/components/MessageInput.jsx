import { useState, useRef } from "react"
import { useChat } from "../context/ChatContext"
import { Button } from "./ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { estimateTokens } from "../utils/tokenCounter"

const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const WHISPER_URL = "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3"

export default function MessageInput() {
  const { handleSendMessage, handleGenerateImage, currentMode, isLoading, replyTo, setReplyTo } = useChat()
  const [input, setInput] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [attachedFile, setAttachedFile] = useState(null) // ← file state
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)
  const isImageMode = currentMode === "image"
  const tokenEstimate = estimateTokens(input)

  // ── Send message ──
  async function handleSend() {
    if (!input.trim() || isLoading) return
    let text = input.trim()

    if (replyTo) {
      const who = replyTo.role === "user" ? "You" : "Assistant"
      const quoted = replyTo.content.slice(0, 100) + (replyTo.content.length > 100 ? "..." : "")
      text = `> [${who}]: ${quoted}\n\n${text}`
      setReplyTo(null)
    }

    setInput("")
    resetTextareaHeight()
    const fileToSend = attachedFile
    setAttachedFile(null)

    if (isImageMode) {
      await handleGenerateImage(text)
    } else {
      await handleSendMessage(text, fileToSend)
    }
  }

  function resetTextareaHeight() {
    if (textareaRef.current) textareaRef.current.style.height = "auto"
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // ── File attachment ──
  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return

    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif"]
    if (!allowed.includes(file.type)) {
      alert("Only PDF and image files (PNG, JPG, WEBP, GIF) are supported.")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("File must be under 10MB.")
      return
    }

    setAttachedFile(file)
    e.target.value = "" // reset so same file can be reattached
  }

  // ── Voice recording ──
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: "audio/webm" })
        await transcribeAudio(blob)
      }

      recorder.start()
      recorderRef.current = recorder
      setIsListening(true)
    } catch (err) {
      console.error("Mic access denied:", err)
      alert("Microphone access was denied.")
    }
  }

  function stopRecording() {
    recorderRef.current?.stop()
    setIsListening(false)
  }

  function toggleListening() {
    isListening ? stopRecording() : startRecording()
  }

  async function transcribeAudio(blob) {
    setIsTranscribing(true)
    try {
      const res = await fetch(WHISPER_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${HF_TOKEN}` },
        body: blob,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Transcription failed")
      }

      const data = await res.json()
      const transcript = data.text?.trim()
      if (transcript) {
        setInput((prev) => (prev ? prev + " " + transcript : transcript))
        setTimeout(() => textareaRef.current?.focus(), 50)
      }
    } catch (err) {
      console.error("Whisper error:", err)
      alert("Transcription failed: " + err.message)
    } finally {
      setIsTranscribing(false)
    }
  }

  function getMicIcon() {
    if (isTranscribing) return "⏳"
    if (isListening) return "🔴"
    return "🎙️"
  }

  function getMicTooltip() {
    if (isTranscribing) return "Transcribing..."
    if (isListening) return "Stop recording"
    return "Voice input"
  }

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-2">

      {/* ── Reply quote bar ── */}
      {replyTo && (
        <div className="flex items-start justify-between gap-2 bg-muted border-l-2 border-primary px-3 py-2 rounded-lg">
          <div className="flex flex-col gap-0.5 overflow-hidden">
            <p className="text-xs font-medium text-foreground">
              {replyTo.role === "user" ? "You" : "Assistant"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {replyTo.content.slice(0, 120)}{replyTo.content.length > 120 ? "..." : ""}
            </p>
          </div>
          <button
            onClick={() => setReplyTo(null)}
            className="text-xs text-muted-foreground hover:text-foreground shrink-0 mt-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Attached file preview ── */}
      {attachedFile && (
        <div className="flex items-center justify-between gap-2 bg-muted border-l-2 border-blue-400 px-3 py-2 rounded-lg">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="text-sm">{attachedFile.type === "application/pdf" ? "📄" : "🖼️"}</span>
            <p className="text-xs text-foreground truncate">{attachedFile.name}</p>
            <p className="text-xs text-muted-foreground shrink-0">
              ({(attachedFile.size / 1024).toFixed(0)} KB)
            </p>
          </div>
          <button
            onClick={() => setAttachedFile(null)}
            className="text-xs text-muted-foreground hover:text-foreground shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex items-end gap-2 bg-muted rounded-2xl px-4 py-3">

        {/* ── File attach button — hidden in image mode ── */}
        {!isImageMode && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    📎
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Attach PDF or image</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </>
        )}

        {/* ── Textarea ── */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            replyTo
              ? "Write your reply..."
              : isImageMode
              ? "Describe the image you want to generate..."
              : "Type a message... (Enter to send, Shift+Enter for new line)"
          }
          disabled={isLoading}
          rows={1}
          className="flex-1 bg-transparent resize-none outline-none text-sm text-foreground placeholder:text-muted-foreground max-h-40 overflow-y-auto disabled:opacity-50"
          style={{ minHeight: "24px" }}
          onInput={(e) => {
            e.target.style.height = "auto"
            e.target.style.height = e.target.scrollHeight + "px"
          }}
        />

        {/* ── Mic Button ── */}
        {!isImageMode && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleListening}
                  disabled={isLoading || isTranscribing}
                  className={`shrink-0 ${
                    isListening
                      ? "text-red-400 animate-pulse"
                      : isTranscribing
                      ? "text-yellow-400 animate-pulse"
                      : "text-muted-foreground"
                  }`}
                >
                  {getMicIcon()}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{getMicTooltip()}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        {/* ── Send Button ── */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="shrink-0"
              >
                {isLoading ? "⏳" : isImageMode ? "🎨" : "➤"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isImageMode ? "Generate image" : "Send message"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Token estimate + transcribing indicator ── */}
      <div className="flex justify-between px-1">
        {isTranscribing ? (
          <p className="text-xs text-yellow-500">Transcribing your voice...</p>
        ) : (
          <span />
        )}
        {input && (
          <p className="text-xs text-muted-foreground text-right">
            ~{tokenEstimate} tokens in this message
          </p>
        )}
      </div>
    </div>
  )
}