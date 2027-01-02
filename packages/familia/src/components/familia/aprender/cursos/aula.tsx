'use client'

import { LessonTranscriptsSchema } from '@sistemazero/core/learning/lesson-transcripts'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ArrowLeft, Check, ListOrdered, Lock, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { TextoMaiorButton } from '@/components/familia/learn/proximo-passo'
import type { EstadoDaParte } from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { cursoHref } from '@/lib/familia-routes'
import type { CourseDetailView, LessonDetailView } from '@/lib/types'

/**
 * As peças da aula (Mesa da família, lote 4, prancha Aula): a barra marinho, os gomos das partes,
 * a transcrição lida sob demanda e o painel "Aulas do curso". A apresentação dos blocos continua
 * no member-shell (`LessonSections`); aqui é só a moldura em volta.
 *
 * ⚠️ A aula usa o tema do Kids (`globals.generated.css`, raiz de 16 px): as peças do Família só
 * valem dentro de `.sz-community-chrome` (cada peça daqui leva a classe), e a medida arbitrária em
 * `rem` não cresce com ela: a letra mínima de 15 px é `text-[0.9375rem]`.
 */

/**
 * O botão claro da barra marinho (fundo de vidro, letra clara). No celular os três ajustes ficam numa
 * linha só: abaixo de 375 px sai o desenho e fica a palavra.
 */
const BOTAO_DA_BARRA =
  'inline-flex min-h-11 items-center gap-2 rounded-[0.75rem] border-0 bg-(--topo-vidro) px-4 font-bold text-(--texto-claro) text-[0.9375rem] hover:bg-white/20 max-md:gap-1.5 max-md:px-3 max-[374px]:[&>svg]:hidden'

export function BarraDaAula({
  course,
  lessonTitle,
  numero,
  total,
  textosParaOuvir,
  listaAberta,
  onLista,
}: {
  course: Pick<CourseDetailView, 'slug' | 'title'>
  lessonTitle: string
  numero: number | null
  total: number
  /** Os textos da parte aberta, para o "Ouvir" (vazio: o botão some). */
  textosParaOuvir: string[]
  listaAberta: boolean | null
  onLista: () => void
}) {
  return (
    <header className="sz-community-chrome flex flex-wrap items-center gap-x-4 gap-y-3 bg-(--escuro) px-6 py-3 text-(--texto-claro) max-md:gap-x-3 max-md:gap-y-2.5 max-md:px-4 max-md:py-2.5">
      <Link
        href={cursoHref(course.slug)}
        prefetch={false}
        className={cn(
          BOTAO_DA_BARRA,
          'max-md:size-11 max-md:flex-none max-md:justify-center max-md:px-0 max-[374px]:[&>svg]:block',
        )}
      >
        <ArrowLeft className="size-[1.1em]" aria-hidden />
        <span className="max-md:sr-only">Voltar ao curso</span>
      </Link>
      <div className="flex min-w-0 flex-1 flex-col md:min-w-[15rem]">
        <span className="font-extrabold text-(--texto-claro-2) text-[0.9375rem]">
          {/* No celular fica só "Aula 5 de 7": o nome do curso tomava uma linha acima do vídeo. */}
          <span className={numero ? 'max-md:sr-only' : undefined}>
            {course.title}
            {numero ? ' · ' : ''}
          </span>
          {numero ? `Aula ${numero} de ${total}` : ''}
        </span>
        <b className="text-[1rem] [overflow-wrap:anywhere]">{lessonTitle}</b>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 max-md:basis-full max-md:gap-2">
        <TextoMaiorButton
          className={cn(
            BOTAO_DA_BARRA,
            'aria-pressed:bg-(--pen-cartao) aria-pressed:text-(--escuro) aria-pressed:hover:bg-(--chao-2)',
          )}
        />
        {textosParaOuvir.length ? (
          <ZappyOuvirButton
            textos={textosParaOuvir}
            rotulo="Ouvir esta parte"
            className={cn(BOTAO_DA_BARRA, 'rounded-[0.75rem] hover:text-(--texto-claro)')}
          />
        ) : null}
        <button
          type="button"
          aria-expanded={listaAberta ?? undefined}
          aria-controls="kids-lesson-outline"
          onClick={onLista}
          className={cn(
            BOTAO_DA_BARRA,
            listaAberta !== false &&
              'lg:bg-(--pen-cartao) lg:text-(--escuro) lg:hover:bg-(--chao-2)',
            listaAberta && 'bg-(--pen-cartao) text-(--escuro) hover:bg-(--chao-2)',
          )}
        >
          <ListOrdered className="size-[1.1em]" aria-hidden />
          <span>
            Aulas<span className="max-md:sr-only"> do curso</span>
          </span>
        </button>
      </div>
    </header>
  )
}

