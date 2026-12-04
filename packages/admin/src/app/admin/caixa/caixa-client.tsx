'use client'

import type { TeamMemberView, TeamQueueKey } from '@sistemazero/core/team-operations'
import { TEAM_DEADLINE_LABELS } from '@sistemazero/core/team-operations'
import { Badge } from '@sistemazero/ui/badge'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { ExternalLink, Lock } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { refreshCaixaCount } from '@/components/admin/caixa-count-store'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { setPlatform } from '@/components/admin/platform-store'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  type CaixaAudienceFilter,
  type CaixaDeadlineFilter,
  type CaixaFilters,
  type CaixaItem,
  type CaixaOwnerFilter,
  type CaixaResponse,
  filterCaixa,
  ownerLabel,
} from '@/lib/caixa'
import { cn } from '@/lib/cn'
import type { FamilyFact } from '@/lib/family-facts'
import { formatDate } from '@/lib/format'

interface CurrentUser {
  id: string
  role: string
  admin: boolean
}

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: CaixaResponse }

const DEADLINE_TONE: Record<CaixaItem['deadlineState'], 'destructive' | 'warning' | 'muted'> = {
  vencido: 'destructive',
  hoje: 'warning',
  amanha: 'warning',
  semana: 'muted',
  depois: 'muted',
}

const OWNER_OPTIONS: { value: CaixaOwnerFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'meus', label: 'Comigo' },
  { value: 'sem_dono', label: 'Sem dono' },
]
const AUDIENCE_OPTIONS: { value: CaixaAudienceFilter; label: string }[] = [
  { value: 'tudo', label: 'Família e Kids' },
  { value: 'adult', label: 'Família' },
  { value: 'kids', label: 'Kids' },
]
const DEADLINE_OPTIONS: { value: CaixaDeadlineFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'vencido', label: 'Vencidos' },
  { value: 'hoje', label: 'Vencem hoje' },
  { value: 'amanha', label: 'Vencem amanhã' },
  { value: 'semana', label: 'Até o fim da semana' },
]

function message(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

function hoursAgo(iso: string | null): string {
  if (!iso) return ''
  const hours = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 3_600_000))
  if (hours < 1) return 'há menos de 1 hora'
  if (hours < 48) return hours === 1 ? 'há 1 hora' : `há ${hours} horas`
  return `há ${Math.round(hours / 24)} dias`
}

/**
 * A Caixa (proposta de melhoria do admin, 03/12/2026): as filas que esperam a equipe numa lista
 * só, cada item com dono e prazo. A resposta continua no lugar de sempre (a fila de Projetos, os
 * Recados, o app do Atendimento, a Moderação): a Caixa mostra, ordena e passa adiante.
 */
