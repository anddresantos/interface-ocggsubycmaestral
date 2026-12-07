import { useSyncExternalStore } from 'react'

// Histórico de conversas do hub, em memória (volátil: some ao recarregar a
// página, como antes). Sem banco e sem localStorage de propósito.

export interface ConversationEntry {
  id: string
  /** Texto original do pedido do usuário. */
  title: string
  /** Especialista que atendeu; null = sem especialista registrado. */
  agentId: string | null
}

let entries: ConversationEntry[] = []
let counter = 0
const listeners = new Set<() => void>()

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

/** Registra uma conversa atendida pelo especialista (ou sem especialista). */
export function addConversation(title: string, agentId: string | null): void {
  counter += 1
  entries = [{ id: `conv-${counter}`, title, agentId }, ...entries]
  emit()
}

/** Conversas do hub nesta sessão, da mais nova para a mais antiga. */
export function useConversations(): ConversationEntry[] {
  return useSyncExternalStore(subscribe, getSnapshot)
}
