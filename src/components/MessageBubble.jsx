import { useState } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { useChat } from "../context/ChatContext"
import { Bot, MessageCircleReply, Square, UserRound, Volume2 } from "lucide-react"

export default function MessageBubble({ message }) {
  const isUser = message.role === "user"
  const isImage = message.type === "image"
  const [isSpeaking, setIsSpeaking] = useState(false)
  const { setReplyTo } = useChat()

  function handleTTS() {
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }

    const utterance = new SpeechSynthesisUtterance(message.content)
    utterance.onend = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utterance)
    setIsSpeaking(true)
  }

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-sm">
          <Bot className="size-4" />
        </div>
      )}

      <div
        className={`group relative max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[75%] ${
          isUser
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md border border-border bg-card text-foreground"
        }`}
      >
        {isImage ? (
          <img src={message.content} alt="Generated" className="max-w-full rounded-xl" />
        ) : (
          <>
            <p className="whitespace-pre-wrap">{message.content}</p>

            <div className={`absolute -bottom-7 flex items-center gap-1.5 opacity-0 transition group-hover:opacity-100 ${isUser ? "right-0" : "left-0"}`}>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setReplyTo(message)}
                      className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-xs text-muted-foreground shadow-sm ring-1 ring-border transition hover:text-foreground"
                      aria-label="Reply to this message"
                    >
                      <MessageCircleReply className="size-3" />
                      Reply
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Reply to this message</TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {!isUser && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={handleTTS}
                        className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-xs text-muted-foreground shadow-sm ring-1 ring-border transition hover:text-foreground"
                        aria-label={isSpeaking ? "Stop speaking" : "Read aloud"}
                      >
                        {isSpeaking ? <Square className="size-3" /> : <Volume2 className="size-3" />}
                        {isSpeaking ? "Stop" : "Listen"}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{isSpeaking ? "Stop speaking" : "Read aloud"}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </>
        )}
      </div>

      {isUser && (
        <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UserRound className="size-4" />
        </div>
      )}
    </div>
  )
}
