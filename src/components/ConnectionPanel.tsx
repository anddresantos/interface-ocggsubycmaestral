import { useEffect, useState } from 'react'
import { Plug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DEFAULT_BASE_URL,
  clearBaseUrl,
  loadBaseUrl,
  pingLocalAi,
  saveBaseUrl,
  normalizeBaseUrl,
  type ConnectionStatus,
} from '@/lib/localBridge'
import { cn } from '@/lib/utils'

const STATUS_META: Record<ConnectionStatus, { label: string; dot: string; text: string }> = {
  unknown: { label: 'IA local não verificada', dot: 'bg-white/40', text: 'text-white/40' },
  checking: {
    label: 'Verificando IA local…',
    dot: 'bg-amber-400 animate-pulse',
    text: 'text-amber-300',
  },
  online: { label: 'IA local online', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  offline: { label: 'IA local offline', dot: 'bg-red-400', text: 'text-red-300' },
}

/** Indicador discreto e permanente do estado da conexão com as IAs locais. */
export function ConnectionStatusIndicator({
  status,
  onOpenSettings,
}: {
  status: ConnectionStatus
  onOpenSettings?: () => void
}) {
  const meta = STATUS_META[status]
  return (
    <button
      type="button"
      onClick={onOpenSettings}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium transition-colors',
        meta.text,
        onOpenSettings &&
          'hover:bg-white/10 focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none',
      )}
      title="Estado da conexão com suas IAs locais — clique para configurar"
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', meta.dot)} aria-hidden="true" />
      {meta.label}
    </button>
  )
}

/**
 * Painel de conexão: engrenagem que abre o diálogo onde o usuário digita a
 * URL base das suas IAs locais (rodando na mesma máquina) e testa a conexão.
 * Só a URL e as preferências persistem (localStorage) — não há banco.
 */
export function ConnectionSettingsDialog({
  status,
  onStatusChange,
  onBaseUrlChange,
  trigger,
  open,
  onOpenChange,
}: {
  status: ConnectionStatus
  onStatusChange: (status: ConnectionStatus) => void
  onBaseUrlChange?: (baseUrl: string) => void
  trigger?: React.ReactNode
  /** Controle externo do diálogo (usado pelo hub via indicador de status). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isOpen = open ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [urlDraft, setUrlDraft] = useState('')
  const [testing, setTesting] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Ao abrir, o rascunho parte da URL salva hoje.
  useEffect(() => {
    if (isOpen) {
      setUrlDraft(loadBaseUrl().baseUrl)
      setDetail(null)
      setError(null)
    }
  }, [isOpen])

  async function handleTest() {
    setError(null)
    setDetail(null)
    const normalized = normalizeBaseUrl(urlDraft)
    if (!normalized) {
      setError('URL inválida — use algo como http://localhost:8000')
      return
    }
    setTesting(true)
    onStatusChange('checking')
    try {
      const result = await pingLocalAi(normalized)
      onStatusChange(result.status)
      setDetail(
        result.status === 'online'
          ? (result.detail ?? 'Conectado — suas IAs locais responderam.')
          : (result.detail ?? 'Sem resposta nesse endereço.'),
      )
    } finally {
      setTesting(false)
    }
  }

  function handleSave() {
    const normalized = normalizeBaseUrl(urlDraft)
    if (!normalized) {
      setError('URL inválida — use algo como http://localhost:8000')
      return
    }
    saveBaseUrl(normalized)
    onBaseUrlChange?.(normalized)
    setOpen(false)
  }

  function handleReset() {
    clearBaseUrl()
    setUrlDraft(DEFAULT_BASE_URL)
    onBaseUrlChange?.(DEFAULT_BASE_URL)
    setError(null)
    setDetail(null)
  }

  const meta = STATUS_META[status]

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Configurar conexão com suas IAs locais"
          >
            <Plug className="w-4 h-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-black/90 backdrop-blur-xl border-white/10 rounded-2xl text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white">Conexão com suas IAs locais</DialogTitle>
          <DialogDescription className="text-white/60">
            As IAs auxiliares rodam no seu computador. O app chama direto o endereço abaixo no
            formato OpenAI-compatible (veja CONTRACT.md). Se ninguém responder, o hub cai na
            simulação — nada quebra.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="local-ai-url" className="text-white/80">
              URL base das suas IAs
            </Label>
            <Input
              id="local-ai-url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={DEFAULT_BASE_URL}
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
            />
            {error && (
              <p className="text-xs text-red-300" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleTest}
              disabled={testing || !urlDraft.trim()}
              className="bg-white/10 hover:bg-white/15 border border-white/10 text-white"
            >
              {testing ? 'Testando…' : 'Testar conexão'}
            </Button>
            <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', meta.text)}>
              <span className={cn('w-2 h-2 rounded-full shrink-0', meta.dot)} aria-hidden="true" />
              {meta.label}
            </span>
          </div>

          {detail && <p className="text-xs text-white/50">{detail}</p>}

          <p className="text-xs text-white/40">
            Só a URL fica salva neste navegador (localStorage). O histórico de conversas continua
            volátil — não há banco de dados.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-white/60 hover:text-white hover:bg-white/10"
          >
            Voltar ao padrão
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            className="bg-indigo-500 hover:bg-indigo-600 text-white"
          >
            Salvar URL
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
