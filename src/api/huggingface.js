import { modes } from "../utils/modeConfig"
import { trimHistory } from "../utils/contextWindow"
import * as pdfjsLib from "pdfjs-dist"
import pdfjsWorker from "pdfjs-dist/build/pdf.worker?url"

const BASE_URL = "/api/proxy/v1"

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

export async function sendMessage(messages, mode = "general", onChunk = null, signal = null) {
  const config = modes[mode]

  const systemMessage = {
    role: "system",
    content: config.systemPrompt,
  }

  const trimmed = trimHistory([systemMessage, ...messages])
  const useStreaming = typeof onChunk === "function"

  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal,
    body: JSON.stringify({
      model: config.model,
      messages: trimmed,
      temperature: config.temp,
      max_tokens: config.maxTokens,
      stream: useStreaming,
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    let msg
    try {
      const err = JSON.parse(text)
      msg = typeof err.error === "string" ? err.error : err.error?.message
    } catch {
      msg = text
    }
    throw new Error(msg || `Request failed (${response.status})`)
  }

  if (useStreaming) {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullText = ""

    while (true) {
      if (signal?.aborted) break
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split("\n").filter((l) => l.startsWith("data: "))

      for (const line of lines) {
        const raw = line.replace("data: ", "").trim()
        if (raw === "[DONE]") break
        try {
          const parsed = JSON.parse(raw)
          const token = parsed.choices?.[0]?.delta?.content || ""
          if (token) {
            fullText += token
            onChunk(token, fullText)
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    return fullText
  }

  const data = await response.json()
  return data.choices[0].message.content
}

export async function extractPdfText(file) {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({
      data: arrayBuffer,
      useSystemFonts: true,
      disableFontFace: true,
    }).promise

    let text = ""
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      text += content.items.map((item) => item.str).join(" ") + "\n"
    }

    const result = text.trim()
    if (!result) throw new Error("PDF appears to be empty or image-based (no extractable text)")
    return result
  } catch (err) {
    console.error("PDF extraction error:", err)
    throw new Error(err.message || "Failed to read PDF")
  }
}

export async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
