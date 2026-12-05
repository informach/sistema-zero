'use client'

import {
  AI_PROVIDER_LABELS,
  AI_PROVIDERS,
  AI_USE_LABELS,
  AI_USES,
  type AiProvider,
  type AiProviderSpend,
  type AiSettings,
  type AiSettingsView,
  type AiSpendView,
  type AiUse,
} from '@sistemazero/ai-contracts'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Progress } from '@sistemazero/ui/progress'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Switch } from '@sistemazero/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { ArrowDown, ArrowUp, RefreshCw, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { useSessionRole } from '@/components/admin/session-role'
import {
  committedUsd,
  formatUsd,
  fullOrder,
  knownModels,
  limitFraction,
  missingPriceWarning,
  modelsToText,
  moveProvider,
  parseLimit,
  sameSettings,
  textToModels,
} from '@/lib/ai-providers'
import { type ApiError, apiGet, apiSend } from '@/lib/api'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])
const RESET_DAYS = Array.from({ length: 28 }, (_, i) => i + 1)

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function OrderEditor({
  order,
  onChange,
  disabled,
  label,
}: {
  order: AiProvider[]
  onChange: (next: AiProvider[]) => void
  disabled: boolean
  label: string
}) {
  return (
    <ol className="space-y-2" aria-label={label}>
      {order.map((provider, index) => (
        <li
          key={provider}
          className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2"
        >
          <span className="text-sm">
            <span className="mr-2 font-semibold tabular-nums">{index + 1}º</span>
            {AI_PROVIDER_LABELS[provider]}
          </span>
          <span className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Subir ${AI_PROVIDER_LABELS[provider]}`}
              disabled={disabled || index === 0}
              onClick={() => onChange(moveProvider(order, index, -1))}
            >
              <ArrowUp className="size-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Descer ${AI_PROVIDER_LABELS[provider]}`}
              disabled={disabled || index === order.length - 1}
              onClick={() => onChange(moveProvider(order, index, 1))}
            >
              <ArrowDown className="size-4" aria-hidden />
            </Button>
          </span>
        </li>
      ))}
    </ol>
  )
}

