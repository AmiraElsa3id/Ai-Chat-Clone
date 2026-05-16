import { useChat } from "../context/ChatContext"
import { ScrollArea } from "./ui/scroll-area"
import { Button } from "./ui/button"
import { Separator } from "./ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { modes } from "../utils/modeConfig"
import { Code2, Image, Lightbulb, MessageCircle, MessageSquarePlus, Palette, Trash2 } from "lucide-react"

const modeIcons = {
  general: MessageCircle,
  coding: Code2,
  reasoning: Lightbulb,
  creative: Palette,
  image: Image,
}

export default function Sidebar() {
  const {
    sessions,
    currentSession,
    newChat,
    loadSession,
    handleDeleteSession,
  } = useChat()

  return (
    <aside className="hidden h-full w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/95 text-sidebar-foreground shadow-sm backdrop-blur-xl md:flex">
      <div className="p-4">
        <div className="mb-4 flex items-center gap-3 px-1">
          <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
            <MessageCircle className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight">Chat Clone</p>
            <p className="text-xs text-muted-foreground">Workspace assistant</p>
          </div>
        </div>
        <Button onClick={() => newChat()} className="h-10 w-full justify-start gap-2 shadow-sm">
          <MessageSquarePlus className="size-4" />
          New Chat
        </Button>
      </div>

      <Separator />

      <div className="px-4 pb-2 pt-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Recent chats
        </p>
      </div>

      <ScrollArea className="flex-1 px-3 pb-4">
        {sessions.length === 0 ? (
          <p className="rounded-lg border border-dashed border-sidebar-border px-3 py-6 text-center text-xs text-muted-foreground">
            No chats yet
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {sessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                isActive={currentSession?.id === session.id}
                onLoad={() => loadSession(session)}
                onDelete={() => handleDeleteSession(session.id)}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </aside>
  )
}

function SessionItem({ session, isActive, onLoad, onDelete }) {
  const ModeIcon = modeIcons[session.mode] || MessageCircle
  const modeLabel = modes[session.mode]?.label || "Chat"

  return (
    <div
      className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 transition ${
        isActive
          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      }`}
      onClick={onLoad}
      title={session.title}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <ModeIcon className="size-4 shrink-0" aria-label={modeLabel} />
        <span className="truncate text-sm font-medium">{session.title}</span>
      </div>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className={`ml-1 shrink-0 rounded-md p-1 transition hover:bg-destructive/10 hover:text-destructive ${
                isActive
                  ? "text-sidebar-primary-foreground/70"
                  : "text-muted-foreground opacity-0 group-hover:opacity-100"
              }`}
              aria-label="Delete chat"
            >
              <Trash2 className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Delete chat</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}
