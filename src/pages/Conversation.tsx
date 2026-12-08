import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bot } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HubChatInput } from '@/components/HubChatInput'
import { HubMessageList } from '@/components/HubMessageList'
import { RefinementCard } from '@/components/RefinementCard'
import { useHubConversation } from '@/hooks/useHubConversation'
import type { HubMessage } from '@/hooks/useHubConversation'
import { loadRegistry, type LocalAiEntry } from '@/lib/localBridge'
import {
  getConversation,
  defaultAgentForConversation,
  appendMessages,
} from '@/lib/conversationHistory'
import { AUTO_AGENT_NAME } from '@/lib/agents'

/**
 * Conversa individual do histórico (/chat/:id): mostra as mensagens dela
 * (com o avatar/badge do especialista que respondeu) e segue o MESMO fluxo
 * do hub — refino com cartão, aprovação e resposta da IA do especialista.
 * Continua na mesma rota: cada nova troca é anexada a ESTA conversa.
 */
export default function Conversation() {
  const { id = '' } = useParams()

  // Conversa buscada uma vez por id — as trocas novas são anexadas nela.
  const conversation = useMemo(() => getConversation(id), [id])

  /** Registro das IAs locais (mesma fonte do hub). */
  const registry = useMemo(() => loadRegistry(), [])

  const chat = useHubConversation({
    registry,
    // Fim de uma troca: anexa pedido + resposta às mensagens DESTA conversa.
    onExchange: (exchange) => {
      appendMessages(id, exchange.userText, exchange)
    },
  })

  // Especialista que atendeu (para o cabeçalho e o modo inicial do seletor).
  const agent = useMemo(
    () => (conversation ? defaultAgentForConversation(conversation.id) : null),
    [conversation],
  )

  // Mensagens já registradas nesta conversa, convertidas para os balões.
  const stored = useMemo<HubMessage[]>(
    () =>
      conversation?.messages.map((m) => ({
        ...m,
        agent: m.agentId ? (agent ?? undefined) : undefined,
      })) ?? [],
    [conversation, agent],
  )

  // Primeiro uso: posiciona o seletor no especialista que atendeu a conversa
  // e o título define o especialista padrão (mesma heurística do hub).
  useEffect(() => {
    if (agent) {
      chat.handleModeChange('manual', agent.id)
    }
    // Só ao abrir a conversa (troca de id) — intencional.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (!conversation) {
    return (
      <div className="h-full overflow-y-auto flex flex-col items-center justify-center gap-4 px-4 text-center">
        <Bot className="w-10 h-10 text-white/30" />
        <h1 className="text-2xl font-semibold text-white">Conversa não encontrada</h1>
        <p className="text-sm text-white/60 max-w-md">
          Esta conversa não está mais nesta sessão — o histórico do hub é volátil e some ao
          recarregar a página. Volte ao hub para começar uma nova conversa.
        </p>
        <Button
          asChild
          variant="secondary"
          className="bg-white/5 border border-white/10 text-white"
        >
          <Link to="/">
            <ArrowLeft className="w-4 h-4" />
            Voltar ao hub
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 md:px-12 lg:px-24 pb-24">
      <div className="max-w-4xl mx-auto w-full flex flex-col pt-8 md:pt-12 animate-fade-in-up">
        {/* Cabeçalho da conversa: volta ao hub, título e especialista */}
        <div className="mb-8">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-white/60 hover:text-white hover:bg-white/10 -ml-2 mb-4"
          >
            <Link to="/">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao hub
            </Link>
          </Button>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-white truncate">
            {conversation.title}
          </h1>
          {agent && (
            <p className="text-sm text-white/50 mt-1">
              Atendida por <span className="text-white/80">{agent.name}</span>
              {chat.mode === 'auto' ? ` · ${AUTO_AGENT_NAME}` : ''}
            </p>
          )}
        </div>

        {/* Mensagens da conversa (mesmos balões do hub) */}
        <div className="w-full max-w-3xl mx-auto space-y-6 mb-8" aria-live="polite">
          <HubMessageList messages={stored} />
          <HubMessageList messages={chat.messages} />
          {chat.pending && (
            <RefinementCard
              refinement={chat.pending}
              busy={chat.busy}
              onAccept={chat.handleAcceptRefinement}
              onUseOriginal={chat.handleUseOriginal}
              onCancel={chat.handleCancelRefinement}
            />
          )}
          {chat.busy && (
            <div className="flex items-center gap-2 text-sm text-white/50 pl-11">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
              A IA central está refinando seu pedido…
            </div>
          )}
        </div>

        {/* Mesmo campo do hub: refino → aprovação → resposta do especialista */}
        <div className="w-full max-w-3xl mx-auto mb-8">
          <HubChatInput
            mode={chat.mode}
            agentId={chat.agentId}
            onModeChange={chat.handleModeChange}
            onSend={chat.handleSend}
            busy={chat.busy}
          />
        </div>
      </div>
    </div>
  )
}
