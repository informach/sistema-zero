'use client'

import { BookOpen, Check, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { PartTone } from '@/components/community/page'
import { useBandNames } from '@/components/familia/band-names-provider'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { SaveCourseButton } from '@/components/familia/learn/save-course-button'
import {
  andamentoDaTrilha,
  andamentoDoCurso,
  aulasDoCurso,
  aulasRotulo,
  type CursoEmAndamento,
  linhaDaNota,
  percentual,
  tomDaTrilha,
} from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { lockedCourseLink } from '@/lib/continuity'
import { cursoHref, trilhaHref } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
import type { BandTrackCard, LearnCourse } from '@/lib/learn-shelves'

/**
 * Os blocos do Aprender (Mesa da família, lote 4, prancha Aprender): "Continue assistindo",
 * "Trilhas para você", as capas de "Cursos para você", "Minha lista" e a tabela de "Todos os
 * cursos". Só desenho: os dados chegam lidos (`AprenderData`), e o que falha diz que falhou.
 */

/** O botão de 44 px de altura com a letra de 15 px (o `sz-btn-sm` da moldura é menor). */
export const BOTAO_PEQUENO = 'min-h-11 px-4 text-[0.85rem]'

/** A barra fina de progresso, na cor da parte de quem está em volta. */
export function Barra({
  percent,
  label,
  className,
}: {
  percent: number
  label: string
  className?: string
}) {
  return (
    <div
      className={cn('sz-barra', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <i style={{ width: `${percent}%` }} />
    </div>
  )
}

/** A bolinha na cor do curso (a mesma da capa). */
export function PontoDoCurso({ tom, className }: { tom: PartTone; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        `sz-parte-${tom} inline-block size-2.5 shrink-0 rounded-full bg-(--parte)`,
        className,
      )}
    />
  )
}

/** O título de uma seção com o que fica à direita ("Sugeridas, não obrigatórias", "Ver todos"). */
export function TituloDaSecao({
  id,
  children,
  lado,
}: {
  id: string
  children: ReactNode
  lado?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="sz-h2">
        {children}
      </h2>
      {lado}
    </div>
  )
}

// ── Continue assistindo ─────────────────────────────────────────────────────────────────────────

function NotaDoCurso({
  item,
  agora,
  largo,
}: {
  item: CursoEmAndamento
  agora: Date
  largo: boolean
}) {
  if (item.nota.state !== 'ok') return <FalhaParcial parte="a sua anotação" compacta />
  const nota = item.nota.value
  if (!nota)
    return (
      <p className="text-[0.85rem] text-muted-foreground">
        Sem anotação ainda. Na aula, use “Parar e anotar onde parei”.
      </p>
    )
  if (!largo)
    return (
      <p className="text-[0.85rem]">
        <span className="font-extrabold">Onde você parou:</span> “{nota.text}”
      </p>
    )
  return (
    <div className="sz-flat flex flex-col gap-1 p-4">
      <span className="sz-kicker">Onde você parou</span>
      <p className="[overflow-wrap:anywhere]">“{nota.text}”</p>
      <span className="text-[0.85rem] text-muted-foreground">{linhaDaNota(nota, agora)}</span>
    </div>
  )
}

function ContinuarBotao({ item, primario }: { item: CursoEmAndamento; primario: boolean }) {
  const { course, proxima } = item
  return (
    <Link
      href={cursoHref(course.courseSlug, proxima?.lessonId ?? course.continueLessonId)}
      prefetch={false}
      className={cn(primario ? 'sz-btn' : 'sz-btn-outline', 'max-md:w-full')}
    >
      {primario ? <Play className="fill-current" aria-hidden /> : null}
      {proxima ? `Continuar a aula ${proxima.number}` : 'Continuar'}
    </Link>
  )
}

function quemEAulas(item: CursoEmAndamento, total: number | null): string | null {
  return (
    [
      item.course.presenterName ? `com ${item.course.presenterName}` : null,
      item.proxima && total ? `Aula ${item.proxima.number} de ${total}` : null,
    ]
      .filter(Boolean)
      .join(' · ') || null
  )
}

/** O cartão largo: a capa com "Aula N de M" e, ao lado, a anotação, o andamento e o botão. */
function CursoLargo({ item, tom, agora }: { item: CursoEmAndamento; tom: PartTone; agora: Date }) {
  const { course, proxima } = item
  const total = aulasDoCurso(course)
  const feitas = course.progress?.completedLessons ?? 0
  return (
    <article
      aria-label={course.title}
      className="sz-card flex min-w-0 flex-col gap-4 p-5 max-md:p-4 md:grid md:grid-cols-[minmax(0,12.2rem)_minmax(0,1fr)] md:items-stretch md:gap-5"
    >
      <div className={cn('sz-capa min-h-[7.8rem]', `sz-parte-${tom}`)}>
        {course.coverImageUrl ? <img src={course.coverImageUrl} alt="" loading="lazy" /> : null}
        {proxima && total ? (
          <span className="sz-kicker">
            Aula {proxima.number} de {total}
          </span>
        ) : (
          <span />
        )}
        <h3 className="sz-h3 [overflow-wrap:anywhere]">{course.title}</h3>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <NotaDoCurso item={item} agora={agora} largo />
        {total ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap justify-between gap-x-3 text-[0.85rem] text-muted-foreground">
              <span>
                {feitas} de {aulasRotulo(total)}
              </span>
              {course.presenterName ? <span>com {course.presenterName}</span> : null}
            </div>
            <Barra
              percent={percentual(feitas, total)}
              label={`Progresso em ${course.title}`}
              className={`sz-parte-aprender`}
            />
          </div>
        ) : null}
        <div className="mt-auto flex flex-wrap gap-2.5">
          <ContinuarBotao item={item} primario />
        </div>
      </div>
    </article>
  )
}

