import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot } from 'lucide-react'
import { ConnectionSettingsDialog, ConnectionStatusIndicator } from '@/components/ConnectionPanel'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { HubChatInput } from '@/components/HubChatInput'
import { HubMessageList } from '@/components/HubMessageList'
import { RefinementCard } from '@/components/RefinementCard'
import { useHubConversation } from '@/hooks/useHubConversation'
import { addConversation, appendMessages } from '@/lib/conversationHistory'
import { loadRegistry, type LocalAiEntry } from '@/lib/localBridge'
import type { ConnectionStatus } from '@/lib/localBridge'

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

const GREETING = {
  id: 0,
  kind: 'assistant' as const,
  text: 'Olá! Sou a IA central. Escreva sua mensagem e eu orquestro a resposta com o especialista mais adequado — ou escolha um diretamente no campo abaixo. Antes de despachar, eu também refino a linguagem do seu pedido, se você quiser.',
}

export default function Index() {
  /** Registro das IAs locais do usuário (persistido em localStorage). */
  const [registry, setRegistry] = useState<LocalAiEntry[]>(() => loadRegistry())
  /** Estado da conexão com as IAs locais — alimenta o indicador do hub. */
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('unknown')
  /** Diálogo de configurações de conexão (aberto pelo indicador de status). */
  const [settingsOpen, setSettingsOpen] = useState(false)

  const hub = useHubConversation({
    registry,
    onConnectionStatus: setConnectionStatus,
    // Fim de uma troca bem-sucedida: registra no histórico com o especialista
    // que atendeu e guarda as duas mensagens na conversa recém-criada.
    onExchange: (exchange) => {
      const id = addConversation(exchange.userText, exchange.agentId, {
        mode: hub.mode,
        selectedAgentId: hub.agentId,
      })
      appendMessages(id, exchange.userText, exchange)
    },
  })

  // Saudação inicial da central, acima das trocas desta sessão.
  const messages = [GREETING, ...hub.messages]

  /** Registro atualizado no painel de conexão — recarrega o estado de conexão. */
  function handleRegistryChange(nextRegistry: LocalAiEntry[]) {
    setRegistry(nextRegistry)
    setConnectionStatus('unknown')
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
          {/* Indicador permanente e discreto do estado da conexão + engrenagem */}
          <div className="flex items-center justify-center gap-2 pt-1">
            <ConnectionStatusIndicator
              status={connectionStatus}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            <ConnectionSettingsDialog
              status={connectionStatus}
              onStatusChange={setConnectionStatus}
              onRegistryChange={handleRegistryChange}
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
            />
          </div>
        </div>

        {/* Conversa com o hub */}
        <div className="w-full max-w-3xl mx-auto space-y-6 mb-8" aria-live="polite">
          <HubMessageList messages={messages} />
          {hub.pending && (
            <RefinementCard
              refinement={hub.pending}
              busy={hub.busy}
              onAccept={hub.handleAcceptRefinement}
              onUseOriginal={hub.handleUseOriginal}
              onCancel={hub.handleCancelRefinement}
            />
          )}
          {hub.busy && (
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
            mode={hub.mode}
            agentId={hub.agentId}
            onModeChange={hub.handleModeChange}
            onSend={hub.handleSend}
            busy={hub.busy}
          />
        </div>

        {/* Sugestões rápidas: enviam direto para a IA central */}
        <ScrollArea className="w-full whitespace-nowrap mb-12">
          <div className="flex w-max space-x-3 mx-auto pb-4 px-2">
            {QUICK_ACTIONS.map((action) => (
              <Button
                key={action.label}
                variant="secondary"
                disabled={hub.busy}
                onClick={() => hub.handleSend(action.label)}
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