export function CaixaClient({ currentUser }: { currentUser: CurrentUser }) {
  const [audience, setAudience] = useState<CaixaAudienceFilter>('tudo')
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const [members, setMembers] = useState<TeamMemberView[]>([])
  const [filters, setFilters] = useState<Omit<CaixaFilters, 'audience'>>({
    queue: 'tudo',
    owner: 'todos',
    deadline: 'todos',
  })
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const reload = useCallback(() => setTick((value) => value + 1), [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad((previous) => (previous.state === 'ready' ? previous : { state: 'loading' }))
    const query = audience === 'tudo' ? '' : `?publico=${audience}`
    apiGet<CaixaResponse>(`/api/admin/caixa${query}`, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [audience, tick])

  useEffect(() => {
    const controller = new AbortController()
    apiGet<{ members: TeamMemberView[] }>('/api/team/members', { signal: controller.signal })
      .then((data) => setMembers(data.members.filter((member) => member.active)))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const data = load.state === 'ready' ? load.data : null
  const visible = useMemo(
    () => (data ? filterCaixa(data.items, { ...filters, audience }, currentUser.id) : []),
    [data, filters, audience, currentUser.id],
  )
  const selected = visible.find((item) => item.key === selectedKey) ?? visible[0] ?? null
  const failedSources = data?.sources.filter((source) => source.state === 'error') ?? []

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Caixa"
        description="Tudo o que espera a equipe, numa lista só. Cada item tem dono e prazo; a resposta continua no lugar de sempre."
        community={false}
      />
      {load.state === 'loading' ? (
        <Spinner />
      ) : load.state === 'error' || !data ? (
        <LoadError what="a Caixa" onRetry={reload} />
      ) : (
        <>
          <QueueTabs
            data={data}
            active={filters.queue}
            onChange={(queue) => {
              setFilters((current) => ({ ...current, queue }))
              setSelectedKey(null)
            }}
          />
          {failedSources.length > 0 || data.teamConfigPartial ? (
            <div
              role="status"
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-warning-tint px-4 py-3 text-[15px] text-warning"
            >
              <p className="flex-1">
                {failedSources.length > 0
                  ? `Não carregou: ${failedSources.map((source) => source.label).join(', ')}. Os números dessas filas podem estar baixos.`
                  : null}{' '}
                {data.teamConfigPartial
                  ? 'A configuração das filas não carregou: dono e prazo seguem o padrão.'
                  : null}
              </p>
              <Button variant="outline" size="sm" onClick={reload}>
                Tentar de novo
              </Button>
            </div>
          ) : null}
          <div className="flex flex-wrap items-end gap-3">
            <FilterSelect
              id="caixa-dono"
              label="Dono"
              value={filters.owner}
              options={OWNER_OPTIONS}
              onChange={(owner) => setFilters((current) => ({ ...current, owner }))}
            />
            <FilterSelect
              id="caixa-publico"
              label="Público"
              value={audience}
              options={AUDIENCE_OPTIONS}
              onChange={setAudience}
            />
            <FilterSelect
              id="caixa-prazo"
              label="Prazo"
              value={filters.deadline}
              options={DEADLINE_OPTIONS}
              onChange={(deadline) => setFilters((current) => ({ ...current, deadline }))}
            />
          </div>
          {filters.queue === 'ajuda' &&
          audience !== 'adult' &&
          data.help &&
          data.help.awaitingTeam > 0 ? (
            <p className="text-[15px] text-muted-foreground">
              {data.help.awaitingTeam === 1
                ? '1 pedido de ajuda das crianças espera a equipe e já está na fila de Recados'
                : `${data.help.awaitingTeam} pedidos de ajuda das crianças esperam a equipe e já estão na fila de Recados`}
              {data.help.oldestAt ? `; o mais antigo chegou ${hoursAgo(data.help.oldestAt)}` : ''}.
            </p>
          ) : null}
          {visible.length === 0 ? (
            <EmptyState
              title="Nada esperando por aqui."
              description="Quando chegar um projeto, recado, pedido ou publicação para aprovar, ele aparece nesta lista."
              zappy="celebrating"
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
              <ul className="space-y-2" aria-label="Itens da Caixa">
                {visible.map((item) => (
                  <li key={item.key}>
                    <ItemRow
                      item={item}
                      selected={selected?.key === item.key}
                      onSelect={() => setSelectedKey(item.key)}
                    />
                  </li>
                ))}
              </ul>
              {selected ? (
                <ItemPanel
                  key={selected.key}
                  item={selected}
                  members={members}
                  admin={currentUser.admin}
                  onChanged={reload}
                />
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function QueueTabs({
  data,
  active,
  onChange,
}: {
  data: CaixaResponse
  active: TeamQueueKey | 'tudo'
  onChange: (queue: TeamQueueKey | 'tudo') => void
}) {
  const tabs: { key: TeamQueueKey | 'tudo'; label: string; count: number; partial: boolean }[] = [
    { key: 'tudo', label: 'Tudo', count: data.total, partial: data.totalPartial },
    ...data.queues.map((queue) => ({
      key: queue.key,
      label: queue.label,
      count: queue.count,
      partial: queue.partial,
    })),
  ]
  return (
    <div role="tablist" aria-label="Filas" className="flex flex-wrap gap-1 border-b border-border">
      {tabs.map((tab) => {
        const selected = tab.key === active
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.key)}
            className={cn(
              '-mb-px inline-flex items-center gap-1.5 border-b-[3px] px-3.5 py-2.5 text-[15px] font-bold transition-colors',
              selected
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.key === 'protegidos' ? <Lock className="size-4" aria-hidden /> : null}
            {tab.label}
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs">
              {tab.count}
              {tab.partial ? '+' : ''}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function FilterSelect<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Select
        id={id}
        value={value}
        className="w-auto"
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </Field>
  )
}

function ItemRow({
  item,
  selected,
  onSelect,
}: {
  item: CaixaItem
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex w-full flex-wrap items-start gap-3 rounded-2xl border bg-card p-4 text-left transition-colors',
        selected ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:bg-muted/40',
      )}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {item.originLabel}
          {item.audience ? ` · ${item.audience === 'kids' ? 'Kids' : 'Família'}` : ''}
        </p>
        <p className="break-words font-semibold">{item.title}</p>
        <p className="text-sm text-muted-foreground">
          {item.who ? `${item.who} · ` : ''}
          {ownerLabel(item.owner)}
        </p>
      </div>
      <Badge variant={DEADLINE_TONE[item.deadlineState]}>
        {TEAM_DEADLINE_LABELS[item.deadlineState]}
      </Badge>
    </button>
  )
}

type ItemFacts =
  | { state: 'idle' | 'loading' | 'error'; familyId: null; facts: FamilyFact[] }
  | { state: 'ready'; familyId: string | null; facts: FamilyFact[] }

/** Os fatos da família do item (só quando o item diz de quem é: conta ou e-mail). */
function useItemFacts(item: CaixaItem): ItemFacts {
  const [state, setState] = useState<ItemFacts>({ state: 'idle', familyId: null, facts: [] })
  useEffect(() => {
    const params = new URLSearchParams()
    if (item.accountId) params.set('conta', item.accountId)
    else if (item.email) params.set('email', item.email)
    else {
      setState({ state: 'idle', familyId: null, facts: [] })
      return
    }
    const controller = new AbortController()
    setState({ state: 'loading', familyId: null, facts: [] })
    apiGet<{ familyId: string | null; facts: FamilyFact[] }>(`/api/admin/caixa/fatos?${params}`, {
      signal: controller.signal,
    })
      .then((data) => setState({ state: 'ready', familyId: data.familyId, facts: data.facts }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ state: 'error', familyId: null, facts: [] })
      })
    return () => controller.abort()
  }, [item.accountId, item.email])
  return state
}

function ItemPanel({
  item,
  members,
  admin,
  onChanged,
}: {
  item: CaixaItem
  members: TeamMemberView[]
  admin: boolean
  onChanged: () => void
}) {
  const [assignee, setAssignee] = useState('')
  const [busy, setBusy] = useState(false)
  const canPass = item.queue !== 'protegidos' || admin
  const facts = useItemFacts(item)
  // A tela de cada fila segue o filtro de público: abrir um item da outra comunidade troca o
  // filtro antes, senão a tela abre na comunidade errada e não acha o item.
  const followAudience = () => {
    if (item.audience) setPlatform(item.audience)
  }
  const pass = async () => {
    const person = members.find((member) => member.userId === assignee)
    if (!person) return
    setBusy(true)
    try {
      await apiSend('/api/team/assignments', 'PUT', {
        itemKey: item.key,
        queue: item.queue,
        assignee: { userId: person.userId, name: person.name },
      })
      toast.success(`Passado para ${person.name}.`)
      setAssignee('')
      refreshCaixaCount()
      onChanged()
    } catch (err) {
      toast.error(message(err))
    } finally {
      setBusy(false)
    }
  }
  const giveBack = async () => {
    setBusy(true)
    try {
      await apiSend('/api/team/assignments/clear', 'POST', { itemKey: item.key })
      toast.success('O item voltou para o dono da fila.')
      refreshCaixaCount()
      onChanged()
    } catch (err) {
      toast.error(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="h-fit space-y-4 p-5 lg:sticky lg:top-6" aria-label="Item aberto">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {item.queueLabel} · {item.originLabel}
        </p>
        <h2 className="break-words font-display text-xl font-bold">{item.title}</h2>
        {item.who ? <p className="text-[15px]">{item.who}</p> : null}
      </div>
      {facts.state === 'ready' && facts.facts.length > 0 ? (
        <section
          className="space-y-1.5 rounded-xl bg-warning-tint p-3"
          aria-label="O que aconteceu"
        >
          <p className="text-sm font-bold text-warning">O que aconteceu</p>
          <ul className="space-y-1 text-sm">
            {facts.facts.map((fact) => (
              <li key={`${fact.at}-${fact.text}`}>{fact.text}</li>
            ))}
          </ul>
        </section>
      ) : facts.state === 'loading' ? (
        <p className="text-sm text-muted-foreground">Conferindo o que aconteceu com a família…</p>
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[15px]">
        <dt className="text-muted-foreground">Chegou</dt>
        <dd>{formatDate(item.openedAt)}</dd>
        <dt className="text-muted-foreground">Prazo</dt>
        <dd>
          {TEAM_DEADLINE_LABELS[item.deadlineState]} · {formatDate(item.deadline)}
          {item.sourceDeadline ? ' (prazo do Atendimento)' : ''}
        </dd>
        <dt className="text-muted-foreground">Quem cuida</dt>
        <dd>{ownerLabel(item.owner)}</dd>
      </dl>
      <div className="flex flex-wrap gap-2">
        {item.external ? (
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants()}
          >
            Responder no Atendimento <ExternalLink className="size-4" aria-hidden />
          </a>
        ) : (
          <Link href={item.href} className={buttonVariants()} onClick={followAudience}>
            Abrir para responder
          </Link>
        )}
        {facts.familyId || item.accountId ? (
          <Link
            href={
              facts.familyId
                ? `/admin/familias/${facts.familyId}`
                : `/admin/familias/conta/${encodeURIComponent(item.accountId ?? '')}`
            }
            className={buttonVariants({ variant: 'outline' })}
            onClick={followAudience}
          >
            Abrir a família
          </Link>
        ) : null}
      </div>
      {canPass ? (
        <div className="space-y-2 border-t border-border pt-4">
          <Field label="Passar para" htmlFor="caixa-passar">
            <Select
              id="caixa-passar"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            >
              <option value="">Escolha a pessoa</option>
              {members
                .filter((member) => member.userId !== item.owner.person?.userId)
                .map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.name}
                  </option>
                ))}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={pass} disabled={busy || !assignee}>
              Passar
            </Button>
            {item.owner.reason === 'passado' ? (
              <Button variant="ghost" onClick={giveBack} disabled={busy}>
                Devolver ao dono da fila
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Card>
  )
}
