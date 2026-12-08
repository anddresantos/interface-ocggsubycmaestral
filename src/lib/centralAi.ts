// centralAi.ts — Configuração e CHAMADA REAL à IA CENTRAL do usuário (a
// "Maetral", ou o nome que ele der). A central refinA o pedido do usuário
// (e, no Modo automático, escolhe o especialista) — o app é só a camada de
// comunicação.
//
// ── CONTRATO (ver CONTRACT.md na raiz, seção "IA central") ──────────────
// Mesmo padrão OpenAI-compatible das auxiliares:
//
//   POST {baseUrl}/v1/chat/completions
//   { "model": "hub-central",
//     "messages": [ { "role": "system", "content": <prompt do refino> },
//                   { "role": "user", "content": <pedido do usuário> } ],
//     "temperature": 0.3 }
//   → 200 { "choices": [ { "message": { "content": "…" } } ] }
//
// FORMATO ESPERADO da resposta da central (documentado no CONTRACT.md):
// um JSON com `refined` (pedido refinado) e, opcionalmente, `agentId`
// (especialista escolhido no Modo automático). Como a central pode responder
// em texto livre, o parsing é TOLERANTE (bloco ```json, texto solto) e, se
// nada der certo, o fluxo cai na heurística simulada — nada quebra.
//
// PERSISTÊNCIA: localStorage, chave 'hub:central-ai' — nome + URL base,
// sem chaves de API. Sem cadastro, o app funciona exatamente como antes.

import { AGENTS, routeMessage } from './agents'
import { normalizeBaseUrl, type PingResult } from './localBridge'

const STORAGE_KEY = 'hub:central-ai'

/** Tempo máximo de espera pela resposta da central no refino (ms). */
const REFINEMENT_TIMEOUT_MS = 8000

/** Nome padrão da IA central (o usuário pode mudar). */
export const DEFAULT_CENTRAL_NAME = 'Maetral'

/** Configuração da IA central cadastrada pelo usuário. */
export interface CentralAiConfig {
  /** Nome dado pelo usuário (padrão "Maetral") — só para exibição. */
  name: string
  /** URL base da central (ex.: http://localhost:9000). */
  baseUrl: string
}

/**
 * Lê a config da IA central (localStorage). Nunca lança; sem config
 * válida devolve null — e o app segue 100% na heurística simulada.
 */
export function loadCentralAi(): CentralAiConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const r = parsed as Record<string, unknown>
    const baseUrl = typeof r.baseUrl === 'string' ? normalizeBaseUrl(r.baseUrl) : undefined
    if (!baseUrl) return null
    const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim() : DEFAULT_CENTRAL_NAME
    return { name, baseUrl }
  } catch {
    return null
  }
}

/** Salva (ou remove, com null) a config da IA central. Silencioso. */
export function saveCentralAi(config: CentralAiConfig | null): void {
  try {
    if (config) localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage indisponível (privado/quota): segue só em memória.
  }
}

export interface CentralRefinement {
  /** Pedido original do usuário. */
  original: string
  /** Pedido refinado pela central. */
  refined: string
  /** Especialista escolhido pela central, quando ela indicou um válido. */
  agentId: string | null
}

/** Prompt de sistema enviado à central junto de cada pedido a refinar. */
export function buildRefinementSystemPrompt(): string {
  const list = AGENTS.map((a) => `"${a.id}" (${a.name} — ${a.tagline})`).join('; ')
  return [
    'Você é a IA central de um hub multi-agente. Antes de despachar o pedido do usuário para uma IA auxiliar especialista, refine-o: reescreva o pedido em linguagem técnica e precisa, mantendo TODA a intenção original, em português.',
    '',
    'Responda SOMENTE com um JSON (sem texto antes ou depois) neste formato:',
    '{"refined": "<pedido refinado>", "agentId": "<id do especialista mais adequado ou null>"}',
    '',
    `Especialistas disponíveis para "agentId": ${list}.`,
    'No campo "refined", preserve o pedido completo do usuário; deixe-o mais claro e específico, sem responder ao pedido. Se não tiver certeza do especialista, use null.',
  ].join('\n')
}

