import { useChat } from "../context/ChatContext"
import { Alert, AlertDescription } from "./ui/alert"

export default function SafetyBanner({ message, type }) {
  const { setSafetyWarning, setError } = useChat()

  const dismiss = () => {
    if (type === "safety") setSafetyWarning(null)
    if (type === "error") setError(null)
  }

  const styles = {
    safety: "border-yellow-500/50 bg-yellow-500/10 text-yellow-400",
    error: "border-red-500/50 bg-red-500/10 text-red-400",
  }

  const icons = {
    safety: "⚠️",
    error: "❌",
  }

  return (
    <Alert className={`mx-4 mt-2 ${styles[type]}`}>
      <AlertDescription className="flex items-center justify-between">
        <span>
          {icons[type]} {message}
        </span>
        <button
          onClick={dismiss}
          className="ml-4 text-xs opacity-70 hover:opacity-100 transition"
        >
          ✕ dismiss
        </button>
      </AlertDescription>
    </Alert>
  )
}
