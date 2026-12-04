import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AgentAvatarProps {
  icon: LucideIcon
  color: string
  className?: string
}

/**
 * Avatar visual de uma IA especialista: ícone dentro de um quadrado
 * arredondado com as cores do agente. Reutilizado pelo seletor, pelos
 * balões de resposta do hub e pela lista de especialistas.
 */
export function AgentAvatar({ icon: Icon, color, className }: AgentAvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center w-6 h-6 rounded-lg border border-white/10 shrink-0',
        color,
        className,
      )}
      aria-hidden="true"
    >
      <Icon className="w-3.5 h-3.5" />
    </span>
  )
}
