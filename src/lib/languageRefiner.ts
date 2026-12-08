// Simulador de REFINO DE LINGUAGEM da IA central — SIMULAÇÃO, sem backend.
// Quando houver backend, troque APENAS o corpo de `refineMessage` por uma
// chamada real (ex.: POST /api/orchestrator/refine) mantendo a assinatura
// Promise<Refinement> — o resto da interface não muda.
//
// "Aprendizado da linguagem do usuário" também é simulado e 100% LOCAL:
// `LanguageMemory` guarda pares [termo genérico → termo preferido] que o
// usuário ensinou ao EDITAR um refino. Nos próximos refinamentos, o termo
// genérico é trocado pelo preferido. Persistência: apenas localStorage
// (chave `hub:language-memory`), transparente — nada vai para servidor.

import type { Agent } from './agents'
import { routeMessage } from './agents'

export interface Refinement {
  /** Texto exatamente como o usuário escreveu. */
  original: string
  /** Versão técnica refinada, pronta para o especialista. */
  refined: string
  /** Especialista previsto para o pedido (mesma heurística do modo automático). */
  agentId: string
  /**
   * De onde veio o refino: a IA central REAL do usuário (contrato
   * OpenAI-compatible, ver centralAi.ts / CONTRACT.md) ou a heurística
   * simulada deste arquivo (fallback). O cartão mostra um badge por origem.
   */
  source?: 'central-ai' | 'simulated'
  /** Nome da IA central que produziu o refino (para o badge do cartão). */
  centralName?: string
}

/**
 * Memória de linguagem do usuário — o que a central "aprende" com ele.
 * `termPairs[i]` = [termo genérico que ele evita, termo que ele prefere].
 * Persistência: apenas localStorage, transparente e removível.
 */
export interface LanguageMemory {
  /** Pares [genérico, preferido], mais recentes primeiro. */
  termPairs: Array<[string, string]>
}

const STORAGE_KEY = 'hub:language-memory'
const MAX_PAIRS = 12

// Termos genéricos/apelidados → termo técnico (heurística base de refino).
// A ORDEM importa: expressões compostas ("faz um textinho") vêm antes das
// simples ("textinho") para não serem parcialmente reescritas antes.
const TERM_MAP: Array<[RegExp, string]> = [
  [/\bfaz(?:er)? (?:um |uma )?(textinho|texto)\b/gi, 'redigir um texto de divulgação'],
  [/\btextinho\b/gi, 'texto de divulgação'],
  [/\blojinha\b/gi, 'loja virtual'],
  [/\bcoisinh(as|a)\b/gi, 'itens'],
  [/\barruma(?:r)? (?:o|esse|este) (?:bug|erro)\b/gi, 'corrigir o erro reportado'],
  [/\brelat[oó]ri(?:o|inho)\b/gi, 'relatório analítico'],
  [/\btext(?:o|inho) (?:de )?divulgac(?:ão|a)o\b/gi, 'texto de divulgação'],
]

// Tom desejado, inferido de pistas simples no texto do usuário.
const TONE_HINTS: Array<[RegExp, string]> = [
  [/\b(fofo|acolhedor|queridinh|fofinh|amig[áa]vel)\b/i, 'tom acolhedor'],
  [/\b(doces|confeitaria|loja|produtos|card[aá]pio)\b/i, 'destacando produtos e chamada para ação'],
  [/\b(formal|corporativ|profissional|s[eé]rio)\b/i, 'tom formal'],
  [/\b(vender|vendas|convers[ãa]o|client|promo|desconto)\b/i, 'foco em conversão'],
  [/\b(t[eé]cnic|detalhad|complet|robust)\b/i, 'nível técnico e detalhado'],
]

function emptyMemory(): LanguageMemory {
  return { termPairs: [] }
}

