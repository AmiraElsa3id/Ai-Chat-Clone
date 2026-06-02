const FLUX_URL = "/api/proxy/hf-inference/models/black-forest-labs/FLUX.1-schnell"

export async function generateImage(prompt) {
  const response = await fetch(FLUX_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs: prompt }),
  })

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || ""
    const err = contentType.includes("application/json")
      ? await response.json()
      : { error: await response.text() }
    throw new Error(err.error?.message || err.error || err.details || "Image generation failed")
  }

  const contentType = response.headers.get("content-type") || ""
  const contentLength = response.headers.get("content-length") || "unknown"

  if (contentType.includes("application/json")) {
    const data = await response.json()
    const raw = Array.isArray(data) ? data[0] : data
    if (typeof raw === "string" && raw.length > 100) {
      return `data:image/png;base64,${raw}`
    }
    throw new Error("JSON response: " + JSON.stringify(data).slice(0, 500))
  }

  if (!contentType.startsWith("image/")) {
    const text = await response.text()
    throw new Error(`Unexpected response (${contentType}): ${text.slice(0, 500)}`)
  }

  const blob = await response.blob()
  if (blob.size === 0) {
    throw new Error("Empty image response")
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.onerror = () => reject(new Error("Failed to read image data"))
    reader.readAsDataURL(blob)
  })
}
