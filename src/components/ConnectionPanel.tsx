import { useEffect, useState } from 'react'
import { Plug, Plus, Trash2, Pencil, Check, X, Crown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  loadRegistry,
  saveRegistry,
  newLocalAiEntry,
  normalizeBaseUrl,
  pingLocalAi,
  type ConnectionStatus,
  type LocalAiEntry,
} from '@/lib/localBridge'
import {
  loadCentralAi,
  saveCentralAi,
  pingCentralAi,
  DEFAULT_CENTRAL_NAME,
  type CentralAiConfig,
} from '@/lib/centralAi'
import { AGENTS } from '@/lib/agents'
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

/** Rascunho de uma entrada: strings cruas; a URL só é normalizada ao salvar. */
interface DraftEntry {
  id: string
  name: string
  url: string
  agentId: string // 'none' = sem vínculo
}

/** Estado do teste de UMA entrada. */
type EntryPing =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'online'; detail?: string }
  | { state: 'offline'; detail?: string }

const PING_META: Record<EntryPing['state'], { label: string; dot: string; text: string }> = {
  idle: { label: 'não testado', dot: 'bg-white/30', text: 'text-white/40' },
  checking: { label: 'testando…', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300' },
  online: { label: 'online', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  offline: { label: 'offline', dot: 'bg-red-400', text: 'text-red-300' },
}

function toDrafts(entries: LocalAiEntry[]): DraftEntry[] {
  return entries.map((e) => ({
    id: e.id,
    name: e.name,
    url: e.baseUrl,
    agentId: e.agentId ?? 'none',
  }))
}

function draftToEntry(draft: DraftEntry): LocalAiEntry | null {
  const baseUrl = normalizeBaseUrl(draft.url)
  if (!baseUrl) return null
  const name = draft.name.trim() || 'IA local'
  return { id: draft.id, name, baseUrl, agentId: draft.agentId === 'none' ? null : draft.agentId }
}

/** Uma linha do registro em modo de edição (nome + URL + especialista). */
function EntryEditor({
  draft,
  ping,
  conflict,
  onPatch,
  onTest,
  onRemove,
}: {
  draft: DraftEntry
  ping: EntryPing
  conflict: boolean
  onPatch: (patch: Partial<DraftEntry>) => void
  onTest: () => void
  onRemove: () => void
}) {
  const pingMeta = PING_META[ping.state]
  const detail = 'detail' in ping && ping.detail ? ping.detail : null
  return (
    <li className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`entry-name-${draft.id}`} className="text-white/70 text-xs">
            Nome
          </Label>
          <Input
            id={`entry-name-${draft.id}`}
            value={draft.name}
            onChange={(e) => onPatch({ name: e.target.value })}
            placeholder="IA de textos"
            autoComplete="off"
            className="bg-white/5 border-white/10 text-white placeholder:text-white/30 h-9"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`entry-url-${draft.id}`} className="text-white/70 text-xs">
            URL base
          </Label>
          <Input
            id={`entry-url-${draft.id}`}
            value={draft.url}
            onChange={(e) => onPatch({ url: e.target.value })}
            placeholder="http://localhost:8000"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            className="bg-white/5 border-white/10 text-white placeholder:text-white/30 h-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`entry-agent-${draft.id}`} className="text-white/70 text-xs">
          Especialista atendido
        </Label>
        <Select value={draft.agentId} onValueChange={(v) => onPatch({ agentId: v })}>
          <SelectTrigger
            id={`entry-agent-${draft.id}`}
            className="bg-white/5 border-white/10 text-white h-9 w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-black/95 border-white/10 text-white">
            <SelectItem value="none">Nenhum (sem chamada real)</SelectItem>
            {AGENTS.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {conflict && (
          <p className="text-xs text-amber-300" role="alert">
            Outra entrada já atende a este especialista — só a primeira da lista é usada.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onTest}
            disabled={ping.state === 'checking' || !draft.url.trim()}
            className="bg-white/10 hover:bg-white/15 border border-white/10 text-white h-8"
          >
            Testar conexão
          </Button>
          <span
            className={cn('inline-flex items-center gap-1.5 text-xs font-medium', pingMeta.text)}
          >
            <span
              className={cn('w-2 h-2 rounded-full shrink-0', pingMeta.dot)}
              aria-hidden="true"
            />
            {pingMeta.label}
          </span>
          {detail && <span className="text-xs text-white/50">{detail}</span>}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          className="text-white/50 hover:text-red-300 hover:bg-red-500/10 h-8 w-8"
          aria-label={`Remover ${draft.name.trim() || 'esta IA local'}`}
          title="Remover esta IA local"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </li>
  )
}

/** Uma linha do registro em modo leitura (nome, URL, especialista, status). */
function EntryRow({
  draft,
  ping,
  agentName,
  onEdit,
}: {
  draft: DraftEntry
  ping: EntryPing
  agentName: string
  onEdit: () => void
}) {
  const pingMeta = PING_META[ping.state]
  const detail = 'detail' in ping && ping.detail ? ping.detail : null
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
      <span
        className={cn('w-2 h-2 rounded-full shrink-0', pingMeta.dot)}
        aria-hidden="true"
        title={`Status: ${pingMeta.label}`}
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white truncate">
          {draft.name.trim() || 'IA local'}
          <span className="text-white/40 font-normal"> · {agentName}</span>
        </p>
        <p className="text-xs text-white/50 truncate">{draft.url || 'URL não configurada'}</p>
        {detail && <p className="text-xs text-white/40 truncate">{detail}</p>}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onEdit}
        className="text-white/60 hover:text-white hover:bg-white/10 h-8 w-8 shrink-0"
        aria-label={`Editar ${draft.name.trim() || 'esta IA local'}`}
      >
        <Pencil className="w-4 h-4" />
      </Button>
    </li>
  )
}