/** Lê a memória local (localStorage). Nunca lança; cai no vazio. */
export function loadLanguageMemory(): LanguageMemory {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyMemory()
    const parsed = JSON.parse(raw) as Partial<LanguageMemory>
    if (!Array.isArray(parsed.termPairs)) return emptyMemory()
    return {
      termPairs: parsed.termPairs.filter(
        (p): p is [string, string] =>
          Array.isArray(p) &&
          p.length === 2 &&
          typeof p[0] === 'string' &&
          typeof p[1] === 'string',
      ),
    }
  } catch {
    return emptyMemory()
  }
}

/** Salva a memória local (localStorage). Silencioso em caso de falha. */
export function saveLanguageMemory(memory: LanguageMemory): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory))
  } catch {
    // localStorage indisponível (privado/quota): segue só em memória.
  }
}

function normalizeWord(s: string): string[] {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

/**
 * Aprendizado a partir de uma edição: compara o refino da central com o
 * texto que o usuário enviou. Palavras REMOVIDAS do refino viram termos
 * "evitados"; palavras ADICIONADAS viram os termos preferidos, pareados
 * pela ordem. Persiste localmente e devolve a memória atualizada.
 */
export function learnFromEdit(
  refined: string,
  edited: string,
  memory: LanguageMemory,
): LanguageMemory {
  const refinedWords = normalizeWord(refined)
  const editedWords = normalizeWord(edited)
  const removed = refinedWords.filter((w) => !editedWords.includes(w) && w.length >= 3)
  const added = editedWords.filter((w) => !refinedWords.includes(w) && w.length >= 3)

  const pairs: Array<[string, string]> = []
  const len = Math.min(removed.length, added.length)
  for (let i = 0; i < len; i++) pairs.push([removed[i], added[i]])

  if (pairs.length === 0) return memory

  const existing = new Set(memory.termPairs.map(([g]) => g))
  const next: LanguageMemory = {
    termPairs: [...pairs.filter(([g]) => !existing.has(g)), ...memory.termPairs].slice(
      0,
      MAX_PAIRS,
    ),
  }
  saveLanguageMemory(next)
  return next
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findAgent(text: string): Agent {
  return routeMessage(text)
}

function buildSpec(text: string, memory: LanguageMemory, agent: Agent): string {
  for (const [pattern, tone] of TONE_HINTS) {
    if (pattern.test(text)) {
      const learned =
        memory.termPairs.length > 0 ? `; usando a terminologia preferida do usuário` : ''
      return `${tone}${learned}; direcionado ao ${agent.name}`
    }
  }
  const learned = memory.termPairs
    .map(([, p]) => p)
    .slice(0, 2)
    .join(', ')
  return learned
    ? `tom claro e objetivo; usando a terminologia preferida do usuário (${learned}); direcionado ao ${agent.name}`
    : `tom claro e objetivo; direcionado ao ${agent.name}`
}

/**
 * Gera o refino de linguagem: versão mais técnica do pedido do usuário,
 * a partir de heurísticas + memória local aprendida. SIMULAÇÃO.
 */
export async function refineMessage(text: string, memory: LanguageMemory): Promise<Refinement> {
  const agent = findAgent(text)

  // Latência simulada, no espírito do gerador de respostas.
  await new Promise((resolve) => setTimeout(resolve, 350))

  let refined = text.trim()

  // 1. Troca de termos genéricos pela base técnica.
  for (const [pattern, replacement] of TERM_MAP) {
    refined = refined.replace(pattern, replacement)
  }

  // 2. Aplica o que a central APRENDEU: troca termos que o usuário evita
  //    pelos que ele preferiu (editando refinos anteriores).
  for (const [generic, preferred] of memory.termPairs) {
    const pattern = new RegExp(`\\b${escapeRegExp(generic)}\\b`, 'gi')
    if (pattern.test(refined)) {
      refined = refined.replace(pattern, preferred)
    }
  }

  // 3. Normaliza o começo para um pedido técnico.
  refined = refined.replace(/^por favor[, ]*/i, '')
  refined = refined.charAt(0).toUpperCase() + refined.slice(1)

  // 4. Fecha com a especificação técnica (tom + domínio + especialista).
  const spec = buildSpec(text, memory, agent)
  refined = `${refined}\n\nEspecificação refinada: ${spec}`

  return { original: text, refined, agentId: agent.id }
}
