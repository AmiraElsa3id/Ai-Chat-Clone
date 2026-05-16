import { modes } from "../utils/modeConfig"
import { trimHistory } from "../utils/contextWindow"
import * as pdfjsLib from "pdfjs-dist"
import pdfjsWorker from "pdfjs-dist/build/pdf.worker?url"

const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const BASE_URL = "https://router.huggingface.co/v1"

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

export async function sendMessage(messages, mode = "general", onChunk = null) {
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
      Authorization: `Bearer ${HF_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.model,
      messages: trimmed,
      temperature: config.temp,
      max_tokens: config.maxTokens,
      stream: useStreaming,
    }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.error?.message || "HuggingFace API error")
  }

  if (useStreaming) {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullText = ""

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split("\n").filter((line) => line.startsWith("data: "))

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
          // Ignore incomplete streaming chunks.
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

    const pages = []
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent({
        normalizeWhitespace: true,
        disableCombineTextItems: false,
      })
      const pageText = textItemsToLines(content.items)

      if (pageText) {
        pages.push(`--- Page ${pageNumber} ---\n${pageText}`)
      }

      page.cleanup()
    }

    const result = pages.join("\n\n").trim()
    if (!result) {
      throw new Error("PDF appears to be empty or image-based. This reader can only extract selectable text.")
    }

    return {
      text: result,
      pageCount: pdf.numPages,
      extractedPageCount: pages.length,
    }
  } catch (err) {
    console.error("PDF extraction error:", err)
    throw new Error(err.message || "Failed to read PDF")
  }
}

function textItemsToLines(items = []) {
  const lines = new Map()

  for (const item of items) {
    const value = item.str?.trim()
    if (!value) continue

    const [, , , , x = 0, y = 0] = item.transform || []
    const lineKey = Math.round(y)
    const current = lines.get(lineKey) || []
    current.push({ x, value })
    lines.set(lineKey, current)
  }

  return [...lines.entries()]
    .sort(([a], [b]) => b - a)
    .map(([, lineItems]) =>
      lineItems
        .sort((a, b) => a.x - b.x)
        .map((item) => item.value)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(Boolean)
    .join("\n")
}

export async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
