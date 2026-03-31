// contextWindow.js - Context window management
// Context window management functions will be implemented here

import { estimateTokens, TOKEN_LIMIT } from "./tokenCounter"

export function trimHistory(messages = []) {
  // Always keep system prompt (first message if role === "system")
  const systemMessage = messages.find((m) => m.role === "system")
  const chatMessages = messages.filter((m) => m.role !== "system")

  // Start from most recent and work backwards
  const kept = []
  let tokenCount = systemMessage
    ? estimateTokens(systemMessage.content)
    : 0

  // Walk backwards through chat messages
  for (let i = chatMessages.length - 1; i >= 0; i--) {
    const msgTokens = estimateTokens(chatMessages[i].content)
    if (tokenCount + msgTokens > TOKEN_LIMIT) break
    kept.unshift(chatMessages[i])
    tokenCount += msgTokens
  }

  return systemMessage ? [systemMessage, ...kept] : kept
}