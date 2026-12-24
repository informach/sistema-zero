'use client'

import { parentSchoolCourse } from '@sistemazero/core/course/parent-school'
import { applyCatalogSort } from '@sistemazero/member-shell/lib/catalog-sort'
import { BookOpen, Search, SearchX } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { PageBand, PageBody, type PartTone } from '@/components/community/page'
import {
  AcaoDoCurso,
  AndamentoNaTabela,
  BOTAO_PEQUENO,
  Cadeado,
  CapasDoAprender,
  ContinueAssistindo,
  MinhaListaCartao,
  PontoDoCurso,
  TrilhasParaVoce,
} from '@/components/familia/aprender/cursos/aprender-blocos'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { TrilhaDasCriancas } from '@/components/familia/learn/children-band-cards'
import { LearnTabs } from '@/components/familia/learn/learn-tabs'
import {
  type AprenderData,
  aulasDoCurso,
  cursosParaVoce,
  type FiltroDeAcesso,
  filtrarPorAcesso,
  filtroDeAcesso,
  ordemDosCursos,
  tonsDosCursos,
} from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { type LearnCourse, savedShelf } from '@/lib/learn-shelves'
import { useCatalogFilters } from '@/lib/use-catalog-filters'

/** A frase do cabeçalho, a do Realizador (Guia de Perfis Pedagógicos). */
const TITULO = 'Construa a partir do seu objetivo'
const APOIO =
  'Cada pessoa no seu ritmo. Comece por um curso, siga uma trilha ou retome de onde parou.'

const FILTROS: readonly { value: FiltroDeAcesso; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'liberados', label: 'Incluídos' },
  { value: 'lista', label: 'Na minha lista' },
]

/**
 * O Aprender (Mesa da família, lote 4, prancha Aprender): o cabeçalho azul com a busca, as cinco
 * abas, "Continue assistindo" (o curso largo com a anotação e o da coluna), "Trilhas para você",
 * "Cursos para você" em capas, "Minha lista" e "A trilha das crianças" lado a lado e a tabela
 * "Todos os cursos" com os filtros em linha. A busca, o acesso e a ordem moram na URL
 * (`?q=&acesso=&ordem=`, o hook `useCatalogFilters`); com uma busca, os blocos de cima saem e fica
 * a tabela. A falha de cada leitura aparece no lugar dela, nunca como lista vazia.
 */
