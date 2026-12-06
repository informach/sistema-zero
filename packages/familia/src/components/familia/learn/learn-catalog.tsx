'use client'

import { Bookmark, BookOpen, Search, SearchX } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { CatalogCourseCard } from '@/components/community/catalog-course-card'
import { CatalogFilterBar } from '@/components/community/catalog-filter-bar'
import { cn } from '@/lib/cn'
import { lockedCourseLink } from '@/lib/continuity'
import {
  levelLabel,
  summarizeTrack,
  TRACKS,
  type TrackSummary,
  trackLabel,
} from '@/lib/course-levels'
import {
  continueWatching,
  type EditorialShelf,
  type LearnCourse,
  type LearnTab,
  parentShelf,
  readLearnTab,
  type SavedCourseRef,
  savedShelf,
  trackCourses,
} from '@/lib/learn-shelves'
import { type CatalogFilters, useCatalogFilters } from '@/lib/use-catalog-filters'
import { Shelf, ShelfItem } from './shelf'
import { ShelfCourseCard } from './shelf-course-card'

const TAB_LABELS: Record<LearnTab, string> = {
  todas: 'Todas as trilhas',
  'trilha-2d': trackLabel('2d'),
  'trilha-3d': trackLabel('3d'),
  'minha-lista': 'Minha lista',
}

const trackHref = (track: string) => `/aprender/trilhas/${track}`

/**
 * O Aprender em prateleiras (proposta Família 1.8, tela "Aprender"): a busca no alto, as abas
 * (todas as trilhas, uma por trilha que tem curso e Minha lista) e as prateleiras. Na aba de todas:
 * "Continue assistindo", "Minha lista", as trilhas editoriais (uma prateleira por trilha da
 * autoria, "Ver trilha" abre o objetivo e a sequência sugerida), as trilhas 2D e 3D e "Todos os
 * cursos" com os filtros. Com uma busca, as prateleiras saem e ficam os resultados. A busca, o
 * acesso e a ordem são do MESMO hook (`?q=&acesso=&ordem=`); a aba é `?aba=`. Só dados do
 * catálogo, de Meus cursos, da lista e das trilhas publicadas: nada de duração ou professor.
 */
