import { useEffect, useRef } from 'react'
import { ChatInput } from '@/components/ChatInput'
import { ChatMessage } from '@/components/ChatMessage'

// Página das conversas de EXEMPLO (cards "Seus chats recentes" do hub):
// conteúdo fixo, sem especialista e sem envio real — igual a antes.

export default function SampleChat() {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Scroll to bottom on mount
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [])

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Message Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 md:px-8 pb-40 pt-4">
        <div className="max-w-3xl mx-auto space-y-8">
          <ChatMessage role="user" content="Hey, can you help me with something?" />

          <ChatMessage
            role="assistant"
            content="Hello! I'd be happy to help you. What can I assist you with today?"
          />

          <ChatMessage
            role="user"
            content={`I need a short summary of this text.
"The rapid advancements in technology have significantly changed the way we communicate, work, and live. With the rise of artificial intelligence, automation, and digital platforms, businesses and individuals must adapt to stay relevant. While these innovations bring efficiency and convenience, they also raise concerns about privacy, security, and ethical implications. Finding a balance between embracing technology and maintaining human values is crucial for a sustainable future."`}
          />

          <ChatMessage
            role="assistant"
            content={
              <div className="space-y-4">
                <p>Got it! Here's a brief summary:</p>
                <p>
                  Technology is evolving rapidly, affecting communication, work, and daily life. AI
                  and automation enhance efficiency but also introduce privacy and ethical concerns.
                  Balancing innovation with human values is essential for long-term sustainability.
                </p>
                <p>Would you like me to simplify it further or focus on a specific section?</p>
              </div>
            }
          />

          <ChatMessage
            role="user"
            content="That's perfect! Can you also suggest a catchy title for it?"
          />

          <ChatMessage
            role="assistant"
            content={
              <div className="space-y-4">
                <p>Sure! Here are a few options:</p>
                <ol className="list-decimal list-inside space-y-2 pl-2">
                  <li>"The Digital Shift: Embracing Innovation While Staying Human"</li>
                  <li>"Tech vs. Ethics: Finding the Right Balance in a Digital World"</li>
                  <li>"The Future of AI: Efficiency, Challenges, and Ethics"</li>
                </ol>
                <p>Which one do you like, or would you like more options?</p>
              </div>
            }
          />

          <ChatMessage role="user" content="This is great. Thanks again!" />
        </div>
      </div>

      {/* Floating Input Area */}
      <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-[#060b14] via-[#060b14]/90 to-transparent pointer-events-none">
        <div className="max-w-3xl mx-auto relative pointer-events-auto">
          {/* Scroll to bottom hint button (mocked) */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2">
            <button className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-white/70 hover:text-white backdrop-blur-md transition-all shadow-lg">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
          <ChatInput className="shadow-2xl shadow-black/50" />
          <p className="text-center text-[11px] text-white/40 mt-3 font-medium tracking-wide">
            Synapse can make mistakes. Check important info.
          </p>
        </div>
      </div>
    </div>
  )
}
