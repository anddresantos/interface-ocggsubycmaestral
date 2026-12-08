import { useSyncExternalStore } from 'react'
import { getAgentById, routeMessage } from './agents'
import type { Agent } from './agents'

// Histórico de conversas do hub, em memória (volátil: some ao recarregar a
// página, como antes). Sem banco e sem localStorage de propósito.

export interface ConversationEntry {
  id: string
  /** Texto original do pedido do usuário. */
  title: string
  /** Especialista que atendeu; null = sem especialista registrado. */
  agentId: string | null
}

/**
 * Uma mensagem dentro de uma conversa — a MESMA estrutura que o hub usa,
 * para que a página /chat/:id renderize os balões idênticos aos do hub.
 */
export interface ConversationMessage {
  id: number
  kind: 'user' | 'assistant'
  text: string
  /** Especialista que respondeu (só em balões de especialista). */
  agentId?: string
  /** A central escolheu o especialista (modo automático). */
  routedByHub?: boolean
  /** Como o pedido chegou ao especialista (só em balões de especialista). */
  refinedByHub?: boolean
  /** De onde veio a resposta: IA local real ou simulação. */
  source?: 'local' | 'simulated'
}

export interface StoredConversation extends ConversationEntry {
  messages: ConversationMessage[]
  /** Modo (auto/manual) e especialista escolhido no seletor da conversa. */
  mode: 'auto' | 'manual'
  selectedAgentId: string | null
}

let entries: ConversationEntry[] = []
let counter = 0
const listeners = new Set<() => void>()

/** Conversas completas (com mensagens) por id — separado da lista do histórico. */
const conversations = new Map<string, StoredConversation>()
let messageCounter = 0

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return entries
}

/**
 * Registra uma conversa atendida pelo especialista (ou sem especialista)
 * e cria o lugar dela para as mensagens. Devolve o id — é ele que vira
 * a rota /chat/:id da conversa.
 */
export function addConversation(
  title: string,
  agentId: string | null,
  opts?: { mode?: 'auto' | 'manual'; selectedAgentId?: string | null },
): string {
  counter += 1
  const id = `conv-${counter}`
  entries = [{ id, title, agentId }, ...entries]
  conversations.set(id, {
    id,
    title,
    agentId,
    messages: [],
    mode: opts?.mode ?? 'auto',
    selectedAgentId: opts?.selectedAgentId ?? null,
  })
  emit()
  return id
}

/** Conversas do hub nesta sessão, da mais nova para a mais antiga. */
export function useConversations(): ConversationEntry[] {
  return useSyncExternalStore(subscribe, getSnapshot)
}

/** Uma conversa completa (com mensagens), ou undefined se não existir. */
export function getConversation(id: string): StoredConversation | undefined {
  return conversations.get(id)
}

/**
 * Registra uma troca (pedido do usuário + resposta do especialista) nas
 * mensagens da conversa — chamado junto com addConversation, no fim do
 * mesmo fluxo do hub. Ids crescem entre TODAS as conversas (chave React).
 */
export function appendMessages(
  id: string,
  userText: string,
  assistant: {
    text: string
    agentId: string | null
    routedByHub: boolean
    refinedByHub: boolean
    source: 'local' | 'simulated'
  },
): void {
  const conv = conversations.get(id)
  if (!conv) return
  conv.messages.push({
    id: messageCounter++,
    kind: 'user',
    text: userText,
  })
  conv.messages.push({
    id: messageCounter++,
    kind: 'assistant',
    text: assistant.text,
    agentId: assistant.agentId ?? undefined,
    routedByHub: assistant.routedByHub,
    refinedByHub: assistant.refinedByHub,
    source: assistant.source,
  })
}

/**
 * Especialista padrão da conversa ao abrir: o que atendeu, descoberto
 * pela mesma heurística do hub sobre o título (pedido original). Se o
 * título não aponta para ninguém, o primeiro da lista (fallback do hub).
 */
export function defaultAgentForConversation(id: string): Agent {
  const conv = getConversation(id)
  if (conv?.agentId) {
    const stored = getAgentById(conv.agentId)
    if (stored) return stored
  }
  return routeMessage(conv?.title ?? '')
}
