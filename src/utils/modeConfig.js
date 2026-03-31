// export const modes = {
//   general: {
//     label: "General",
//     icon: "💬",
//     model: "meta-llama/Llama-3.2-3B-Instruct",
//     temp: 0.7,
//     maxTokens: 1024,
//     systemPrompt: `You are a helpful, friendly AI assistant. 
//     Answer clearly and concisely.`,
//   },
//   coding: {
//     label: "Coding",
//     icon: "💻",
//     model: "Qwen/Qwen2.5-Coder-32B-Instruct",
//     temp: 0.2,
//     maxTokens: 2048,
//     systemPrompt: `You are an expert programmer. 
//     Always return clean, well-commented code. 
//     Explain your solution step by step.
//     Use markdown code blocks with the correct language tag.`,
//   },
//   reasoning: {
//     label: "Reasoning",
//     icon: "🧩",
//     model: "Qwen/Qwen2.5-72B-Instruct",
//     temp: 0.3,
//     maxTokens: 2048,
//     systemPrompt: `You are a logical reasoning expert. 
//     Always think step by step before answering.
//     Show your reasoning process clearly using numbered steps.`,
//   },
//   creative: {
//     label: "Creative",
//     icon: "🎨",
//     model: "meta-llama/Llama-3.2-3B-Instruct",
//     temp: 0.9,
//     maxTokens: 1024,
//     systemPrompt: `You are a creative writing assistant. 
//     Be imaginative, expressive, and original.
//     Think outside the box and surprise the user.`,
//   },
//   image: {
//     label: "Image",
//     icon: "🖼️",
//     model: "black-forest-labs/FLUX.1-schnell",
//     temp: null,
//     maxTokens: null,
//     systemPrompt: null,
//   },
// }

// export const defaultMode = "general"



export const modes = {
  general: {
    label: "General",
    icon: "💬",
    model: "meta-llama/Llama-3.1-8B-Instruct",  // ← fixed
    //  model: "Qwen/Qwen2.5-VL-7B-Instruct",
    temp: 0.7,
    maxTokens: 1024,
    systemPrompt: `You are a helpful, friendly AI assistant. 
    Answer clearly and concisely.`,
  },
  coding: {
    label: "Coding",
    icon: "💻",
    model: "Qwen/Qwen2.5-Coder-32B-Instruct",   // ✓ fine
    temp: 0.2,
    maxTokens: 2048,
    systemPrompt: `You are an expert programmer. 
    Always return clean, well-commented code. 
    Explain your solution step by step.
    Use markdown code blocks with the correct language tag.`,
  },
  reasoning: {
    label: "Reasoning",
    icon: "🧩",
    model: "Qwen/Qwen2.5-72B-Instruct",          // ✓ fine
    temp: 0.3,
    maxTokens: 2048,
    systemPrompt: `You are a logical reasoning expert. 
    Always think step by step before answering.
    Show your reasoning process clearly using numbered steps.`,
  },
  creative: {
    label: "Creative",
    icon: "🎨",
    model: "meta-llama/Llama-3.1-8B-Instruct",  // ← fixed
    temp: 0.9,
    maxTokens: 1024,
    systemPrompt: `You are a creative writing assistant. 
    Be imaginative, expressive, and original.
    Think outside the box and surprise the user.`,
  },
  image: {
    label: "Image",
    icon: "🖼️",
    model: "black-forest-labs/FLUX.1-schnell",   // ✓ fine (different API)
    temp: null,
    maxTokens: null,
    systemPrompt: null,
  },
}

export const defaultMode = "general"