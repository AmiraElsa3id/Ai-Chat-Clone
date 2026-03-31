import { useChat } from "./context/ChatContext"
import Sidebar from "./components/Sidebar"
import ChatWindow from "./components/ChatWindow"
import MessageInput from "./components/MessageInput"
import ModeSelector from "./components/ModeSelector"
import SafetyBanner from "./components/SafetyBanner"
import TokenCounter from "./components/TokenCounter"

export default function App() {
  const { currentSession, isLoading, safetyWarning, error } = useChat()

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      
      {/* ── Sidebar ── */}
      <Sidebar />

      {/* ── Main Area ── */}
      <div className="flex flex-col flex-1 overflow-hidden">

        {/* ── Top Bar ── */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border">
          <ModeSelector />
          <TokenCounter />
        </div>

        {/* ── Safety / Error Banners ── */}
        {safetyWarning && <SafetyBanner message={safetyWarning} type="safety" />}
        {error && <SafetyBanner message={error} type="error" />}

        {/* ── Chat Window ── */}
        <div className="flex-1 overflow-hidden">
          {currentSession ? (
            <ChatWindow />
          ) : (
            <WelcomeScreen />
          )}
        </div>

        {/* ── Input Bar ── */}
        <div className="border-t border-border p-4">
          <MessageInput />
        </div>

      </div>
    </div>
  )
}

// ── Welcome screen when no chat is selected ──
function WelcomeScreen() {
  const { newChat } = useChat()
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground">
      <h1 className="text-3xl font-bold text-foreground">AI Chat</h1>
      <p className="text-sm">Select a mode and start chatting</p>
      <button
        onClick={() => newChat()}
        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition"
      >
        Start New Chat
      </button>
    </div>
  )
}