import { useChat } from "../context/ChatContext"
import { Alert, AlertDescription } from "./ui/alert"
import { AlertTriangle, OctagonAlert, X } from "lucide-react"

export default function SafetyBanner({ message, type }) {
  const { setSafetyWarning, setError } = useChat()

  const dismiss = () => {
    if (type === "safety") setSafetyWarning(null)
    if (type === "error") setError(null)
  }

  const styles = {
    safety: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    error: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  }

  const icons = {
    safety: AlertTriangle,
    error: OctagonAlert,
  }
  const Icon = icons[type]

  return (
    <Alert className={`mx-4 mt-3 shadow-sm ${styles[type]}`}>
      <AlertDescription className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm">
          <Icon className="size-4 shrink-0" />
          {message}
        </span>
        <button
          onClick={dismiss}
          className="ml-4 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs opacity-70 transition hover:bg-background/50 hover:opacity-100"
          aria-label="Dismiss alert"
        >
          <X className="size-3.5" />
          dismiss
        </button>
      </AlertDescription>
    </Alert>
  )
}
