import { useChat } from "../context/ChatContext"
import { Badge } from "./ui/badge"
import { modes } from "../utils/modeConfig"

export default function ModeSelector() {
  const { currentMode, changeMode, isLoading } = useChat()

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {Object.entries(modes).map(([key, config]) => (
        <button
          key={key}
          onClick={() => changeMode(key)}
          disabled={isLoading}
          className="focus:outline-none"
        >
          <Badge
            variant={currentMode === key ? "default" : "outline"}
            className={`cursor-pointer transition-all text-xs px-3 py-1 ${
              currentMode === key
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted"
            } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {config.icon} {config.label}
          </Badge>
        </button>
      ))}
    </div>
  )
}