// import { useState } from "react"
// import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
// import { useChat } from "../context/ChatContext"

// export default function MessageBubble({ message }) {
//   const isUser = message.role === "user"
//   const isImage = message.type === "image"
//   const [isSpeaking, setIsSpeaking] = useState(false)
//   const { handleSendMessage } = useChat()

//   // ── Text to Speech ──
//   function handleTTS() {
//     if (isSpeaking) {
//       window.speechSynthesis.cancel()
//       setIsSpeaking(false)
//       return
//     }
//     const utterance = new SpeechSynthesisUtterance(message.content)
//     utterance.onend = () => setIsSpeaking(false)
//     window.speechSynthesis.speak(utterance)
//     setIsSpeaking(true)
//   }

//   // ── Replay (resend the user message) ──
//   async function handleReplay() {
//     if (!isUser || isImage) return
//     await handleSendMessage(message.content)
//   }

//   return (
//     <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
//       <div
//         className={`relative group max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
//           isUser
//             ? "bg-primary text-primary-foreground rounded-br-sm"
//             : "bg-muted text-foreground rounded-bl-sm"
//         }`}
//       >
//         {/* ── Image message ── */}
//         {isImage ? (
//           <img
//             src={message.content}
//             alt="Generated"
//             className="rounded-lg max-w-full"
//           />
//         ) : (
//           <>
//             {/* ── Text message ── */}
//             <p className="whitespace-pre-wrap">{message.content}</p>

//             {/* ── Action buttons row ── */}
//             <div className="absolute -bottom-6 right-0 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">

//               {/* Replay — only on user messages */}
//               {isUser && (
//                 <TooltipProvider>
//                   <Tooltip>
//                     <TooltipTrigger asChild>
//                       <button
//                         onClick={handleReplay}
//                         className="text-xs text-muted-foreground hover:text-foreground transition"
//                       >
//                         🔁 Replay
//                       </button>
//                     </TooltipTrigger>
//                     <TooltipContent>Resend this message</TooltipContent>
//                   </Tooltip>
//                 </TooltipProvider>
//               )}

//               {/* TTS — only on assistant messages */}
//               {!isUser && (
//                 <TooltipProvider>
//                   <Tooltip>
//                     <TooltipTrigger asChild>
//                       <button
//                         onClick={handleTTS}
//                         className="text-xs text-muted-foreground hover:text-foreground transition"
//                       >
//                         {isSpeaking ? "🔇 Stop" : "🔊 Listen"}
//                       </button>
//                     </TooltipTrigger>
//                     <TooltipContent>
//                       {isSpeaking ? "Stop speaking" : "Read aloud"}
//                     </TooltipContent>
//                   </Tooltip>
//                 </TooltipProvider>
//               )}

//             </div>
//           </>
//         )}
//       </div>
//     </div>
//   )
// }

import { useState } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip"
import { useChat } from "../context/ChatContext"

export default function MessageBubble({ message }) {
  const isUser = message.role === "user"
  const isImage = message.type === "image"
  const [isSpeaking, setIsSpeaking] = useState(false)
  const { setReplyTo } = useChat()

  function handleTTS() {
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(message.content)
    utterance.onend = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utterance)
    setIsSpeaking(true)
  }

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`relative group max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground rounded-br-sm"
            : "bg-muted text-foreground rounded-bl-sm"
        }`}
      >
        {isImage ? (
          <img src={message.content} alt="Generated" className="rounded-lg max-w-full" />
        ) : (
          <>
            <p className="whitespace-pre-wrap">{message.content}</p>

            {/* ── Action buttons ── */}
            <div className="absolute -bottom-6 right-0 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition">

              {/* 💬 Reply — on all messages */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setReplyTo(message)}
                      className="text-xs text-muted-foreground hover:text-foreground transition"
                    >
                      💬 Reply
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Reply to this message</TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {/* 🔊 TTS — only on assistant messages */}
              {!isUser && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={handleTTS}
                        className="text-xs text-muted-foreground hover:text-foreground transition"
                      >
                        {isSpeaking ? "🔇 Stop" : "🔊 Listen"}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{isSpeaking ? "Stop speaking" : "Read aloud"}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}