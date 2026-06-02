# AI Chat Clone

A modern, full-featured AI chat application with multiple conversation modes, voice input, file attachments, and image generation — powered by the Hugging Face Router API.

Built as part of a Vibe Coding course.

## Features

- **5 Conversation Modes** — General, Coding, Reasoning, Creative, and Image Generation
- **Streaming Responses** — Real-time token-by-token streaming via Server-Sent Events
- **Voice Input** — Record and transcribe speech using OpenAI Whisper
- **File Attachments** — Upload PDFs (text extraction via pdfjs-dist) and images (vision-capable models)
- **AI Image Generation** — Generate images with FLUX.1-schnell
- **Token Tracking** — Live token counter with color-coded status indicator
- **Context Management** — Automatic history trimming to stay within token limits
- **Safety Filtering** — Prompt injection detection
- **Reply, Copy, TTS** — Reply to messages, copy content, and listen to assistant responses aloud
- **Dark / Light Theme** — System preference detection with manual toggle
- **Mobile-Responsive** — Adaptive layout with swipeable sidebar drawer
- **Session Persistence** — Chat history saved via Supabase

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, Vite 8, Tailwind CSS 4 |
| **UI Components** | shadcn/ui (Radix UI primitives), Lucide Icons |
| **Markdown** | react-markdown + remark-gfm |
| **Backend Proxy** | Express 5 |
| **AI Inference** | Hugging Face Router API |
| **LLMs** | Llama-3.1-8B-Instruct, Qwen2.5-Coder-32B-Instruct, Qwen2.5-72B-Instruct |
| **Image Gen** | FLUX.1-schnell |
| **Voice** | OpenAI Whisper (via HF Inference) |
| **Database** | Supabase |
| **PDF** | pdfjs-dist |
| **Build** | Vite, ESLint |

## Getting Started

### Prerequisites

- Node.js >= 18
- A [Hugging Face](https://huggingface.co/) account with a [User Access Token](https://huggingface.co/settings/tokens)
- A [Supabase](https://supabase.com/) project

### Setup

1. **Clone the repo**

```bash
git clone https://github.com/your-username/ai-chat-clone.git
cd ai-chat-clone
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment**

Copy the example env file and fill in your credentials:

```bash
cp .env.example .env
```

```
VITE_HF_TOKEN=hf_your_token_here
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> Alternatively, set `HF_TOKEN` (without the `VITE_` prefix) — the server will use either.

4. **Set up Supabase**

Create a `sessions` table in your Supabase project:

```sql
CREATE TABLE sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT now(),
  title TEXT DEFAULT 'New Chat',
  mode TEXT,
  model TEXT,
  messages JSONB DEFAULT '[]'::jsonb
);
```

### Development

Run both the Vite dev server and Express proxy concurrently:

```bash
npm run dev
```

- Client: http://localhost:5173
- Proxy: http://localhost:3001

### Production Build

```bash
npm run build
npm start
```

Serves the static build + API proxy on a single port (default `3001`).

## Project Structure

```
src/
├── api/
│   ├── huggingface.js   # LLM chat + PDF extraction
│   ├── imageGen.js      # FLUX image generation
│   └── sessionsApi.js   # Supabase session CRUD
├── components/
│   ├── ChatWindow.jsx
│   ├── MessageBubble.jsx
│   ├── MessageInput.jsx
│   ├── ModeSelector.jsx
│   ├── SafetyBanner.jsx
│   ├── Sidebar.jsx
│   ├── ThemeToggle.jsx
│   ├── TokenCounter.jsx
│   └── ui/              # shadcn/ui primitives
├── context/
│   └── ChatContext.jsx   # Global state (useReducer)
├── lib/
│   ├── supabaseClient.js
│   └── utils.js
├── utils/
│   ├── contextWindow.js  # History trimming
│   ├── modeConfig.js     # Model definitions
│   ├── promptSafety.js   # Injection detection
│   └── tokenCounter.js   # Token estimation
├── App.jsx
└── main.jsx
server/
└── index.js              # Express proxy → HF Router
```
