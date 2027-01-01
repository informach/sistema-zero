'use client'

import {
  type ActivityCatalogueCursor,
  type GuardianActivityCataloguePage,
  type GuardianCatalogueLibraryPage,
  GuardianCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivitySuggestionCursor,
  type GuardianActivitySuggestion,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
} from '@sistemazero/core/activity-guidance'
import { activityLevelsReference } from '@sistemazero/core/activity-library'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { type AgeBand, nextAgeBand } from '@sistemazero/core/age-bands'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useBandNames } from '@/components/familia/band-names-provider'
import { useChildTone } from '@/components/familia/child-tone'
import { useActiveTrial } from '@/components/familia/home/trial-source'
import {
  demoHref,
  type LibraryChild,
  libraryChildHref,
  openSuggestionFor,
  suggestionAuthorLabel,
  suggestionDayLabel,
  suggestionProgressLabel,
} from '@/lib/activity-libraries'
import {
  acessoNaFicha,
  andamentoDaCrianca,
  idadeSugerida,
  nivelCurto,
  tomDaBiblioteca,
} from '@/lib/aprender-bibliotecas'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { GuidePanel } from './guide-panel'
import { libraryFetch } from './library-fetch'
import { OwnedDemos } from './owned-demos'

type Library = GuardianCatalogueLibraryPage['items'][number]
type Activity = GuardianActivityCataloguePage['items'][number]
const libraryKey = (item: Library) => item.libraryId
const activityKey = (item: Activity) => item.activityId
const suggestionKey = (item: GuardianActivitySuggestion) => item.suggestionId
/** A ficha fechada pela pessoa (no computador, sem ela a primeira atividade abre sozinha). */
const FICHA_FECHADA = '-'

/**
 * Bibliotecas de atividades de UM filho (proposta Família, Etapa 3; Mesa da família, lote 4,
 * prancha Bibliotecas). O responsável escolhe a criança pelos chips na cor dela, vê as bibliotecas
 * que a licença atual cobre (com "Incluído na sua assinatura" ou "Avulsa"), as atividades em tabela
 * (nível, idade sugerida e o andamento da criança) e, ao lado, a ficha da atividade escolhida: o
 * guia de mediação, "Sugerir para <nome>" e "Experimentar como adulto" (na própria conta, sem
 * concluir pelo filho). A sugestão não concede licença, não começa tentativa e não é tarefa
 * obrigatória: a criança a encontra no Kids, em Atividades › Para fazer. Toda autoridade é do
 * servidor.
 */