/** O cartão da coluna: o ladrilho, o título, "com X · Aula N de M", a barra e a anotação. */
function CursoNaColuna({
  item,
  tom,
  agora,
}: {
  item: CursoEmAndamento
  tom: PartTone
  agora: Date
}) {
  const { course } = item
  const total = aulasDoCurso(course)
  const feitas = course.progress?.completedLessons ?? 0
  const linha = quemEAulas(item, total)
  return (
    <article
      aria-label={course.title}
      className={cn('sz-card flex min-w-0 flex-col gap-3 p-5 max-md:p-4', `sz-parte-${tom}`)}
    >
      <div className="flex items-start gap-3.5">
        <span className="sz-ico sz-ico-forte">
          <BookOpen aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="sz-h3 [overflow-wrap:anywhere]">{course.title}</h3>
          {linha ? <span className="text-[0.85rem] text-muted-foreground">{linha}</span> : null}
        </div>
      </div>
      {total ? (
        <Barra percent={percentual(feitas, total)} label={`Progresso em ${course.title}`} />
      ) : null}
      <NotaDoCurso item={item} agora={agora} largo={false} />
      <div className="mt-auto flex flex-wrap gap-2.5">
        <ContinuarBotao item={item} primario={false} />
      </div>
    </article>
  )
}

