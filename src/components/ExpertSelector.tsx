import { Bot, Check } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { AGENTS, getAgentById } from '@/lib/agents'
import { AgentAvatar } from '@/components/AgentAvatar'
import { cn } from '@/lib/utils'

interface ExpertSelectorProps {
  mode: 'auto' | 'manual'
  agentId: string | null
  disabled?: boolean
  onSelect: (mode: 'auto' | 'manual', agentId: string | null) => void
}

/**
 * Seletor de especialista: "Modo automático" (a IA central decide) ou
 * uma das IAs auxiliares de exemplo. Disparador estilizado como as
 * pílulas de vidro dos controles do campo de mensagem.
 */
export function ExpertSelector({ mode, agentId, disabled, onSelect }: ExpertSelectorProps) {
  const selectedAgent = getAgentById(agentId ?? '')
  const Icon = mode === 'auto' ? Bot : (selectedAgent?.icon ?? Bot)
  const label = mode === 'auto' ? 'Modo automático' : (selectedAgent?.name ?? 'Modo automático')

  return (
    <Popover>
      <PopoverTrigger asChild>
        <span
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled || undefined}
          aria-haspopup="dialog"
          className={cn(
            'inline-flex items-center gap-2 rounded-full h-9 px-3 glass transition-colors cursor-pointer',
            'hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
            disabled && 'opacity-50 cursor-not-allowed',
          )}
        >
          <AgentAvatar
            icon={Icon}
            color={selectedAgent?.color ?? 'bg-indigo-500/20 text-indigo-300'}
          />
          <span className="text-xs font-medium max-w-36 truncate">{label}</span>
        </span>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        side="top"
        className="w-80 p-2 bg-[#0a1220]/95 backdrop-blur-xl border-white/10 rounded-2xl text-white"
      >
        <p className="px-3 pt-2 pb-1 text-[11px] uppercase tracking-wider text-white/40">
          Quem responde
        </p>

        {/* Modo automático */}
        <button
          type="button"
          role="menuitemradio"
          aria-checked={mode === 'auto'}
          onClick={() => onSelect('auto', null)}
          className={cn(
            'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none',
            mode === 'auto' && 'bg-white/5',
          )}
        >
          <AgentAvatar icon={Bot} color="bg-indigo-500/20 text-indigo-300" className="w-8 h-8" />
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-medium">Modo automático</span>
            <span className="block text-xs text-white/50">A IA central escolhe o especialista</span>
          </span>
          {mode === 'auto' && <Check className="w-4 h-4 text-indigo-400" />}
        </button>

        <div className="my-1 h-px bg-white/10" role="separator" />

        {/* Especialistas de exemplo */}
        {AGENTS.map((agent) => {
          const active = mode === 'manual' && agentId === agent.id
          return (
            <button
              key={agent.id}
              type="button"
              role="menuitemradio"
              aria-checked={active}
              onClick={() => onSelect('manual', agent.id)}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none',
                active && 'bg-white/5',
              )}
            >
              <AgentAvatar icon={agent.icon} color={agent.color} className="w-8 h-8" />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium">{agent.name}</span>
                <span className="block text-xs text-white/50 truncate">{agent.tagline}</span>
              </span>
              {active && <Check className="w-4 h-4 text-indigo-400" />}
            </button>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}