export function LearnCatalog({ data }: { data: AprenderData }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  // O endereço de antes da "Minha lista" (`?aba=minha-lista`, o "Ver tudo" do Início) vira o
  // filtro "Na minha lista" da tabela.
  const abaAntiga = searchParams.get('aba') === 'minha-lista' && !searchParams.get('acesso')
  useEffect(() => {
    if (abaAntiga) router.replace('/aprender?acesso=lista#todos-os-cursos', { scroll: false })
  }, [abaAntiga, router])
  const { filters, filtered, setFilter, clearFilters } = useCatalogFilters(data.courses)
  const [pais, setPais] = useState(false)
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    (data.saved ?? []).map((ref) => ref.courseId),
  )
  const salvos = useMemo(() => new Set(savedIds), [savedIds])
  const onSavedChange = useCallback((courseId: string, next: boolean) => {
    setSavedIds((current) => {
      const without = current.filter((id) => id !== courseId)
      return next ? [courseId, ...without] : without
    })
  }, [])
  const tons = useMemo(() => tonsDosCursos(data.courses), [data.courses])
  const agora = useMemo(() => new Date(data.agora), [data.agora])
  const lista = useMemo(
    () =>
      savedShelf(
        savedIds.map((courseId) => ({ courseId })),
        data.courses,
      ),
    [savedIds, data.courses],
  )
  const acesso = filtroDeAcesso(searchParams.get('acesso'), searchParams.get('aba'))
  const ordem = ordemDosCursos(searchParams.get('ordem'))
  const linhas = useMemo(
    () =>
      applyCatalogSort(
        filtrarPorAcesso(
          pais ? filtered.filter((course) => course.forParents) : filtered,
          acesso,
          salvos,
        ),
        ordem,
      ),
    [filtered, acesso, salvos, ordem, pais],
  )
  const busca = filters.q.trim()
  const vazio = data.catalogo === 'ok' && data.paraResponsaveis === 'ok' && !data.courses.length

  return (
    <>
      <PageBand
        tone="aprender"
        icon={BookOpen}
        kicker="Aprender"
        title={TITULO}
        lead={APOIO}
        below={
          <div className="flex w-full min-w-0 max-w-[18rem] flex-col gap-1.5">
            <label htmlFor="buscar-curso" className="font-extrabold text-[0.85rem]">
              Buscar curso
            </label>
            <div className="flex min-h-11 items-center gap-2.5 rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-3.5 text-muted-foreground focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--ring)">
              <Search className="size-5 shrink-0" aria-hidden />
              <input
                id="buscar-curso"
                type="search"
                value={filters.q}
                onChange={(event) => setFilter('q', event.target.value)}
                placeholder="Nome do curso ou tema"
                className="min-h-11 min-w-0 flex-1 self-stretch bg-transparent font-semibold text-[0.85rem] text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>
        }
      >
        <LearnTabs current="cursos" temCrianca={data.temCrianca} />
      </PageBand>
      <PageBody className="gap-8">
        {data.catalogo === 'falhou' ? (
          <section role="status" className="sz-card p-5">
            <NaoDeuParaLer parte="o catálogo de cursos" />
          </section>
        ) : null}
        {data.paraResponsaveis === 'falhou' ? (
          <section role="status" className="sz-card p-5">
            <NaoDeuParaLer parte="os cursos para responsáveis" />
          </section>
        ) : null}
        {data.courses.some((c) => c.forParents) ? (
          <section
            id="escola-de-pais"
            className="sz-card flex flex-wrap items-center justify-between gap-4 p-5"
          >
            <div className="min-w-0 flex-1 basis-72">
              <h2 className="sz-h3">Escola de Pais</h2>
              <p className="mt-1 text-muted-foreground">
                Conheça as aulas demonstrativas. Cada compra avulsa dá acesso ao curso por seis
                meses. A assinatura mensal ou anual inclui todos os cursos enquanto o plano estiver
                ativo.
              </p>
            </div>
            <button
              className="sz-btn-outline max-sm:w-full"
              type="button"
              aria-pressed={pais}
              onClick={() => setPais(!pais)}
            >
              {pais ? 'Ver todos os cursos' : 'Ver Escola de Pais'}
            </button>
          </section>
        ) : null}
        {vazio ? (
          <section className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <BookOpen className="size-9 text-muted-foreground" aria-hidden />
            <p className="text-muted-foreground">Nenhum curso publicado ainda.</p>
          </section>
        ) : null}
        {busca || pais ? null : (
          <>
            <ContinueAssistindo itens={data.emAndamento} tons={tons} agora={agora} />
            <TrilhasParaVoce trilhas={data.trilhas} />
            <CapasDoAprender
              cursos={cursosParaVoce(data.courses)}
              tons={tons}
              salvos={salvos}
              onSavedChange={onSavedChange}
            />
            {data.courses.length || data.saved === null || data.criancas ? (
              <div className={cn('grid items-start gap-5', data.criancas && 'md:grid-cols-2')}>
                <MinhaListaCartao lista={lista} tons={tons} falhou={data.saved === null} />
                {data.criancas ? <TrilhaDasCriancas criancas={data.criancas} /> : null}
              </div>
            ) : null}
          </>
        )}
        {data.courses.length ? (
          <TodosOsCursos
            linhas={linhas}
            total={pais ? data.courses.filter((c) => c.forParents).length : data.courses.length}
            tons={tons}
            busca={busca}
            acesso={acesso}
            ordem={ordem}
            setFilter={setFilter}
            clearFilters={() => {
              setPais(false)
              clearFilters()
            }}
            primeiro={data.emAndamento[0]?.course.courseId ?? null}
          />
        ) : null}
      </PageBody>
    </>
  )
}

