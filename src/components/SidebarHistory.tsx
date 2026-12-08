import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Clock } from 'lucide-react'
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { AgentAvatar } from '@/components/AgentAvatar'
import { AGENTS } from '@/lib/agents'
import { useConversations, type ConversationEntry } from '@/lib/conversationHistory'
import { cn } from '@/lib/utils'

const ALL = 'all'
const NO_AGENT = 'none'

// Conversas de exemplo anteriores ao hub: não têm especialista registrado.
const SAMPLE_HISTORY: ConversationEntry[] = [
  { id: 'h1', title: 'Poem of the past', agentId: null },
  { id: 'h2', title: 'Assistance request', agentId: null },
  { id: 'h3', title: 'What is this?', agentId: null },
  { id: 'h4', title: 'Analytica ideas', agentId: null },
]

/**
 * Seção "Histórico" da barra lateral: conversas agrupadas pelo especialista
 * que atendeu, com filtro por especialista (e "Todos").
 */
export function SidebarHistory() {
  const location = useLocation()
  const stored = useConversations()
  const [filter, setFilter] = useState<string>(ALL)

  const all = [...stored, ...SAMPLE_HISTORY]
  const countFor = (key: string) => all.filter((e) => (e.agentId ?? NO_AGENT) === key).length
  const noAgentCount = countFor(NO_AGENT)

  const filterOptions = [
    { key: ALL, label: 'Todos', count: all.length },
    ...AGENTS.map((a) => ({ key: a.id, label: a.name, count: countFor(a.id) })),
    ...(noAgentCount > 0
      ? [{ key: NO_AGENT, label: 'Sem especialista', count: noAgentCount }]
      : []),
  ]

  // Com "Todos": só grupos com conversas. Com filtro: só o grupo escolhido.
  const groupKeys = filterOptions.filter((o) => o.key !== ALL).map((o) => o.key)
  const visibleKeys = filter === ALL ? groupKeys.filter((k) => countFor(k) > 0) : [filter]

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-white/40">Histórico</SidebarGroupLabel>
      <SidebarGroupContent>
        <div
          role="group"
          aria-label="Filtrar histórico por especialista"
          className="flex flex-wrap gap-1.5 px-2 pb-3"
        >
          {filterOptions.map((opt) => {
            const pressed = filter === opt.key
            return (
              <Button
                key={opt.key}
                type="button"
                size="sm"
                variant="ghost"
                aria-pressed={pressed}
                onClick={() => setFilter(opt.key)}
                className={cn(
                  'h-auto min-h-7 whitespace-normal rounded-full border px-2.5 py-1 text-left text-xs text-white/70 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-ring',
                  pressed
                    ? 'border-white/20 bg-white/15 text-white'
                    : 'border-white/5 bg-transparent',
                )}
              >
                {opt.label} <span className="opacity-70">({opt.count})</span>
              </Button>
            )
          })}
        </div>

        {visibleKeys.map((key) => {
          const agent = AGENTS.find((a) => a.id === key) ?? null
          const name = agent ? agent.name : 'Sem especialista'
          const items = all.filter((e) => (e.agentId ?? NO_AGENT) === key)
          return (
            <div key={key} role="group" aria-label={`${name} (${items.length})`} className="mb-3">
              <div className="flex items-center gap-2 px-2 pb-1 text-xs font-medium text-white/70">
                {agent ? (
                  <AgentAvatar icon={agent.icon} color={agent.color} />
                ) : (
                  <AgentAvatar icon={Clock} color="bg-white/10 text-white/60" />
                )}
                <span className="truncate">{name}</span>
              </div>
              {items.length === 0 ? (
                <p className="px-2 py-1 text-xs text-white/50">
                  Nenhuma conversa com este especialista.
                </p>
              ) : (
                <SidebarMenu>
                  {items.map((item) => {
                    // Exemplos antigos abrem a página /chat/1 que já existia;
                    // conversas do hub abrem a SUA rota individual /chat/:id.
                    const sample = SAMPLE_HISTORY.includes(item)
                    const target = sample ? '/chat/1' : `/chat/${item.id}`
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton asChild isActive={location.pathname === target}>
                          <Link to={target} className="text-white/70">
                            <Clock className="w-4 h-4" />
                            <span className="truncate">{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              )}
            </div>
          )
        })}
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
