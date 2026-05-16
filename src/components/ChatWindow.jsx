import { useEffect, useMemo, useRef } from "react"
import { useChat } from "../context/ChatContext"
import { ScrollArea } from "./ui/scroll-area"
import MessageBubble from "./MessageBubble"
import { Skeleton } from "./ui/skeleton"
import { MessageCircle } from "lucide-react"

export default function ChatWindow() {
  const { currentSession, isLoading, streamingMessage } = useChat()
  const bottomRef = useRef(null)
  const messages = useMemo(() => currentSession?.messages || [], [currentSession?.messages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading, streamingMessage])

  return (
    <ScrollArea className="h-full px-4 py-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-7">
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

        {messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-[82%] rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 text-sm leading-relaxed text-foreground shadow-sm sm:max-w-[75%]">
              {streamingMessage ? (
                <p className="whitespace-pre-wrap">{streamingMessage}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-4/5 rounded-lg" />
                  <Skeleton className="h-4 w-3/5 rounded-lg" />
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  )
}
