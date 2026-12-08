import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { getAgentById } from '@/lib/agents'
import type { Refinement } from '@/lib/languageRefiner'
import { Sparkles, Pencil, X, SendHorizontal, PenLine, BrainCircuit, Bot } from 'lucide-react'

/** Rótulo do badge que diz de onde veio o refino. */
const CENTRAL_BADGE_PREFIX = 'refinado pela'
/** Nome padrão quando o refino não carrega o nome da central. */
export const FALLBACK_CENTRAL_NAME = 'IA central'

interface RefinementCardProps {
  refinement: Refinement
  busy?: boolean
  /** Usuário aceitou o refino (opcionalmente editado) — envia o texto final. */
  onAccept: (editedText: string, wasEdited: boolean) => void
  /** Usuário descartou o refino — a central envia a mensagem original. */
  onUseOriginal: () => void
  /** Usuário cancelou: volta para o campo de digitação, nada é enviado. */
  onCancel?: () => void
}

/**
 * Cartão de refino de linguagem da IA central: mostra o pedido original
 * do usuário e a versão técnica refinada. Permite aceitar, editar ou
 * enviar a mensagem original sem refino. Estilo escuro do hub.
 */
export function RefinementCard({
  refinement,
  busy,
  onAccept,
  onUseOriginal,
  onCancel,
}: RefinementCardProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(refinement.refined)
  const agent = getAgentById(refinement.agentId)

  function startEditing() {
    setDraft(refinement.refined)
    setEditing(true)
  }

  function accept() {
    const wasEdited = editing && draft.trim() !== refinement.refined
    onAccept(wasEdited ? draft.trim() : refinement.refined, wasEdited)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      accept()
    }
  }

  return (
    <div
      className="w-full max-w-4xl glass rounded-2xl border-white/10 p-5 md:p-6 space-y-4 animate-slide-up-fade"
      aria-label="Refino de linguagem da IA central"
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 px-2.5 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="w-3.5 h-3.5" />
          Refino de linguagem
        </span>
        <span className="text-xs text-white/50">
          Antes de despachar, a central adapta seu pedido ao especialista.
        </span>
        {refinement.source === 'central-ai' ? (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <BrainCircuit className="w-3.5 h-3.5" />
            {`${CENTRAL_BADGE_PREFIX} ${refinement.centralName ?? FALLBACK_CENTRAL_NAME}`}
          </span>
        ) : (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 px-2.5 py-1 text-[11px] font-medium text-amber-300">
            <Bot className="w-3.5 h-3.5" />
            Refinamento simulado
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Original */}
        <div className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-wide text-white/50">
            Seu pedido original
          </span>
          <p className="text-[15px] leading-relaxed text-white/70 whitespace-pre-wrap rounded-xl bg-black/20 border border-white/5 px-4 py-3">
            {refinement.original}
          </p>
        </div>

        {/* Refinado */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-indigo-300">
              Versão refinada
            </span>
            {agent && <span className="text-[10px] text-white/40">→ {agent.name}</span>}
          </div>
          {editing ? (
            <div className="space-y-1.5">
              <Label htmlFor="refined-edit" className="sr-only">
                Editar texto refinado
              </Label>
              <Textarea
                id="refined-edit"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                className="min-h-[110px] bg-black/30 border-white/10 text-white text-[15px] leading-relaxed"
                autoFocus
              />
              <p className="text-xs text-white/40">
                Ctrl/⌘ + Enter envia. Seus termos preferidos são aprendidos pela central.
              </p>
            </div>
          ) : (
            <p className="text-[15px] leading-relaxed text-white whitespace-pre-wrap rounded-xl bg-indigo-500/10 border border-indigo-400/20 px-4 py-3">
              {refinement.refined}
            </p>
          )}
        </div>
      </div>

      {/* Ações */}
      <div className="flex items-center gap-2 flex-wrap pt-1">
        {editing ? (
          <>
            <Button
              size="sm"
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-full"
              onClick={accept}
              disabled={busy || draft.trim().length === 0}
            >
              <SendHorizontal className="w-4 h-4 mr-1" />
              Enviar texto editado
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-white/70"
              onClick={() => setEditing(false)}
              disabled={busy}
            >
              <X className="w-4 h-4 mr-1" />
              Cancelar edição
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-full"
              onClick={accept}
              disabled={busy}
            >
              <SendHorizontal className="w-4 h-4 mr-1" />
              Enviar refinado
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-white/70"
              onClick={startEditing}
              disabled={busy}
            >
              <PenLine className="w-4 h-4 mr-1" />
              Editar antes de enviar
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-white/70"
              onClick={() => onUseOriginal()}
              disabled={busy}
            >
              <SendHorizontal className="w-4 h-4 mr-1" />
              Usar meu texto original
            </Button>
            {onCancel && (
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full text-white/50 hover:text-white hover:bg-white/10 ml-auto"
                onClick={onCancel}
                disabled={busy}
                aria-label="Cancelar refino e voltar ao campo de mensagem"
              >
                <Pencil className="w-4 h-4" />
                Cancelar
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
