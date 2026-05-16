// Rough estimate: 1 token ~= 4 characters. This is intentionally lightweight
// for client-side UI and context trimming.
export function estimateTokens(content = "") {
  if (Array.isArray(content)) {
    return content.reduce((total, part) => {
      if (part?.type === "text") return total + estimateTokens(part.text || "")
      if (part?.type === "image_url") return total + 300
      return total
    }, 0)
  }

  if (typeof content !== "string") return 0
  return Math.ceil(content.length / 4)
}

export function estimateMessagesTokens(messages = []) {
  return messages.reduce((total, msg) => {
    const attachmentCost = msg.attachmentType === "image" ? 300 : 0
    return total + estimateTokens(msg.content || "") + attachmentCost
  }, 0)
}

export const TOKEN_LIMIT = 2000
export const MESSAGE_TOKEN_LIMIT = 1400

export function getTokenStatus(usedTokens) {
  const percent = (usedTokens / TOKEN_LIMIT) * 100
  if (percent < 60) return "green"
  if (percent < 85) return "yellow"
  return "red"
}

export function isMessageTooLarge(content) {
  return estimateTokens(content) > MESSAGE_TOKEN_LIMIT
}
