import { useEffect, useRef, useState } from "react"
import { useChat } from "../context/ChatContext"
import { modes } from "../utils/modeConfig"
import { Check, ChevronDown, Code2, Image, Lightbulb, MessageCircle, Palette } from "lucide-react"

const modeIcons = {
  general: MessageCircle,
  coding: Code2,
  reasoning: Lightbulb,
  creative: Palette,
  image: Image,
}

export default function ModeSelector() {
  const { currentMode, changeMode, isLoading } = useChat()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)
  const CurrentIcon = modeIcons[currentMode] || MessageCircle
  const currentLabel = modes[currentMode]?.label || "General"

  useEffect(() => {
    function handleClick(event) {
      if (!menuRef.current?.contains(event.target)) setIsOpen(false)
    }

    document.addEventListener("click", handleClick)
    return () => document.removeEventListener("click", handleClick)
  }, [])

  function handleModeChange(mode) {
    changeMode(mode)
    setIsOpen(false)
  }

  return (
    <>
      <div ref={menuRef} className="relative min-w-0 flex-1 xl:hidden">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          disabled={isLoading}
          className="flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-muted/45 px-2.5 text-xs font-medium text-foreground shadow-sm transition hover:border-primary/45 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-label="Select chat mode"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <CurrentIcon className="size-3.5 shrink-0" />
            <span className="truncate">{currentLabel}</span>
          </span>
          <ChevronDown className={`size-3.5 shrink-0 text-muted-foreground transition ${isOpen ? "rotate-180" : ""}`} />
        </button>

        {isOpen && (
          <div
            className="absolute left-0 top-full z-50 mt-2 w-48 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl"
            role="menu"
          >
            {Object.entries(modes).map(([key, config]) => {
              const Icon = modeIcons[key] || MessageCircle
              const isActive = currentMode === key

              return (
                <button
                  key={key}
                  type="button"
                  onPointerDown={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    handleModeChange(key)
                  }}
                  className={`flex h-9 w-full items-center justify-between gap-2 rounded-md px-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  role="menuitem"
                  aria-current={isActive ? "true" : undefined}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{config.label}</span>
                  </span>
                  {isActive && <Check className="size-3.5 shrink-0" />}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted/45 p-1 [scrollbar-width:none] xl:flex xl:flex-none [&::-webkit-scrollbar]:hidden">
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
              aria-label={`${config.label} mode`}
            >
              <Icon className="size-3.5" />
              <span>{config.label}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}
