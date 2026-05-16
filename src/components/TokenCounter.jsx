import { useChat } from "../context/ChatContext"
import { estimateMessagesTokens, TOKEN_LIMIT, getTokenStatus } from "../utils/tokenCounter"
import { Badge } from "./ui/badge"
import { Gauge } from "lucide-react"

export default function TokenCounter() {
  const { currentSession } = useChat()
  const messages = currentSession?.messages || []
  const used = estimateMessagesTokens(messages)
  const status = getTokenStatus(used)

  const colorMap = {
    green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    yellow: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300",
    red: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300",
  }

  return (
    <Badge
      variant="outline"
      className={`hidden h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium sm:inline-flex ${colorMap[status]}`}
    >
      <Gauge className="size-3.5" />
      {used} / {TOKEN_LIMIT}
    </Badge>
  )
}
