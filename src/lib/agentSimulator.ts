// Simulador de respostas do hub — ÚNICO ponto que gera respostas fake.
// Quando houver backend, troque APENAS o corpo de `generateReply` por uma
// chamada real (ex.: POST /api/orchestrator com { message, mode, agentId })
// mantendo a assinatura Promise<AgentReply> — o resto do app não muda.

import { getAgentById, type Agent, routeMessage } from './agents'

export interface AgentReply {
  agentId: string
  /** Texto da resposta, com parágrafos separados por \\n\\n. */
  content: string
}

/** Latência simulada (ms) — remover quando a chamada real entrar. */
const SIMULATED_LATENCY_MS = 900

const REPLY_TEMPLATES: Record<string, (msg: string) => string> = {
  textos: (msg) =>
    `Claro — vou trabalhar isso com você. Sobre "${truncate(msg)}", sugiro estruturar em três blocos: abertura com contexto, desenvolvimento com os argumentos principais e fechamento com um chamado para ação.\n\nPosso redigir o texto completo nesse formato, ajustar o tom (mais formal ou mais leve) ou fazer um resumo em tópicos. Como prefere?`,

  codigo: () =>
    `Entendi o problema. Uma abordagem direta:\n\n1. Isole a lógica central em uma função pura, sem dependência de I/O.\n2. Cubra os casos de borda com testes (entrada vazia, valores inválidos).\n3. Só então conecte essa função à interface ou ao serviço externo.\n\nSe colar o trecho aqui, aponto exatamente onde está o erro e sugiro a correção linha a linha. Qual linguagem está usando?`,

  dados: () =>
    `Vamos organizar essa análise em três passos:\n\n1. Definir a métrica principal (o número que responde à sua pergunta) e o período de comparação.\n2. Cruzar com as variáveis disponíveis para separar tendência de ruído.\n3. Resumir em um relatório com um gráfico de evolução e uma tabela de destaques.\n\nSe me disser quais dados tem em mãos (planilha, colunas, período), monto a estrutura exata do relatório.`,

  pesquisador: (msg) =>
    `Bom ponto de partida. Sobre "${truncate(msg)}", o caminho que sugiro:\n\n1. Mapear os conceitos-chave e suas definições consensuais.\n2. Buscar fontes primárias e referências recentes antes de opiniões.\n3. Organizar tudo em um resumo comparativo, separando fatos consolidados de debates em aberto.\n\nQuer que eu detalhe algum desses pontos ou monte um roteiro de pesquisa completo?`,
}

function truncate(msg: string, max = 80): string {
  return msg.length > max ? `${msg.slice(0, max)}…` : msg
}

/** Fallback defensivo caso surja um id sem template de resposta. */
function fallbackReply(agent: Agent, msg: string): string {
  return `(simulação) ${agent.name} recebeu sua mensagem: "${truncate(
    msg,
  )}". Nenhuma resposta de exemplo está cadastrada para este especialista.`
}

/**
 * Gera a resposta simulada do especialista escolhido. No modo automático,
 * o especialista é decidido pela heurística de palavras-chave (routeMessage).
 */
export async function generateReply(
  message: string,
  mode: 'auto' | 'manual',
  agentId: string | null,
): Promise<AgentReply> {
  const agent =
    mode === 'auto' ? routeMessage(message) : agentId ? getAgentById(agentId) : undefined
  if (!agent) {
    throw new Error('Nenhum especialista selecionado')
  }

  await new Promise((resolve) => setTimeout(resolve, SIMULATED_LATENCY_MS))

  const template = REPLY_TEMPLATES[agent.id]
  return {
    agentId: agent.id,
    content: template ? template(message) : fallbackReply(agent, message),
  }
}