/**
 * Parsing TOLERANTE da resposta da central: aceita JSON puro, JSON dentro
 * de bloco de código (```json … ```), ou um objeto embutido no texto.
 * Fora disso, tenta extrair um campo "refined" textual; sem nada, falha
 * (e quem chama cai na heurística simulada).
 */
export function parseCentralRefinement(raw: string, original: string): CentralRefinement | null {
  const trimmed = raw.trim()

  // 1) JSON direto (com ou sem cerca de código).
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidates = [fenced?.[1]?.trim(), trimmed].filter((c): c is string => Boolean(c))

  for (const candidate of candidates) {
    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start === -1 || end <= start) continue
    try {
      const parsed: unknown = JSON.parse(candidate.slice(start, end + 1))
      if (typeof parsed !== 'object' || parsed === null) continue
      const r = parsed as Record<string, unknown>
      // Tolerância a "refinedText"/"texto" como nomes alternativos do campo.
      const refinedRaw = r.refined ?? r.refinedText ?? r.texto
      if (typeof refinedRaw !== 'string' || !refinedRaw.trim()) continue
      const agentRaw = r.agentId ?? r.agent
      const agentId =
        typeof agentRaw === 'string' && AGENTS.some((a) => a.id === agentRaw) ? agentRaw : null
      return { original, refined: refinedRaw.trim(), agentId }
    } catch {
      // Candidato não era JSON válido — tenta o próximo.
    }
  }

  // 2) Sem JSON nenhum: a resposta inteira vira o pedido refinado, desde
  //    que não seja vazia — refino em texto livre ainda é um refino.
  if (trimmed && trimmed !== original.trim()) {
    return { original, refined: trimmed, agentId: null }
  }
  return null
}

/** Formato mínimo que a resposta OpenAI-compatible precisa ter. */
interface ChatCompletionShape {
  choices?: Array<{ message?: { content?: string } }>
}

/**
 * Pede à central o refino do pedido (POST OpenAI-compatible). Devolve o
 * refino real, ou `null` quando a central não respondeu (sem cadastro,
 * offline, timeout, CORS, resposta fora do contrato) — quem chama cai na
 * heurística simulada sem quebrar nada.
 */
export async function refineWithCentralAi(
  config: CentralAiConfig,
  text: string,
): Promise<CentralRefinement | null> {
  const baseUrl = normalizeBaseUrl(config.baseUrl)
  if (!baseUrl) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REFINEMENT_TIMEOUT_MS)
  try {
    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'hub-central',
        messages: [
          { role: 'system', content: buildRefinementSystemPrompt() },
          { role: 'user', content: text },
        ],
        temperature: 0.3,
      }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const body: unknown = await res.json().catch(() => null)
    if (typeof body !== 'object' || body === null) return null
    const content = (body as ChatCompletionShape).choices?.[0]?.message?.content?.trim()
    if (!content) return null
    return parseCentralRefinement(content, text)
  } catch {
    // Erro de rede, CORS, timeout (abort) ou JSON inválido → fallback.
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Testa a conexão com a IA central: GET {baseUrl}/v1/models (mesmo ping
 * das auxiliares — qualquer resposta HTTP conta como online).
 */
export async function pingCentralAi(baseUrl: string): Promise<PingResult> {
  const url = normalizeBaseUrl(baseUrl)
  if (!url) return { status: 'offline', detail: 'URL inválida' }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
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

/** Especialista efetivo: o escolhido pela central (se válido) ou a heurística. */
export function agentForRefinement(text: string, agentId: string | null): string {
  if (agentId && AGENTS.some((a) => a.id === agentId)) return agentId
  return routeMessage(text).id
}
