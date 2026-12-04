import { Sparkles, Wand2, MessageCircle, Plug, FlaskConical } from 'lucide-react'
import type { Agent } from '@/lib/agents'
import { AgentAvatar } from '@/components/AgentAvatar'

interface ExpertReplyProps {
  agent: Agent
  content: string
  /** No modo automático: indica sutilmente que a central escolheu o especialista. */
  routedByHub?: boolean
  /** Como o pedido chegou ao especialista: refinado pela central ou original do usuário. */
  refinedByHub?: boolean
  /** De onde veio a resposta: IA local real (contrato OpenAI-compatible) ou simulação. */
  source?: 'local' | 'simulated'
}

/**
 * Balão de resposta de uma IA especialista no hub: avatar + nome do
 * especialista que atendeu, indicação de que a IA central o escolheu
 * (modo automático) e se atendeu ao pedido REFINADO pela central ou à
 * mensagem ORIGINAL do usuário.
 */
export function ExpertReply({
  agent,
  content,
  routedByHub,
  refinedByHub,
  source = 'simulated',
}: ExpertReplyProps) {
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
          {refinedByHub !== undefined && (
            <span
              className={cnRefinedBadge(refinedByHub)}
              title={
                refinedByHub
                  ? 'A IA central refinou seu pedido antes de despachar'
                  : 'O especialista recebeu sua mensagem sem refino'
              }
            >
              {refinedByHub ? <Wand2 className="w-3 h-3" /> : <MessageCircle className="w-3 h-3" />}
              {refinedByHub
                ? 'respondeu ao pedido refinado pela central'
                : 'respondeu ao seu texto original'}
            </span>
          )}
          {source === 'local' ? (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-400/20 px-2 py-0.5 text-[10px] font-medium text-sky-300"
              title="Resposta real recebida da sua IA local (localhost)"
            >
              <Plug className="w-3 h-3" />
              resposta da IA local
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-400/20 px-2 py-0.5 text-[10px] font-medium text-amber-300"
              title="A IA local não respondeu (offline/timeout) — esta resposta é simulada"
            >
              <FlaskConical className="w-3 h-3" />
              IA local offline — resposta simulada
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

function cnRefinedBadge(refinedByHub: boolean): string {
  return refinedByHub
    ? 'inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-400/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300'
    : 'inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] font-medium text-white/60'
}
