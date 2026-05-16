import { useChat } from "../context/ChatContext"
import { modes } from "../utils/modeConfig"
import { Code2, Image, Lightbulb, MessageCircle, Palette } from "lucide-react"

const modeIcons = {
  general: MessageCircle,
  coding: Code2,
  reasoning: Lightbulb,
  creative: Palette,
  image: Image,
}

export default function ModeSelector() {
  const { currentMode, changeMode, isLoading } = useChat()

  return (
    <div className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted/45 p-1">
      {Object.entries(modes).map(([key, config]) => {
        const Icon = modeIcons[key] || MessageCircle
        const isActive = currentMode === key

        return (
          <button
            key={key}
            onClick={() => changeMode(key)}
            disabled={isLoading}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background/70 hover:text-foreground"
            } ${isLoading ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <Icon className="size-3.5" />
            <span>{config.label}</span>
          </button>
        )
      })}
    </div>
  )
}
