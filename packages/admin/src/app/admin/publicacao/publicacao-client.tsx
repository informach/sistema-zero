'use client'

import {
  CONTENT_ROLE_LABELS,
  type ContentRole,
  type ContentRolesView,
  DEVICE_QUALIFICATION_CHECKS,
  EDITORIAL_KIND_LABELS,
  EDITORIAL_KINDS,
  EDITORIAL_STAGE_HINTS,
  EDITORIAL_STAGE_LABELS,
  EDITORIAL_STAGES,
  EDITORIAL_TARGETS_BY_KIND,
  type EditorialItemView,
  type EditorialKind,
  type EditorialStage,
  type EditorialTarget,
  type EditorialTargetKind,
  editorialTargetHref,
  QUALIFICATION_CHECKS,
  type TeachingPeople,
} from '@sistemazero/core/editorial'
import { Badge } from '@sistemazero/ui/badge'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  dueLabel,
  dueState,
  type EditorialFilters,
  editorialBoard,
  FINAL_REVIEW,
  finalReviewBlock,
  missingSentence,
  publishState,
  qualificationLabel,
} from '@/lib/editorial'
import { PLATFORM_LABELS } from '@/lib/platform'
import { todaySaoPaulo } from '@/lib/team-format'
import type { CourseTreeView, CourseView } from '@/lib/types'
import { canWriteRole } from '@/lib/types'

interface CurrentUser {
  id: string
  role: string
}

type Person = { userId: string; name: string }
type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

