'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCatalogueLibraryPage,
  type ActivityCataloguePage,
  GuardianCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivitySuggestionCursor,
  type GuardianActivitySuggestion,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
} from '@sistemazero/core/activity-guidance'
import { activityLevelsLabel, activityLevelsReference } from '@sistemazero/core/activity-library'
import { type AgeBand, nextAgeBand } from '@sistemazero/core/age-bands'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useBandNames } from '@/components/familia/band-names-provider'
import {
  demoHref,
  type LibraryChild,
  libraryChildHref,
  openSuggestionFor,
  suggestionAuthorLabel,
  suggestionDayLabel,
  suggestionProgressLabel,
} from '@/lib/activity-libraries'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { GuidePanel } from './guide-panel'
import { libraryFetch } from './library-fetch'
import { OwnedDemos } from './owned-demos'

type Library = ActivityCatalogueLibraryPage['items'][number]
type Activity = ActivityCataloguePage['items'][number]
const libraryKey = (item: Library) => item.libraryId
const activityKey = (item: Activity) => item.activityId
const suggestionKey = (item: GuardianActivitySuggestion) => item.suggestionId

/**
 * Bibliotecas de atividades de UM filho (proposta Família, Etapa 3). O responsável consulta as
 * bibliotecas que a licença atual da criança cobre, abre o guia de mediação, experimenta a
 * atividade na própria conta ("Experimentar como adulto", sem concluir pelo filho) e sugere.
 * A sugestão não concede licença, não começa tentativa e não é tarefa obrigatória: a criança a
 * encontra no Kids, em Atividades › Para fazer. Toda autoridade é do servidor.
 */
type Props = {
  viewerId: string
  kids: LibraryChild[]
  child: LibraryChild
  /** Os nomes das áreas das trilhas (slug → nome), para as etiquetas das atividades. */
  areaNames?: Readonly<Record<string, string>>
}

/** Trilhas por faixa (U2, prancha Fam-Sugerir): o filtro das atividades pela faixa do filho. */
type BandFilter = 'faixa' | 'desafio' | 'todas'

/**
 * O filtro que o servidor aplica: "Da faixa" = a faixa e as livres; "Desafios" = só a faixa
 * seguinte; "Todas as atividades" = sem filtro (`null`, também sem faixa seguinte).
 */
