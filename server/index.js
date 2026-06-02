import express from "express"
import { config } from "dotenv"
import path from "path"
import { fileURLToPath } from "url"

config()

const app = express()
const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3001
const HF_TOKEN = process.env.HF_TOKEN || process.env.VITE_HF_TOKEN

if (!HF_TOKEN) {
  console.error("Missing HF_TOKEN environment variable. Set HF_TOKEN or VITE_HF_TOKEN in .env.")
  process.exit(1)
}

function getUpstreamUrl(reqPath) {
  // Chat completions -> Hugging Face router endpoint.
  if (reqPath.includes("/v1/chat/completions")) {
    return "https://router.huggingface.co/v1/chat/completions"
  }

  // HF Inference models (FLUX, Whisper) -> router inference endpoint.
  if (reqPath.startsWith("/api/proxy/hf-inference/")) {
    const target = reqPath.replace("/api/proxy", "")
    return `https://router.huggingface.co${target}`
  }

  // Default: direct to router.
  const target = reqPath.replace("/api/proxy", "")
  return `https://router.huggingface.co${target}`
}

function getJsonBody(rawBody) {
  try {
    return JSON.parse(rawBody.toString())
  } catch {
    return null
  }
}

function getErrorMessage(payload) {
  if (!payload) return null
  if (typeof payload === "string") return payload
  if (typeof payload.error === "string") return payload.error
  if (typeof payload.error?.message === "string") return payload.error.message
  if (typeof payload.message === "string") return payload.message
  if (typeof payload.details === "string") return payload.details
  return null
}

app.all(/^\/api\/proxy\/.*$/, async (req, res) => {
  const chunks = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }
  const rawBody = Buffer.concat(chunks)
  const contentType = req.headers["content-type"] || "application/json"
  const isJson = contentType.includes("application/json")
  const jsonBody = isJson ? getJsonBody(rawBody) : null
  const isStream = req.headers.accept?.includes("text/event-stream") || jsonBody?.stream === true

  const url = getUpstreamUrl(req.path)
  console.log(`Proxy upstream: ${req.method} ${req.path} -> ${url}`)

  try {
    const upstreamHeaders = {
      Authorization: `Bearer ${HF_TOKEN}`,
    }
    if (isJson) {
      upstreamHeaders["Content-Type"] = "application/json"
      if (!req.path.startsWith("/api/proxy/hf-inference/models/")) {
        upstreamHeaders.Accept = isStream ? "text/event-stream" : "application/json"
      }
    }

    const response = await fetch(url, {
      method: req.method,
      headers: upstreamHeaders,
      body: rawBody.length > 0 ? rawBody : undefined,
    })

    if (isStream && response.ok) {
      res.setHeader("Content-Type", "text/event-stream")
      res.setHeader("Cache-Control", "no-cache")
      res.setHeader("Connection", "keep-alive")

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          res.write(decoder.decode(value, { stream: true }))
        }
      } finally {
        res.end()
      }
    } else {
      const resContentType = response.headers.get("content-type") || ""
      const buffer = await response.arrayBuffer()
      const responseBody = Buffer.from(buffer)

      console.log(`Proxy response: ${response.status} ${resContentType} (${responseBody.length} bytes)`)

      if (!response.ok) {
        const bodyText = responseBody.toString("utf8")
        let payload = bodyText

        if (resContentType.includes("application/json")) {
          try {
            payload = JSON.parse(bodyText)
          } catch {
            payload = bodyText
          }
        }

        const message = getErrorMessage(payload) || `Upstream request failed (${response.status})`
        console.error("Upstream error:", response.status, response.statusText, message)
        res.status(response.status).json({
          error: message,
          status: response.status,
          statusText: response.statusText,
          details: payload,
        })
        return
      }

      if (resContentType) {
        res.setHeader("Content-Type", resContentType)
      }
      res.status(response.status).send(responseBody)
    }
  } catch (err) {
    console.error("Proxy error:", err)
    res.status(502).json({
      error: "Upstream request failed",
      details: err.message,
    })
  }
})

if (process.env.NODE_ENV === "production" || process.argv.includes("--production")) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  app.use(express.static(path.join(__dirname, "..", "dist")))
  app.get(/^.*$/, (req, res) => {
    res.sendFile(path.join(__dirname, "..", "dist", "index.html"))
  })
}

const server = app.listen(PORT, HOST, () => {
  console.log(`Proxy server running on http://${HOST}:${PORT}`)
  console.log("Proxy routing chat completions through https://router.huggingface.co")
})

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the old dev server or set PORT to another value.`)
  }
  console.error("Proxy server failed to start:", err.message)
  process.exit(1)
})
