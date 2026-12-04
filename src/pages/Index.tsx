import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { HubChatInput } from '@/components/HubChatInput'
import { ExpertReply } from '@/components/ExpertReply'
import { RefinementCard } from '@/components/RefinementCard'
import { getAgentById, type Agent } from '@/lib/agents'
import { generateReply } from '@/lib/agentSimulator'
import {
  refineMessage,
  loadLanguageMemory,
  learnFromEdit,
  type LanguageMemory,
  type Refinement,
} from '@/lib/languageRefiner'

const QUICK_ACTIONS = [
  { icon: Bot, label: 'Resumir um texto' },
  { icon: Bot, label: 'Encontrar um bug' },
  { icon: Bot, label: 'Analisar minhas vendas' },
  { icon: Bot, label: 'Pesquisar um tema' },
  { icon: Bot, label: 'Escrever um e-mail' },
]

const RECENT_CHATS = [
  { id: '1', title: 'Poema do passado', time: 'há 23 horas' },
  { id: '2', title: 'Pedido de ajuda', time: 'há 2 dias' },
  { id: '3', title: 'Ideias analíticas', time: 'há 3 semanas' },
]

interface HubMessage {
  id: number
  kind: 'user' | 'assistant'
  text: string
  agent?: Agent
  routedByHub?: boolean
  /** Como o pedido chegou ao especialista (só em balões de especialista). */
  refinedByHub?: boolean
}

const GREETING: HubMessage = {
  id: 0,
  kind: 'assistant',
  text: 'Olá! Sou a IA central. Escreva sua mensagem e eu orquestro a resposta com o especialista mais adequado — ou escolha um diretamente no campo abaixo. Antes de despachar, eu também refino a linguagem do seu pedido, se você quiser.',
}

export default function Index() {
  const [messages, setMessages] = useState<HubMessage[]>([GREETING])
  const [mode, setMode] = useState<'auto' | 'manual'>('auto')
  const [agentId, setAgentId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /** Refino aguardando decisão do usuário (aceitar/editar/original). */
  const [pending, setPending] = useState<Refinement | null>(null)
  const [memory, setMemory] = useState<LanguageMemory>(() => loadLanguageMemory())
  const idRef = useRef(1)

  async function handleSubmit(finalText: string, opts: { refined: boolean; userText: string }) {
    if (busy) return
    setBusy(true)
    const userMsg: HubMessage = { id: idRef.current++, kind: 'user', text: opts.userText }
    setMessages((m) => [...m, userMsg])
    try {
      const reply = await generateReply(finalText, mode, agentId)
      const agent = getAgentById(reply.agentId)
      if (!agent) throw new Error('Especialista desconhecido')
      setMessages((m) => [
        ...m,
        {
          id: idRef.current++,
          kind: 'assistant',
          text: reply.content,
          agent,
          routedByHub: mode === 'auto',
          refinedByHub: opts.refined,
        },
      ])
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
      const refinement = await refineMessage(text, memory)
      setPending(refinement)
    } catch {
      // Refino falhou (simulação): segue com a mensagem original.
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

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 md:px-12 lg:px-24 pb-24">
      <div className="max-w-4xl mx-auto w-full flex flex-col pt-10 md:pt-16 lg:pt-20 animate-fade-in-up">
        {/* Cabeçalho do hub */}
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 border border-indigo-400/20 px-3 py-1 text-xs font-medium text-indigo-300">
            <Bot className="w-3.5 h-3.5" />
            Hub da IA central · orquestra suas IAs auxiliares
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-[40px] font-semibold tracking-tight text-white">
            Fale com a IA central
          </h1>
        </div>

        {/* Conversa com o hub */}
        <div className="w-full max-w-3xl mx-auto space-y-6 mb-8" aria-live="polite">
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
          {pending && (
            <RefinementCard
              refinement={pending}
              busy={busy}
              onAccept={handleAcceptRefinement}
              onUseOriginal={handleUseOriginal}
              onCancel={handleCancelRefinement}
            />
          )}
          {busy && (
            <div className="flex items-center gap-2 text-sm text-white/50 pl-11">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
              A IA central está refinando seu pedido…
            </div>
          )}
        </div>

        {/* Campo de mensagem principal em destaque + seletor de especialista */}
        <div className="w-full max-w-3xl mx-auto mb-8">
          <HubChatInput
            focused
            mode={mode}
            agentId={agentId}
            onModeChange={handleModeChange}
            onSend={handleSend}
            busy={busy || Boolean(pending)}
          />
        </div>

        {/* Sugestões rápidas: enviam direto para a IA central */}
        <ScrollArea className="w-full whitespace-nowrap mb-12">
          <div className="flex w-max space-x-3 mx-auto pb-4 px-2">
            {QUICK_ACTIONS.map((action) => (
              <Button
                key={action.label}
                variant="secondary"
                disabled={busy || Boolean(pending)}
                onClick={() => handleSend(action.label)}
                className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-white/80 h-10 px-5 gap-2 transition-all hover:scale-105"
              >
                <action.icon className="w-4 h-4 opacity-70" />
                {action.label}
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>

        {/* Chats recentes (exemplo — nada persiste) */}
        <div className="max-w-3xl mx-auto w-full">
          <div className="flex items-center gap-2 mb-4 text-white/80">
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
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="font-medium text-sm">Seus chats recentes</span>
          </div>

          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex w-max space-x-4 pb-4">
              {RECENT_CHATS.map((chat) => (
                <Link to={`/chat/${chat.id}`} key={chat.id}>
                  <div className="glass-card rounded-2xl p-5 w-64 h-32 flex flex-col justify-between group hover:bg-white/10 transition-all hover:-translate-y-1">
                    <div className="text-white/40 group-hover:text-white/60 transition-colors">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2 2z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-white font-medium text-sm mb-1 truncate">{chat.title}</h4>
                      <p className="text-white/40 text-xs">{chat.time}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <ScrollBar orientation="horizontal" className="hidden" />
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
