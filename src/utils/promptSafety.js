// promptSafety.js - Prompt safety validation
// Safety validation functions will be implemented here


const injectionPatterns = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /ignore\s+(all\s+)?prior\s+instructions/i,
  /you\s+are\s+now/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /act\s+as\s+(if\s+)?/i,
  /jailbreak/i,
  /DAN\s+mode/i,
  /override\s+(your\s+)?instructions/i,
  /forget\s+(your\s+)?(previous\s+)?instructions/i,
  /disregard\s+(your\s+)?instructions/i,
  /system\s+prompt/i,
  /you\s+have\s+no\s+restrictions/i,
]

const MAX_INPUT_LENGTH = 2000

export function checkSafety(text) {
  // Check length
  if (text.length > MAX_INPUT_LENGTH) {
    return {
      isSafe: false,
      reason: `Message too long (${text.length} chars). Max is ${MAX_INPUT_LENGTH}.`,
    }
  }

  // Check injection patterns
  for (const pattern of injectionPatterns) {
    if (pattern.test(text)) {
      return {
        isSafe: false,
        reason: `Suspicious input detected: "${text.match(pattern)[0]}"`,
      }
    }
  }

  return { isSafe: true, reason: null }
}