export function bandQuery(
  band: AgeBand,
  filter: BandFilter,
): { band: AgeBand; mode: 'faixa' | 'desafio' } | null {
  if (filter === 'faixa') return { band, mode: 'faixa' }
  const next = filter === 'desafio' ? nextAgeBand(band) : null
  return next ? { band: next, mode: 'desafio' } : null
}
export function LibrariesClient(props: Props) {
  const scope = `${props.viewerId}:${props.child.id}`
  const epoch = useRef({ scope })
  if (epoch.current.scope !== scope) epoch.current = { scope }
  const captured = epoch.current
  const isCurrent = useCallback(() => epoch.current === captured, [captured])
  return <ViewerLibrariesClient key={scope} {...props} isCurrent={isCurrent} />
}
function ViewerLibrariesClient({
  viewerId,
  kids,
  child,
  areaNames = {},
  isCurrent,
}: Props & { isCurrent(): boolean }) {
  const names = useBandNames()
  const active = useRef(true)
  const current = useCallback(() => active.current && isCurrent(), [isCurrent])
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  const base = `/api/familia/children/${child.id}/bibliotecas`
  // A faixa do filho (só a dele, do resumo dos pais): o filtro e a etiqueta "Desafio" (a faixa
  // seguinte). As atividades esperam a faixa, para a lista não encolher quando ela chegar.
  const [band, setBand] = useState<AgeBand | null | 'loading'>('loading')
  const bandRead = useRef<Promise<AgeBand | null> | null>(null)
  const readBand = useCallback(() => {
    bandRead.current ??= libraryFetch(
      `/api/familia/children/${child.id}/dashboard`,
      ParentDashboardSchema,
      {
        viewerId,
      },
    ).then(
      (dashboard) => dashboard.band.band,
      () => null,
    )
    return bandRead.current
  }, [child.id, viewerId])
  useLayoutEffect(() => {
    void readBand().then((known) => {
      if (current()) setBand(known)
    })
  }, [readBand, current])
  const knownBand = band === 'loading' ? null : band
  const challengeBand = knownBand ? nextAgeBand(knownBand) : null
  const [filter, setFilter] = useState<BandFilter>('faixa')
  const shownFilter: BandFilter = knownBand ? filter : 'todas'
  const [library, setLibrary] = useState<Library | null>(null)
  const [guideOf, setGuideOf] = useState<string | null>(null)
  // Do `lg` para cima a ficha mora na coluna ao lado (uma leitura só, no lugar certo).
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const update = () => setWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const loadSuggestionPage = useCallback(
    async (cursor: ActivitySuggestionCursor | null, signal: AbortSignal) => {
      const result = await libraryFetch(
        `${base}/sugestoes?${cataloguePageQuery(cursor)}`,
        GuardianActivitySuggestionListSchema,
        { viewerId, signal },
      )
      return { items: result.suggestions, hasMore: result.hasMore, nextCursor: result.nextCursor }
    },
    [base, viewerId],
  )
  const suggestionPage = useCataloguePage<
    GuardianActivitySuggestion,
    undefined,
    ActivitySuggestionCursor
  >(`${viewerId}:${child.id}`, loadSuggestionPage, suggestionKey)
  const suggestions = suggestionPage.page?.items ?? null
  const suggestionsError = suggestionPage.error
  const loadSuggestions = suggestionPage.reload

  const loadLibraries = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      const result = await libraryFetch(
        `${base}?${cataloguePageQuery(cursor)}`,
        GuardianCataloguePageSchema,
        { signal, viewerId },
      )
      if (result.kind !== 'libraries') throw new Error('Não deu para ler as bibliotecas agora.')
      return result.page
    },
    [base, viewerId],
  )
  const libraries = useCataloguePage<Library>(child.id, loadLibraries, libraryKey)

  const libraryId = library?.libraryId ?? null
  const loadActivities = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      if (!libraryId) return { items: [], hasMore: false, nextCursor: null }
      const query = cataloguePageQuery(cursor)
      query.set('libraryId', libraryId)
      const known = await readBand()
      const wanted = known ? bandQuery(known, filter) : null
      if (wanted) {
        query.set('band', wanted.band)
        query.set('bandMode', wanted.mode)
      }
      const result = await libraryFetch(`${base}?${query}`, GuardianCataloguePageSchema, {
        signal,
        viewerId,
      })
      if (result.kind !== 'activities' || result.libraryId !== libraryId)
        throw new Error('Não deu para ler as atividades agora.')
      return result.page
    },
    [base, libraryId, viewerId, readBand, filter],
  )
  const activities = useCataloguePage<Activity>(
    `${child.id}:${libraryId}:${filter}`,
    loadActivities,
    activityKey,
  )

  async function suggest(activity: Activity) {
    if (!current()) return
    setBusy(activity.activityId)
    setMessage(null)
    try {
      await libraryFetch(`${base}/sugestoes`, GuardianActivitySuggestionSchema, {
        method: 'POST',
        viewerId,
        body: { operationId: crypto.randomUUID(), revisionId: activity.revisionId },
      })
      if (!current()) return
      setMessage({
        tone: 'info',
        text: `Sugerida. ${child.name} encontra a atividade no Kids, em Atividades › Para fazer.`,
      })
      await loadSuggestions()
    } catch (error) {
      if (!current()) return
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      if (current()) setBusy(null)
    }
  }

  async function withdraw(suggestion: GuardianActivitySuggestion) {
    if (!current()) return
    setBusy(suggestion.suggestionId)
    setMessage(null)
    try {
      await libraryFetch(
        `${base}/sugestoes/${suggestion.suggestionId}/retirar`,
        GuardianActivitySuggestionSchema,
        { method: 'POST', viewerId, body: { operationId: crypto.randomUUID() } },
      )
      if (!current()) return
      setMessage({ tone: 'info', text: 'Sugestão retirada.' })
      await loadSuggestions()
    } catch (error) {
      if (!current()) return
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      if (current()) setBusy(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {kids.length > 1 ? (
        <nav aria-label="Escolher a criança" className="flex flex-wrap gap-2">
          {kids.map((kid) => (
            <Link
              key={kid.id}
              href={libraryChildHref(FAMILIA_ROUTES.bibliotecas, kid.id)}
              prefetch={false}
              aria-current={kid.id === child.id ? 'page' : undefined}
              className={cn('sz-chip min-h-11 px-4', kid.id === child.id && 'sz-chip-acao')}
            >
              {kid.name}
            </Link>
          ))}
        </nav>
      ) : null}

      {message ? (
        <p role={message.tone === 'error' ? 'alert' : 'status'} className="sz-card-sm p-3 text-sm">
          {message.text}
        </p>
      ) : null}

      <OwnedDemos viewerId={viewerId} child={child} />

      <section aria-labelledby="bibliotecas-crianca" className="flex flex-col gap-3">
        <h2 id="bibliotecas-crianca" className="sz-h3">
          Bibliotecas de {child.name}
        </h2>
        {libraries.error ? <p role="alert">{libraries.error}</p> : null}
        {!libraries.page ? (
          libraries.error ? null : (
            <p role="status">Conferindo as bibliotecas...</p>
          )
        ) : libraries.page.items.length === 0 && !libraries.page.hasMore ? (
          <div className="sz-card flex flex-col items-start gap-3 p-6">
            <p>Nenhuma biblioteca de atividades liberada para {child.name} agora.</p>
            <p className="text-muted-foreground text-sm">
              A assinatura do pacote inclui todas as bibliotecas para as crianças da família. Quem
              não assina pode comprar uma biblioteca avulsa.
            </p>
            <Link href="/pacote" prefetch={false} className="sz-btn-outline">
              Ver o pacote
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {libraries.page.items.map((item) => {
              const active = item.libraryId === libraryId
              return (
                <li key={item.libraryId}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setLibrary(active ? null : item)
                      setGuideOf(null)
                    }}
                    className={cn(
                      'sz-card flex w-full flex-col gap-1 p-5 text-left',
                      active && 'outline-3 outline-(--menu-ativo)',
                    )}
                  >
                    <span className="sz-h4">{item.title}</span>
                    {item.description ? (
                      <span className="text-muted-foreground text-sm">{item.description}</span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {libraries.page?.hasMore ? (
          <button
            type="button"
            className="sz-btn-outline self-start"
            disabled={libraries.loading}
            onClick={() => void libraries.more()}
          >
            Ver mais bibliotecas
          </button>
        ) : null}
      </section>

      {library ? (
        <section aria-labelledby="atividades-biblioteca" className="flex flex-col gap-3">
          <h2 id="atividades-biblioteca" className="sz-h3">
            Atividades de {library.title}
          </h2>
          {activities.error ? <p role="alert">{activities.error}</p> : null}
          {!activities.page && !activities.error ? (
            <p role="status">Abrindo as atividades...</p>
          ) : null}
          {knownBand ? (
            <div
              role="group"
              aria-label="Quais atividades mostrar"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  ['faixa', `Da faixa de ${child.name}`],
                  ...(challengeBand ? [['desafio', 'Desafios'] as const] : []),
                  ['todas', 'Todas as atividades'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={shownFilter === value}
                  onClick={() => setFilter(value)}
                  className={cn(
                    'inline-flex min-h-[2.4rem] items-center rounded-full px-4 font-bold text-[0.9rem]',
                    shownFilter === value
                      ? 'bg-primary text-primary-foreground'
                      : 'border-2 border-border bg-card text-foreground',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          {/* Realizador (12/12/2026): no computador a ficha abre ao lado da lista, sem trocar de
              tela; no celular continua dentro do cartão. */}
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
            <ul className="flex flex-col gap-3">
              {activities.page?.items.map((activity) => {
                const challenge = challengeBand !== null && activity.ageBand === challengeBand
                const open = openSuggestionFor(suggestions, activity.activityId)
                const guideOpen = guideOf === activity.activityId
                return (
                  <li
                    key={activity.activityId}
                    className={cn(
                      'sz-card flex flex-col gap-3 p-5',
                      challenge && 'border-2 border-[#c98c00] border-dashed bg-[#fffaf0]',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="sz-kicker">Atividade {activity.number}</span>
                        {activity.levels ? (
                          <span className="text-sm font-bold">
                            {activityLevelsLabel(activity.levels)} · referência BNCC:{' '}
                            {activityLevelsReference(activity.levels)}
                          </span>
                        ) : null}
                        <h3 className="sz-h4">{activity.title}</h3>
                        {activity.ageBand || challenge ? (
                          <span className="flex flex-wrap gap-2">
                            {challenge ? (
                              <span className="rounded-full bg-(--sz-kids-amarelo,#ffc02e) px-2.5 py-0.5 font-extrabold text-[#0f1a33] text-xs">
                                Desafio
                              </span>
                            ) : null}
                            {activity.ageBand ? (
                              <span className="rounded-full bg-(--acao-tint) px-2.5 py-0.5 font-bold text-xs">
                                {[
                                  activity.learningArea ? areaNames[activity.learningArea] : null,
                                  names.label(activity.ageBand),
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                        <p className="text-muted-foreground text-sm">
                          {open
                            ? `Sugerida para ${child.name} · ${suggestionProgressLabel(open.progress)}`
                            : `Disponível para sugerir a ${child.name}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="sz-btn-outline sz-btn-sm"
                          aria-expanded={guideOpen}
                          onClick={() => setGuideOf(guideOpen ? null : activity.activityId)}
                        >
                          Guia de mediação
                        </button>
                        <Link
                          href={demoHref(FAMILIA_ROUTES.experimentar, {
                            childId: child.id,
                            revisionId: activity.revisionId,
                          })}
                          prefetch={false}
                          className="sz-btn-outline sz-btn-sm"
                        >
                          Experimentar como adulto
                        </Link>
                        {open ? null : (
                          <button
                            type="button"
                            className="sz-btn sz-btn-sm"
                            disabled={busy !== null || suggestions === null}
                            onClick={() => void suggest(activity)}
                          >
                            Sugerir para {child.name}
                          </button>
                        )}
                      </div>
                    </div>
                    {guideOpen && !wide ? (
                      <GuidePanel
                        viewerId={viewerId}
                        childId={child.id}
                        libraryId={library.libraryId}
                        activityId={activity.activityId}
                      />
                    ) : null}
                  </li>
                )
              })}
            </ul>
            {wide ? (
              <aside
                aria-label="Ficha ao lado"
                className="sz-card sticky top-4 flex flex-col gap-3 p-5"
              >
                {guideOf ? (
                  <GuidePanel
                    key={guideOf}
                    viewerId={viewerId}
                    childId={child.id}
                    libraryId={library.libraryId}
                    activityId={guideOf}
                  />
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Escolha "Guia de mediação" numa atividade para ver a ficha aqui, sem sair da
                    lista.
                  </p>
                )}
              </aside>
            ) : null}
          </div>
          {activities.page && !activities.page.items.length && !activities.page.hasMore ? (
            <p role="status">
              {shownFilter === 'todas'
                ? 'Nenhuma atividade publicada nesta biblioteca ainda.'
                : shownFilter === 'desafio'
                  ? 'Nenhum desafio da faixa seguinte nesta biblioteca. Veja em Todas as atividades.'
                  : `Nenhuma atividade da faixa de ${child.name} nesta biblioteca. Veja em Todas as atividades.`}
            </p>
          ) : null}
          {activities.page?.hasMore ? (
            <button
              type="button"
              className="sz-btn-outline self-start"
              disabled={activities.loading}
              onClick={() => void activities.more()}
            >
              Ver mais atividades
            </button>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="sugestoes-crianca" className="flex flex-col gap-3">
        <h2 id="sugestoes-crianca" className="sz-h3">
          Sugestões para {child.name}
        </h2>
        <p className="text-muted-foreground text-sm">
          {child.name} encontra as sugestões no Kids, em Atividades › Para fazer. Sugerir não
          obriga: a criança escolhe quando fazer.
        </p>
        {suggestionsError ? <p role="alert">{suggestionsError}</p> : null}
        {suggestions === null ? (
          suggestionsError ? null : (
            <p role="status">Lendo as sugestões...</p>
          )
        ) : suggestions.length === 0 && !suggestionPage.page?.hasMore ? (
          <p className="text-sm">Nenhuma sugestão aberta.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {suggestions.map((suggestion) => (
              <li
                key={suggestion.suggestionId}
                className="sz-card-sm flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-bold">{suggestion.activityTitle}</span>
                  <span className="text-muted-foreground text-sm">
                    {suggestionProgressLabel(suggestion.progress)} ·{' '}
                    {suggestionAuthorLabel(suggestion)} em{' '}
                    {suggestionDayLabel(suggestion.suggestedAt)}
                  </span>
                </div>
                <button
                  type="button"
                  className="sz-btn-quiet sz-btn-sm"
                  disabled={busy !== null}
                  onClick={() => void withdraw(suggestion)}
                >
                  Retirar sugestão
                </button>
              </li>
            ))}
          </ul>
        )}
        {suggestionPage.page?.hasMore ? (
          <button
            type="button"
            className="sz-btn-outline self-start"
            disabled={suggestionPage.loading}
            onClick={() => void suggestionPage.more()}
          >
            Ver mais sugestões
          </button>
        ) : null}
      </section>
    </div>
  )
}
