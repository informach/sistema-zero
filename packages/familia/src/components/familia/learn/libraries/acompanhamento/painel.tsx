'use client'

import {
  ActivityGuardianLearningReportSchema,
  ASSESSMENT_NOVELTY_TEXT,
  type ActivityGuardianLearningReport as Relatorio,
} from '@sistemazero/core/activity-learning'
import {
  ActivityAssessmentReportView,
  withAssessmentGrade,
} from '@sistemazero/member-shell/components/activity-library/activity-assessment-report'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  ChartNoAxesColumn,
  ChevronRight,
  ClipboardList,
  Info,
  ListOrdered,
  Search,
  Wallet,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { type LibraryChild, libraryChildHref } from '@/lib/activity-libraries'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { libraryFetch } from '../library-fetch'
import { fichas, normalizar } from './habilidades'
import { dia, EmCasa, Numeros, Pratica } from './pratica'

type Prova = Relatorio['assessments']['items'][number]
type Props = { viewerId: string; child: LibraryChild; kids: LibraryChild[] }
const guias = ['Habilidades praticadas', 'Diagnósticos e simulados']
function estado(p: Prova) {
  if (p.state !== 'completed') return p.state === 'abandoned' ? 'Interrompido' : 'Em andamento'
  if (p.report?.shareLevel === 'done') return 'Prova entregue'
  return p.novelty === 'practice' ? 'Prática' : 'Encerrado'
}
function Resultado({
  prova: p,
  viewerId,
  endpoint,
  guardar,
}: {
  prova: Prova
  viewerId: string
  endpoint: string
  guardar: (stepId: string, points: number) => void
}) {
  const entregue = p.report?.shareLevel === 'done'
  return (
    <>
      <p className="text-sm font-bold text-(--sz-familia-part-aprender)">
        {estado(p)} · {dia(p.startedAt)}
      </p>
      <h3 className="sz-h2 mt-2 mb-3">{p.title}</h3>
      {p.state !== 'completed' ? (
        <p>
          {p.submittedItems} de {p.items} respostas enviadas. O resultado fica disponível depois que
          a atividade termina.
        </p>
      ) : (
        <>
          {!entregue ? (
            <>
              <p className="text-sm text-muted-foreground">{ASSESSMENT_NOVELTY_TEXT[p.novelty]}</p>
              {!p.report ? (
                <Numeros
                  itens={[
                    [p.items, 'questão', 'questões'],
                    [p.submittedItems, 'resposta enviada', 'respostas enviadas'],
                    ...(p.correctItems !== null
                      ? [[p.correctItems, 'acerto', 'acertos'] as [number, string, string]]
                      : []),
                  ]}
                />
              ) : null}
              {p.recordedExplanations ? (
                <p className="text-sm">Justificativas registradas · {p.recordedExplanations}</p>
              ) : null}
              {p.withSupport ? <p className="text-sm">Houve uso de pista de solução.</p> : null}
              {p.openedHints ? <p className="text-sm">Pistas abertas · {p.openedHints}</p> : null}
              {p.withAccessSupport ? (
                <p className="text-sm">Houve apoio de acesso, como leitura ou uso dos controles.</p>
              ) : null}
            </>
          ) : null}
          {p.report ? (
            <ActivityAssessmentReportView
              questionCards
              report={p.report}
              grading={{ viewerId, endpoint: `${endpoint}/${p.attemptId}`, onGraded: guardar }}
            />
          ) : null}
          {!entregue ? (
            <>
              <EmCasa titulo="Para conversar">
                <p>
                  “Qual parte você resolveria de outro jeito se tentasse de novo? Quer me mostrar
                  por onde começaria?”
                </p>
              </EmCasa>
              <p className="mt-3 text-sm text-muted-foreground">Versão {p.revisionNumber}</p>
            </>
          ) : null}
        </>
      )}
    </>
  )
}

