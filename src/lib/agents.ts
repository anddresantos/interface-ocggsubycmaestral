import type { LucideIcon } from 'lucide-react'
import { MessageSquareText, Code2, BarChart3, Search } from 'lucide-react'

// Registro das IAs especialistas do hub — dados 100% de exemplo.
// Nada persiste (não há banco conectado). Quando existir backend, esta
// lista pode vir de uma chamada real; mantenha os ids estáveis (eles
// ligam o seletor, a heurística do modo automático e as respostas).

export interface Agent {
  id: string
  name: string
  tagline: string
  description: string
  icon: LucideIcon
  /** Classes de cor do avatar (bg + texto). */
  color: string
  /** Palavras-chave por agente, usadas na heurística do modo automático. */
  keywords: string[]
}

export const AGENTS: Agent[] = [
  {
    id: 'textos',
    name: 'Especialista em Textos',
    tagline: 'Escrita, revisão e resumos',
    description: 'Redige, revisa e resume textos com o tom e o formato que você pedir.',
    icon: MessageSquareText,
    color: 'bg-violet-500/20 text-violet-300',
    keywords: [
      'texto',
      'redigir',
      'escrever',
      'escreva',
      'reescrever',
      'revisar',
      'revisão',
      'resumo',
      'resumir',
      'resuma',
      'poema',
      'poesia',
      'e-mail',
      'email',
      'carta',
      'legenda',
      'tradução',
      'traduzir',
      'tom',
      'roteiro',
      'post',
    ],
  },
  {
    id: 'codigo',
    name: 'Especialista em Código',
    tagline: 'Programação e depuração',
    description: 'Escreve, explica e corrige código; sugere arquitetura para o backend.',
    icon: Code2,
    color: 'bg-emerald-500/20 text-emerald-300',
    keywords: [
      'código',
      'codigo',
      'função',
      'funcao',
      'bug',
      'erro',
      'programar',
      'programação',
      'programacao',
      'javascript',
      'typescript',
      'python',
      'react',
      'sql',
      'api',
      'componente',
      'classe',
      'algoritmo',
      'deploy',
      'teste',
    ],
  },
  {
    id: 'dados',
    name: 'Analista de Dados',
    tagline: 'Métricas, relatórios e tendências',
    description: 'Interpreta números, compara cenários e sugere visualizações e relatórios.',
    icon: BarChart3,
    color: 'bg-sky-500/20 text-sky-300',
    keywords: [
      'dados',
      'métrica',
      'metrica',
      'métricas',
      'metricas',
      'relatório',
      'relatorio',
      'planilha',
      'vendas',
      'gráfico',
      'grafico',
      'estatística',
      'estatistica',
      'média',
      'media',
      'percentual',
      'crescimento',
      'análise',
      'analise',
      'kpi',
    ],
  },
  {
    id: 'pesquisador',
    name: 'Pesquisador',
    tagline: 'Busca e curadoria de temas',
    description: 'Explora um tema, mapeia fontes e organiza o que se sabe sobre ele.',
    icon: Search,
    color: 'bg-amber-500/20 text-amber-300',
    keywords: [
      'pesquisa',
      'pesquisar',
      'busca',
      'buscar',
      'fontes',
      'referências',
      'referencias',
      'estudo',
      'estudar',
      'tema',
      'artigo',
      'notícia',
      'noticia',
      'história',
      'historia',
      'ciência',
      'ciencia',
      'comparar',
      'o que é',
      'quem foi',
    ],
  },
]

export const AUTO_AGENT_ID = 'auto'

/** Rótulo do modo automático exibido no seletor. */
export const AUTO_AGENT_NAME = 'Modo automático (IA central escolhe)'

export function getAgentById(id: string): Agent | undefined {
  return AGENTS.find((a) => a.id === id)
}

/**
 * Heurística de roteamento — SIMULA a decisão da IA central no modo
 * automático: pontua cada especialista pelas palavras-chave contidas na
 * mensagem e devolve o mais pontuado (empate ou nada encontrado → o
 * primeiro). No backend real, essa decisão passa a ser da orquestradora.
 */
export function routeMessage(text: string): Agent {
  const normalized = text.toLowerCase()
  let best = AGENTS[0]
  let bestScore = 0

  for (const agent of AGENTS) {
    let score = 0
    for (const kw of agent.keywords) {
      if (normalized.includes(kw)) score += 1
    }
    if (score > bestScore) {
      bestScore = score
      best = agent
    }
  }
  return best
}