function ProviderCard({
  provider,
  settings,
  spend,
  hasKey,
  canEdit,
  onChange,
}: {
  provider: AiProvider
  settings: AiSettings['providers'][AiProvider]
  spend: AiProviderSpend | undefined
  hasKey: boolean
  canEdit: boolean
  onChange: (next: AiSettings['providers'][AiProvider]) => void
}) {
  const [limitText, setLimitText] = useState(
    settings.monthlyLimitUsd === null ? '' : String(settings.monthlyLimitUsd),
  )
  useEffect(() => {
    setLimitText(settings.monthlyLimitUsd === null ? '' : String(settings.monthlyLimitUsd))
  }, [settings.monthlyLimitUsd])
  const fraction = spend ? limitFraction(spend) : null
  const limitInvalid = parseLimit(limitText) === undefined
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">{AI_PROVIDER_LABELS[provider]}</CardTitle>
          <Badge variant={hasKey ? 'success' : 'muted'}>
            {hasKey ? 'Chave configurada' : 'Sem chave'}
          </Badge>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={settings.enabled}
            disabled={!canEdit}
            onCheckedChange={(enabled) => onChange({ ...settings, enabled })}
          />
          {settings.enabled ? 'Ligado' : 'Desligado'}
        </label>
      </CardHeader>
      <CardContent className="space-y-3">
        {spend?.pausedUntil ? (
          <p role="status" className="rounded-lg bg-[#fff3c4] p-2 text-[#7a4100] text-sm">
            {spend.pauseReason === 'quota' ? 'Sem crédito' : 'Chave recusada'}: fora da fila até{' '}
            {formatDateTime(spend.pausedUntil)}.
          </p>
        ) : null}
        <div className="space-y-1">
          <p className="text-sm">
            Gasto neste mês:{' '}
            <span className="font-semibold tabular-nums">
              {spend ? formatUsd(committedUsd(spend)) : '—'}
            </span>
            {settings.monthlyLimitUsd !== null ? (
              <span className="text-muted-foreground">
                {' '}
                de {formatUsd(settings.monthlyLimitUsd)}
              </span>
            ) : (
              <span className="text-muted-foreground"> (sem teto)</span>
            )}
          </p>
          {fraction !== null ? (
            <Progress value={fraction} aria-label={`Teto usado: ${AI_PROVIDER_LABELS[provider]}`} />
          ) : null}
          {spend ? (
            <p className="text-muted-foreground text-xs">
              {spend.calls} chamadas desde {formatDateTime(spend.periodStart)}. Inclui o que ainda
              está sendo confirmado.
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-sm">
            <span>Teto do mês (US$)</span>
            <Input
              inputMode="decimal"
              value={limitText}
              placeholder="Sem teto"
              disabled={!canEdit}
              aria-invalid={limitInvalid}
              onChange={(e) => {
                setLimitText(e.target.value)
                const parsed = parseLimit(e.target.value)
                if (parsed !== undefined) onChange({ ...settings, monthlyLimitUsd: parsed })
              }}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Renova no dia</span>
            <Select
              value={settings.creditResetDay}
              disabled={!canEdit}
              onChange={(e) => onChange({ ...settings, creditResetDay: Number(e.target.value) })}
            >
              {RESET_DAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </Select>
          </label>
        </div>
        {limitInvalid ? (
          <p role="alert" className="text-destructive text-xs">
            Use um valor entre 0 e 100000, ou deixe vazio.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

function UseRow({
  use,
  view,
  draft,
  canEdit,
  onChange,
}: {
  use: AiUse
  view: AiSettingsView
  draft: AiSettings
  canEdit: boolean
  onChange: (next: AiSettings['uses'][AiUse]) => void
}) {
  const current = draft.uses[use]
  const custom = current.order !== null || AI_PROVIDERS.some((p) => current.models[p] !== null)
  const order = fullOrder(current.order ?? draft.defaultOrder)
  const chain = view.chains[use] ?? []
  return (
    <div className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium">{AI_USE_LABELS[use]}</p>
          <p className="text-muted-foreground text-xs">
            Fila em uso: {chain.length ? chain.join(' → ') : 'nenhum fornecedor disponível'}
          </p>
        </div>
        <Select
          aria-label={`Como ${AI_USE_LABELS[use]} escolhe o fornecedor`}
          className="w-52"
          value={custom ? 'custom' : 'default'}
          disabled={!canEdit}
          onChange={(e) =>
            onChange(
              e.target.value === 'custom'
                ? { ...current, order: [...order] }
                : { order: null, models: { openai: null, anthropic: null, openrouter: null } },
            )
          }
        >
          <option value="default">Seguir o padrão</option>
          <option value="custom">Personalizar</option>
        </Select>
      </div>
      {custom ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm">Ordem deste uso</p>
            <OrderEditor
              label={`Ordem de ${AI_USE_LABELS[use]}`}
              order={order}
              disabled={!canEdit}
              onChange={(next) => onChange({ ...current, order: next })}
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm">Modelo de cada fornecedor</p>
            {AI_PROVIDERS.map((provider) => {
              const defaults = view.envModels[use]?.[provider] ?? []
              const listId = `modelos-${use}-${provider}`
              const text = modelsToText(current.models[provider])
              const first = (current.models[provider] ?? [])[0] ?? ''
              const warning = missingPriceWarning(view.prices, use, provider, first)
              return (
                <label key={provider} className="block space-y-1 text-sm">
                  <span>{AI_PROVIDER_LABELS[provider]}</span>
                  <Input
                    list={listId}
                    value={text}
                    disabled={!canEdit}
                    placeholder={
                      defaults.length ? `Padrão: ${defaults.join(', ')}` : 'Sem padrão (não usa)'
                    }
                    onChange={(e) =>
                      onChange({
                        ...current,
                        models: { ...current.models, [provider]: textToModels(e.target.value) },
                      })
                    }
                  />
                  <datalist id={listId}>
                    {knownModels(view.prices, provider).map((model) => (
                      <option key={model} value={model} />
                    ))}
                  </datalist>
                  {warning ? <span className="block text-[#7a4100] text-xs">{warning}</span> : null}
                </label>
              )
            })}
            <p className="text-muted-foreground text-xs">
              Vazio = o padrão. Um traço (-) = não usar esse fornecedor aqui. Dois modelos separados
              por vírgula = o segundo é a reserva no mesmo fornecedor.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function PricesCard({
  view,
  draft,
  canEdit,
  onChange,
}: {
  view: AiSettingsView
  draft: AiSettings
  canEdit: boolean
  onChange: (prices: AiSettings['prices']) => void
}) {
  const [provider, setProvider] = useState<AiProvider>('openai')
  const [model, setModel] = useState('')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [perMinute, setPerMinute] = useState('')
  const rows = Object.entries({ ...view.prices, ...draft.prices }).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  const add = () => {
    const inputUsd = Number(input.replace(',', '.') || '0')
    const outputUsd = Number(output.replace(',', '.') || '0')
    const minuteUsd = perMinute.trim() ? Number(perMinute.replace(',', '.')) : undefined
    if (
      !model.trim() ||
      !Number.isFinite(inputUsd) ||
      !Number.isFinite(outputUsd) ||
      (minuteUsd !== undefined && !Number.isFinite(minuteUsd)) ||
      (!input.trim() && !output.trim() && minuteUsd === undefined)
    ) {
      toast.error('Preencha o modelo e os preços (tokens, ou por minuto para áudio).')
      return
    }
    onChange({
      ...draft.prices,
      [`${provider}:${model.trim()}`]: {
        input: inputUsd,
        output: outputUsd,
        ...(minuteUsd !== undefined ? { perMinute: minuteUsd } : {}),
      },
    })
    setModel('')
    setInput('')
    setOutput('')
    setPerMinute('')
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Preços dos modelos</CardTitle>
        <p className="text-muted-foreground text-sm">
          Em US$ por milhão de tokens (a voz, em US$ por minuto). A OpenAI e a Claude não informam o
          custo da chamada: o gasto, o teto e os créditos das famílias saem desta tabela. Preço
          muda; corrija aqui quando o fornecedor mudar.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fornecedor e modelo</TableHead>
              <TableHead className="text-right">Entrada</TableHead>
              <TableHead className="text-right">Saída</TableHead>
              <TableHead className="text-right">Por minuto</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(([key, price]) => {
              const custom = key in draft.prices
              return (
                <TableRow key={key}>
                  <TableCell>
                    {key}
                    {custom ? (
                      <Badge variant="muted" className="ml-2">
                        ajustado
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{price.input}</TableCell>
                  <TableCell className="text-right tabular-nums">{price.output}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {price.perMinute ?? '—'}
                  </TableCell>
                  <TableCell>
                    {custom && canEdit ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remover o ajuste de ${key}`}
                        onClick={() => {
                          const next = { ...draft.prices }
                          delete next[key]
                          onChange(next)
                        }}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {canEdit ? (
          <div className="grid gap-2 sm:grid-cols-[10rem_1fr_6rem_6rem_7rem_auto] sm:items-end">
            <label className="space-y-1 text-sm">
              <span>Fornecedor</span>
              <Select value={provider} onChange={(e) => setProvider(e.target.value as AiProvider)}>
                {AI_PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {AI_PROVIDER_LABELS[p]}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1 text-sm">
              <span>Modelo</span>
              <Input value={model} onChange={(e) => setModel(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Entrada</span>
              <Input inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Saída</span>
              <Input
                inputMode="decimal"
                value={output}
                onChange={(e) => setOutput(e.target.value)}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span>Por minuto</span>
              <Input
                inputMode="decimal"
                value={perMinute}
                placeholder="Áudio"
                onChange={(e) => setPerMinute(e.target.value)}
              />
            </label>
            <Button type="button" variant="outline" onClick={add}>
              Adicionar preço
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function AiProvidersClient() {
  const role = useSessionRole()
  const canEdit = role !== null && ADMIN_ROLES.has(role)
  const [view, setView] = useState<AiSettingsView | null>(null)
  const [draft, setDraft] = useState<AiSettings | null>(null)
  const [spend, setSpend] = useState<AiSpendView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [settingsResult, spendResult] = await Promise.allSettled([
      apiGet<AiSettingsView>('/api/ai/settings'),
      apiGet<AiSpendView>('/api/ai/spend'),
    ])
    if (settingsResult.status === 'fulfilled') {
      setView(settingsResult.value)
      setDraft(structuredClone(settingsResult.value.settings))
    } else
      setError(
        (settingsResult.reason as ApiError | undefined)?.message ??
          'A configuração da IA não carregou. O serviço de IA está no ar?',
      )
    if (spendResult.status === 'fulfilled') setSpend(spendResult.value)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const dirty = useMemo(
    () => (view && draft ? !sameSettings(view.settings, draft) : false),
    [view, draft],
  )

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      const saved = await apiSend<AiSettingsView>('/api/ai/settings', 'PUT', { settings: draft })
      setView(saved)
      setDraft(structuredClone(saved.settings))
      toast.success('Configuração salva. Vale em até 30 segundos.')
      apiGet<AiSpendView>('/api/ai/spend')
        .then(setSpend)
        .catch(() => undefined)
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não foi possível salvar. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  const spendBy = new Map((spend?.providers ?? []).map((p) => [p.provider, p]))

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Fornecedores de IA"
        description="Quem responde em cada uso de IA da plataforma, em que ordem, com que modelo e até quanto gastar por mês. As chaves ficam no serviço de IA, nunca aqui."
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={load} disabled={loading}>
              {loading ? <Spinner /> : <RefreshCw className="size-4" aria-hidden />} Atualizar
            </Button>
            {canEdit ? (
              <Button onClick={save} disabled={!dirty || saving || !draft}>
                {saving ? <Spinner /> : <Save className="size-4" aria-hidden />} Salvar
              </Button>
            ) : null}
          </div>
        }
      />

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-destructive text-sm"
        >
          {error}
        </p>
      ) : null}
      {!canEdit && view ? (
        <p className="text-muted-foreground text-sm">
          Só a administração muda esta configuração. Você vê o que está valendo.
        </p>
      ) : null}
      {view?.updatedAt ? (
        <p className="text-muted-foreground text-xs">
          Última mudança em {formatDateTime(view.updatedAt)}.
        </p>
      ) : null}

      {view && draft ? (
        <>
          <section aria-label="Fornecedores" className="grid gap-4 lg:grid-cols-3">
            {AI_PROVIDERS.map((provider) => (
              <ProviderCard
                key={provider}
                provider={provider}
                settings={draft.providers[provider]}
                spend={spendBy.get(provider)}
                hasKey={view.keys[provider]}
                canEdit={canEdit}
                onChange={(next) =>
                  setDraft({ ...draft, providers: { ...draft.providers, [provider]: next } })
                }
              />
            ))}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Ordem padrão</CardTitle>
              <p className="text-muted-foreground text-sm">
                Cada uso tenta o 1º fornecedor; se ele falhar, estiver sem crédito, desligado ou
                acima do teto, passa para o próximo. O mesmo modelo é usado em cada caminho quando
                possível.
              </p>
            </CardHeader>
            <CardContent className="max-w-md">
              <OrderEditor
                label="Ordem padrão dos fornecedores"
                order={fullOrder(draft.defaultOrder)}
                disabled={!canEdit}
                onChange={(next) => setDraft({ ...draft, defaultOrder: next })}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Por uso</CardTitle>
              <p className="text-muted-foreground text-sm">
                Cada uso segue a ordem padrão, ou tem a sua ordem e os seus modelos.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {AI_USES.map((use) => (
                <UseRow
                  key={use}
                  use={use}
                  view={view}
                  draft={draft}
                  canEdit={canEdit}
                  onChange={(next) => setDraft({ ...draft, uses: { ...draft.uses, [use]: next } })}
                />
              ))}
            </CardContent>
          </Card>

          <PricesCard
            view={view}
            draft={draft}
            canEdit={canEdit}
            onChange={(prices) => setDraft({ ...draft, prices })}
          />
        </>
      ) : null}

      {spend?.byUse.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Gasto por uso neste mês</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Uso</TableHead>
                  <TableHead>Fornecedor e modelo</TableHead>
                  <TableHead className="text-right">Chamadas</TableHead>
                  <TableHead className="text-right">Falhas</TableHead>
                  <TableHead className="text-right">Gasto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {spend.byUse.map((row) => (
                  <TableRow key={`${row.use}:${row.provider}:${row.model}`}>
                    <TableCell>{AI_USE_LABELS[row.use]}</TableCell>
                    <TableCell>
                      {AI_PROVIDER_LABELS[row.provider]} · {row.model}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{row.calls}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.failures}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatUsd(row.spentUsd)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
