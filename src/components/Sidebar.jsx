import { useChat } from "../context/ChatContext"
import { ScrollArea } from "./ui/scroll-area"
import { Button } from "./ui/button"
import { Separator } from "./ui/separator"
import { SheetClose } from "./ui/sheet"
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
  return (
    <aside className="hidden h-dvh w-80 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/95 text-sidebar-foreground shadow-sm backdrop-blur-xl md:flex">
      <SidebarContent />
    </aside>
  )
}

export function MobileSidebar() {
  return <SidebarContent isMobile />
}

function SidebarContent({ isMobile = false }) {
  const {
    sessions,
    currentSession,
    newChat,
    loadSession,
    handleDeleteSession,
  } = useChat()
  const newChatButton = (
    <Button onClick={() => newChat()} className="h-10 w-full justify-start gap-2 shadow-sm">
      <MessageSquarePlus className="size-4" />
      New Chat
    </Button>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 p-4">
        <div className="mb-4 flex items-center gap-3 px-1 pr-10 md:pr-1">
          <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
            <MessageCircle className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight">Chat Clone</p>
            <p className="text-xs text-muted-foreground">Workspace assistant</p>
          </div>
        </div>
        {isMobile ? <SheetClose asChild>{newChatButton}</SheetClose> : newChatButton}
      </div>

      <Separator />

      <div className="shrink-0 px-4 pb-2 pt-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Recent chats
        </p>
      </div>

      <ScrollArea className="min-h-0 flex-1 px-3 pb-4">
        {sessions.length === 0 ? (
          <p className="mx-1 rounded-lg border border-dashed border-sidebar-border px-3 py-6 text-center text-xs text-muted-foreground">
            No chats yet
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <TooltipProvider>
              {sessions.map((session) => (
                <SessionItem
                  key={session.id}
                  session={session}
                  isActive={currentSession?.id === session.id}
                  onLoad={() => loadSession(session)}
                  onDelete={() => handleDeleteSession(session.id)}
                  closeOnAction={isMobile}
                />
              ))}
            </TooltipProvider>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

function SessionItem({ session, isActive, onLoad, onDelete, closeOnAction = false }) {
  const ModeIcon = modeIcons[session.mode] || MessageCircle
  const modeLabel = modes[session.mode]?.label || "Chat"
  const content = (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <ModeIcon className="size-4 shrink-0" aria-label={modeLabel} />
        <span className="min-w-0 truncate text-sm font-medium">{session.title}</span>
      </div>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${
              isActive
                ? "border-white/25 bg-white/10 text-sidebar-primary-foreground hover:bg-white/20"
                : "border-destructive/25 bg-destructive/10 text-destructive hover:bg-destructive/15"
            }`}
            aria-label="Delete chat"
          >
            <Trash2 className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Delete chat</TooltipContent>
      </Tooltip>
    </>
  )

  const itemClassName = `group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-3 py-2 text-left transition ${
    isActive
      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
  }`

  if (closeOnAction) {
    return (
      <SheetClose asChild>
        <div
          className={itemClassName}
          onClick={onLoad}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onLoad()
            }
          }}
          role="button"
          tabIndex={0}
          title={session.title}
        >
          {content}
        </div>
      </SheetClose>
    )
  }

  return (
    <div
      className={itemClassName}
      onClick={onLoad}
      title={session.title}
    >
      {content}
    </div>
  )
}