export function ContinueAssistindo({
  itens,
  tons,
  agora,
}: {
  itens: readonly CursoEmAndamento[]
  tons: ReadonlyMap<string, PartTone>
  agora: Date
}) {
  const [largo, coluna] = itens
  if (!largo) return null
  const tom = (course: LearnCourse) => tons.get(course.courseId) ?? 'conta'
  return (
    <section aria-labelledby="continue-assistindo" className="flex min-w-0 flex-col gap-3.5">
      <TituloDaSecao id="continue-assistindo">Continue assistindo</TituloDaSecao>
      <div className={cn('grid gap-5', coluna && 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]')}>
        <CursoLargo item={largo} tom={tom(largo.course)} agora={agora} />
        {coluna ? <CursoNaColuna item={coluna} tom={tom(coluna.course)} agora={agora} /> : null}
      </div>
    </section>
  )
}

// ── Trilhas para você ───────────────────────────────────────────────────────────────────────────

export function TrilhasParaVoce({ trilhas }: { trilhas: Read<BandTrackCard[]> }) {
  const names = useBandNames()
  if (trilhas.state === 'ok' && trilhas.value.length === 0) return null
  return (
    <section aria-labelledby="trilhas-para-voce" className="flex min-w-0 flex-col gap-3.5">
      <TituloDaSecao
        id="trilhas-para-voce"
        lado={
          <span className="text-[0.85rem] text-muted-foreground">Sugeridas, não obrigatórias</span>
        }
      >
        Trilhas para você
      </TituloDaSecao>
      {trilhas.state !== 'ok' ? (
        <div className="sz-card p-5">
          <NaoDeuParaLer>As trilhas voltam assim que a leitura responder.</NaoDeuParaLer>
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {trilhas.value.map((trilha, index) => {
            const tom = tomDaTrilha(trilha.areaSlug, index)
            return (
              <li key={trilha.id} className="flex min-w-0">
                <Link
                  href={trilhaHref(trilha.id)}
                  prefetch={false}
                  aria-label={`Ver a trilha ${trilha.name}`}
                  className={cn(
                    'sz-card flex w-full flex-col overflow-hidden text-foreground no-underline hover:border-(--linha-forte)',
                    `sz-parte-${tom}`,
                  )}
                >
                  <span className="flex min-h-[5.8rem] flex-col justify-between gap-2 bg-(--parte) px-[1.1rem] py-4 text-(--pen-cartao)">
                    <span className="sz-tag self-start bg-(--pen-cartao) text-(--parte)">
                      {trilha.ageBand === null
                        ? 'Para todas as idades'
                        : `Faixa ${names.label(trilha.ageBand)}`}
                    </span>
                    <span className="sz-h3 text-(--pen-cartao) [overflow-wrap:anywhere]">
                      {trilha.name}
                    </span>
                  </span>
                  <span className="flex flex-col gap-2 px-[1.1rem] py-4">
                    <span className="text-[0.85rem] text-muted-foreground">
                      {andamentoDaTrilha(trilha)}
                    </span>
                    <Barra
                      percent={percentual(trilha.done, trilha.total)}
                      label={`Andamento da trilha ${trilha.name}`}
                    />
                    <span className="font-extrabold text-(--parte) text-[0.85rem]">Ver trilha</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// ── Cursos para você ────────────────────────────────────────────────────────────────────────────

export function CapasDoAprender({
  cursos,
  tons,
  salvos,
  onSavedChange,
}: {
  cursos: readonly LearnCourse[]
  tons: ReadonlyMap<string, PartTone>
  salvos: ReadonlySet<string>
  onSavedChange: (courseId: string, saved: boolean) => void
}) {
  if (!cursos.length) return null
  return (
    <section aria-labelledby="cursos-para-voce" className="flex min-w-0 flex-col gap-3.5">
      <TituloDaSecao
        id="cursos-para-voce"
        lado={
          <a
            href="#todos-os-cursos"
            className="inline-flex min-h-11 items-center font-bold text-(--link)"
          >
            Ver todos
          </a>
        }
      >
        Cursos para você
      </TituloDaSecao>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(10.5rem,100%),1fr))] gap-4 p-0 lg:grid-cols-4">
        {cursos.map((course) => {
          const total = aulasDoCurso(course)
          const salvo = salvos.has(course.courseId)
          return (
            <li key={course.courseId} className="relative flex min-w-0">
              <Link
                href={cursoHref(course.courseSlug)}
                prefetch={false}
                className={cn(
                  'sz-capa aspect-[7/6] min-h-[11rem] w-full max-sm:aspect-[16/10] max-sm:min-h-[10rem] justify-between rounded-[18px] p-4 text-(--pen-cartao) no-underline shadow-sm transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
                  // Com a capa, o escuro só embaixo (o título), e a ilustração inteira em cima.
                  course.coverImageUrl &&
                    'before:bg-[linear-gradient(to_top,color-mix(in_oklab,var(--topo)_94%,transparent)_0%,color-mix(in_oklab,var(--topo)_60%,transparent)_38%,transparent_72%)]',
                  `sz-parte-${tons.get(course.courseId) ?? 'conta'}`,
                )}
              >
                {course.coverImageUrl ? (
                  <img src={course.coverImageUrl} alt="" loading="lazy" />
                ) : null}
                {total ? (
                  <span className="self-start rounded-full bg-[color-mix(in_oklab,var(--topo)_62%,transparent)] px-3 py-1 font-extrabold text-[0.85rem] text-(--pen-cartao) uppercase tracking-wide">
                    {aulasRotulo(total)}
                  </span>
                ) : (
                  <span />
                )}
                <span className="flex flex-col gap-1 pr-1">
                  <h3 className="sz-h3 [overflow-wrap:anywhere] [text-shadow:0_1px_2px_color-mix(in_oklab,var(--topo)_60%,transparent)]">
                    {course.title}
                  </h3>
                  {course.presenterName ? (
                    <span className="text-[0.85rem] text-(--texto-claro-2)">
                      com {course.presenterName}
                    </span>
                  ) : null}
                </span>
              </Link>
              <SaveCourseButton
                variant="capa"
                className="absolute top-3 right-3"
                courseSlug={course.courseSlug}
                courseTitle={course.title}
                saved={salvo}
                onChange={(next) => onSavedChange(course.courseId, next)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// ── Minha lista ─────────────────────────────────────────────────────────────────────────────────

/** O botão de um curso pelo andamento: Continuar, Começar, Rever ou o pacote (cadeado). */
export function AcaoDoCurso({
  course,
  primario = false,
  className,
}: {
  course: LearnCourse
  primario?: boolean
  className?: string
}) {
  const andamento = andamentoDoCurso(course)
  if (andamento.kind === 'travado')
    return (
      <Link
        href={lockedCourseLink(course).href}
        prefetch={false}
        className={cn('sz-btn-outline', BOTAO_PEQUENO, className)}
      >
        Ver o pacote<span className="sr-only">: {course.title}</span>
      </Link>
    )
  const href = cursoHref(
    course.courseSlug,
    andamento.kind === 'andamento' ? course.continueLessonId : null,
  )
  const rotulo =
    andamento.kind === 'andamento'
      ? 'Continuar'
      : andamento.kind === 'concluido'
        ? 'Rever'
        : 'Começar'
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        andamento.kind === 'concluido' ? 'sz-btn-quiet' : primario ? 'sz-btn' : 'sz-btn-outline',
        BOTAO_PEQUENO,
        className,
      )}
    >
      {rotulo}
      <span className="sr-only">: {course.title}</span>
    </Link>
  )
}

export function MinhaListaCartao({
  lista,
  tons,
  falhou,
}: {
  lista: readonly LearnCourse[]
  tons: ReadonlyMap<string, PartTone>
  falhou: boolean
}) {
  return (
    <section aria-labelledby="minha-lista" className="sz-card flex min-w-0 flex-col gap-2.5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 id="minha-lista" className="sz-h3">
          Minha lista
        </h3>
        {lista.length ? (
          <Link
            href="/aprender?acesso=lista#todos-os-cursos"
            prefetch={false}
            scroll={false}
            className="inline-flex min-h-11 items-center font-bold text-(--link) text-[0.85rem]"
          >
            Ver tudo
          </Link>
        ) : null}
      </div>
      {falhou ? (
        <NaoDeuParaLer>A sua lista continua guardada.</NaoDeuParaLer>
      ) : (
        <>
          {lista.length ? (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {lista.slice(0, 4).map((course) => {
                const total = aulasDoCurso(course)
                return (
                  <li key={course.courseId} className="flex items-center gap-3">
                    <PontoDoCurso tom={tons.get(course.courseId) ?? 'conta'} className="size-3" />
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <b className="font-extrabold">{course.title}</b>
                      {total ? ` · ${aulasRotulo(total)}` : ''}
                    </span>
                    <AcaoDoCurso course={course} />
                  </li>
                )
              })}
            </ul>
          ) : null}
          <p className="text-[0.85rem] text-muted-foreground">
            Salve um curso pelo marcador do cartão para achar depois.
          </p>
        </>
      )}
    </section>
  )
}

// ── Todos os cursos ─────────────────────────────────────────────────────────────────────────────

/** A célula "Seu andamento": a barra com "4 de 7", Concluído, Não começou ou o pacote. */
export function AndamentoNaTabela({ course }: { course: LearnCourse }) {
  const andamento = andamentoDoCurso(course)
  if (andamento.kind === 'travado')
    return (
      <span className="text-[0.85rem]">{lockedCourseLink(course).note.replace(/\.$/, '')}</span>
    )
  if (andamento.kind === 'concluido')
    return (
      <span className="sz-tag sz-tag-ok">
        <Check aria-hidden />
        Concluído
      </span>
    )
  if (andamento.kind === 'comecar')
    return <span className="text-[0.85rem] text-muted-foreground">Não começou</span>
  return (
    <span className="flex items-center gap-2.5">
      {andamento.total ? (
        <Barra
          percent={andamento.percent}
          label={`Progresso em ${course.title}`}
          className="sz-parte-aprender w-[6.1rem] shrink-0"
        />
      ) : null}
      <span className="whitespace-nowrap text-[0.85rem] text-muted-foreground">
        {andamento.total ? `${andamento.feitas} de ${andamento.total}` : 'Começou'}
      </span>
    </span>
  )
}

/** O cadeado da linha do curso que a conta não tem. */
export function Cadeado() {
  return (
    <span className="text-muted-foreground">
      <Lock className="size-[1.1rem]" aria-hidden />
      <span className="sr-only">Fora do seu acesso. </span>
    </span>
  )
}
