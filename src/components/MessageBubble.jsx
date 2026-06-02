import { useState } from "react"
import Markdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { useChat } from "../context/ChatContext"
import { Bot, Check, Copy, MessageCircleReply, Square, UserRound, Volume2 } from "lucide-react"

function CodeBlock({ children, className, ...props }) {
  const match = /language-(\w+)/.exec(className || "")
  const code = String(children).replace(/\n$/, "")
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className="not-prose group relative my-3 overflow-hidden rounded-xl border border-border bg-muted/60 shadow-sm">
      {match && (
        <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-1.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {match[1]}
          </span>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground transition hover:text-foreground"
          >
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      <pre className="overflow-x-auto p-3 text-[13px] leading-relaxed">
        <code className={!match ? "text-foreground" : ""} {...props}>
          {code}
        </code>
      </pre>
    </div>
  )
}

const components = {
  code({ className, children, ...props }) {
    const isInline = !className
    if (isInline) {
      return (
        <code
          className="rounded-md bg-muted/70 px-1.5 py-0.5 text-[13px] font-medium text-foreground"
          {...props}
        >
          {children}
        </code>
      )
    }
    return <CodeBlock className={className}>{children}</CodeBlock>
  },
  h1({ children, ...props }) {
    return <h1 className="mb-2 mt-4 text-lg font-semibold tracking-tight first:mt-0" {...props}>{children}</h1>
  },
  h2({ children, ...props }) {
    return <h2 className="mb-2 mt-3.5 text-base font-semibold tracking-tight first:mt-0" {...props}>{children}</h2>
  },
  h3({ children, ...props }) {
    return <h3 className="mb-1.5 mt-3 text-sm font-semibold first:mt-0" {...props}>{children}</h3>
  },
  p({ children, ...props }) {
    return <p className="mb-3 last:mb-0 leading-relaxed" {...props}>{children}</p>
  },
  ul({ children, ...props }) {
    return <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0" {...props}>{children}</ul>
  },
  ol({ children, ...props }) {
    return <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0" {...props}>{children}</ol>
  },
  li({ children, ...props }) {
    return <li className="text-sm leading-relaxed" {...props}>{children}</li>
  },
  a({ children, href, ...props }) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
        {...props}
      >
        {children}
      </a>
    )
  },
  blockquote({ children, ...props }) {
    return (
      <blockquote
        className="mb-3 border-l-2 border-primary/30 pl-4 text-sm italic text-muted-foreground last:mb-0"
        {...props}
      >
        {children}
      </blockquote>
    )
  },
  hr(props) {
    return <hr className="my-4 border-border" {...props} />
  },
  table({ children, ...props }) {
    return (
      <div className="mb-3 overflow-x-auto last:mb-0">
        <table className="w-full text-sm" {...props}>{children}</table>
      </div>
    )
  },
  th({ children, ...props }) {
    return <th className="border border-border bg-muted/50 px-3 py-2 text-left font-medium" {...props}>{children}</th>
  },
  td({ children, ...props }) {
    return <td className="border border-border px-3 py-2" {...props}>{children}</td>
  },
  strong({ children, ...props }) {
    return <strong className="font-semibold" {...props}>{children}</strong>
  },
  em({ children, ...props }) {
    return <em className="italic" {...props}>{children}</em>
  },
}

export default function MessageBubble({ message }) {
  const isUser = message.role === "user"
  const isImage = message.type === "image"
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [copied, setCopied] = useState(false)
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

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className={`flex gap-2 sm:gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mt-1 hidden size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-sm min-[380px]:flex">
          <Bot className="size-4" />
        </div>
      )}

      <div
        className={`group relative max-w-[calc(100%-2.5rem)] rounded-2xl px-3 py-3 text-sm shadow-sm [overflow-wrap:anywhere] sm:max-w-[75%] sm:px-4 ${
          isUser
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md border border-border bg-card text-foreground"
        }`}
      >
        {isImage ? (
          <img src={message.content} alt="Generated" className="max-w-full rounded-xl" />
        ) : (
          <>
            {isUser ? (
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            ) : (
              <div className="prose-custom">
                <Markdown remarkPlugins={[remarkGfm]} components={components}>
                  {message.content}
                </Markdown>
              </div>
            )}

            <div className={`mt-2 flex flex-wrap items-center gap-1.5 opacity-100 transition sm:absolute sm:-bottom-7 sm:mt-0 sm:flex-nowrap sm:opacity-0 sm:group-hover:opacity-100 ${isUser ? "justify-end sm:right-0" : "justify-start sm:left-0"}`}>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-xs text-muted-foreground shadow-sm ring-1 ring-border transition hover:text-foreground"
                      aria-label={copied ? "Copied" : "Copy message"}
                    >
                      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{copied ? "Copied" : "Copy message"}</TooltipContent>
                </Tooltip>
              </TooltipProvider>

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
        <div className="mt-1 hidden size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary min-[380px]:flex">
          <UserRound className="size-4" />
        </div>
      )}
    </div>
  )
}
