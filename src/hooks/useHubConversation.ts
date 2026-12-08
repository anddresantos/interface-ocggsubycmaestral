import { useRef, useState } from 'react'
import { getAgentById } from '@/lib/agents'
import { generateReply } from '@/lib/agentSimulator'
import {
  callLocalAi,
  resolveEndpointUrl,
  type ConnectionStatus,
  type LocalAiEntry,
} from '@/lib/localBridge'
import {
  refineMessage,
  loadLanguageMemory,
  learnFromEdit,
  type LanguageMemory,
  type Refinement,
} from '@/lib/languageRefiner'
import {
  agentForRefinement,
  loadCentralAi,
  refineWithCentralAi,
  DEFAULT_CENTRAL_NAME,
} from '@/lib/centralAi'

/**
 * Estado e fluxo de UMA conversa do hub — exatamente o mesmo da página
 * inicial (refino → cartão → aprovação → resposta do especialista), agora
 * reusável: o hub ("/") e cada conversa ("/chat/:id") usam este hook, de
 * forma independente (cada conversa mantém seus próprios messages/pending).
 * `onExchange` é chamado no fim de cada troca bem-sucedida, com os dados
 * que a conversa precisa guardar.
 */
export function useHubConversation(options: {
  registry: LocalAiEntry[]
  onConnectionStatus?: (status: ConnectionStatus) => void
  onExchange?: (exchange: {
    userText: string
    text: string
    agentId: string
    routedByHub: boolean
    refinedByHub: boolean
    source: 'local' | 'simulated'
  }) => void
}) {
  const { registry, onConnectionStatus, onExchange } = options

  /** Memória do refino, por conversa (carregada do localStorage). */
  const [memory, setMemory] = useState<LanguageMemory>(() => loadLanguageMemory())
  const [messages, setMessages] = useState<HubMessage[]>([])
  const [mode, setMode] = useState<'auto' | 'manual'>('auto')
  const [agentId, setAgentId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /** Refino aguardando decisão do usuário (aceitar/editar/original). */
  const [pending, setPending] = useState<Refinement | null>(null)
  const idRef = useRef(1)

  async function handleSubmit(finalText: string, opts: { refined: boolean; userText: string }) {
    if (busy) return
    setBusy(true)
    const userMsg: HubMessage = { id: idRef.current++, kind: 'user', text: opts.userText }
    setMessages((m) => [...m, userMsg])
    try {
      // 1) Tenta a IA LOCAL real (contrato em localBridge.ts / CONTRACT.md).
      //    A chamada acontece DEPOIS da decisão do cartão de refino — o
      //    finalText já é o pedido aceito/editado pelo usuário.
      // 2) Sem resposta (offline, timeout, CORS, fora do contrato) cai na
      //    simulação e o balão avisa ("IA local offline — resposta simulada").
      const endpointUrl = resolveEndpointUrl(finalText, mode, agentId, registry)
      const local = endpointUrl ? await callLocalAi(finalText, mode, agentId, endpointUrl) : null
      let content: string
      let agent
      let source: 'local' | 'simulated'
      if (local) {
        // Resposta REAL da IA local do usuário (contrato OpenAI-compatible).
        content = local.content
        agent = local.agent
        source = 'local'
        onConnectionStatus?.('online')
      } else {
        // IA local não respondeu: cai na simulação e avisa no balão.
        const reply = await generateReply(finalText, mode, agentId)
        const fallbackAgent = getAgentById(reply.agentId)
        if (!fallbackAgent) throw new Error('Especialista desconhecido')
        content = reply.content
        agent = fallbackAgent
        source = 'simulated'
        onConnectionStatus?.('offline')
      }
      const routedByHub = mode === 'auto'
      const refinedByHub = opts.refined
      setMessages((m) => [
        ...m,
        {
          id: idRef.current++,
          kind: 'assistant',
          text: content,
          agent,
          routedByHub,
          refinedByHub,
          source,
        },
      ])
      // A troca terminou bem: quem chama decide o que registrar (histórico,
      // mensagens da conversa aberta etc.).
      onExchange?.({
        userText: opts.userText,
        text: content,
        agentId: agent.id,
        routedByHub,
        refinedByHub,
        source,
      })
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: idRef.current++,
          kind: 'assistant',
          text: 'Não consegui obter uma resposta agora. Tente novamente.',
        },
      ])
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  async function handleSend(text: string) {
    if (busy || pending) return
    setBusy(true)
    try {
      // ORIGEM DO REFINO — em ordem de preferência:
      // 1) IA CENTRAL real do usuário (Maetral ou o nome dado), chamada
      //    OpenAI-compatible (contrato em centralAi.ts / CONTRACT.md). Se
      //    ela indicar um especialista válido, ele sobrepõe a heurística.
      // 2) Fallback ininterrupto: central ausente/offline/timeout/resposta
      //    fora do formato → heurística simulada de languageRefiner.ts.
      //    O cartão mostra um badge dizendo de onde veio o refino.
      const central = loadCentralAi()
      const fromCentral = central ? await refineWithCentralAi(central, text) : null
      if (fromCentral && central) {
        setPending({
          original: text,
          refined: fromCentral.refined,
          agentId: agentForRefinement(text, fromCentral.agentId),
          source: 'central-ai',
          centralName: central.name,
        })
        return
      }
      const heuristic = await refineMessage(text, memory)
      setPending({ ...heuristic, source: 'simulated' })
    } catch {
      // Refino falhou de vez: segue com a mensagem original, sem travar.
      await handleSubmit(text, { refined: false, userText: text })
      return
    } finally {
      setBusy(false)
    }
  }

  /** Usuário aceitou o refino (editado ou não). */
  function handleAcceptRefinement(editedText: string, wasEdited: boolean) {
    if (!pending) return
    // Aprendizado local: compara o refino da central com o texto editado —
    // termos removidos viram "evitados", termos adicionados viram os
    // preferidos. Vale para os próximos refinamentos da sessão.
    if (wasEdited) {
      setMemory((m) => learnFromEdit(pending.refined, editedText, m))
    }
    const refinement = pending
    setPending(null)
    handleSubmit(editedText, { refined: true, userText: refinement.original })
  }

  /** Usuário escolheu enviar a mensagem original sem refino. */
  function handleUseOriginal() {
    if (!pending) return
    const original = pending.original
    setPending(null)
    handleSubmit(original, { refined: false, userText: original })
  }

  /** Usuário cancelou o refino: volta ao campo, nada é enviado. */
  function handleCancelRefinement() {
    setPending(null)
  }

  function handleModeChange(nextMode: 'auto' | 'manual', nextAgentId: string | null) {
    setMode(nextMode)
    setAgentId(nextAgentId)
  }

  return {
    messages,
    setMessages,
    mode,
    agentId,
    busy: busy || Boolean(pending),
    pending,
    handleSend,
    handleAcceptRefinement,
    handleUseOriginal,
    handleCancelRefinement,
    handleModeChange,
  }
}

/** Mesma forma de mensagem usada no hub ("/") e em cada conversa. */
export interface HubMessage {
  id: number
  kind: 'user' | 'assistant'
  text: string
  agent?: import('@/lib/agents').Agent
  routedByHub?: boolean
  refinedByHub?: boolean
  source?: 'local' | 'simulated'
}
