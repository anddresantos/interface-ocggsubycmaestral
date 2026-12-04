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
//
// REGISTRO: o usuário cadastra VÁRIOS endereços (nome + URL), cada um
// opcionalmente vinculado a um especialista (src/lib/agents.ts). A mensagem
// de um especialista com endereço próprio vai para ELE; especialistas sem
// vínculo ficam na simulação. Persistência: localStorage (chave
// 'hub:local-ai-endpoints'); a chave antiga 'hub:local-ai-url' é importada
// como primeira entrada (migração) e não é mais usada.
//
// Quando a chamada falha (timeout curto, rede, CORS, resposta inválida),
// TODO o app cai na simulação existente — nada quebra.
// ────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { AGENTS, getAgentById, routeMessage, type Agent } from './agents'

const STORAGE_KEY = 'hub:local-ai-endpoints'
/** Chave antiga (endereço único) — lida uma vez para migrar a config atual. */
const LEGACY_STORAGE_KEY = 'hub:local-ai-url'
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

/** Uma IA local cadastrada pelo usuário. */
export interface LocalAiEntry {
  id: string
  /** Nome dado pelo usuário (ex.: "IA de textos"). */
  name: string
  /** URL base configurada (ex.: http://localhost:8000). */
  baseUrl: string
  /** Especialista atendido por este endereço; null = ainda sem vínculo. */
  agentId: string | null
}

function newId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `ia-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
}

/** Nova entrada em branco, pronta para o painel preencher. */
export function newLocalAiEntry(): LocalAiEntry {
  return { id: newId(), name: '', baseUrl: '', agentId: null }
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

/** Valida uma entrada vinda do localStorage; devolve null se inutilizável. */
function sanitizeEntry(raw: unknown): LocalAiEntry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const baseUrl = typeof r.baseUrl === 'string' ? normalizeBaseUrl(r.baseUrl) : undefined
  if (!baseUrl) return null
  const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim() : 'IA local'
  const agentId = typeof r.agentId === 'string' && getAgentById(r.agentId) ? r.agentId : null
  const id = typeof r.id === 'string' && r.id ? r.id : newId()
  return { id, name, baseUrl, agentId }
}

/**
 * Lê o registro de IAs locais (localStorage). Migra a chave antiga
 * ('hub:local-ai-url', endereço único) como primeira entrada, sem vínculo
 * a especialista, para não perder a configuração atual. Nunca lança.
 */
export function loadRegistry(): LocalAiEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const entries = parsed.map(sanitizeEntry).filter((e): e is LocalAiEntry => e !== null)
        if (entries.length > 0) return entries
      }
    }
    // Migração: endereço único antigo → primeira entrada do registro.
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacy) {
      const url = normalizeBaseUrl(legacy)
      if (url) {
        const migrated: LocalAiEntry[] = [
          { id: newId(), name: 'IA local (importada)', baseUrl: url, agentId: null },
        ]
        saveRegistry(migrated)
        return migrated
      }
    }
  } catch {
    // localStorage indisponível ou JSON inválido: registro vazio.
  }
  return []
}

/** Salva o registro inteiro (localStorage). Silencioso em caso de falha. */
export function saveRegistry(entries: LocalAiEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // localStorage indisponível (privado/quota): segue só em memória.
  }
}

/** Encontra a entrada vinculada a um especialista (ou undefined). */
export function getEntryForAgent(
  registry: LocalAiEntry[],
  agentId: string,
): LocalAiEntry | undefined {
  return registry.find((e) => e.agentId === agentId)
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

/**
 * Resolve para qual endereço a mensagem deve ir: o especialista decidido
 * pelo hub (manual ou heurística) procurado no registro. Sem entrada
 * vinculada a ele, devolve undefined — a mensagem fica na simulação.
 */
export function resolveEndpointUrl(
  prompt: string,
  mode: 'auto' | 'manual',
  agentId: string | null,
  registry: LocalAiEntry[],
): string | undefined {
  const agent = resolveAgent(prompt, mode, agentId)
  return getEntryForAgent(registry, agent.id)?.baseUrl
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
 * Envia o pedido (refinado ou original) para o endereço escolhido
 * (resolveEndpointUrl). Devolve a resposta real, ou `null` quando a IA
 * local não respondeu (offline, timeout, CORS, resposta fora do contrato)
 * — aí quem chama cai na simulação e avisa o usuário.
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
 * Testa a conexão com UMA IA local: GET {baseUrl}/v1/models.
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
