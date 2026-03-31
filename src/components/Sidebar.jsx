import { useChat } from "../context/ChatContext"
import { ScrollArea } from "./ui/scroll-area"
import { Button } from "./ui/button"
import { Separator } from "./ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { modes } from "../utils/modeConfig"

export default function Sidebar() {
  const {
    sessions,
    currentSession,
    newChat,
    loadSession,
    handleDeleteSession,
  } = useChat()

  return (
    <div className="w-64 h-full flex flex-col bg-sidebar border-r border-border shrink-0">
      
      {/* ── Header ── */}
      <div className="p-4">
        <Button
          onClick={() => newChat()}
          className="w-full"
          variant="outline"
        >
          + New Chat
        </Button>
      </div>

      <Separator />

      {/* ── Session List ── */}
      <ScrollArea className="flex-1 px-2 py-2">
        {sessions.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center mt-4">
            No chats yet
          </p>
        ) : (
          <div className="flex flex-col gap-1">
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
    </div>
  )
}

function SessionItem({ session, isActive, onLoad, onDelete }) {
  const modeIcon = modes[session.mode]?.icon || "💬"

  return (
    <div
      className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors ${
        isActive
          ? "bg-primary/20 text-foreground"
          : "hover:bg-muted text-muted-foreground hover:text-foreground"
      }`}
      onClick={onLoad}
    >
      {/* Icon + Title */}
      <div className="flex items-center gap-2 overflow-hidden">
        <span className="text-sm">{modeIcon}</span>
        <span className="text-sm truncate">{session.title}</span>
      </div>

      {/* Delete button — only shows on hover */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition text-xs ml-1 shrink-0"
            >
              🗑️
            </button>
          </TooltipTrigger>
          <TooltipContent>Delete chat</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}