type Props = {
  viewerId: string
  kids: LibraryChild[]
  child: LibraryChild
  /** Os nomes das áreas das trilhas (slug → nome), para as etiquetas das atividades. */
  areaNames?: Readonly<Record<string, string>>
  /** A faixa de cada criança (a cor do chip); sem ela, o chip fica no marinho. */
  bands?: Readonly<Record<string, AgeBand | null>>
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
  bands = {},
  isCurrent,
}: Props & { isCurrent(): boolean }) {
  const trialId = useActiveTrial()?.sourceId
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
  // A faixa que a página já leu (`children-bands`, a mesma do resumo) dispensa o resumo.
  const knownFromPage = bands[child.id] ?? null
  const readBand = useCallback(() => {
    if (knownFromPage) bandRead.current ??= Promise.resolve(knownFromPage)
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
  }, [child.id, viewerId, knownFromPage])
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
  // A atividade da ficha. Do `lg` para cima a ficha mora na coluna ao lado (e abre a primeira da
  // tabela); no celular, só a escolhida, logo abaixo da tabela.
  const [fichaDe, setFichaDe] = useState<string | null>(null)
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
      // O servidor pagina antes de conferir a licença. Cada página exige novas consultas
      // de acesso. Na abertura, pedir só uma. A pedido da pessoa, pular as vazias em série.
      const limit = cursor ? 10 : 1
      const seen = new Set<string>()
      let after = cursor
      for (let page = 1; ; page++) {
        signal.throwIfAborted()
        if (after) seen.add(after.id)
        const result = await libraryFetch(
          `${base}?${cataloguePageQuery(after)}`,
          GuardianCataloguePageSchema,
          { signal, viewerId },
        )
        if (result.kind !== 'libraries') throw new Error('Não deu para ler as bibliotecas agora.')
        const next = result.page.nextCursor
        if (!next) return result.page
        if (next.kind !== 'libraries' || seen.has(next.id))
          throw new Error('Não deu para ler as bibliotecas agora.')
        if (result.page.items.length || page >= limit) return result.page
        after = next
      }
    },
    [base, viewerId],
  )
  const libraries = useCataloguePage<Library>(child.id, loadLibraries, libraryKey)
  // Como na prancha: a primeira biblioteca já vem aberta.
  const firstLibrary = libraries.page?.items[0] ?? null
  useEffect(() => {
    if (!library && firstLibrary) setLibrary(firstLibrary)
  }, [library, firstLibrary])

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
  const items = activities.page?.items ?? []
  const ficha =
    fichaDe === FICHA_FECHADA
      ? null
      : (items.find((item) => item.activityId === fichaDe) ??
        (wide && library ? items[0] : null) ??
        null)
  const comAndamento = items.some(
    (item) => item.learnerProgress !== undefined || openSuggestionFor(suggestions, item.activityId),
  )
  const comIdade = items.some((item) => item.suggestedAges !== undefined)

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

  const sugestoes = (
    <section aria-labelledby="sugestoes-crianca" className="flex flex-col gap-2.5">
      <h3 id="sugestoes-crianca" className="sz-h3">
        Sugestões para {child.name}
      </h3>
      {suggestionsError ? <p role="alert">{suggestionsError}</p> : null}
      {suggestions === null ? (
        suggestionsError ? null : (
          <p role="status">Lendo as sugestões...</p>
        )
      ) : suggestions.length === 0 && !suggestionPage.page?.hasMore ? (
        <p className="text-[0.9rem] text-muted-foreground">Nenhuma sugestão aberta.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {suggestions.map((suggestion) => (
            <li
              key={suggestion.suggestionId}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-border border-b py-2 last:border-b-0"
            >
              <div className="flex min-w-0 flex-1 basis-[12rem] flex-col">
                <span className="font-bold [overflow-wrap:anywhere]">
                  {activityLearnerTitle(suggestion.activityTitle)}
                </span>
                <span className="text-[0.85rem] text-muted-foreground">
                  {suggestionProgressLabel(suggestion.progress)} ·{' '}
                  {suggestionAuthorLabel(suggestion)} em{' '}
                  {suggestionDayLabel(suggestion.suggestedAt)}
                </span>
              </div>
              <button
                type="button"
                className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem]"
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
          className="sz-btn-outline min-h-11 self-start"
          disabled={suggestionPage.loading}
          onClick={() => void suggestionPage.more()}
        >
          Ver mais sugestões
        </button>
      ) : null}
    </section>
  )

  const fichaDaAtividade =
    ficha && library ? (
      <Ficha
        key={ficha.activityId}
        activity={ficha}
        library={library}
        child={child}
        viewerId={viewerId}
        open={openSuggestionFor(suggestions, ficha.activityId)}
        canSuggest={busy === null && suggestions !== null}
        onSuggest={() => void suggest(ficha)}
        onClose={() => setFichaDe(wide ? FICHA_FECHADA : null)}
      />
    ) : null

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-extrabold text-[0.9rem] text-muted-foreground">Olhando para</span>
          <nav aria-label="Escolher a criança" className="contents">
            {kids.map((kid) => (
              <ChildChip
                key={kid.id}
                kid={kid}
                band={bands[kid.id] ?? null}
                on={kid.id === child.id}
              />
            ))}
          </nav>
          {knownBand && library ? (
            <>
              <span aria-hidden className="h-7 w-px bg-border max-sm:hidden" />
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
                    className="sz-filtro min-h-11 text-[0.85rem]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>

        {message ? (
          <p
            role={message.tone === 'error' ? 'alert' : 'status'}
            className="sz-card-sm p-3 text-[0.9rem]"
          >
            {message.text}
          </p>
        ) : null}

        <section aria-labelledby="bibliotecas-crianca" className="flex flex-col gap-3">
          <h2 id="bibliotecas-crianca" className="sr-only">
            Bibliotecas de {child.name}
          </h2>
          {libraries.error ? <p role="alert">{libraries.error}</p> : null}
          {!libraries.page ? (
            libraries.error ? null : (
              <p role="status">Conferindo as bibliotecas...</p>
            )
          ) : !libraries.page.items.length && libraries.page.hasMore ? (
            <p role="status">
              {libraries.loading
                ? 'Procurando bibliotecas...'
                : `Ainda há bibliotecas a consultar. Veja quais estão liberadas para ${child.name}.`}
            </p>
          ) : !libraries.page.items.length ? (
            <div className="sz-card flex flex-col items-start gap-3 p-6">
              <p>Nenhuma biblioteca de atividades liberada para {child.name} agora.</p>
              <p className="text-[0.9rem] text-muted-foreground">
                A assinatura da família inclui todas as bibliotecas do Kids e os cursos para
                responsáveis.
              </p>
              <Link href="/pacote" prefetch={false} className="sz-btn-outline min-h-11">
                Ver o pacote
              </Link>
            </div>
          ) : (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-4 p-0 max-sm:gap-3">
              {libraries.page.items.map((item, index) => {
                const on = item.libraryId === libraryId
                return (
                  <li key={item.libraryId} className="flex">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        if (on) return
                        setLibrary(item)
                        setFichaDe(null)
                      }}
                      className={cn(
                        'sz-card flex w-full flex-col overflow-hidden p-0 text-left',
                        tomDaBiblioteca(index),
                        on && 'shadow-[0_0_0_3px_var(--parte-aprender)]',
                      )}
                    >
                      <span
                        aria-hidden
                        className="block h-[3.9rem] w-full bg-(--parte) max-sm:h-9"
                      />
                      <span className="flex flex-col items-start gap-2 px-4 py-3.5 max-sm:px-3 max-sm:py-3">
                        <b className="text-[0.95rem] [overflow-wrap:anywhere]">{item.title}</b>
                        {item.label ? (
                          <span className="text-[0.85rem] text-muted-foreground">{item.label}</span>
                        ) : null}
                        {item.access === 'included' ? (
                          <span className="sz-tag sz-tag-ok max-w-full whitespace-normal py-0.5">
                            {trialId ? 'Incluída nos 7 dias' : 'Incluída no acesso atual'}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {libraries.page?.hasMore ? (
            <button
              type="button"
              className="sz-btn-outline min-h-11 self-start"
              disabled={libraries.loading}
              onClick={() => void libraries.more()}
            >
              {libraries.page.items.length
                ? 'Ver mais bibliotecas'
                : 'Procurar bibliotecas liberadas'}
            </button>
          ) : null}
        </section>

        {library ? (
          <section
            aria-labelledby="atividades-biblioteca"
            className="@container sz-card flex min-w-0 flex-col gap-2.5 p-5 max-md:p-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="atividades-biblioteca" className="sz-h3 [overflow-wrap:anywhere]">
                {library.title}
                {knownBand && shownFilter === 'faixa' ? ` · faixa ${names.label(knownBand)}` : ''}
                {challengeBand && shownFilter === 'desafio'
                  ? ` · faixa ${names.label(challengeBand)}`
                  : ''}
              </h2>
              <span className="text-[0.85rem] text-muted-foreground">
                {library.label ?? 'Organizada por faixa e nível'}
              </span>
            </div>
            {library.description ? (
              <p className="text-[0.9rem] text-muted-foreground">{library.description}</p>
            ) : null}
            {activities.error ? <p role="alert">{activities.error}</p> : null}
            {!activities.page && !activities.error ? (
              <p role="status">Abrindo as atividades...</p>
            ) : null}
            {items.length ? (
              <table className="sz-tabela @max-lg:block">
                <thead className="@max-lg:sr-only">
                  <tr>
                    <th scope="col">Atividade</th>
                    <th scope="col">Nível</th>
                    {comIdade ? <th scope="col">Idade sugerida</th> : null}
                    {comAndamento ? <th scope="col">Para {child.name}</th> : null}
                  </tr>
                </thead>
                <tbody className="@max-lg:flex @max-lg:flex-col">
                  {items.map((activity) => {
                    const challenge = challengeBand !== null && activity.ageBand === challengeBand
                    const open = openSuggestionFor(suggestions, activity.activityId)
                    const on = ficha?.activityId === activity.activityId
                    const idade = idadeSugerida(activity.suggestedAges)
                    // Na faixa da criança o título da tabela já diz a faixa: a etiqueta só aparece
                    // quando a lista mistura faixas (desafios e todas).
                    const etiqueta =
                      activity.ageBand &&
                      (shownFilter !== 'faixa' || activity.ageBand !== knownBand)
                    return (
                      <tr
                        key={activity.activityId}
                        className={cn(
                          '@max-lg:flex @max-lg:flex-wrap @max-lg:items-center @max-lg:gap-x-3 @max-lg:gap-y-1 @max-lg:border-border @max-lg:border-b @max-lg:px-2 @max-lg:py-3',
                          on && 'bg-(--parte-aprender-suave)',
                        )}
                      >
                        <td className="@max-lg:block @max-lg:w-full @max-lg:border-0 @max-lg:p-0">
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => setFichaDe(on ? FICHA_FECHADA : activity.activityId)}
                            className="-my-2 inline-block min-h-11 py-2 text-left font-extrabold [overflow-wrap:anywhere] hover:text-(--link)"
                          >
                            {activityLearnerTitle(activity.title)}
                          </button>
                          {etiqueta || challenge ? (
                            <span className="mt-1 flex flex-wrap gap-1.5">
                              {challenge ? (
                                <span className="sz-tag sz-tag-estrela">Desafio</span>
                              ) : null}
                              {etiqueta && activity.ageBand ? (
                                <span className="sz-tag">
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
                        </td>
                        <td className="@max-lg:border-0 @max-lg:p-0 @max-lg:text-[0.85rem] @max-lg:text-muted-foreground">
                          <span className="sr-only @max-lg:not-sr-only">Nível </span>
                          {nivelCurto(activity.levels) ?? '—'}
                        </td>
                        {comIdade ? (
                          <td className="@max-lg:border-0 @max-lg:p-0 @max-lg:text-[0.85rem] @max-lg:text-muted-foreground">
                            {idade ?? '—'}
                          </td>
                        ) : null}
                        {comAndamento ? (
                          <td className="@max-lg:border-0 @max-lg:p-0">
                            {open ? (
                              <span className="sz-tag sz-tag-azul">Sugerida</span>
                            ) : activity.learnerProgress ? (
                              <span className="text-[0.85rem] text-muted-foreground">
                                {andamentoDaCrianca(activity.learnerProgress)}
                              </span>
                            ) : null}
                          </td>
                        ) : null}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : null}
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
                className="sz-btn-outline min-h-11 self-start"
                disabled={activities.loading}
                onClick={() => void activities.more()}
              >
                Ver mais atividades
              </button>
            ) : null}
          </section>
        ) : null}

        {!wide && fichaDaAtividade ? (
          <div className="sz-card flex flex-col gap-3.5 p-5 max-md:p-4">{fichaDaAtividade}</div>
        ) : null}

        <OwnedDemos
          viewerId={viewerId}
          child={child}
          libraryNames={Object.fromEntries(
            (libraries.page?.items ?? []).map((item) => [item.libraryId, item.title]),
          )}
        />

        {wide ? null : (
          <div className="sz-card flex flex-col gap-3 p-5 max-md:p-4">{sugestoes}</div>
        )}
      </div>
      {wide ? (
        <aside
          aria-label="Ficha da atividade"
          className="sz-card sticky top-4 flex flex-col gap-3.5 p-5"
        >
          {fichaDaAtividade ?? (
            <p className="text-[0.9rem] text-muted-foreground">
              Escolha uma atividade na tabela para ver a ficha aqui, sem sair da lista.
            </p>
          )}
          <hr className="m-0 h-px border-0 bg-border" />
          {sugestoes}
        </aside>
      ) : null}
    </div>
  )
}

/** O chip da criança na cor da faixa dela (o nome sempre junto: a cor nunca é a única pista). */
function ChildChip({ kid, band, on }: { kid: LibraryChild; band: AgeBand | null; on: boolean }) {
  const tone = useChildTone(band)
  return (
    <Link
      href={libraryChildHref(FAMILIA_ROUTES.bibliotecas, kid.id)}
      prefetch={false}
      aria-current={on ? 'page' : undefined}
      className="sz-filtro min-h-11 text-[0.85rem]"
      style={tone}
    >
      <span
        aria-hidden
        className={cn(
          'size-2 shrink-0 rounded-full',
          on ? 'bg-(--pen-cartao)' : 'bg-(--faixa,var(--parte-conta))',
        )}
      />
      {kid.name}
    </Link>
  )
}

/**
 * A ficha da atividade escolhida (prancha Bibliotecas, coluna da direita): nível, referência BNCC,
 * idade sugerida e a biblioteca, o guia de mediação (lido só aqui), "Sugerir para <nome>" e
 * "Experimentar como adulto".
 */
function Ficha({
  activity,
  library,
  child,
  viewerId,
  open,
  canSuggest,
  onSuggest,
  onClose,
}: {
  activity: Activity
  library: Library
  child: LibraryChild
  viewerId: string
  open: GuardianActivitySuggestion | null
  canSuggest: boolean
  onSuggest(): void
  /** A ficha fecha e a tabela continua. */
  onClose(): void
}) {
  const idade = idadeSugerida(activity.suggestedAges)
  const acesso = acessoNaFicha(library.access)
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="sz-kicker">Atividade {activity.number}</span>
        <button
          type="button"
          className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem]"
          aria-label="Fechar a ficha"
          onClick={onClose}
        >
          Fechar
        </button>
      </div>
      <h2 className="sz-h2 [overflow-wrap:anywhere]">{activityLearnerTitle(activity.title)}</h2>
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 text-[0.9rem]">
        {activity.levels ? (
          <>
            <dt className="font-extrabold text-muted-foreground">Nível</dt>
            <dd className="m-0">{nivelCurto(activity.levels)}</dd>
            <dt className="font-extrabold text-muted-foreground">BNCC</dt>
            <dd className="m-0">{activityLevelsReference(activity.levels)}</dd>
          </>
        ) : null}
        {idade ? (
          <>
            <dt className="font-extrabold text-muted-foreground">Idade sugerida</dt>
            <dd className="m-0">{idade}</dd>
          </>
        ) : null}
        <dt className="font-extrabold text-muted-foreground">Biblioteca</dt>
        <dd className="m-0 [overflow-wrap:anywhere]">
          {library.title}
          {library.label ? ` · ${library.label}` : ''}
          {acesso ? ` · ${acesso}` : ''}
        </dd>
      </dl>
      <section aria-labelledby="guia-da-ficha" className="sz-flat flex flex-col gap-2 p-4">
        <h3 id="guia-da-ficha" className="font-extrabold">
          Guia de mediação
        </h3>
        <GuidePanel
          viewerId={viewerId}
          childId={child.id}
          libraryId={library.libraryId}
          activityId={activity.activityId}
          semResumo
        />
      </section>
      {open ? (
        <p className="sz-flat p-3 font-bold text-[0.9rem]">
          Sugerida para {child.name} · {suggestionProgressLabel(open.progress)}
        </p>
      ) : (
        <button
          type="button"
          className="sz-btn min-h-11"
          disabled={!canSuggest}
          onClick={onSuggest}
        >
          Sugerir para {child.name}
        </button>
      )}
      <Link
        href={demoHref(FAMILIA_ROUTES.experimentar, {
          childId: child.id,
          revisionId: activity.revisionId,
        })}
        prefetch={false}
        className="sz-btn-outline min-h-11"
      >
        Experimentar como adulto
      </Link>
      <p className="text-[0.85rem] text-muted-foreground">
        Sugerir não vira tarefa: {child.name} vê a sugestão no Kids, em Atividades, e escolhe se
        quer fazer. Experimentar fica na sua conta e nada conta como trabalho de {child.name}.
      </p>
    </>
  )
}
