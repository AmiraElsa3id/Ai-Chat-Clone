import { useEffect, useRef } from "react"
import { useChat } from "../context/ChatContext"
import { ScrollArea } from "./ui/scroll-area"
import MessageBubble from "./MessageBubble"
import { Skeleton } from "./ui/skeleton"

export default function ChatWindow() {
  const { currentSession, isLoading, streamingMessage } = useChat()
  const bottomRef = useRef(null)
  const messages = currentSession?.messages || []

  // Auto scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading, streamingMessage])

  return (
    <ScrollArea className="h-full px-4 py-6">
      <div className="max-w-3xl mx-auto flex flex-col gap-6">

        {messages.length === 0 && !isLoading && (
          <p className="text-center text-muted-foreground text-sm mt-10">
            Send a message to start the conversation
          </p>
        )}

        {messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))}

        {/* Streaming / loading state */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-[75%] px-4 py-3 rounded-2xl rounded-bl-sm bg-muted text-sm leading-relaxed text-foreground">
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