function Icone({ area }: { area: string }) {
  const estilo = 'grid size-10 shrink-0 place-items-center rounded-xl '
  if (area === 'Matemática')
    return (
      <span
        className={`${estilo}bg-(--sz-familia-part-comunidade-surface) text-(--sz-familia-part-comunidade)`}
      >
        <Calculator size={21} />
      </span>
    )
  if (area === 'Educação financeira')
    return (
      <span
        className={`${estilo}bg-(--sz-familia-part-familia-surface) text-(--sz-familia-part-familia)`}
      >
        <Wallet size={21} />
      </span>
    )
  if (area === 'Prova')
    return (
      <span
        className={`${estilo}bg-(--sz-familia-part-criar-surface) text-(--sz-familia-part-criar)`}
      >
        <ClipboardList size={21} />
      </span>
    )
  return (
    <span
      className={`${estilo}bg-(--sz-familia-part-aprender-surface) text-(--sz-familia-part-aprender)`}
    >
      {area === 'Computação' ? <ListOrdered size={21} /> : <BookOpen size={21} />}
    </span>
  )
}

function Vazio({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="sz-card flex flex-col items-center gap-3 p-7 text-center">
      <BookOpen aria-hidden className="text-(--sz-familia-part-aprender)" />
      {children}
    </div>
  )
}

type Linha = { id: string; area: string; titulo: string; legenda: string }
// O item aberto segue a chave original, nunca a posição da linha ou o título traduzido.
function Lista<T extends Linha>({
  provas,
  linhas,
  topo,
  rodape,
  detalhe,
}: {
  provas: boolean
  linhas: T[]
  topo?: ReactNode
  rodape?: ReactNode
  detalhe: (linha: T) => ReactNode
}) {
  const [id, selecionar] = useState<string | null>(null)
  const [aberto, abrir] = useState(false)
  const alvo = useRef<HTMLElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const atual = linhas.find((l) => l.id === id) ?? linhas[0]
  function focar(el: HTMLElement | null) {
    el?.focus({ preventScroll: true })
    if (
      el &&
      (el.getBoundingClientRect().top < 0 || el.getBoundingClientRect().bottom > innerHeight)
    )
      el.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div className="@container/lista">
      <div className="grid items-start gap-5 @4xl/lista:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
        <section
          className={`sz-card min-w-0 p-3 ${aberto && atual ? 'hidden @4xl/lista:block' : ''}`}
        >
          <div className="p-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="sz-h3">{provas ? 'Histórico' : 'Habilidades'}</h3>
              <span aria-live="polite" className="text-xs text-muted-foreground">
                {linhas.length} {linhas.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>
            {topo}
          </div>
          <div
            ref={lista}
            className="space-y-1 p-1 @4xl/lista:max-h-[65vh] @4xl/lista:overflow-y-auto"
          >
            {linhas.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={l === atual}
                className="flex w-full items-center gap-2.5 rounded-2xl border border-transparent px-2 py-3 text-left hover:bg-(--sz-familia-page) @4xl/lista:aria-pressed:border-(--sz-familia-part-aprender) @4xl/lista:aria-pressed:bg-(--sz-familia-part-aprender-surface)"
                onClick={() => {
                  selecionar(l.id)
                  abrir(true)
                  requestAnimationFrame(() => {
                    alvo.current?.focus({ preventScroll: true })
                    if (
                      alvo.current &&
                      (lista.current?.offsetWidth === 0 ||
                        alvo.current.getBoundingClientRect().top < 0)
                    )
                      alvo.current.scrollIntoView({ block: 'start' })
                  })
                }}
              >
                <Icone area={l.area} />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block text-[0.9rem] font-extrabold leading-tight">
                    {l.titulo}
                  </span>
                  <span className="mt-1 block text-[0.76rem] font-bold text-muted-foreground">
                    {l.legenda}
                  </span>
                </span>
                <ChevronRight aria-hidden size={17} className="shrink-0" />
              </button>
            ))}
            {!atual ? (
              <p role="status" className="p-4 text-sm">
                Nenhum resultado. Tente outra palavra ou limpe os filtros.
              </p>
            ) : null}
          </div>
          {rodape}
        </section>
        {atual ? (
          <article
            key={atual.id}
            ref={alvo}
            aria-label={atual.titulo}
            tabIndex={-1}
            className={
              'sz-card @container min-w-0 scroll-mt-20 p-4 outline-none sm:p-6 [overflow-wrap:anywhere] ' +
              (aberto ? '' : 'hidden @4xl/lista:block')
            }
          >
            <button
              type="button"
              className="mb-2 flex min-h-11 items-center gap-2 text-sm font-extrabold text-(--sz-familia-part-aprender) @4xl/lista:hidden"
              onClick={() => {
                abrir(false)
                requestAnimationFrame(() =>
                  focar(lista.current?.querySelector('button[aria-pressed=true]') ?? null),
                )
              }}
            >
              <ArrowLeft size={18} />
              Voltar {provas ? 'ao histórico' : 'às habilidades'}
            </button>
            {detalhe(atual)}
          </article>
        ) : null}
      </div>
    </div>
  )
}

