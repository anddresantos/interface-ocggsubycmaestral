import { Sparkles } from 'lucide-react'
import type { Agent } from '@/lib/agents'
import { AgentAvatar } from '@/components/AgentAvatar'

interface ExpertReplyProps {
  agent: Agent
  content: string
  /** No modo automático: indica sutilmente que a central escolheu o especialista. */
  routedByHub?: boolean
}

/**
 * Balão de resposta de uma IA especialista no hub: avatar + nome do
 * especialista que atendeu e, no modo automático, a indicação de que
 * a IA central o escolheu ("roteado pela IA central").
 */
export function ExpertReply({ agent, content, routedByHub }: ExpertReplyProps) {
  const Icon = agent.icon

  return (
    <div className="flex w-full gap-3 md:gap-4 max-w-4xl animate-slide-up-fade">
      <div className="shrink-0 mt-1">
        <AgentAvatar icon={Icon} color={agent.color} className="w-8 h-8 [&>svg]:w-4 [&>svg]:h-4" />
      </div>

      <div className="flex flex-col items-start gap-1.5 max-w-[85%] md:max-w-[75%]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-white/80">{agent.name}</span>
          {routedByHub && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-400/20 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
              <Sparkles className="w-3 h-3" />
              escolhido pela IA central
            </span>
          )}
        </div>

        <div className="rounded-2xl rounded-tl-sm bg-white/5 border border-white/5 px-5 py-3.5 text-[15px] leading-relaxed text-white/90">
          {content.split('\n\n').map((para, i) => (
            <p key={i} className={i > 0 ? 'mt-3' : undefined}>
              {para}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
