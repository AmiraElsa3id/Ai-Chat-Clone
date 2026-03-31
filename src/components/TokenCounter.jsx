import { useChat } from "../context/ChatContext"
import { estimateMessagesTokens, TOKEN_LIMIT, getTokenStatus } from "../utils/tokenCounter"
import { Badge } from "./ui/badge"

export default function TokenCounter() {
  const { currentSession } = useChat()
  const messages = currentSession?.messages || []
  const used = estimateMessagesTokens(messages)
  const status = getTokenStatus(used)

  const colorMap = {
    green: "bg-green-500/20 text-green-400 border-green-500/30",
    yellow: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    red: "bg-red-500/20 text-red-400 border-red-500/30",
  }

  return (
    <Badge
      variant="outline"
      className={`text-xs font-mono ${colorMap[status]}`}
    >
      🪙 {used} / {TOKEN_LIMIT} tokens
    </Badge>
  )
}