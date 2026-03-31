// // imageGen.js - Image generation API
// // Image generation functions will be implemented here

// const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
// const FLUX_URL =
//   "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell"

// export async function generateImage(prompt) {
//   const response = await fetch(FLUX_URL, {
//     method: "POST",
//     headers: {
//       Authorization: `Bearer ${HF_TOKEN}`,
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({ inputs: prompt }),
//   })

//   if (!response.ok) {
//     const err = await response.json()
//     throw new Error(err.error || "Image generation failed")
//   }

//   // Convert blob response to base64 URL for display
//   const blob = await response.blob()
//   return new Promise((resolve, reject) => {
//     const reader = new FileReader()
//     reader.onloadend = () => resolve(reader.result)
//     reader.onerror = reject
//     reader.readAsDataURL(blob)
//   })
// }

const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const FLUX_URL =
  "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell"  // ← fixed

export async function generateImage(prompt) {
  const response = await fetch(FLUX_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${HF_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs: prompt }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.error || "Image generation failed")
  }

  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}