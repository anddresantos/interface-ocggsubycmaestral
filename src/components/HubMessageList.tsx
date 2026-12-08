import { Bot } from 'lucide-react'
import { ExpertReply } from '@/components/ExpertReply'
import type { HubMessage } from '@/hooks/useHubConversation'

interface HubMessageListProps {
  messages: HubMessage[]
}

/**
 * Lista de balões do hub — a MESMA para "/" e para cada conversa
 * ("/chat/:id"): balão do usuário à direita, resposta de especialista com
 * avatar/badges, e saudação/erro como balão simples da central.
 */
export function HubMessageList({ messages }: HubMessageListProps) {
  return (
    <>
      {messages.map((msg) =>
        msg.kind === 'user' ? (
          <div key={msg.id} className="flex justify-end">
            <div className="max-w-[85%] md:max-w-[75%] rounded-2xl rounded-tr-sm glass-card px-5 py-3.5 text-[15px] leading-relaxed text-white">
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ) : msg.agent ? (
          <ExpertReply
            key={msg.id}
            agent={msg.agent}
            content={msg.text}
            routedByHub={msg.routedByHub}
            refinedByHub={msg.refinedByHub}
            source={msg.source}
          />
        ) : (
          <div key={msg.id} className="flex gap-3 md:gap-4 max-w-4xl">
            <div className="shrink-0 mt-1 w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 border border-white/10 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="rounded-2xl rounded-tl-sm bg-white/5 border border-white/5 px-5 py-3.5 text-[15px] leading-relaxed text-white/90 max-w-[85%] md:max-w-[75%]">
              <p>{msg.text}</p>
            </div>
          </div>
        ),
      )}
    </>
  )
}