/** "Parte 2 de 4" com um gomo por parte (feita, a aberta, por fazer). */
export function GomosDaAula({ gomos, aberta }: { gomos: EstadoDaParte[]; aberta: number }) {
  if (gomos.length < 2) return null
  return (
    <nav aria-label="Partes da aula" className="flex flex-col gap-2 max-md:contents">
      <div className="flex flex-wrap items-baseline justify-between gap-2 max-md:self-center">
        <span className="sz-kicker">
          Parte {aberta + 1} de {gomos.length}
        </span>
        <span className="text-[0.9375rem] text-muted-foreground max-md:sr-only">
          Você pode voltar a qualquer parte
        </span>
      </div>
      <ol className="m-0 flex list-none gap-2.5 p-0 max-md:relative max-md:col-span-2">
        {gomos.map((estado, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a parte é a posição dela na aula.
            key={index}
            aria-current={estado === 'aqui' ? 'step' : undefined}
            className="flex min-w-0 flex-1 flex-col gap-1.5"
          >
            <span
              aria-hidden
              className={cn(
                'h-1.5 rounded-full',
                estado === 'feita'
                  ? 'bg-(--ok)'
                  : estado === 'aqui'
                    ? 'bg-(--parte-aprender)'
                    : 'bg-(--linha-forte)',
              )}
            />
            <span
              className={cn(
                'truncate font-extrabold text-[0.9375rem] max-md:sr-only',
                estado === 'feita'
                  ? 'text-(--ok)'
                  : estado === 'aqui'
                    ? 'text-(--parte-aprender)'
                    : 'text-muted-foreground',
              )}
            >
              Parte {index + 1}
              <span className="sr-only">
                {estado === 'feita' ? ', feita' : estado === 'aqui' ? ', você está aqui' : ''}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </nav>
  )
}

type Transcricao =
  | { state: 'fechada' }
  | { state: 'lendo' }
  | { state: 'ok'; paragrafos: string[][] }
  | { state: 'falhou' }

/**
 * "Com legendas" e "Ler a transcrição" (só quando a parte aberta tem vídeo com legenda). O texto é
 * lido quando a pessoa abre (`GET …/lessons/:id/transcripts`, com `?parents=1` no curso para
 * responsáveis), e só o dos vídeos desta parte aparece.
 */
export function TranscricaoDaParte({
  courseSlug,
  lessonId,
  parents,
  blockIds,
}: {
  courseSlug: string
  lessonId: string
  parents: boolean
  /** Os vídeos da parte aberta. */
  blockIds: readonly string[]
}) {
  const [estado, setEstado] = useState<Transcricao>({ state: 'fechada' })

  async function ler() {
    setEstado({ state: 'lendo' })
    try {
      const response = await sessionFetch(
        `/api/members/courses/${encodeURIComponent(courseSlug)}/lessons/${encodeURIComponent(lessonId)}/transcripts${parents ? '?parents=1' : ''}`,
        { cache: 'no-store' },
      )
      const parsed = LessonTranscriptsSchema.safeParse(response.ok ? await response.json() : null)
      if (!parsed.success) throw new Error('transcrição ilegível')
      const ids = new Set(blockIds)
      setEstado({
        state: 'ok',
        paragrafos: parsed.data.transcripts
          .filter((item) => ids.has(item.blockId))
          .map((item) => item.paragraphs),
      })
    } catch {
      setEstado({ state: 'falhou' })
    }
  }

  const aberta = estado.state !== 'fechada'
  return (
    <div className="flex flex-col gap-3 max-md:contents max-md:*:col-span-2">
      <div className="flex flex-wrap items-center gap-3 max-md:col-span-1! max-md:col-start-2! max-md:row-start-1">
        <span className="sz-tag sz-tag-ok max-md:sr-only">
          <Check aria-hidden />
          Com legendas
        </span>
        <button
          type="button"
          aria-expanded={aberta}
          onClick={() => (aberta ? setEstado({ state: 'fechada' }) : ler())}
          className="sz-btn-quiet min-h-11 text-[0.9375rem]"
        >
          {aberta ? 'Fechar a transcrição' : 'Ler a transcrição'}
        </button>
      </div>
      {estado.state === 'lendo' ? (
        <p role="status" className="text-[0.9375rem] text-muted-foreground">
          Lendo a transcrição…
        </p>
      ) : null}
      {estado.state === 'falhou' ? (
        <div className="sz-card p-5">
          <NaoDeuParaLer
            onRetry={ler}
            className="[&_a]:text-[0.9375rem] [&_button]:text-[0.9375rem] [&_span]:text-[0.9375rem]"
          >
            A transcrição desta parte não abriu.
          </NaoDeuParaLer>
        </div>
      ) : null}
      {estado.state === 'ok' ? (
        <section aria-label="Transcrição" className="sz-card flex flex-col gap-3 p-6 max-md:p-4">
          {estado.paragrafos.length ? (
            estado.paragrafos.map((paragrafos, video) =>
              paragrafos.map((texto, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: o parágrafo é a posição dele no vídeo.
                <p key={`${video}:${index}`} className="text-[1rem] leading-relaxed">
                  {texto}
                </p>
              )),
            )
          ) : (
            <p className="text-muted-foreground">Esta parte ainda não tem transcrição.</p>
          )}
        </section>
      ) : null}
    </div>
  )
}

/**
 * "Aulas do curso": o andamento, as aulas (a aberta com as partes dela) e "Recolher". No
 * computador é a coluna da direita; no celular, a gaveta que abre pela barra. O id
 * `kids-lesson-outline` é o gancho do tema da aula (a coluna empurra o conteúdo e o rodapé).
 */
export function PainelDasAulas({
  course,
  lessonId,
  numeros,
  partes,
  aberto,
  onFechar,
}: {
  course: Pick<CourseDetailView, 'slug' | 'modules' | 'progress'>
  lessonId: string
  numeros: ReadonlyMap<string, number>
  partes: EstadoDaParte[]
  /** `null` antes de medir a janela: aberto no computador, fechado no celular. */
  aberto: boolean | null
  onFechar: () => void
}) {
  const aulas = course.modules.flatMap((module) => module.lessons)
  const { progress } = course
  return (
    <>
      <button
        type="button"
        onClick={onFechar}
        data-lesson-backdrop=""
        aria-label="Fechar a lista de aulas"
        aria-hidden={!aberto}
        inert={!aberto}
        tabIndex={-1}
        className={cn(
          'sz-community-chrome fixed inset-0 z-[60] bg-foreground/25 lg:hidden',
          aberto ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <aside
        id="kids-lesson-outline"
        aria-label="Aulas do curso"
        aria-hidden={aberto === false ? true : undefined}
        inert={aberto === false}
        className={cn(
          'sz-community-chrome fixed inset-y-0 right-0 z-[61] flex w-[var(--lesson-outline-width,min(20rem,90vw))] flex-col gap-1.5 overflow-y-auto border-border border-l bg-card px-4 py-5 lg:z-40',
          aberto === false && 'hidden',
          aberto === null && 'max-lg:hidden',
        )}
      >
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <h3 className="sz-h3">Aulas do curso</h3>
          <button
            type="button"
            onClick={onFechar}
            className="sz-btn-quiet min-h-11 text-[0.9375rem]"
            aria-label="Recolher a lista de aulas"
          >
            <X className="lg:hidden" aria-hidden />
            Recolher
          </button>
        </div>
        <div className="flex flex-col gap-1.5 px-2 pb-2.5">
          <div
            className="sz-barra sz-parte-aprender"
            role="progressbar"
            aria-label="Andamento do curso"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
          >
            <i style={{ width: `${progress.percent}%` }} />
          </div>
          <span className="text-[0.9375rem] text-muted-foreground">
            {progress.completedLessons} de {progress.totalLessons}{' '}
            {progress.completedLessons === 1 ? 'concluída' : 'concluídas'}
          </span>
        </div>
        <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
          {aulas.map((aula) => {
            const numero = numeros.get(aula.id) ?? 0
            const atual = aula.id === lessonId
            const conteudo = (
              <>
                <span
                  aria-hidden
                  className={cn(
                    'w-5 shrink-0 text-center font-black text-[0.9375rem]',
                    aula.completed
                      ? 'text-(--ok)'
                      : atual
                        ? 'text-(--parte-aprender)'
                        : 'text-muted-foreground',
                  )}
                >
                  {aula.completed ? (
                    <Check className="size-[1.1rem]" />
                  ) : aula.locked ? (
                    <Lock className="size-4" />
                  ) : (
                    numero
                  )}
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  Aula {numero} · {aula.title}
                  {aula.completed ? <span className="sr-only"> (concluída)</span> : null}
                  {aula.locked ? <span className="sr-only"> (ainda fechada)</span> : null}
                </span>
              </>
            )
            const classe = cn(
              'flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 py-2.5',
              atual ? 'bg-(--parte-aprender-suave) font-extrabold' : 'font-semibold',
            )
            return (
              <li key={aula.id}>
                {aula.locked && !atual ? (
                  <span className={cn(classe, 'text-muted-foreground')}>{conteudo}</span>
                ) : (
                  <Link
                    href={cursoHref(course.slug, aula.id)}
                    prefetch={false}
                    aria-current={atual ? 'page' : undefined}
                    className={cn(classe, 'text-foreground hover:bg-muted')}
                  >
                    {conteudo}
                  </Link>
                )}
                {atual && partes.length > 1 ? (
                  <ul className="m-0 flex list-none flex-col gap-0.5 py-1 pr-3 pl-10">
                    {partes.map((estado, index) => (
                      <li
                        // biome-ignore lint/suspicious/noArrayIndexKey: a parte é a posição dela na aula.
                        key={index}
                        className={cn(
                          'text-[0.9375rem]',
                          estado === 'feita'
                            ? 'font-extrabold text-(--ok)'
                            : estado === 'aqui'
                              ? 'font-black text-(--parte-aprender)'
                              : 'text-muted-foreground',
                        )}
                      >
                        Parte {index + 1}
                        {estado === 'feita'
                          ? ' · feita'
                          : estado === 'aqui'
                            ? ' · você está aqui'
                            : ''}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ol>
      </aside>
    </>
  )
}

/** Os vídeos de uma parte (os blocos de vídeo dela; a aula sem partes, todos). */
export function videosDaParte(
  lesson: Pick<LessonDetailView, 'blocks' | 'sections'>,
  index: number,
): string[] {
  const section = lesson.sections?.[index]
  const ids = section ? new Set(section.blockIds) : null
  return lesson.blocks
    .filter((block) => (ids ? ids.has(block.id) : true))
    .filter((block) => (block.content as { kind?: unknown } | null)?.kind === 'video')
    .map((block) => block.id)
}