/** "Todos os cursos" (prancha Aprender): os filtros em linha e a tabela; no celular, um bloco por curso. */
function TodosOsCursos({
  linhas,
  total,
  tons,
  busca,
  acesso,
  ordem,
  setFilter,
  clearFilters,
  primeiro,
}: {
  linhas: readonly LearnCourse[]
  total: number
  tons: ReadonlyMap<string, PartTone>
  busca: string
  acesso: FiltroDeAcesso
  ordem: 'recentes' | 'az'
  setFilter: (name: 'q' | 'acesso' | 'ordem', value: string) => void
  clearFilters: () => void
  /** O curso de "Continue assistindo": o "Continuar" dele é o botão cheio da tabela. */
  primeiro: string | null
}) {
  const algumApresentador = linhas.some((course) => course.presenterName)
  return (
    <section
      id="todos-os-cursos"
      aria-labelledby="todos-os-cursos-titulo"
      className="sz-card flex min-w-0 scroll-mt-6 flex-col gap-3.5 p-5 max-md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="todos-os-cursos-titulo" className="sz-h2">
          {busca ? `Resultados para “${busca}”` : 'Todos os cursos'}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span id="filtro-acesso" className="font-extrabold text-[0.85rem] text-muted-foreground">
            Acesso
          </span>
          <div role="group" aria-labelledby="filtro-acesso" className="flex flex-wrap gap-2">
            {FILTROS.map((filtro) => (
              <button
                key={filtro.value}
                type="button"
                aria-pressed={acesso === filtro.value}
                onClick={() => setFilter('acesso', filtro.value === 'todos' ? '' : filtro.value)}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                {filtro.label}
              </button>
            ))}
          </div>
          <label
            htmlFor="ordem-dos-cursos"
            className="ml-2 font-extrabold text-[0.85rem] text-muted-foreground"
          >
            Ordem
          </label>
          <select
            id="ordem-dos-cursos"
            value={ordem}
            onChange={(event) => setFilter('ordem', event.target.value)}
            className="min-h-11 rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-3 font-semibold text-[0.85rem]"
          >
            <option value="recentes">Mais recentes</option>
            <option value="az">A a Z</option>
          </select>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {linhas.length} de {total} {total === 1 ? 'curso' : 'cursos'}
      </p>
      {linhas.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center text-muted-foreground">
          <SearchX className="size-9" aria-hidden />
          <p>
            {acesso === 'lista' && !busca
              ? 'Nenhum curso na sua lista ainda. Salve um curso pelo marcador do cartão.'
              : 'Nenhum curso encontrado com esses filtros.'}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className={cn('sz-btn-outline', BOTAO_PEQUENO)}
          >
            {busca ? 'Limpar a busca' : 'Limpar filtros'}
          </button>
        </div>
      ) : (
        <table className="sz-tabela max-md:block">
          <thead className="max-md:hidden">
            <tr>
              <th scope="col">Curso</th>
              {algumApresentador ? <th scope="col">Quem apresenta</th> : null}
              <th scope="col">Aulas</th>
              <th scope="col">Seu andamento</th>
              <th scope="col" className="text-right">
                Ação
              </th>
            </tr>
          </thead>
          <tbody className="max-md:flex max-md:flex-col">
            {linhas.map((course) => {
              const demo = course.forParents ? parentSchoolCourse(course.courseSlug) : null
              const total = aulasDoCurso(course)
              return (
                <tr
                  key={course.courseId}
                  className={cn(
                    'text-[0.85rem] max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-1.5 max-md:border-border max-md:border-b max-md:py-3.5 max-md:[&>td]:border-0 max-md:[&>td]:p-0',
                    !course.hasAccess && 'bg-background',
                  )}
                >
                  <td className="max-md:w-full">
                    <span className="flex items-center gap-2.5">
                      {course.hasAccess ? (
                        <PontoDoCurso tom={tons.get(course.courseId) ?? 'conta'} />
                      ) : (
                        <Cadeado />
                      )}
                      <b className="font-extrabold text-[1rem] [overflow-wrap:anywhere]">
                        {course.title}
                      </b>
                    </span>
                    {demo ? (
                      <details className="mt-1 max-w-prose">
                        <summary className="cursor-pointer py-2 font-bold text-(--link)">
                          Aula demonstrativa
                        </summary>
                        <h3 className="font-extrabold">{demo.sample}</h3>
                        <p className="mt-1 leading-relaxed">{demo.example}</p>
                      </details>
                    ) : null}
                  </td>
                  {algumApresentador ? (
                    <td className="text-muted-foreground max-md:order-1">
                      {course.presenterName ? (
                        <>
                          <span className="md:hidden">com </span>
                          {course.presenterName}
                        </>
                      ) : null}
                    </td>
                  ) : null}
                  <td className="max-md:order-1 max-md:text-muted-foreground">
                    {total ? (
                      <>
                        {total}
                        <span className="md:hidden"> {total === 1 ? 'aula' : 'aulas'}</span>
                      </>
                    ) : null}
                  </td>
                  <td className="max-md:order-2 max-md:w-full">
                    <AndamentoNaTabela course={course} />
                  </td>
                  <td className="text-right max-md:order-3 max-md:w-full max-md:text-left">
                    <AcaoDoCurso
                      course={course}
                      primario={course.courseId === primeiro}
                      className="max-md:w-full"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