function Habilidades({ skills, nome }: { skills: Relatorio['skills']; nome: string }) {
  const [busca, pesquisar] = useState('')
  const [area, filtrar] = useState('')
  const todas = useMemo(() => fichas(skills), [skills])
  const areas = [...new Set(todas.map((f) => f.area))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const termo = normalizar(busca)
  const linhas = todas
    .filter((f) => (!area || area === f.area) && f.busca.includes(termo))
    .map((f) => ({
      ...f,
      legenda: [
        f.area,
        f.aula,
        f.s.lastActivityAt ? dia(f.s.lastActivityAt) : 'Sem resposta disponível',
      ]
        .filter(Boolean)
        .join(' · '),
    }))
  if (!todas.length)
    return (
      <Vazio>
        Quando {nome} fizer uma atividade com habilidades identificadas, você poderá acompanhar a
        prática por aqui.
      </Vazio>
    )
  return (
    <Lista
      provas={false}
      linhas={linhas}
      topo={
        <>
          <div className="mt-3 grid gap-2 text-[0.9rem] @[60rem]/lista:grid-cols-2">
            <label className="relative flex items-center">
              <Search
                size={17}
                aria-hidden
                className="pointer-events-none absolute left-3 text-muted-foreground"
              />
              <input
                type="search"
                className="min-h-11 w-full min-w-0 rounded-xl border border-(--sz-familia-line-strong) py-2 pr-2 pl-9"
                placeholder="Buscar"
                aria-label="Buscar habilidade"
                value={busca}
                onChange={(e) => pesquisar(e.target.value)}
              />
            </label>
            <select
              aria-label="Filtrar por área"
              className="min-h-11 w-full min-w-0 rounded-xl border border-(--sz-familia-line-strong) px-2 font-bold"
              value={area}
              onChange={(e) => filtrar(e.target.value)}
            >
              <option value="">Todas as áreas</option>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
          {busca || area ? (
            <button
              type="button"
              className="min-h-11 text-sm font-bold text-(--sz-familia-part-aprender)"
              onClick={() => {
                pesquisar('')
                filtrar('')
              }}
            >
              Limpar filtros
            </button>
          ) : null}
        </>
      }
      detalhe={(f) => <Pratica item={f} nome={nome} />}
    />
  )
}

export function Acompanhamento(props: Props) {
  return <Painel key={`${props.viewerId}:${props.child.id}`} {...props} />
}
function Painel({ viewerId, child, kids }: Props) {
  const [provas, trocar] = useState(false)
  const [fechada, fechar] = useState(false)
  const [cursor, pagina] = useState<Relatorio['assessments']['next']>(null)
  const [versao, repetir] = useState(0)
  const [erro, falhou] = useState(false)
  const [dados, atualizar] = useState<Relatorio | null>(null)
  const endpoint = `/api/familia/children/${child.id}/bibliotecas/acompanhamento`
  const capturar = useLearningRequestInstance(
    `${viewerId}:${child.id}`,
    () => {
      fechar(true)
      atualizar(null)
    },
    'sz:familia:session-change',
  )
  const url = cursor ? `${endpoint}?${new URLSearchParams(cursor)}` : endpoint
  // biome-ignore lint/correctness/useExhaustiveDependencies: versao repete a mesma leitura após falha
  useEffect(() => {
    if (fechada) return
    const controle = new AbortController()
    const vigente = capturar()
    falhou(false)
    atualizar(null)
    void libraryFetch(url, ActivityGuardianLearningReportSchema, {
      viewerId,
      signal: controle.signal,
    })
      .then((r) => {
        if (vigente() && !controle.signal.aborted) atualizar(r)
      })
      .catch(() => {
        if (vigente() && !controle.signal.aborted) falhou(true)
      })
    return () => controle.abort()
  }, [url, viewerId, capturar, fechada, versao])
  if (fechada) return <p role="alert">A sessão mudou. Abra a página novamente.</p>
  const historico = dados?.assessments
  const linhas =
    historico?.items.map((p) => ({
      id: p.attemptId,
      area: 'Prova',
      titulo: p.title,
      legenda: `${dia(p.startedAt)} · ${estado(p)}`,
      p,
    })) ?? []
  return (
    <section
      aria-label="Acompanhamento das atividades"
      className="min-w-0 [overflow-wrap:anywhere]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="sz-h2">
          {provas ? 'Diagnósticos e simulados de ' : 'O que '}
          {child.name}
          {provas ? '' : ' praticou'}
        </h2>
        <nav aria-label="Escolher a criança" className="flex flex-wrap gap-2">
          {kids.map((k) => (
            <Link
              key={k.id}
              aria-current={k.id === child.id ? 'page' : undefined}
              prefetch={false}
              className="sz-filtro min-h-11 max-w-full text-[0.85rem]"
              href={`${libraryChildHref(FAMILIA_ROUTES.bibliotecas, k.id)}&visao=acompanhamento`}
            >
              {k.name}
            </Link>
          ))}
        </nav>
      </div>
      <div
        role="group"
        aria-label="Tipo de acompanhamento"
        className="mb-5 mt-3 grid grid-cols-2 gap-1 border-border border-b sm:flex sm:gap-3"
      >
        {guias.map((g, i) => (
          <button
            type="button"
            key={g}
            aria-pressed={provas === !!i}
            onClick={() => trocar(!!i)}
            className="flex min-h-11 items-center justify-center gap-2 border-b-2 max-sm:text-[0.82rem] max-sm:leading-tight max-sm:[&>svg]:hidden border-transparent px-1.5 py-2.5 text-[0.88rem] font-extrabold text-muted-foreground aria-pressed:border-foreground aria-pressed:text-foreground"
          >
            {i ? <ClipboardList size={18} /> : <ChartNoAxesColumn size={18} />}
            {g}
          </button>
        ))}
      </div>
      {erro ? (
        <div role="alert">
          Não deu para consultar o acompanhamento.{' '}
          <button type="button" className="sz-btn-outline" onClick={() => repetir((n) => n + 1)}>
            Tentar novamente
          </button>
        </div>
      ) : !dados ? (
        <p role="status">Buscando os registros de {child.name}...</p>
      ) : !provas ? (
        <Habilidades skills={dados.skills} nome={child.name} />
      ) : !linhas.length && !cursor ? (
        <Vazio>Ainda não há diagnósticos ou simulados de {child.name}.</Vazio>
      ) : (
        <Lista
          provas
          linhas={linhas}
          rodape={
            <div className="flex flex-wrap gap-2">
              {cursor ? (
                <button type="button" className="sz-btn-outline" onClick={() => pagina(null)}>
                  Mais recentes
                </button>
              ) : null}
              {historico?.next ? (
                <button
                  type="button"
                  className="sz-btn-outline"
                  onClick={() => pagina(historico.next)}
                >
                  Ver anteriores
                </button>
              ) : null}
            </div>
          }
          detalhe={({ p }) => (
            <Resultado
              prova={p}
              viewerId={viewerId}
              endpoint={endpoint}
              guardar={(stepId, pontos) =>
                atualizar((anterior) =>
                  anterior
                    ? {
                        ...anterior,
                        assessments: {
                          ...anterior.assessments,
                          items: anterior.assessments.items.map((prova) =>
                            prova.attemptId === p.attemptId && prova.report
                              ? {
                                  ...prova,
                                  report: withAssessmentGrade(prova.report, stepId, pontos),
                                }
                              : prova,
                          ),
                        },
                      }
                    : null,
                )
              }
            />
          )}
        />
      )}
      <p className="mt-5 flex items-start gap-2 text-[0.8rem] text-muted-foreground">
        <Info size={18} className="shrink-0" />
        Este acompanhamento mostra o que foi registrado nas atividades. Concluir uma atividade não
        significa dominar a habilidade. Os registros não servem para diagnóstico clínico.
      </p>
    </section>
  )
}