function message(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

function audienceLabel(audience: 'kids' | 'adult' | null): string | null {
  return audience ? PLATFORM_LABELS[audience] : null
}

const TARGET_LABELS: Record<EditorialTargetKind, string> = {
  course: 'Curso',
  lesson: 'Aula',
  library: 'Biblioteca',
  activity: 'Atividade',
}

/**
 * Conteúdo › Publicação (proposta de melhoria do admin, Lote 8). O quadro da esteira em cinco
 * colunas: pauta, autoria e revisão, produção, qualificação e publicado. Cada item abre com a
 * lista de qualificação do tipo; publicar só libera com a lista completa, e o item que aponta
 * para um curso, aula, biblioteca ou atividade publica pelo editor do conteúdo.
 */
export function PublicacaoClient({ currentUser }: { currentUser: CurrentUser }) {
  const [load, setLoad] = useState<Load<{ items: EditorialItemView[]; capped: boolean }>>({
    state: 'loading',
  })
  const [tick, setTick] = useState(0)
  const [filters, setFilters] = useState<EditorialFilters>({ kind: 'todos', audience: 'todos' })
  const [openId, setOpenId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  // O professor (Lote 16) trabalha os itens dos cursos dele; criar item e escolher pessoas é
  // da equipe.
  const teaching = currentUser.role === 'professor'
  const [team, setTeam] = useState<Load<Person[]>>(
    teaching ? { state: 'ready', data: [] } : { state: 'loading' },
  )
  const [teamTick, setTeamTick] = useState(0)
  const today = todaySaoPaulo()

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<{ items: EditorialItemView[]; capped: boolean }>('/api/editorial/items', {
      signal: controller.signal,
    })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [tick])

  // Sem a lista da equipe não dá para escolher quem faz e quem revisa: a falha aparece na tela.
  // biome-ignore lint/correctness/useExhaustiveDependencies: teamTick recarrega
  useEffect(() => {
    if (teaching) return
    const controller = new AbortController()
    setTeam({ state: 'loading' })
    // A equipe e os professores (só nome e papel, Lote 16).
    apiGet<TeachingPeople>('/api/editorial/people', { signal: controller.signal })
      .then((data) =>
        setTeam({
          state: 'ready',
          data: data.people.map((person) => ({ userId: person.userId, name: person.name })),
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setTeam({ state: 'error' })
      })
    return () => controller.abort()
  }, [teamTick])
  const people = team.state === 'ready' ? team.data : []

  const reload = useCallback(() => setTick((value) => value + 1), [])
  const replace = useCallback((item: EditorialItemView) => {
    setLoad((current) =>
      current.state === 'ready'
        ? {
            state: 'ready',
            data: {
              ...current.data,
              items: [item, ...current.data.items.filter((other) => other.id !== item.id)],
            },
          }
        : current,
    )
  }, [])

  const items = load.state === 'ready' ? load.data.items : []
  const board = useMemo(() => editorialBoard(items, filters), [items, filters])
  const open = openId ? (items.find((item) => item.id === openId) ?? null) : null

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Publicação"
        description="Do pedido à publicação: cada curso, aula, biblioteca, explicação ou correção passa pela pauta, autoria e revisão, produção e qualificação."
        action={teaching ? undefined : <Button onClick={() => setCreating(true)}>Novo item</Button>}
      />
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Tipo" htmlFor="publicacao-tipo">
          <Select
            id="publicacao-tipo"
            value={filters.kind}
            onChange={(e) =>
              setFilters({ ...filters, kind: e.target.value as EditorialFilters['kind'] })
            }
          >
            <option value="todos">Todos</option>
            {EDITORIAL_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {EDITORIAL_KIND_LABELS[kind]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Público" htmlFor="publicacao-publico">
          <Select
            id="publicacao-publico"
            value={filters.audience}
            onChange={(e) =>
              setFilters({ ...filters, audience: e.target.value as EditorialFilters['audience'] })
            }
          >
            <option value="todos">Tudo</option>
            <option value="adult">{PLATFORM_LABELS.adult}</option>
            <option value="kids">{PLATFORM_LABELS.kids}</option>
          </Select>
        </Field>
      </div>
      {team.state === 'error' ? (
        <LoadError
          what="a lista da equipe (sem ela, não dá para escolher quem faz e quem revisa)"
          onRetry={() => setTeamTick((value) => value + 1)}
        />
      ) : null}
      {load.state === 'loading' ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Carregando a esteira…
        </div>
      ) : load.state === 'error' ? (
        <LoadError what="os itens da Publicação" onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="A esteira está vazia"
          description="Comece pela pauta: registre a necessidade, o objetivo, o público e de onde veio o pedido."
          action={
            teaching ? undefined : <Button onClick={() => setCreating(true)}>Novo item</Button>
          }
        />
      ) : (
        <>
          {load.data.capped ? (
            <p role="note" className="text-sm text-muted-foreground">
              A esteira tem mais itens do que o quadro mostra. Os mais antigos ficaram de fora.
            </p>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-5">
            {EDITORIAL_STAGES.map((stage) => (
              <BoardColumn
                key={stage}
                stage={stage}
                items={board[stage]}
                today={today}
                onOpen={setOpenId}
              />
            ))}
          </div>
        </>
      )}
      {creating ? (
        <CreateDialog
          team={people}
          onClose={() => setCreating(false)}
          onCreated={(item) => {
            setCreating(false)
            replace(item)
            setOpenId(item.id)
          }}
        />
      ) : null}
      {open ? (
        <ItemDialog
          item={open}
          team={people}
          currentUser={currentUser}
          today={today}
          onClose={() => setOpenId(null)}
          onChanged={replace}
          onConflict={reload}
        />
      ) : null}
    </div>
  )
}

function BoardColumn({
  stage,
  items,
  today,
  onOpen,
}: {
  stage: EditorialStage
  items: EditorialItemView[]
  today: string
  onOpen: (id: string) => void
}) {
  const headingId = `coluna-${stage}`
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <header>
        <h2 id={headingId} className="text-sm font-semibold">
          {EDITORIAL_STAGE_LABELS[stage]}{' '}
          <span className="text-muted-foreground">({items.length})</span>
        </h2>
        <p className="text-xs text-muted-foreground">{EDITORIAL_STAGE_HINTS[stage]}</p>
      </header>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nada nesta etapa.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const due = dueLabel(item.dueOn, today)
            const state = dueState(item.dueOn, today)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="w-full rounded-lg border border-border bg-card p-3 text-left text-sm hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="block font-medium">{item.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {[EDITORIAL_KIND_LABELS[item.kind], audienceLabel(item.audience)]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {item.stage === 'publicado' ? (
                      <Badge variant="success">Publicado</Badge>
                    ) : (
                      <Badge variant="muted">{qualificationLabel(item)}</Badge>
                    )}
                    {due && item.stage !== 'publicado' ? (
                      <Badge
                        variant={
                          state === 'atrasado'
                            ? 'destructive'
                            : state === 'vence_hoje'
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {due}
                      </Badge>
                    ) : null}
                  </span>
                  {item.author ? (
                    <span className="mt-2 block text-xs text-muted-foreground">
                      Quem faz: {item.author.name}
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function PersonSelect({
  id,
  label,
  value,
  team,
  exclude,
  onChange,
  disabled,
}: {
  id: string
  label: string
  value: Person | null
  team: Person[]
  exclude?: string | null
  onChange: (person: Person | null) => void
  disabled?: boolean
}) {
  // Quem já está no item continua na lista, mesmo fora do cadastro ativo da equipe.
  const options = [
    ...team,
    ...(value && !team.some((person) => person.userId === value.userId) ? [value] : []),
  ].filter((person) => person.userId !== exclude)
  return (
    <Field label={label} htmlFor={id}>
      <Select
        id={id}
        value={value?.userId ?? ''}
        disabled={disabled}
        onChange={(e) => onChange(options.find((p) => p.userId === e.target.value) ?? null)}
      >
        <option value="">Ninguém ainda</option>
        {options.map((person) => (
          <option key={person.userId} value={person.userId}>
            {person.name}
          </option>
        ))}
      </Select>
    </Field>
  )
}

function CreateDialog({
  team,
  onClose,
  onCreated,
}: {
  team: Person[]
  onClose: () => void
  onCreated: (item: EditorialItemView) => void
}) {
  const [kind, setKind] = useState<EditorialKind>('curso')
  const [title, setTitle] = useState('')
  const [audience, setAudience] = useState<'' | 'kids' | 'adult'>('')
  const [author, setAuthor] = useState<Person | null>(null)
  const [reviewer, setReviewer] = useState<Person | null>(null)
  const [dueOn, setDueOn] = useState('')
  const [origin, setOrigin] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const titleProblem = title.trim().length < 3 ? 'Dê um título com pelo menos 3 letras.' : null
  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const item = await apiSend<EditorialItemView>('/api/editorial/items', 'POST', {
        kind,
        title: title.trim(),
        audience: audience || null,
        author,
        reviewer,
        dueOn: dueOn || null,
        origin: origin.trim() || null,
        notes: notes.trim() || null,
      })
      toast.success('Item criado na pauta.')
      onCreated(item)
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Novo item na pauta"
      description="Registre a necessidade, o objetivo, o público e de onde veio o pedido. O conteúdo real é escolhido depois, no item."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={busy || titleProblem !== null}>
            Criar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Tipo" htmlFor="novo-tipo">
          <Select
            id="novo-tipo"
            value={kind}
            onChange={(e) => setKind(e.target.value as EditorialKind)}
          >
            {EDITORIAL_KINDS.map((option) => (
              <option key={option} value={option}>
                {EDITORIAL_KIND_LABELS[option]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Título"
          htmlFor="novo-titulo"
          error={title ? (titleProblem ?? undefined) : undefined}
        >
          <Input id="novo-titulo" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Público" htmlFor="novo-publico">
          <Select
            id="novo-publico"
            value={audience}
            onChange={(e) => setAudience(e.target.value as '' | 'kids' | 'adult')}
          >
            <option value="">Ainda não definido</option>
            <option value="adult">{PLATFORM_LABELS.adult}</option>
            <option value="kids">{PLATFORM_LABELS.kids}</option>
          </Select>
        </Field>
        <PersonSelect
          id="novo-autor"
          label="Quem faz"
          value={author}
          team={team}
          onChange={(person) => {
            setAuthor(person)
            if (person && person.userId === reviewer?.userId) setReviewer(null)
          }}
        />
        <PersonSelect
          id="novo-revisor"
          label="Quem revisa"
          value={reviewer}
          team={team}
          exclude={author?.userId}
          onChange={setReviewer}
        />
        <Field label="Prazo" htmlFor="novo-prazo">
          <Input
            id="novo-prazo"
            type="date"
            value={dueOn}
            onChange={(e) => setDueOn(e.target.value)}
          />
        </Field>
        <Field
          label="De onde veio"
          htmlFor="novo-origem"
          hint="Pedido de família, dúvidas de uma aula, plano do trimestre…"
        >
          <Input id="novo-origem" value={origin} onChange={(e) => setOrigin(e.target.value)} />
        </Field>
        <Field label="Necessidade e objetivo" htmlFor="novo-notas">
          <Textarea id="novo-notas" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}

function ItemDialog({
  item,
  team,
  currentUser,
  today,
  onClose,
  onChanged,
  onConflict,
}: {
  item: EditorialItemView
  team: Person[]
  currentUser: CurrentUser
  today: string
  onClose: () => void
  onChanged: (item: EditorialItemView) => void
  onConflict: () => void
}) {
  const locked = item.stage === 'publicado'
  // O professor (Lote 16) muda a etapa (menos publicar), o prazo e a nota; o resto é da equipe.
  const teaching = currentUser.role === 'professor'
  const [title, setTitle] = useState(item.title)
  const [stage, setStage] = useState<EditorialStage>(item.stage)
  const [audience, setAudience] = useState<'' | 'kids' | 'adult'>(item.audience ?? '')
  const [author, setAuthor] = useState<Person | null>(item.author)
  const [reviewer, setReviewer] = useState<Person | null>(item.reviewer)
  const [dueOn, setDueOn] = useState(item.dueOn ?? '')
  const [notes, setNotes] = useState(item.notes ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Recarrega o formulário só quando o item salvo muda de versão (ou é outro item). Marcar uma
  // conferência não muda a versão, então o que a pessoa digitou e ainda não salvou fica.
  // biome-ignore lint/correctness/useExhaustiveDependencies: id e versão bastam
  useEffect(() => {
    setTitle(item.title)
    setStage(item.stage)
    setAudience(item.audience ?? '')
    setAuthor(item.author)
    setReviewer(item.reviewer)
    setDueOn(item.dueOn ?? '')
    setNotes(item.notes ?? '')
  }, [item.id, item.version])

  const send = async (body: Record<string, unknown>, done: string) => {
    setBusy(true)
    setError(null)
    try {
      const updated = await apiSend<EditorialItemView>(`/api/editorial/items/${item.id}`, 'PATCH', {
        version: item.version,
        ...body,
      })
      onChanged(updated)
      toast.success(done)
    } catch (err) {
      const problem = err as ApiError | null
      setError(message(err))
      if (problem?.code === 'EDITORIAL_VERSION_CONFLICT') onConflict()
    } finally {
      setBusy(false)
    }
  }
  const save = () =>
    send(
      teaching
        ? { stage, dueOn: dueOn || null, notes: notes.trim() || null }
        : {
            title: title.trim(),
            stage,
            audience: audience || null,
            author,
            reviewer,
            dueOn: dueOn || null,
            notes: notes.trim() || null,
          },
      'Item salvo.',
    )
  const publish = publishState(item)
  const due = dueLabel(item.dueOn, today)

  return (
    <Dialog
      open
      onClose={onClose}
      title={item.title}
      description={[EDITORIAL_KIND_LABELS[item.kind], EDITORIAL_STAGE_LABELS[item.stage], due]
        .filter(Boolean)
        .join(' · ')}
      className="max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Fechar
          </Button>
          {locked ? null : (
            <Button variant="outline" onClick={save} disabled={busy || title.trim().length < 3}>
              Salvar
            </Button>
          )}
          {teaching ? null : publish.kind === 'pelo_conteudo' && item.target ? (
            <>
              <Button
                variant="outline"
                onClick={() => send({ stage: 'publicado' }, 'Item fechado como publicado.')}
                disabled={busy || publish.missing > 0}
              >
                Já está no ar: fechar
              </Button>
              <Link href={editorialTargetHref(item.target)} className={buttonVariants()}>
                Abrir o conteúdo para publicar
              </Link>
            </>
          ) : publish.kind === 'publicado' ? null : (
            <Button
              onClick={() => send({ stage: 'publicado' }, 'Item publicado.')}
              disabled={busy || publish.kind !== 'pronto'}
            >
              Publicar
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        {locked ? (
          <p role="note" className="rounded-md bg-muted p-3 text-sm">
            Publicado em {new Date(item.publishedAt ?? item.updatedAt).toLocaleDateString('pt-BR')}.
            O registro fica como estava.
          </p>
        ) : (
          <p role="note" className="rounded-md bg-muted p-3 text-sm">
            {publish.kind === 'pelo_conteudo'
              ? 'Publicar no editor do conteúdo já entra na assinatura: quem tem o plano vê na hora. O editor só deixa publicar com a lista abaixo completa, e o item fecha sozinho. Se o conteúdo já está no ar (uma correção numa aula publicada, por exemplo), feche o item aqui quando a lista estiver completa.'
              : 'Sem conteúdo ligado, Publicar só fecha o item no quadro: nada vai ao ar por aqui.'}
            {'missing' in publish ? ` ${missingSentence(publish.missing)}` : null}
          </p>
        )}
        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="Título" htmlFor="item-titulo">
            <Input
              id="item-titulo"
              value={title}
              disabled={locked}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Etapa" htmlFor="item-etapa">
            <Select
              id="item-etapa"
              value={stage}
              disabled={locked}
              onChange={(e) => setStage(e.target.value as EditorialStage)}
            >
              {EDITORIAL_STAGES.filter((option) => option !== 'publicado' || locked).map(
                (option) => (
                  <option key={option} value={option}>
                    {EDITORIAL_STAGE_LABELS[option]}
                  </option>
                ),
              )}
            </Select>
          </Field>
          <Field label="Público" htmlFor="item-publico">
            <Select
              id="item-publico"
              value={audience}
              disabled={locked}
              onChange={(e) => setAudience(e.target.value as '' | 'kids' | 'adult')}
            >
              <option value="">Ainda não definido</option>
              <option value="adult">{PLATFORM_LABELS.adult}</option>
              <option value="kids">{PLATFORM_LABELS.kids}</option>
            </Select>
          </Field>
          <Field label="Prazo" htmlFor="item-prazo">
            <Input
              id="item-prazo"
              type="date"
              value={dueOn}
              disabled={locked}
              onChange={(e) => setDueOn(e.target.value)}
            />
          </Field>
          <PersonSelect
            id="item-autor"
            label="Quem faz"
            value={author}
            team={team}
            disabled={locked}
            onChange={(person) => {
              setAuthor(person)
              if (person && person.userId === reviewer?.userId) setReviewer(null)
            }}
          />
          <PersonSelect
            id="item-revisor"
            label="Quem revisa"
            value={reviewer}
            team={team}
            exclude={author?.userId}
            disabled={locked}
            onChange={setReviewer}
          />
          <div className="sm:col-span-2">
            <Field label="Necessidade, objetivo e notas" htmlFor="item-notas">
              <Textarea
                id="item-notas"
                value={notes}
                disabled={locked}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </div>
          {item.origin ? (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              De onde veio: {item.origin}
            </p>
          ) : null}
        </section>
        <TargetSection
          item={item}
          locked={locked || teaching}
          teaching={teaching}
          busy={busy}
          onChoose={(target) =>
            send({ target }, target ? 'Conteúdo ligado ao item.' : 'Conteúdo desligado do item.')
          }
        />
        <ChecklistSection
          item={item}
          currentUser={currentUser}
          locked={locked}
          onChanged={onChanged}
        />
        {item.target && (item.target.kind === 'course' || item.target.kind === 'library') ? (
          <ContentRolesSection
            target={{ kind: item.target.kind, id: item.target.id }}
            team={team}
            canWrite={canWriteRole(currentUser.role)}
          />
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}

function TargetSection({
  item,
  locked,
  teaching = false,
  busy,
  onChoose,
}: {
  item: EditorialItemView
  locked: boolean
  busy: boolean
  onChoose: (target: EditorialTarget | null) => void
  /** O professor não abre o editor de cursos (é da equipe). */
  teaching?: boolean
}) {
  const [picking, setPicking] = useState(false)
  const allowed = EDITORIAL_TARGETS_BY_KIND[item.kind]
  return (
    <section aria-labelledby="item-conteudo" className="space-y-2">
      <h3 id="item-conteudo" className="text-sm font-semibold">
        Conteúdo
      </h3>
      {item.target ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>{TARGET_LABELS[item.target.kind]} ligado a este item.</span>
          {teaching ? null : (
            <Link href={editorialTargetHref(item.target)} className="text-primary underline">
              Abrir no editor
            </Link>
          )}
          {locked ? null : (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => onChoose(null)}>
              Desligar
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nenhum conteúdo ligado. Sem conteúdo, o item publica pelo próprio quadro quando a lista
          estiver completa.
        </p>
      )}
      {locked || item.target ? null : picking ? (
        <TargetPicker
          allowed={allowed}
          busy={busy}
          onCancel={() => setPicking(false)}
          onPick={(target) => {
            setPicking(false)
            onChoose(target)
          }}
        />
      ) : (
        <Button variant="outline" size="sm" onClick={() => setPicking(true)}>
          Ligar a um conteúdo
        </Button>
      )}
    </section>
  )
}

/** Todos os cursos, página por página (100 por vez), até o total que o Members informa. */
async function allCourses(signal: AbortSignal): Promise<{ id: string; title: string }[]> {
  const found: { id: string; title: string }[] = []
  for (let page = 0; page < 20; page += 1) {
    const data = await apiGet<{ items: CourseView[]; total: number }>(
      `/api/members/courses?limit=100&offset=${page * 100}`,
      { signal },
    )
    found.push(...data.items.map((course) => ({ id: course.id, title: course.title })))
    if (data.items.length < 100 || found.length >= data.total) break
  }
  return found.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
}

interface LibraryOption {
  id: string
  title: string
}
interface ActivityOption {
  activityId: string
  title: string
}

/** Escolhe o conteúdo real entre os tipos que o item aceita: curso, aula, biblioteca ou atividade. */
function TargetPicker({
  allowed,
  busy,
  onCancel,
  onPick,
}: {
  allowed: readonly EditorialTargetKind[]
  busy: boolean
  onCancel: () => void
  onPick: (target: EditorialTarget) => void
}) {
  const [kind, setKind] = useState<EditorialTargetKind>(allowed[0] ?? 'course')
  const [parent, setParent] = useState('')
  const [child, setChild] = useState('')
  const [parents, setParents] = useState<Load<{ id: string; title: string }[]>>({
    state: 'loading',
  })
  const [children, setChildren] = useState<Load<{ id: string; title: string }[]> | null>(null)
  const usesCourses = kind === 'course' || kind === 'lesson'
  const needsChild = kind === 'lesson' || kind === 'activity'

  useEffect(() => {
    const controller = new AbortController()
    setParents({ state: 'loading' })
    setParent('')
    setChild('')
    const request = usesCourses
      ? allCourses(controller.signal)
      : apiGet<LibraryOption[]>('/api/activity-library/libraries', {
          signal: controller.signal,
        }).then((data) => data.map((library) => ({ id: library.id, title: library.title })))
    request
      .then((data) => setParents({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setParents({ state: 'error' })
      })
    return () => controller.abort()
  }, [usesCourses])

  useEffect(() => {
    setChild('')
    if (!needsChild || !parent) {
      setChildren(null)
      return
    }
    const controller = new AbortController()
    setChildren({ state: 'loading' })
    const request =
      kind === 'lesson'
        ? apiGet<CourseTreeView>(`/api/members/courses/${parent}`, {
            signal: controller.signal,
          }).then((tree) =>
            tree.modules.flatMap((module) =>
              module.lessons.map((lesson) => ({
                id: lesson.id,
                title: `${module.title}: ${lesson.title}`,
              })),
            ),
          )
        : apiGet<ActivityOption[]>(`/api/activity-library/libraries/${parent}/activities`, {
            signal: controller.signal,
          }).then((data) =>
            data.map((activity) => ({ id: activity.activityId, title: activity.title })),
          )
    request
      .then((data) => setChildren({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setChildren({ state: 'error' })
      })
    return () => controller.abort()
  }, [kind, parent, needsChild])

  const ready = needsChild ? Boolean(parent && child) : Boolean(parent)
  const pick = () =>
    onPick(
      needsChild ? { kind, id: child, parentId: parent } : { kind, id: parent, parentId: null },
    )
  return (
    <Card className="space-y-3 p-4">
      {allowed.length > 1 ? (
        <Field label="O que é" htmlFor="alvo-tipo">
          <Select
            id="alvo-tipo"
            value={kind}
            onChange={(e) => setKind(e.target.value as EditorialTargetKind)}
          >
            {allowed.map((option) => (
              <option key={option} value={option}>
                {TARGET_LABELS[option]}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      {parents.state === 'loading' ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : parents.state === 'error' ? (
        <p role="alert" className="text-sm text-destructive">
          Não conseguimos carregar {usesCourses ? 'os cursos' : 'as bibliotecas'}.
        </p>
      ) : (
        <Field label={usesCourses ? 'Curso' : 'Biblioteca'} htmlFor="alvo-pai">
          <Select id="alvo-pai" value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">Escolha</option>
            {parents.data.map((option) => (
              <option key={option.id} value={option.id}>
                {option.title}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {needsChild && children ? (
        children.state === 'loading' ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : children.state === 'error' ? (
          <p role="alert" className="text-sm text-destructive">
            Não conseguimos carregar {kind === 'lesson' ? 'as aulas' : 'as atividades'}.
          </p>
        ) : (
          <Field label={kind === 'lesson' ? 'Aula' : 'Atividade'} htmlFor="alvo-filho">
            <Select id="alvo-filho" value={child} onChange={(e) => setChild(e.target.value)}>
              <option value="">Escolha</option>
              {children.data.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </Select>
          </Field>
        )
      ) : null}
      <div className="flex gap-2">
        <Button size="sm" onClick={pick} disabled={busy || !ready}>
          Ligar
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </Card>
  )
}

function ChecklistSection({
  item,
  currentUser,
  locked,
  onChanged,
}: {
  item: EditorialItemView
  currentUser: CurrentUser
  locked: boolean
  onChanged: (item: EditorialItemView) => void
}) {
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const list = QUALIFICATION_CHECKS[item.kind]
  const finalBlock = finalReviewBlock(item, currentUser.id)
  const toggle = async (key: string, done: boolean) => {
    setPending(key)
    setError(null)
    try {
      onChanged(
        await apiSend<EditorialItemView>(`/api/editorial/items/${item.id}/checks/${key}`, 'PUT', {
          done,
          note: null,
        }),
      )
    } catch (err) {
      setError(message(err))
    } finally {
      setPending(null)
    }
  }
  const devices = DEVICE_QUALIFICATION_CHECKS[item.kind] ?? []
  const renderCheck = (check: (typeof list)[number], checkLocked: boolean) => {
    const done = item.checks.find((mark) => mark.key === check.key)
    const blocked = check.key === FINAL_REVIEW && !done ? finalBlock : null
    const inputId = `conferencia-${check.key}`
    return (
      <li key={check.key} className="flex gap-3 rounded-md border border-border p-3 text-sm">
        <input
          id={inputId}
          type="checkbox"
          className="mt-1 size-4"
          checked={Boolean(done)}
          disabled={checkLocked || pending !== null || blocked !== null}
          onChange={(e) => toggle(check.key, e.target.checked)}
        />
        <div className="space-y-1">
          <label htmlFor={inputId} className="font-medium">
            {check.label}
          </label>
          <p className="text-muted-foreground">{check.detail}</p>
          {done ? (
            <p className="text-xs text-muted-foreground">
              Feito por {done.doneBy.name} em {new Date(done.doneAt).toLocaleDateString('pt-BR')}
              {done.note ? `: ${done.note}` : ''}
            </p>
          ) : blocked ? (
            <p className="text-xs text-muted-foreground">{blocked}</p>
          ) : null}
        </div>
      </li>
    )
  }
  return (
    <section aria-labelledby="item-qualificacao" className="space-y-2">
      <h3 id="item-qualificacao" className="text-sm font-semibold">
        Qualificação ({qualificationLabel(item)})
      </h3>
      <ul className="space-y-2">{list.map((check) => renderCheck(check, locked))}</ul>
      {devices.length ? (
        <>
          <h4 className="pt-2 text-sm font-semibold">Aparelhos para a oficina presencial</h4>
          <p className="text-xs text-muted-foreground">
            Fora da lista da publicação. A turma presencial (tablet primeiro) só nasce com cada
            ferramenta usada pelo curso testada no tablet; dá para marcar depois de publicado.
          </p>
          <ul className="space-y-2">{devices.map((check) => renderCheck(check, false))}</ul>
        </>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}

/** Quem faz e quem revisa o curso ou a biblioteca: base do papel Professor. */
function ContentRolesSection({
  target,
  team,
  canWrite,
}: {
  target: { kind: 'course' | 'library'; id: string }
  team: Person[]
  canWrite: boolean
}) {
  const [load, setLoad] = useState<Load<ContentRolesView>>({ state: 'loading' })
  const [person, setPerson] = useState<Person | null>(null)
  const [role, setRole] = useState<ContentRole>('autor')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const what = target.kind === 'course' ? 'este curso' : 'esta biblioteca'

  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<ContentRolesView>(
      `/api/editorial/content-roles?targetKind=${target.kind}&targetId=${target.id}`,
      { signal: controller.signal },
    )
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [target.kind, target.id])

  const save = async (roles: ContentRolesView['roles']) => {
    setBusy(true)
    setError(null)
    try {
      const saved = await apiSend<ContentRolesView>('/api/editorial/content-roles', 'PUT', {
        targetKind: target.kind,
        targetId: target.id,
        roles,
      })
      setLoad({ state: 'ready', data: saved })
      setPerson(null)
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section aria-labelledby="item-papeis" className="space-y-2">
      <h3 id="item-papeis" className="text-sm font-semibold">
        Quem faz e quem revisa {what}
      </h3>
      {load.state === 'loading' ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : load.state === 'error' ? (
        <p role="alert" className="text-sm text-destructive">
          Não conseguimos carregar quem faz e quem revisa {what}.
        </p>
      ) : (
        <>
          {load.data.roles.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ninguém registrado ainda.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {load.data.roles.map((entry) => (
                <li
                  key={`${entry.person.userId}:${entry.role}`}
                  className="flex items-center gap-3"
                >
                  <span>
                    {entry.person.name}: {CONTENT_ROLE_LABELS[entry.role]}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canWrite || busy}
                    onClick={() =>
                      save(
                        load.data.roles.filter(
                          (other) =>
                            !(
                              other.person.userId === entry.person.userId &&
                              other.role === entry.role
                            ),
                        ),
                      )
                    }
                  >
                    Tirar
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <PersonSelect
              id="papel-pessoa"
              label="Pessoa"
              value={person}
              team={team}
              disabled={!canWrite}
              onChange={setPerson}
            />
            <Field label="Papel" htmlFor="papel-tipo">
              <Select
                id="papel-tipo"
                value={role}
                disabled={!canWrite}
                onChange={(e) => setRole(e.target.value as ContentRole)}
              >
                <option value="autor">{CONTENT_ROLE_LABELS.autor}</option>
                <option value="revisor">{CONTENT_ROLE_LABELS.revisor}</option>
              </Select>
            </Field>
            <Button
              size="sm"
              disabled={!canWrite || busy || !person}
              onClick={() =>
                person &&
                save([
                  ...load.data.roles.filter(
                    (other) => !(other.person.userId === person.userId && other.role === role),
                  ),
                  { person, role },
                ])
              }
            >
              Adicionar
            </Button>
          </div>
          {canWrite ? null : (
            <p className="text-xs text-muted-foreground">
              Só a administração muda quem faz e quem revisa.
            </p>
          )}
        </>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}
