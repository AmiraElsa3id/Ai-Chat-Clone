// tokenCounter.js - Token counting utilities
// Token counting functions will be implemented here

// Rough estimate: 1 token ≈ 4 characters (good enough for UI display)
export function estimateTokens(text = "") {
  return Math.ceil(text.length / 4)
}

export function estimateMessagesTokens(messages = []) {
  return messages.reduce((total, msg) => {
    return total + estimateTokens(msg.content || "")
  }, 0)
}

export const TOKEN_LIMIT = 2000

export function getTokenStatus(usedTokens) {
  const percent = (usedTokens / TOKEN_LIMIT) * 100
  if (percent < 60) return "green"
  if (percent < 85) return "yellow"
  return "red"
}