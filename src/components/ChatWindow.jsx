import { useEffect, useMemo, useRef } from "react"
import { useChat } from "../context/ChatContext"
import { ScrollArea } from "./ui/scroll-area"
import MessageBubble from "./MessageBubble"
import { Skeleton } from "./ui/skeleton"
import { Button } from "./ui/button"
import { MessageCircle, Square } from "lucide-react"

export default function ChatWindow() {
  const { currentSession, isLoading, streamingMessage, cancelStream } = useChat()
  const bottomRef = useRef(null)
  const messages = useMemo(() => currentSession?.messages || [], [currentSession?.messages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading, streamingMessage])

  return (
    <ScrollArea className="h-full px-3 py-4 sm:px-4 sm:py-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 sm:gap-7">
        {messages.length === 0 && !isLoading && (
          <div className="mt-16 flex flex-col items-center text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
              <MessageCircle className="size-6 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">Ready when you are</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Send a message to start the conversation.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-[calc(100%-2.75rem)] rounded-2xl rounded-bl-md border border-border bg-card px-3 py-3 text-sm leading-relaxed text-foreground shadow-sm sm:max-w-[75%] sm:px-4">
              {streamingMessage ? (
                <p className="whitespace-pre-wrap">{streamingMessage}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-4/5 rounded-lg" />
                  <Skeleton className="h-4 w-3/5 rounded-lg" />
                </div>
              )}
              <div className="mt-3 flex justify-end">
                <Button
                  onClick={cancelStream}
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Square className="size-3" />
                  Stop
                </Button>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  )
}
