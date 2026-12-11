'use client'
import { AGE_BAND_DEFINITIONS, AGE_BANDS } from '@sistemazero/core/age-bands'
import {
  LEARNING_DIFFICULTIES,
  LEARNING_DIFFICULTY_LABELS,
} from '@sistemazero/core/learning-difficulty'
import {
  PEDAGOGICAL_AREAS,
  PEDAGOGICAL_INDICATOR_UNIT_LABELS,
  type PedagogicalContentOptions,
  PedagogicalContentOptionsSchema,
  type PedagogicalIndicatorFilters,
  PedagogicalIndicatorFiltersSchema,
  type PedagogicalIndicatorMeasure,
  type PedagogicalIndicators,
  PedagogicalIndicatorsSchema,
} from '@sistemazero/core/pedagogical-indicators'
import {
  type GuideReferenceCatalog,
  GuideReferenceCatalogSchema,
} from '@sistemazero/core/pedagogical-planning'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { type ComponentProps, type ReactNode, useEffect, useId, useState } from 'react'
import { Button } from './button'
import { Card } from './card'
import { Input } from './input'
import { Select } from './select'
import { Spinner } from './spinner'

interface Props {
  endpoint: string
  contentsEndpoint: string
  initialFilters: PedagogicalIndicatorFilters
  appearance?: 'console' | 'school'
  initialError?: string
  classes?: readonly { id: string; label: string; href: string }[]
  classId?: string
}
const toolNames = { pensa: 'Pensa', molda: 'Molda', studio: 'Estúdio', pinta: 'Pinta' } as const
const queryOf = (filters: PedagogicalIndicatorFilters) => {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value)
  return params.toString()
}
/** The actual endpoint is a remount boundary: a class change never displays the previous class's report. */
export function PedagogicalIndicatorsPanel(props: Props) {
  return <ReportBody key={props.endpoint} {...props} />
}
/** The school keeps its native surface and action classes; the console uses the existing UI primitives. */
function Surface({
  school,
  children,
  className,
}: {
  school: boolean
  children: ReactNode
  className?: string
}) {
  return school ? (
    <section className="escola-card">{children}</section>
  ) : (
    <Card className={`p-5 md:p-6 ${className ?? ''}`}>{children}</Card>
  )
}
function Action({
  school,
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Button> & { school: boolean }) {
  return school ? (
    <button
      {...props}
      type={props.type ?? 'button'}
      className={variant === 'outline' ? 'escola-btn2' : 'escola-btn'}
    />
  ) : (
    <Button {...props} variant={variant} size={size} className={className} />
  )
}
function ReportBody({
  endpoint,
  contentsEndpoint,
  initialFilters,
  appearance = 'console',
  initialError = '',
  classes,
  classId,
}: Props) {
  const id = useId(),
    school = appearance === 'school'
  const FieldInput = school ? 'input' : Input,
    FieldSelect = school ? 'select' : Select
  const [draft, setDraft] = useState(initialFilters),
    [applied, setApplied] = useState(initialFilters),
    [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(initialError),
    [load, setLoad] = useState<
      | { key: string; state: 'loading' | 'error' }
      | { key: string; state: 'ready'; data: PedagogicalIndicators }
    >({ key: '', state: 'loading' })
  const [referenceQuery, setReferenceQuery] = useState(''),
    [references, setReferences] = useState<GuideReferenceCatalog | null>(null),
    [referenceError, setReferenceError] = useState(false)
  const [contentQuery, setContentQuery] = useState(''),
    [contents, setContents] = useState<PedagogicalContentOptions | null>(null),
    [contentError, setContentError] = useState(false)
  const query = queryOf(applied),
    key = `${endpoint}?${query}`,
    dirty = queryOf(draft) !== query
  useEffect(() => {
    const controller = new AbortController()
    void attempt
    setLoad({ key, state: 'loading' })
    fetch(key, { signal: controller.signal, cache: 'no-store', credentials: 'same-origin' })
      .then(async (r) => {
        if (!r.ok) throw Error('Leitura indisponível')
        const data = PedagogicalIndicatorsSchema.parse(await r.json())
        if (!controller.signal.aborted) setLoad({ key, state: 'ready', data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ key, state: 'error' })
      })
    return () => controller.abort()
  }, [key, attempt])
  useEffect(() => {
    setReferences(null)
    setReferenceError(false)
    if (!draft.band) return
    const controller = new AbortController(),
      timer = setTimeout(() => {
        const params = new URLSearchParams({ band: draft.band!, q: referenceQuery })
        if (draft.area) params.set('area', draft.area)
        if (draft.objectiveRef) params.set('selected', draft.objectiveRef)
        fetch(`/api/pedagogical-guide?${params}`, { signal: controller.signal, cache: 'no-store' })
          .then(async (r) => {
            if (!r.ok) throw Error('Guia indisponível')
            const catalog = GuideReferenceCatalogSchema.parse(await r.json())
            if (catalog.ageBand !== draft.band) throw Error('Faixa divergente')
            if (!controller.signal.aborted) setReferences(catalog)
          })
          .catch(() => {
            if (!controller.signal.aborted) setReferenceError(true)
          })
      }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [draft.band, draft.area, draft.objectiveRef, referenceQuery])
  useEffect(() => {
    setContents(null)
    setContentError(false)
    const controller = new AbortController(),
      timer = setTimeout(() => {
        const params = new URLSearchParams({ q: contentQuery })
        if (draft.contentId) params.set('selected', draft.contentId)
        fetch(`${contentsEndpoint}?${params}`, { signal: controller.signal, cache: 'no-store' })
          .then(async (r) => {
            if (!r.ok) throw Error('Conteúdos indisponíveis')
            const data = PedagogicalContentOptionsSchema.parse(await r.json())
            if (!controller.signal.aborted) setContents(data)
          })
          .catch(() => {
            if (!controller.signal.aborted) setContentError(true)
          })
      }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [contentsEndpoint, contentQuery, draft.contentId])
  const report = load.key === key && load.state === 'ready' ? load.data : null
  const field = school ? 'escola-field min-w-0' : 'grid min-w-0 gap-1.5',
    control = school ? 'escola-input min-w-0' : 'min-w-0 w-full'
  const update = (patch: Partial<PedagogicalIndicatorFilters>) =>
    setDraft((value) => ({ ...value, ...patch }))
  function apply(next: PedagogicalIndicatorFilters) {
    const result = PedagogicalIndicatorFiltersSchema.safeParse(next)
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Confira os filtros.')
      return
    }
    if (result.data.to > saoPauloDayKey(new Date())) {
      setError('O período não pode terminar no futuro.')
      return
    }
    setError('')
    setDraft(result.data)
    setApplied(result.data)
    const url = new URL(window.location.href)
    url.search = queryOf(result.data)
    window.history.replaceState(null, '', url)
  }
  const entries = [
    ...new Map(
      [...(references?.selected ?? []), ...(references?.items ?? [])].map((v) => [v.id, v]),
    ).values(),
  ]
  return (
    <div className="grid min-w-0 gap-6">
      <Surface school={school} className="grid gap-4">
        <h2 className={school ? undefined : 'font-display text-lg font-bold'}>
          Recorte pedagógico
        </h2>
        <p className="text-sm text-muted-foreground">
          Nos registros humanos, a faixa é a referência da tarefa. No uso das ferramentas, vale a
          faixa registrada no evento. Dificuldade e apoios são dimensões separadas.
        </p>
        {classes?.length ? (
          <div className={field}>
            <label htmlFor={`${id}-class`}>Turma autorizada</label>
            <FieldSelect
              id={`${id}-class`}
              className={control}
              value={classId ?? ''}
              onChange={(e) => {
                const klass = classes.find((c) => c.id === e.target.value)
                if (klass) window.location.assign(`${klass.href}?${queryOf(applied)}`)
              }}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </FieldSelect>
          </div>
        ) : null}
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            apply(draft)
          }}
        >
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(['from', 'to'] as const).map((k) => (
              <div className={field} key={k}>
                <label htmlFor={`${id}-${k}`}>
                  {k === 'from' ? 'Do dia' : 'Até o dia (inclusive)'}
                </label>
                <FieldInput
                  id={`${id}-${k}`}
                  className={control}
                  type="date"
                  max={saoPauloDayKey(new Date())}
                  required
                  value={draft[k]}
                  onChange={(e) => update({ [k]: e.target.value })}
                />
              </div>
            ))}
            <div className={field}>
              <label htmlFor={`${id}-band`}>Faixa de referência / evento</label>
              <FieldSelect
                id={`${id}-band`}
                className={control}
                value={draft.band ?? ''}
                onChange={(e) => {
                  update({
                    band: (e.target.value || undefined) as PedagogicalIndicatorFilters['band'],
                    objectiveRef: undefined,
                  })
                  setReferenceQuery('')
                }}
              >
                <option value="">Todas as faixas, inclusive desconhecida</option>
                {AGE_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {AGE_BAND_DEFINITIONS[b].defaultName}
                  </option>
                ))}
              </FieldSelect>
            </div>
            {!classes ? (
              <div className={field}>
                <label htmlFor={`${id}-basis`}>Faixa no uso das ferramentas</label>
                <FieldSelect
                  id={`${id}-basis`}
                  className={control}
                  value={draft.bandBasis}
                  onChange={(e) =>
                    update({
                      bandBasis: e.target.value as PedagogicalIndicatorFilters['bandBasis'],
                    })
                  }
                >
                  <option value="effective">Efetiva no evento</option>
                  <option value="chronological">Cronológica no evento</option>
                </FieldSelect>
              </div>
            ) : null}
            <div className={field}>
              <label htmlFor={`${id}-area`}>Área do guia</label>
              <FieldSelect
                id={`${id}-area`}
                className={control}
                value={draft.area ?? ''}
                onChange={(e) =>
                  update({
                    area: (e.target.value || undefined) as PedagogicalIndicatorFilters['area'],
                    objectiveRef: undefined,
                  })
                }
              >
                <option value="">Todas as áreas</option>
                {Object.entries(PEDAGOGICAL_AREAS).map(([k, label]) => (
                  <option value={k} key={k}>
                    {label}
                  </option>
                ))}
              </FieldSelect>
            </div>
            <div className={field}>
              <label htmlFor={`${id}-difficulty`}>Dificuldade da tarefa</label>
              <FieldSelect
                id={`${id}-difficulty`}
                className={control}
                value={draft.difficulty ?? ''}
                onChange={(e) =>
                  update({
                    difficulty: (e.target.value ||
                      undefined) as PedagogicalIndicatorFilters['difficulty'],
                  })
                }
              >
                <option value="">Todas, inclusive não registrada</option>
                {LEARNING_DIFFICULTIES.map((v) => (
                  <option value={v} key={v}>
                    {LEARNING_DIFFICULTY_LABELS[v]}
                  </option>
                ))}
              </FieldSelect>
            </div>
            <div className={field}>
              <label htmlFor={`${id}-tool`}>Ferramenta</label>
              <FieldSelect
                id={`${id}-tool`}
                className={control}
                value={draft.tool ?? ''}
                onChange={(e) =>
                  update({
                    tool: (e.target.value || undefined) as PedagogicalIndicatorFilters['tool'],
                  })
                }
              >
                <option value="">Todas, inclusive não registrada</option>
                {Object.entries(toolNames).map(([k, label]) => (
                  <option value={k} key={k}>
                    {label}
                  </option>
                ))}
              </FieldSelect>
            </div>
          </div>
          <details
            className="rounded-xl border border-border p-4"
            open={Boolean(draft.objectiveRef || draft.contentId)}
          >
            <summary className="cursor-pointer font-medium">Objetivo e conteúdo</summary>
            <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="grid min-w-0 content-start gap-3">
                <div className={field}>
                  <label htmlFor={`${id}-reference-q`}>Buscar referência no guia</label>
                  <FieldInput
                    id={`${id}-reference-q`}
                    className={control}
                    value={referenceQuery}
                    disabled={!draft.band}
                    maxLength={200}
                    onChange={(e) => setReferenceQuery(e.target.value)}
                  />
                </div>
                <div className={field}>
                  <label htmlFor={`${id}-reference`}>Objetivo de referência</label>
                  <FieldSelect
                    id={`${id}-reference`}
                    className={control}
                    disabled={!draft.band || !references}
                    value={draft.objectiveRef ?? ''}
                    onChange={(e) => update({ objectiveRef: e.target.value || undefined })}
                  >
                    <option value="">
                      {draft.band ? 'Todos os objetivos' : 'Escolha uma faixa para buscar'}
                    </option>
                    {entries.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.text}
                      </option>
                    ))}
                  </FieldSelect>
                </div>
                <p className="text-sm text-muted-foreground">
                  Até 20 referências por busca; refine os termos para encontrar outra.
                </p>
                {referenceError ? (
                  <p role="alert" className="text-sm">
                    Não foi possível consultar o guia. Altere a busca para tentar novamente.
                  </p>
                ) : null}
              </div>
              <div className="grid min-w-0 content-start gap-3">
                <div className={field}>
                  <label htmlFor={`${id}-content-q`}>Buscar conteúdo autorizado</label>
                  <FieldInput
                    id={`${id}-content-q`}
                    className={control}
                    value={contentQuery}
                    maxLength={120}
                    onChange={(e) => setContentQuery(e.target.value)}
                  />
                </div>
                <div className={field}>
                  <label htmlFor={`${id}-content`}>Conteúdo</label>
                  <FieldSelect
                    id={`${id}-content`}
                    className={control}
                    disabled={!contents}
                    value={draft.contentId ?? ''}
                    onChange={(e) => update({ contentId: e.target.value || undefined })}
                  >
                    <option value="">Todos os conteúdos autorizados</option>
                    {contents?.items.map((v) => (
                      <option value={v.id} key={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </FieldSelect>
                </div>
                {contents?.hasMore ? (
                  <p className="text-sm text-muted-foreground">
                    Há outros conteúdos. Refine a busca.
                  </p>
                ) : null}
                {contentError ? (
                  <p role="alert" className="text-sm">
                    Não foi possível consultar os conteúdos. Altere a busca para tentar novamente.
                  </p>
                ) : null}
              </div>
            </div>
          </details>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Action school={school} type="submit">
              Aplicar recorte
            </Action>
            <Action
              school={school}
              type="button"
              variant="outline"
              className={school ? 'escola-btn2' : undefined}
              onClick={() => {
                setReferenceQuery('')
                setContentQuery('')
                apply({ from: draft.from, to: draft.to, bandBasis: 'effective' })
              }}
            >
              Limpar filtros da tarefa
            </Action>
            {dirty ? (
              <span className="text-sm text-muted-foreground" role="status">
                Aplique para atualizar os números.
              </span>
            ) : null}
          </div>
        </form>
      </Surface>
      <div aria-live="polite" aria-busy={!report && load.state !== 'error'}>
        {!report ? (
          load.key === key && load.state === 'error' ? (
            <Surface school={school} className="grid gap-3">
              <h2 className="font-semibold">Os indicadores não carregaram.</h2>
              <p>Não foi possível confirmar os dados deste contexto agora.</p>
              <Action
                school={school}
                variant="outline"
                className={school ? 'escola-btn2' : undefined}
                onClick={() => setAttempt((v) => v + 1)}
              >
                Tentar novamente
              </Action>
            </Surface>
          ) : (
            <div className="flex items-center gap-3 p-5">
              <Spinner />
              <span>Carregando o recorte…</span>
            </div>
          )
        ) : (
          <div className="grid gap-6">
            <p className="text-sm text-muted-foreground">
              {report.window.from.split('-').reverse().join('/')} a{' '}
              {report.window.to.split('-').reverse().join('/')} · calendário de São Paulo ·{' '}
              {report.scope === 'platform'
                ? 'Plataforma'
                : report.scope === 'courses'
                  ? 'Seus cursos'
                  : 'Turma autorizada'}
            </p>
            {report.groups.map((group) => (
              <Surface school={school} key={group.id}>
                {group.id === 'conditions' ? (
                  <details>
                    <summary className="cursor-pointer font-display text-lg font-bold">
                      {group.title}
                    </summary>
                    <p className="mt-3 text-sm text-muted-foreground">{group.description}</p>
                    <Measures rows={group.measures} />
                  </details>
                ) : (
                  <>
                    <h2 className={school ? undefined : 'font-display text-lg font-bold'}>
                      {group.title}
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground">{group.description}</p>
                    <Measures rows={group.measures} />
                  </>
                )}
              </Surface>
            ))}
            {report.stock ? (
              <Surface school={school}>
                <details>
                  <summary className="cursor-pointer font-display text-lg font-bold">
                    Retrato atual do cadastro
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground">{report.stock.description}</p>
                  <p className="text-sm text-muted-foreground">
                    Consulta em {new Date(report.stock.asOf).toLocaleString('pt-BR')}.
                  </p>
                  <Measures rows={report.stock.measures} />
                </details>
              </Surface>
            ) : null}
            <Surface school={school} className="grid gap-3">
              <h2 className={school ? undefined : 'font-display text-lg font-bold'}>
                Cobertura e como ler
              </h2>
              <p className="text-sm font-medium">
                {report.coverage.testExclusions === 'applied'
                  ? 'Lista de contas de teste aplicada a este recorte.'
                  : report.coverage.testExclusions === 'unavailable'
                    ? 'Exclusões de contas de teste indisponíveis neste papel.'
                    : 'Leitura do contexto institucional desta turma.'}
              </p>
              {report.coverage.notes.map((note) => (
                <p key={note} className="text-sm text-muted-foreground">
                  {note}
                </p>
              ))}
            </Surface>
          </div>
        )}
      </div>
    </div>
  )
}
function Measures({ rows }: { rows: readonly PedagogicalIndicatorMeasure[] }) {
  return (
    <dl className="mt-4 grid divide-y divide-border">
      {rows.map((m) => (
        <div key={m.id} className="grid min-w-0 gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <dt className="font-medium">{m.label}</dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              <details>
                <summary className="cursor-pointer">Como ler e base de comparação</summary>
                <p className="mt-2">{m.definition}</p>
                <p className="mt-1">Base: {m.basis}</p>
              </details>
            </dd>
          </div>
          <dd className="min-w-0 sm:text-right">
            {m.value !== null ? (
              <>
                <span className="font-mono text-2xl font-bold tabular-nums">
                  {m.value.toLocaleString('pt-BR')}
                </span>
                <span className="ml-2 text-sm">{PEDAGOGICAL_INDICATOR_UNIT_LABELS[m.unit]}</span>
                <p className="text-xs text-muted-foreground">
                  Base: {m.denominator?.toLocaleString('pt-BR')}{' '}
                  {PEDAGOGICAL_INDICATOR_UNIT_LABELS[m.unit]}
                  {m.participants !== null && m.unit !== 'people'
                    ? `. Pessoas neste grupo: ${m.participants.toLocaleString('pt-BR')}`
                    : ''}
                </p>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">
                {m.status === 'small_group'
                  ? 'Protegido por grupo pequeno'
                  : m.status === 'not_applicable'
                    ? 'Não se aplica ao recorte'
                    : 'Sem dados capturados'}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
