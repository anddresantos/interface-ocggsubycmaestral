// localBridge.ts — PONTO ÚNICO de chamada às IAs locais do usuário.
// O navegador fala direto com a máquina do usuário (IA central rodando em
// localhost), porque as IAs auxiliares vivem no MESMO computador — um
// backend na nuvem não alcançaria essa máquina.
//
// ── CONTRATO (ver CONTRACT.md na raiz) ─────────────────────────────────
// As IAs locais expõem um endpoint compatível com o padrão OpenAI:
//
//   POST {baseUrl}/v1/chat/completions
//   {
//     "model": "hub-central",
//     "messages": [
//       { "role": "system", "content": "<instrução do papel>" },
//       { "role": "user",   "content": "<pedido refinado ou original>" }
//     ],
//     "temperature": 0.7
//   }
//   → 200 { "choices": [ { "message": { "role": "assistant", "content": "…" } } ] }
//
// Ping de conexão: GET {baseUrl}/v1/models (qualquer resposta HTTP ok).
// Quando a chamada falha (timeout curto, rede, CORS, resposta inválida),
// TODO o app cai na simulação existente — nada quebra.
// ────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { AGENTS, getAgentById, routeMessage, type Agent } from './agents'

const STORAGE_KEY = 'hub:local-ai-url'
export const DEFAULT_BASE_URL = 'http://localhost:8000'

/** Tempo máximo de espera por cada chamada às IAs locais (ms). */
const TIMEOUT_MS = 5000

const ChatCompletionResponse = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string(),
        }),
      }),
    )
    .min(1),
})

/** Estado da conexão com as IAs locais, para o indicador do hub. */
export type ConnectionStatus = 'unknown' | 'checking' | 'online' | 'offline'

export interface LocalAiUrl {
  /** URL base configurada pelo usuário (ex.: http://localhost:8000) ou a padrão. */
  baseUrl: string
  /** true se o usuário digitou uma URL própria (em vez da padrão). */
  customized: boolean
}

/** Lê a URL base configurada (localStorage). Nunca lança. */
export function loadBaseUrl(): LocalAiUrl {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const url = normalizeBaseUrl(raw)
      if (url) return { baseUrl: url, customized: true }
    }
  } catch {
    // localStorage indisponível: usa a padrão.
  }
  return { baseUrl: DEFAULT_BASE_URL, customized: false }
}

/** Salva a URL base (localStorage). Silencioso em caso de falha. */
export function saveBaseUrl(baseUrl: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, baseUrl)
  } catch {
    // localStorage indisponível (privado/quota): segue só em memória.
  }
}

/** Remove a URL salva — volta para a padrão. */
export function clearBaseUrl(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // nada a fazer.
  }
}

/**
 * Normaliza/valida a URL digitada pelo usuário. Aceita apenas http(s)
 * com host explícito; devolve undefined se inválida.
 * (Validação de protocolo por parse de URL, nunca startsWith/regex na
 * string crua — formato do guia de segurança.)
 */
export function normalizeBaseUrl(raw: string): string | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined
    if (!url.hostname) return undefined
    // A URL base nunca termina em "/" — os caminhos são sempre anexados.
    return url.origin
  } catch {
    return undefined
  }
}

/**
 * Define quem atende, usando a MESMA decisão que o app já toma na
 * simulação: no modo automático, a heurística de palavras-chave
 * (routeMessage); no manual, o especialista escolhido. Se o modo manual
 * não tem especialista válido, o hub usa a heurística também.
 */
function resolveAgent(prompt: string, mode: 'auto' | 'manual', agentId: string | null): Agent {
  if (mode === 'manual' && agentId) {
    return getAgentById(agentId) ?? routeMessage(prompt)
  }
  return routeMessage(prompt)
}

function buildMessages(prompt: string, agent: Agent) {
  const system = `Você é a IA central de um hub multi-agente. A resposta abaixo deve vir do especialista "${agent.name}" (${agent.tagline}). Responda em português.`
  return [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: prompt },
  ]
}

export interface LocalCallResult {
  /** Texto devolvido pela IA local. */
  content: string
  /** Especialista envolvido na chamada (para o balão/roteamento). */
  agent: Agent
}

/**
 * Envia o pedido (refinado ou original) para a IA central local.
 * Devolve a resposta real, ou `null` quando a IA local não respondeu
 * (offline, timeout, CORS, resposta fora do contrato) — aí quem chama
 * cai na simulação e avisa o usuário.
 */
export async function callLocalAi(
  prompt: string,
  mode: 'auto' | 'manual',
  agentId: string | null,
  baseUrl: string,
): Promise<LocalCallResult | null> {
  const url = normalizeBaseUrl(baseUrl)
  if (!url) return null

  const agent = resolveAgent(prompt, mode, agentId)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${url}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'hub-central',
        messages: buildMessages(prompt, agent),
        temperature: 0.7,
      }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const parsed = ChatCompletionResponse.safeParse(await res.json().catch(() => null))
    if (!parsed.success) return null
    const content = parsed.data.choices[0]?.message?.content?.trim()
    if (!content) return null
    return { content, agent }
  } catch {
    // Erro de rede, CORS, timeout (abort) ou JSON inválido → fallback.
    return null
  } finally {
    clearTimeout(timer)
  }
}

export interface PingResult {
  status: Extract<ConnectionStatus, 'online' | 'offline'>
  /** Detalhe técnico curto para exibir no painel (ex.: "HTTP 404"). */
  detail?: string
}

/**
 * Testa a conexão com as IAs locais: GET {baseUrl}/v1/models.
 * Qualquer resposta HTTP conta como online (mesmo 404: o servidor está
 * de pé); só erro de rede/CORS/timeout conta como offline.
 */
export async function pingLocalAi(baseUrl: string): Promise<PingResult> {
  const url = normalizeBaseUrl(baseUrl)
  if (!url) return { status: 'offline', detail: 'URL inválida' }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${url}/v1/models`, { signal: controller.signal })
    return res.ok
      ? { status: 'online' }
      : { status: 'online', detail: `HTTP ${res.status} em /v1/models` }
  } catch {
    return { status: 'offline', detail: 'Sem resposta — nenhuma IA rodando nesse endereço' }
  } finally {
    clearTimeout(timer)
  }
}
