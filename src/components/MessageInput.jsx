import { useState, useRef } from "react"
import { useChat } from "../context/ChatContext"
import { Button } from "./ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { estimateTokens } from "../utils/tokenCounter"
import { FileText, Image, Loader2, Mic, Paperclip, SendHorizontal, Square, X } from "lucide-react"

const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const WHISPER_URL = "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3"

export default function MessageInput() {
  const { handleSendMessage, handleGenerateImage, currentMode, isLoading, replyTo, setReplyTo } = useChat()
  const [input, setInput] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [attachedFile, setAttachedFile] = useState(null)
  const [attachmentType, setAttachmentType] = useState("pdf")
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)
  const isImageMode = currentMode === "image"
  const tokenEstimate = estimateTokens(input)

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
      ? { file: attachedFile, type: attachmentType }
      : null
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

  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return

    const extension = file.name.split(".").pop()?.toLowerCase()
    const allowedExtensions = ["pdf", "png", "jpg", "jpeg", "webp", "gif"]
    if (!allowedExtensions.includes(extension)) {
      alert("Only PDF and image files (PNG, JPG, WEBP, GIF) are supported.")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("File must be under 10MB.")
      return
    }

    setAttachedFile(file)
    setAttachmentType(file.type === "application/pdf" || extension === "pdf" ? "pdf" : "image")
    e.target.value = ""
  }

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
    if (isTranscribing) return <Loader2 className="size-4 animate-spin" />
    if (isListening) return <Square className="size-4" />
    return <Mic className="size-4" />
  }

  function getMicTooltip() {
    if (isTranscribing) return "Transcribing..."
    if (isListening) return "Stop recording"
    return "Voice input"
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
      {replyTo && (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-sm">
          <div className="flex flex-col gap-0.5 overflow-hidden">
            <p className="text-xs font-medium text-foreground">
              {replyTo.role === "user" ? "You" : "Assistant"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {replyTo.content.slice(0, 120)}{replyTo.content.length > 120 ? "..." : ""}
            </p>
          </div>
          <button
            onClick={() => setReplyTo(null)}
            className="mt-0.5 shrink-0 rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Cancel reply"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {attachedFile && (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2 overflow-hidden">
            {attachmentType === "pdf" ? (
              <FileText className="size-4 shrink-0 text-primary" />
            ) : (
              <Image className="size-4 shrink-0 text-primary" />
            )}
            <p className="truncate text-xs text-foreground">{attachedFile.name}</p>
            <p className="shrink-0 text-xs text-muted-foreground">
              ({(attachedFile.size / 1024).toFixed(0)} KB)
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Type
              <select
                value={attachmentType}
                onChange={(e) => setAttachmentType(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="pdf">PDF document</option>
                <option value="image">Image</option>
              </select>
            </label>
            <button
              onClick={() => setAttachedFile(null)}
              className="shrink-0 rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label="Remove attachment"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex items-end gap-2 rounded-2xl border border-border bg-card px-3 py-3 shadow-lg shadow-black/5">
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
                    aria-label="Attach PDF or image"
                  >
                    <Paperclip className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Attach PDF or image</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </>
        )}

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
              : "Type a message..."
          }
          disabled={isLoading}
          rows={1}
          className="max-h-40 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-50"
          style={{ minHeight: "24px" }}
          onInput={(e) => {
            e.target.style.height = "auto"
            e.target.style.height = e.target.scrollHeight + "px"
          }}
        />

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
                      ? "text-rose-500 animate-pulse"
                      : isTranscribing
                      ? "text-amber-500"
                      : "text-muted-foreground"
                  }`}
                  aria-label={getMicTooltip()}
                >
                  {getMicIcon()}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{getMicTooltip()}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="shrink-0 shadow-sm"
                aria-label={isImageMode ? "Generate image" : "Send message"}
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : isImageMode ? (
                  <Image className="size-4" />
                ) : (
                  <SendHorizontal className="size-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isImageMode ? "Generate image" : "Send message"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="flex justify-between px-1">
        {isTranscribing ? (
          <p className="text-xs text-amber-500">Transcribing your voice...</p>
        ) : (
          <span />
        )}
        {input && (
          <p className="text-right text-xs text-muted-foreground">
            ~{tokenEstimate} tokens in this message
          </p>
        )}
      </div>
    </div>
  )
}