export function LearnCatalog({
  courses,
  saved,
  editorial = [],
}: {
  courses: LearnCourse[]
  /** Os salvos, do mais novo ao mais antigo; `null` quando a lista não pôde ser lida agora. */
  saved: readonly SavedCourseRef[] | null
  /** As trilhas editoriais já casadas com o catálogo (`editorialShelves`); vazia sem leitura. */
  editorial?: readonly EditorialShelf[]
}) {
  const searchParams = useSearchParams()
  const tab = readLearnTab(searchParams.get('aba'))
  const { filters, filtered, setFilter, clearFilters, hasActiveFilters } =
    useCatalogFilters(courses)
  const [savedIds, setSavedIds] = useState<string[]>(() => (saved ?? []).map((ref) => ref.courseId))
  const savedSet = useMemo(() => new Set(savedIds), [savedIds])
  const onSavedChange = useCallback((courseId: string, next: boolean) => {
    setSavedIds((current) => {
      const without = current.filter((id) => id !== courseId)
      return next ? [courseId, ...without] : without
    })
  }, [])

  const tracks = useMemo(
    () =>
      TRACKS.map((track) => summarizeTrack(trackCourses(courses), track)).filter(
        (summary) => summary.courses.length > 0,
      ),
    [courses],
  )
  const forParents = useMemo(() => parentShelf(courses), [courses])
  const tabs: LearnTab[] = [
    'todas',
    ...tracks.map((summary) => `trilha-${summary.track}` as LearnTab),
    'minha-lista',
  ]
  const watching = useMemo(() => continueWatching(courses), [courses])
  const mine = useMemo(
    () =>
      savedShelf(
        savedIds.map((courseId) => ({ courseId })),
        courses,
      ),
    [savedIds, courses],
  )
  const searching = filters.q.trim().length > 0

  const card = (course: LearnCourse) => (
    <ShelfCourseCard
      course={course}
      saved={savedSet.has(course.courseId)}
      onSavedChange={onSavedChange}
    />
  )
  const shelfItems = (list: readonly LearnCourse[]) =>
    list.map((course) => <ShelfItem key={course.courseSlug}>{card(course)}</ShelfItem>)
  const grid = (list: readonly LearnCourse[]) => (
    <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {list.map((course) => (
        <li key={course.courseSlug}>{card(course)}</li>
      ))}
    </ul>
  )

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5">
        <label className="flex min-h-[3.2rem] w-full max-w-xl items-center gap-3 rounded-full border-2 border-input bg-card px-5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--ring)">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="sr-only">Buscar curso</span>
          <input
            type="search"
            value={filters.q}
            onChange={(event) => setFilter('q', event.target.value)}
            placeholder="Buscar curso pelo nome"
            className="min-w-0 flex-1 bg-transparent py-2 text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
        {searching ? null : (
          <nav aria-label="Seções do Aprender" className="-mx-1 overflow-x-auto px-1 pb-1">
            <ul className="flex w-max gap-2">
              {tabs.map((value) => {
                const current = value === tab
                return (
                  <li key={value}>
                    <Link
                      href={value === 'todas' ? '/aprender' : `/aprender?aba=${value}`}
                      prefetch={false}
                      scroll={false}
                      aria-current={current ? 'page' : undefined}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-bold whitespace-nowrap no-underline transition-colors',
                        current
                          ? 'bg-(--acao-tint) text-(--acao-texto)'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {value === 'minha-lista' ? <Bookmark className="size-4" aria-hidden /> : null}
                      {TAB_LABELS[value]}
                      {value === 'minha-lista' && savedIds.length > 0 ? (
                        <span className="text-[0.85rem] font-normal">({savedIds.length})</span>
                      ) : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        )}
      </div>

      {searching ? (
        <section aria-labelledby="resultados" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="resultados" className="sz-h3">
              Resultados para “{filters.q.trim()}”
            </h2>
            <span aria-live="polite" className="text-[0.9rem] text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? 'curso' : 'cursos'}
            </span>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={<SearchX className="size-9" aria-hidden />}>
              <p>Nenhum curso encontrado com esse nome.</p>
              <button type="button" onClick={clearFilters} className="sz-btn-outline sz-btn-sm">
                Limpar a busca
              </button>
            </EmptyState>
          ) : (
            grid(filtered)
          )}
        </section>
      ) : tab === 'minha-lista' ? (
        <section aria-labelledby="minha-lista" className="flex flex-col gap-5">
          <h2 id="minha-lista" className="sz-h3">
            Minha lista
          </h2>
          {saved === null ? (
            <EmptyState icon={<Bookmark className="size-9" aria-hidden />}>
              <p>
                Não conseguimos abrir a sua lista agora. Recarregue a página para tentar de novo.
              </p>
            </EmptyState>
          ) : mine.length === 0 ? (
            <EmptyState icon={<Bookmark className="size-9" aria-hidden />}>
              <p className="font-bold text-foreground">A sua lista está vazia</p>
              <p>
                Toque em “Minha lista” na capa de um curso para guardá-lo aqui. Só você vê esta
                lista.
              </p>
            </EmptyState>
          ) : (
            grid(mine)
          )}
        </section>
      ) : tab === 'todas' ? (
        <>
          {watching.length > 0 ? (
            <Shelf id="continue-assistindo" title="Continue assistindo" count={watching.length}>
              {shelfItems(watching)}
            </Shelf>
          ) : null}
          {mine.length > 0 ? (
            <Shelf
              id="prateleira-minha-lista"
              title="Minha lista"
              count={mine.length}
              action={<ShelfLink href="/aprender?aba=minha-lista">Ver tudo</ShelfLink>}
            >
              {shelfItems(mine)}
            </Shelf>
          ) : null}
          {editorial.map((shelf) => (
            <Shelf
              key={shelf.id}
              id={`trilha-editorial-${shelf.id}`}
              title={shelf.name}
              count={shelf.courses.length}
              action={<ShelfLink href={trackHref(shelf.id)}>Ver trilha</ShelfLink>}
            >
              {shelfItems(shelf.courses)}
            </Shelf>
          ))}
          {forParents.length > 0 ? (
            <Shelf id="para-pais" title="Para pais" count={forParents.length}>
              {shelfItems(forParents)}
            </Shelf>
          ) : null}
          {tracks.map((summary) => (
            <Shelf
              key={summary.track}
              id={`trilha-${summary.track}`}
              title={trackLabel(summary.track)}
              count={summary.courses.length}
              action={<ShelfLink href={trackHref(summary.track)}>Ver trilha</ShelfLink>}
            >
              {shelfItems(summary.levels.flatMap((level) => level.courses))}
            </Shelf>
          ))}
          <AllCourses
            total={courses.length}
            filtered={filtered}
            filters={filters}
            setFilter={setFilter}
            clearFilters={clearFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </>
      ) : (
        <TrackTab tab={tab} tracks={tracks} shelfItems={shelfItems} />
      )}
    </div>
  )
}

/** A aba de uma trilha: uma prateleira por nível, na ordem da trilha, e o link para a trilha. */
function TrackTab({
  tab,
  tracks,
  shelfItems,
}: {
  tab: LearnTab
  tracks: TrackSummary<LearnCourse>[]
  shelfItems: (list: readonly LearnCourse[]) => ReactNode
}) {
  const summary = tracks.find((item) => `trilha-${item.track}` === tab)
  if (!summary)
    return (
      <EmptyState icon={<BookOpen className="size-9" aria-hidden />}>
        <p>Esta trilha ainda não tem curso publicado.</p>
      </EmptyState>
    )
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          {summary.done} de {summary.courses.length}{' '}
          {summary.courses.length === 1 ? 'curso concluído' : 'cursos concluídos'} nesta trilha.
        </p>
        <Link href={trackHref(summary.track)} prefetch={false} className="sz-btn-outline sz-btn-sm">
          Ver a trilha nível por nível
        </Link>
      </div>
      {summary.levels.map((level) => (
        <Shelf
          key={level.level}
          id={`nivel-${summary.track}-${level.level}`}
          title={levelLabel(level.level)}
          count={level.courses.length}
        >
          {shelfItems(level.courses)}
        </Shelf>
      ))}
    </>
  )
}

/** "Todos os cursos" (direção de arte de 18/10/2026): a contagem, os filtros e os cartões deitados. */
function AllCourses({
  total,
  filtered,
  filters,
  setFilter,
  clearFilters,
  hasActiveFilters,
}: {
  total: number
  filtered: LearnCourse[]
  filters: CatalogFilters
  setFilter: (name: keyof CatalogFilters, value: string) => void
  clearFilters: () => void
  hasActiveFilters: boolean
}) {
  const noun = total === 1 ? 'curso' : 'cursos'
  const count = hasActiveFilters ? `${filtered.length} de ${total} ${noun}` : `${total} ${noun}`
  return (
    <section aria-labelledby="todos-os-cursos" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="todos-os-cursos" className="sz-h2">
          Todos os cursos
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <span aria-live="polite" className="text-[0.85rem] text-muted-foreground">
            {count}
          </span>
          {hasActiveFilters && filtered.length > 0 ? (
            <button type="button" onClick={clearFilters} className="sz-btn-quiet sz-btn-sm">
              Limpar filtros
            </button>
          ) : null}
        </div>
      </div>
      <CatalogFilterBar filters={filters} onChange={setFilter} />
      {filtered.length === 0 ? (
        <EmptyState icon={<SearchX className="size-9" aria-hidden />}>
          <p>Nenhum curso encontrado com esses filtros.</p>
          <button type="button" onClick={clearFilters} className="sz-btn-outline sz-btn-sm">
            Limpar filtros
          </button>
        </EmptyState>
      ) : (
        <ul className="grid gap-6 lg:grid-cols-2">
          {filtered.map((course) => (
            <li key={course.courseSlug}>
              <CatalogCourseCard
                course={course}
                progress={course.progress}
                locked={lockedCourseLink(course)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ShelfLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      className="inline-flex min-h-11 items-center font-bold text-(--link) no-underline hover:underline"
    >
      {children}
    </Link>
  )
}

function EmptyState({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center text-muted-foreground">
      {icon}
      {children}
    </div>
  )
}