/**
 * Painel de conexão: engrenagem que abre o diálogo com o REGISTRO das IAs
 * locais do usuário — várias entradas, cada uma com nome, URL base e (opcional)
 * o especialista que ela atende. Cada entrada tem teste de conexão próprio;
 * "Salvar" persiste a lista inteira no localStorage. Não há banco.
 */
export function ConnectionSettingsDialog({
  status,
  onStatusChange,
  onRegistryChange,
  trigger,
  open,
  onOpenChange,
}: {
  status: ConnectionStatus
  onStatusChange: (status: ConnectionStatus) => void
  onRegistryChange?: (registry: LocalAiEntry[]) => void
  trigger?: React.ReactNode
  /** Controle externo do diálogo (usado pelo hub via indicador de status). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isOpen = open ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [drafts, setDrafts] = useState<DraftEntry[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pings, setPings] = useState<Record<string, EntryPing>>({})
  const [central, setCentral] = useState<CentralAiConfig | null>(null)
  const [centralDraft, setCentralDraft] = useState({ name: '', url: '' })
  const [centralEditing, setCentralEditing] = useState(false)
  const [centralPing, setCentralPing] = useState<EntryPing>({ state: 'idle' })
  const [centralRemoving, setCentralRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Ao abrir, o rascunho parte do que está salvo (registro + IA central).
  useEffect(() => {
    if (isOpen) {
      const entries = loadRegistry()
      const savedCentral = loadCentralAi()
      setDrafts(toDrafts(entries))
      setCentral(savedCentral)
      setCentralDraft({ name: savedCentral?.name ?? '', url: savedCentral?.baseUrl ?? '' })
      setCentralEditing(!savedCentral)
      setCentralRemoving(false)
      setCentralPing({ state: 'idle' })
      setEditingId(null)
      setPings({})
      setError(null)
      onRegistryChange?.(entries)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  function updateDraft(id: string, patch: Partial<DraftEntry>) {
    setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)))
  }

  function handleAdd() {
    const entry = newLocalAiEntry()
    setDrafts((ds) => [...ds, { id: entry.id, name: entry.name, url: '', agentId: 'none' }])
    setEditingId(entry.id)
  }

  function handleRemove(id: string) {
    setDrafts((ds) => ds.filter((d) => d.id !== id))
    setEditingId((cur) => (cur === id ? null : cur))
    setPings((p) => {
      const { [id]: _removed, ...rest } = p
      return rest
    })
  }

  async function handleTestCentral() {
    setError(null)
    const normalized = normalizeBaseUrl(centralDraft.url)
    if (!normalized) {
      setCentralPing({ state: 'offline', detail: 'URL inválida' })
      return
    }
    setCentralPing({ state: 'checking' })
    const result = await pingCentralAi(normalized)
    setCentralPing({ state: result.status, detail: result.detail })
  }

  function handleSaveCentral(): boolean {
    // Removida ou campos vazios: apaga do localStorage — o fluxo volta
    // 100% à heurística simulada, como se nunca tivesse sido cadastrada.
    if (centralRemoving || (!centralDraft.url.trim() && !centralDraft.name.trim())) {
      saveCentralAi(null)
      setCentral(null)
      return true
    }
    const baseUrl = normalizeBaseUrl(centralDraft.url)
    if (!baseUrl) {
      setError('URL inválida na IA central — use algo como http://localhost:9000')
      return false
    }
    const config: CentralAiConfig = {
      name: centralDraft.name.trim() || DEFAULT_CENTRAL_NAME,
      baseUrl,
    }
    saveCentralAi(config)
    setCentral(config)
    return true
  }

  async function handleTest(draft: DraftEntry) {
    setError(null)
    const normalized = normalizeBaseUrl(draft.url)
    if (!normalized) {
      setPings((p) => ({ ...p, [draft.id]: { state: 'offline', detail: 'URL inválida' } }))
      return
    }
    setPings((p) => ({ ...p, [draft.id]: { state: 'checking' } }))
    const result = await pingLocalAi(normalized)
    setPings((p) => ({ ...p, [draft.id]: { state: result.status, detail: result.detail } }))
    onStatusChange(result.status)
  }

  function handleSave() {
    // Normaliza tudo; alguma entrada inválida bloqueia o salvamento.
    const entries: LocalAiEntry[] = []
    for (const draft of drafts) {
      const entry = draftToEntry(draft)
      if (!entry) {
        setError(
          `URL inválida em "${draft.name.trim() || 'entrada sem nome'}" — use algo como http://localhost:8000`,
        )
        return
      }
      entries.push(entry)
    }
    saveRegistry(entries)
    setError(null)
    onRegistryChange?.(entries)
    if (handleSaveCentral()) setOpen(false)
  }

  const meta = STATUS_META[status]

  /** Especialistas já vinculados por outra entrada (para avisar conflito). */
  function isConflicting(draft: DraftEntry): boolean {
    if (draft.agentId === 'none') return false
    return drafts.some((d) => d.id !== draft.id && d.agentId === draft.agentId)
  }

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
      <DialogContent className="bg-black/90 backdrop-blur-xl border-white/10 rounded-2xl text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white">Conexão com suas IAs locais</DialogTitle>
          <DialogDescription className="text-white/60">
            Cadastre um endereço para cada IA auxiliar rodando no seu computador. O app chama direto
            cada endereço no formato OpenAI-compatible (veja CONTRACT.md). Se ninguém responder, o
            hub cai na simulação — nada quebra.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* ── IA CENTRAL (orquestradora — refina o pedido) ────────── */}
          <section
            aria-labelledby="central-ai-heading"
            className="rounded-xl border border-indigo-400/20 bg-indigo-500/5 p-3 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-indigo-300" aria-hidden="true" />
              <h3
                id="central-ai-heading"
                className="text-xs font-semibold uppercase tracking-wide text-indigo-300"
              >
                IA central
              </h3>
              <span className="text-[10px] text-white/40">
                refina os pedidos antes de despachar
              </span>
            </div>

            {centralEditing ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="central-ai-name" className="text-white/70 text-xs">
                      Nome
                    </Label>
                    <Input
                      id="central-ai-name"
                      value={centralDraft.name}
                      onChange={(e) => setCentralDraft((d) => ({ ...d, name: e.target.value }))}
                      placeholder={DEFAULT_CENTRAL_NAME}
                      autoComplete="off"
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="central-ai-url" className="text-white/70 text-xs">
                      URL base
                    </Label>
                    <Input
                      id="central-ai-url"
                      value={centralDraft.url}
                      onChange={(e) => setCentralDraft((d) => ({ ...d, url: e.target.value }))}
                      placeholder="http://localhost:9000"
                      inputMode="url"
                      autoComplete="off"
                      spellCheck={false}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 h-9"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleTestCentral()}
                      disabled={centralPing.state === 'checking' || !centralDraft.url.trim()}
                      className="bg-white/10 hover:bg-white/15 border border-white/10 text-white h-8"
                    >
                      Testar conexão
                    </Button>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs font-medium',
                        PING_META[centralPing.state].text,
                      )}
                    >
                      <span
                        className={cn(
                          'w-2 h-2 rounded-full shrink-0',
                          PING_META[centralPing.state].dot,
                        )}
                        aria-hidden="true"
                      />
                      {PING_META[centralPing.state].label}
                    </span>
                    {'detail' in centralPing && centralPing.detail && (
                      <span className="text-xs text-white/50">{centralPing.detail}</span>
                    )}
                  </div>
                  {central && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setCentralRemoving(true)
                        setCentralEditing(false)
                        setCentralPing({ state: 'idle' })
                      }}
                      className="text-white/50 hover:text-red-300 hover:bg-red-500/10 h-8"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remover IA central
                    </Button>
                  )}
                </div>

                {/* Botões de salvar/cancelar ficam no rodapé do diálogo (handleSaveCentral). */}
              </div>
            ) : centralRemoving ? (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs text-amber-300">
                  A IA central será removida ao salvar — o refino volta à heurística simulada.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCentralRemoving(false)
                    setCentralEditing(true)
                  }}
                  className="text-white/60 hover:text-white hover:bg-white/10 h-8"
                >
                  Cancelar remoção
                </Button>
              </div>
            ) : central ? (
              <div className="flex items-center gap-3">
                <span
                  className={cn('w-2 h-2 rounded-full shrink-0', PING_META[centralPing.state].dot)}
                  aria-hidden="true"
                  title={`Status: ${PING_META[centralPing.state].label}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{central.name}</p>
                  <p className="text-xs text-white/50 truncate">{central.baseUrl}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setCentralEditing(true)
                    setCentralPing({ state: 'idle' })
                  }}
                  className="text-white/60 hover:text-white hover:bg-white/10 h-8 w-8 shrink-0"
                  aria-label={`Editar ${central.name}`}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCentralEditing(true)}
                className="bg-white/10 hover:bg-white/15 border border-white/10 text-white"
              >
                <Plus className="w-4 h-4" />
                Cadastrar IA central
              </Button>
            )}
          </section>

          {/* ── IAs AUXILIARES (registro de especialistas) ──────────── */}
          {drafts.length === 0 && (
            <p className="text-sm text-white/50 rounded-xl border border-dashed border-white/15 p-4 text-center">
              Nenhuma IA local cadastrada. Adicione um endereço para chamar suas IAs reais — sem
              cadastro, o hub usa apenas a simulação.
            </p>
          )}

          <ul className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
            {drafts.map((draft) =>
              editingId === draft.id ? (
                <EntryEditor
                  key={draft.id}
                  draft={draft}
                  ping={pings[draft.id] ?? { state: 'idle' }}
                  conflict={isConflicting(draft)}
                  onPatch={(patch) => updateDraft(draft.id, patch)}
                  onTest={() => void handleTest(draft)}
                  onRemove={() => handleRemove(draft.id)}
                />
              ) : (
                <EntryRow
                  key={draft.id}
                  draft={draft}
                  ping={pings[draft.id] ?? { state: 'idle' }}
                  agentName={
                    draft.agentId === 'none'
                      ? 'sem especialista vinculado'
                      : (AGENTS.find((a) => a.id === draft.agentId)?.name ?? 'sem especialista')
                  }
                  onEdit={() => setEditingId(draft.id)}
                />
              ),
            )}
          </ul>

          {editingId === null || !drafts.some((d) => d.id === editingId) ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAdd}
              className="bg-white/10 hover:bg-white/15 border border-white/10 text-white"
            >
              <Plus className="w-4 h-4" />
              Adicionar IA local
            </Button>
          ) : null}

          {error && (
            <p className="text-xs text-red-300" role="alert">
              {error}
            </p>
          )}

          <p className="text-xs text-white/40">
            Só nomes e URLs ficam salvos neste navegador (localStorage) — sem chaves de API, sem
            banco de dados. O histórico de conversas continua volátil.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDrafts(toDrafts(loadRegistry()))
              setEditingId(null)
              setError(null)
            }}
            className="text-white/60 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
            Descartar mudanças
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            className="bg-indigo-500 hover:bg-indigo-600 text-white"
          >
            <Check className="w-4 h-4" />
            Salvar registro
          </Button>
        </DialogFooter>

        {/* status permanece acessível para o rodapé/indicador externo */}
        <span className="sr-only" aria-live="polite">
          {meta.label}
        </span>
      </DialogContent>
    </Dialog>
  )
}
