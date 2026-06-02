import { useChat } from "./context/ChatContext"
import Sidebar, { MobileSidebar } from "./components/Sidebar"
import ChatWindow from "./components/ChatWindow"
import MessageInput from "./components/MessageInput"
import ModeSelector from "./components/ModeSelector"
import SafetyBanner from "./components/SafetyBanner"
import TokenCounter from "./components/TokenCounter"
import ThemeToggle from "./components/ThemeToggle"
import { Button } from "./components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "./components/ui/sheet"
import { Menu, MessageSquarePlus, Sparkles } from "lucide-react"

export default function App() {
  const { currentSession, safetyWarning, error } = useChat()

  return (
    <div className="flex min-h-dvh overflow-hidden bg-background text-foreground">
      <Sidebar />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,color-mix(in_oklch,var(--primary)_12%,transparent),transparent_34%),linear-gradient(180deg,color-mix(in_oklch,var(--muted)_44%,transparent),transparent_32%)]" />

        <header className="sticky top-0 z-30 flex shrink-0 flex-col gap-3 border-b border-border/80 bg-background/95 px-3 py-3 shadow-sm backdrop-blur-xl sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="bg-background/70 md:hidden"
                  aria-label="Open chat history"
                >
                  <Menu className="size-4" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[min(88vw,20rem)] gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
              >
                <MobileSidebar />
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <p className="text-sm font-semibold tracking-tight">AI Chat</p>
              </div>
              <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                Choose a mode, keep context visible, and move fast.
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-1 lg:justify-end lg:gap-3">
            <ModeSelector />
            <TokenCounter />
            <ThemeToggle />
          </div>
        </header>

        <div className="relative z-10">
          {safetyWarning && <SafetyBanner message={safetyWarning} type="safety" />}
          {error && <SafetyBanner message={error} type="error" />}
        </div>

        <div className="relative z-10 min-h-0 flex-1 overflow-hidden">
          {currentSession ? <ChatWindow /> : <WelcomeScreen />}
        </div>

        <div className="relative z-10 border-t border-border/80 bg-background/80 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:p-4">
          <MessageInput />
        </div>
      </div>
    </div>
  )
}

function WelcomeScreen() {
  const { newChat } = useChat()

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 flex size-14 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
        <MessageSquarePlus className="size-7 text-primary" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Start a focused conversation
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        Pick a mode above for general help, coding, reasoning, creative work, or image generation.
      </p>
      <button
        onClick={() => newChat()}
        className="mt-7 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MessageSquarePlus className="size-4" />
        Start New Chat
      </button>
    </div>
  )
}
