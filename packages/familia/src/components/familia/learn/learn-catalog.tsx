'use client'

import { applyCatalogSort } from '@sistemazero/member-shell/lib/catalog-sort'
import { BookOpen, Search, SearchX, SlidersHorizontal } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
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
import { ConviteAssinatura } from '@/components/familia/home/convite-assinatura'
import { TrilhaDasCriancas } from '@/components/familia/learn/children-band-cards'
import { LearnTabs } from '@/components/familia/learn/learn-tabs'
import {
  type AprenderData,
  andamentoDoCurso,
  aulasDoCurso,
  cursosParaVoce,
  type FiltroDeAcesso,
  filtrarPorAcesso,
  filtrarPorBusca,
  tonsDosCursos,
} from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { type LearnCourse, savedShelf } from '@/lib/learn-shelves'
import { useFiltrosDosCursos } from '@/lib/use-catalog-filters'
import { type Cartoes, CursosEmCartoes } from './cursos-em-cartoes'

const FILTROS: readonly { value: FiltroDeAcesso; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'liberados', label: 'Meus cursos' },
  { value: 'lista', label: 'Na minha lista' },
]

// Catálogos curtos cabem em uma grade única. Em acervos maiores, manter as prateleiras e a tabela.
export function LearnCatalog({ data }: { data: AprenderData }) {
  const { pronto, q, acesso, ordem, setFilter, clearFilters } = useFiltrosDosCursos()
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
  const busca = q.trim()
  // A digitação só filtra a lista já ordenada. A ordem dos resultados não depende do termo.
  const ordenados = useMemo(
    () => applyCatalogSort(filtrarPorAcesso(data.courses, acesso, salvos), ordem),
    [data.courses, acesso, salvos, ordem],
  )
  const linhas = useMemo(() => filtrarPorBusca(ordenados, busca), [ordenados, busca])
  const curto = data.courses.length > 0 && data.courses.length <= 4
  const prioridade = (c: LearnCourse) => {
    if (!c.hasAccess) return 5
    const indice = data.emAndamento.findIndex((item) => item.course.courseId === c.courseId)
    if (indice >= 0) return indice
    if (andamentoDoCurso(c).kind === 'concluido') return 4
    return c.compraAvulsa ? 2 : 3
  }
  const resumo = curto
    ? {
        emAndamento: data.emAndamento,
        agora,
        salvos: data.saved === null ? null : salvos,
        onSavedChange,
      }
    : null
  const visiveis =
    curto && ordem !== 'az' ? [...linhas].sort((a, b) => prioridade(a) - prioridade(b)) : linhas
  const concluidos = data.courses
    .filter((c) => c.hasAccess)
    .every((c) => andamentoDoCurso(c).kind === 'concluido')
  const orientacao = data.temCrianca
    ? 'Aqui você estuda. Nas bibliotecas, escolha uma atividade para fazer com seus filhos.'
    : data.emAndamento.length
      ? 'Retome sua aula ou abra Seu percurso para rever as ideias que guardou.'
      : concluidos && data.courses.some((c) => c.hasAccess)
        ? 'Você concluiu suas aulas. Em Seu percurso, reveja as ideias que anotou e marque as que já experimentou.'
        : data.courses.some((c) => c.compraAvulsa)
          ? 'Comece pelo curso que você comprou. Se precisar parar, anote onde ficou para voltar depois.'
          : 'Escolha um tema que faça sentido hoje. Durante a aula, guarde uma ideia para experimentar depois.'
  const vazio = data.catalogo === 'ok' && data.paraResponsaveis === 'ok' && !data.courses.length

  return (
    <>
      <PageBand
        tone="aprender"
        icon={BookOpen}
        kicker="Aprender"
        title="Cursos e trilhas"
        lead={curto ? orientacao : undefined}
        compact
        actions={
          <div className="flex w-[min(15rem,65vw)] min-w-0 flex-col gap-1.5">
            <label htmlFor="buscar-curso" className="font-extrabold text-[0.85rem]">
              Buscar curso
            </label>
            <div className="flex min-h-11 items-center gap-2.5 rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-3.5 text-muted-foreground focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--ring)">
              <Search className="size-5 shrink-0" aria-hidden />
              <input
                id="buscar-curso"
                disabled={!pronto}
                type="search"
                value={q}
                onChange={(event) => setFilter('q', event.target.value)}
                placeholder="Tema ou nome"
                aria-description="Busque pelo curso, pelo tema ou por quem apresenta."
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
        {vazio && acesso === 'todos' ? (
          <section className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <BookOpen className="size-9 text-muted-foreground" aria-hidden />
            <p className="text-muted-foreground">Nenhum curso publicado ainda.</p>
          </section>
        ) : null}
        {busca || curto || acesso !== 'todos' ? null : (
          <>
            <ContinueAssistindo itens={data.emAndamento} tons={tons} agora={agora} />
            <CapasDoAprender
              cursos={cursosParaVoce(data.courses)}
              tons={tons}
              salvos={salvos}
              onSavedChange={onSavedChange}
            />
            <TrilhasParaVoce trilhas={data.trilhas} />
            {data.courses.length || data.saved === null || data.criancas ? (
              <div className={cn('grid items-start gap-5', data.criancas && 'md:grid-cols-2')}>
                <MinhaListaCartao lista={lista} tons={tons} falhou={data.saved === null} />
                {data.criancas ? <TrilhaDasCriancas criancas={data.criancas} /> : null}
              </div>
            ) : null}
          </>
        )}
        {data.courses.length || (vazio && acesso !== 'todos') ? (
          <TodosOsCursos
            listaIndisponivel={data.saved === null}
            cartoes={resumo}
            linhas={visiveis}
            total={data.courses.length}
            tons={tons}
            busca={busca}
            acesso={acesso}
            ordem={ordem}
            pronto={pronto}
            setFilter={setFilter}
            clearFilters={clearFilters}
            primeiro={data.emAndamento[0]?.course.courseId ?? null}
          />
        ) : null}
        {curto && data.saved === null && acesso !== 'lista' ? (
          <section role="status" className="sz-card p-5">
            <NaoDeuParaLer parte="a sua lista" />
          </section>
        ) : null}
        {curto && !busca && acesso === 'todos' ? (
          <>
            {data.criancas ? <TrilhaDasCriancas criancas={data.criancas} /> : null}
            <TrilhasParaVoce trilhas={data.trilhas} />
          </>
        ) : null}
        {!busca && acesso === 'todos' && data.convite ? <ConviteAssinatura /> : null}
      </PageBody>
    </>
  )
}

/** "Todos os cursos" (prancha Aprender): os filtros em linha e a tabela; no celular, um bloco por curso. */
function TodosOsCursos({
  listaIndisponivel,
  cartoes,
  linhas,
  total,
  tons,
  busca,
  acesso,
  ordem,
  pronto,
  setFilter,
  clearFilters,
  primeiro,
}: {
  listaIndisponivel: boolean
  cartoes: Cartoes | null
  linhas: readonly LearnCourse[]
  total: number
  tons: ReadonlyMap<string, PartTone>
  busca: string
  acesso: FiltroDeAcesso
  ordem: 'recentes' | 'az'
  pronto: boolean
  setFilter: (name: 'q' | 'acesso' | 'ordem', value: string) => void
  clearFilters: () => void
  /** O curso de "Continue assistindo": o "Continuar" dele é o botão cheio da tabela. */
  primeiro: string | null
}) {
  const [filtrosAbertos, mostrarFiltros] = useState(false)
  const algumApresentador = linhas.some((course) => course.presenterName)
  return (
    <section
      id="todos-os-cursos"
      aria-labelledby="todos-os-cursos-titulo"
      className={cn(
        'flex min-w-0 scroll-mt-6 flex-col gap-3.5',
        !cartoes && 'sz-card p-5 max-md:p-4',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="todos-os-cursos-titulo" className="sz-h2 [overflow-wrap:anywhere]">
          {busca
            ? `Resultados para “${busca}”`
            : acesso === 'lista'
              ? 'Minha lista'
              : acesso === 'liberados'
                ? 'Meus cursos'
                : !cartoes
                  ? 'Todos os cursos'
                  : cartoes.emAndamento.length && linhas.every((c) => c.hasAccess)
                    ? 'Continue de onde parou'
                    : 'Cursos para você'}
        </h2>
        {cartoes ? (
          <button
            type="button"
            className="sz-btn-outline min-h-11 px-3 text-[0.85rem] md:hidden"
            aria-expanded={filtrosAbertos}
            aria-controls="filtros-dos-cursos"
            onClick={() => mostrarFiltros(!filtrosAbertos)}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {filtrosAbertos
              ? 'Fechar filtros'
              : acesso !== 'todos' || ordem === 'az'
                ? 'Filtros ativos'
                : 'Filtros'}
          </button>
        ) : null}
        <div
          id="filtros-dos-cursos"
          className={cn(
            'flex flex-wrap items-center gap-2',
            cartoes && !filtrosAbertos && 'max-md:hidden',
          )}
        >
          <span
            id="filtro-acesso"
            className={cartoes ? 'sr-only' : 'font-extrabold text-[0.85rem] text-muted-foreground'}
          >
            Acesso
          </span>
          <div role="group" aria-labelledby="filtro-acesso" className="flex flex-wrap gap-2">
            {FILTROS.map((filtro) => (
              <button
                key={filtro.value}
                type="button"
                disabled={!pronto}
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
            className={
              cartoes ? 'sr-only' : 'ml-2 font-extrabold text-[0.85rem] text-muted-foreground'
            }
          >
            Ordem
          </label>
          <select
            id="ordem-dos-cursos"
            disabled={!pronto}
            value={ordem}
            onChange={(event) => setFilter('ordem', event.target.value)}
            className="min-h-11 rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-3 font-semibold text-[0.85rem]"
          >
            <option value="recentes">{cartoes ? 'Por prioridade' : 'Mais recentes'}</option>
            <option value="az">A a Z</option>
          </select>
        </div>
      </div>
      {acesso === 'lista' && listaIndisponivel ? (
        <section role="status" className="sz-card p-5">
          <NaoDeuParaLer parte="a sua lista" />
        </section>
      ) : (
        <>
          <p aria-live="polite" className="sr-only">
            {linhas.length} de {total} {total === 1 ? 'curso' : 'cursos'}
          </p>
          {linhas.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-10 text-center text-muted-foreground">
              <SearchX className="size-9" aria-hidden />
              <p>
                {acesso === 'lista' && !busca
                  ? 'Use o marcador na capa de um curso para guardá-lo aqui. Só você vê a sua lista.'
                  : acesso === 'liberados' && !busca
                    ? 'Nenhum curso liberado nesta lista. Se você acabou de comprar, confira o pagamento e o e-mail usado na compra.'
                    : 'Nenhum curso encontrado. Tente outro tema ou remova os filtros.'}
              </p>
              {acesso === 'liberados' && !busca ? (
                <Link
                  className="sz-link inline-flex min-h-11 items-center"
                  prefetch={false}
                  href={FAMILIA_ROUTES.compras}
                >
                  Conferir a compra
                </Link>
              ) : null}
              <button
                type="button"
                disabled={!pronto}
                onClick={clearFilters}
                className={cn('sz-btn-outline', BOTAO_PEQUENO)}
              >
                {busca ? 'Limpar a busca' : 'Limpar filtros'}
              </button>
            </div>
          ) : cartoes ? (
            <CursosEmCartoes cursos={linhas} dados={cartoes} />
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
        </>
      )}
    </section>
  )
}
