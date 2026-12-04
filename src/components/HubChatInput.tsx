import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Paperclip, Globe, Mic, ChevronDown, ChevronUp, Send } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ExpertSelector } from '@/components/ExpertSelector'
import { cn } from '@/lib/utils'

interface HubChatInputProps {
  className?: string
  focused?: boolean
  /** Preenchido dentro do hub: liga o seletor de especialista e o envio. */
  mode?: 'auto' | 'manual'
  agentId?: string | null
  onModeChange?: (mode: 'auto' | 'manual', agentId: string | null) => void
  onSend?: (text: string) => void
  busy?: boolean
}

/**
 * Campo de mensagem do hub. Sem as props do hub (modo/seletor/onSend)
 * comporta-se exatamente como o campo decorativo de antes — é o que a
 * página /chat/:id antiga usa. Dentro do hub, o botão de enviar despacha
 * a mensagem para a IA central.
 */
export function HubChatInput({
  className,
  focused,
  mode,
  agentId,
  onModeChange,
  onSend,
  busy,
}: HubChatInputProps) {
  const [text, setText] = useState('')

  const isHub = Boolean(onSend && mode && onModeChange)
  const canSend = isHub && text.trim().length > 0 && !busy

  function handleSend() {
    if (!canSend || !onSend) return
    onSend(text.trim())
    setText('')
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
    // Shift+Enter insere quebra de linha (comportamento padrão do textarea)
  }

  return (
    <div
      className={cn(
        'relative glass rounded-[24px] overflow-hidden transition-all duration-300 ease-out flex flex-col group',
        focused && 'ring-1 ring-white/20 bg-white/10',
        className,
      )}
    >
      <label htmlFor="hub-message" className="sr-only">
        Mensagem para a IA central
      </label>
      <Textarea
        id="hub-message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={busy}
        className="min-h-[80px] bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 resize-none text-white placeholder:text-white/40 text-base md:text-lg px-6 pt-5 pb-2"
        placeholder={isHub ? 'Escreva para a IA central…' : 'Ask Synapse AI..'}
      />

      <div className="flex items-center justify-between px-4 pb-4 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isHub && mode && onModeChange ? (
            <ExpertSelector mode={mode} agentId={agentId ?? null} onSelect={onModeChange} />
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-white/5 hover:bg-white/10 border border-white/5 text-white/70 rounded-full h-8 px-4 font-normal gap-2"
                >
                  Synapse 0.11
                  <ChevronDown className="w-3 h-3 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="bg-black/80 backdrop-blur-xl border-white/10 rounded-xl text-white"
              >
                <DropdownMenuItem className="focus:bg-white/10">Synapse 0.11</DropdownMenuItem>
                <DropdownMenuItem className="focus:bg-white/10">Synapse 1.0 Pro</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10"
            aria-label="Anexar arquivo"
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10"
            aria-label="Ativar busca na web"
          >
            <Globe className="w-4 h-4" />
          </Button>
          {isHub ? (
            <Button
              size="icon"
              className="w-8 h-8 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white ml-1 transition-all duration-200"
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Enviar mensagem para a IA central"
            >
              {text.length > 0 || busy ? <Send className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </Button>
          ) : (
            <Button
              size="icon"
              className="w-8 h-8 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white ml-1 transition-all duration-200"
            >
              {text.length > 0 ? (
                <ChevronUp className="w-4 h-4 animate-in fade-in zoom-in duration-200" />
              ) : (
                <Mic className="w-4 h-4 animate-in fade-in zoom-in duration-200" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
