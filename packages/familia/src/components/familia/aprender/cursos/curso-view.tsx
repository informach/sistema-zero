'use client'

import { COURSE_HELP_BODY_MAX } from '@sistemazero/core/learning/course-help'
import { Award, Check, Download, FileText, Lock, Play, ShieldCheck, Star } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { CourseAccessNote } from '@/components/community/course-access-note'
import { CourseRatingFlow } from '@/components/community/course-rating-flow'
import { BOTAO_PEQUENO } from '@/components/familia/aprender/cursos/aprender-blocos'
import { CourseTools } from '@/components/familia/course-tools/profiles'
import { SaveCourseButton } from '@/components/familia/learn/save-course-button'
import { apiSend } from '@/lib/api'
import { aulasDoCursoComEstado, type CursoData, type EstadoDaAula } from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { conviteHref } from '@/lib/convite-comunidade'
import { courseKicker, isCourseDone } from '@/lib/course-levels'
import { lessonCountLabel, nextLessonOf } from '@/lib/course-outline'
import { cursoHref, FAMILIA_ROUTES, recadoHref } from '@/lib/familia-routes'

/** O caminho "Aprender › Curso" acima do cabeçalho. */
function Caminho() {
  return (
    <nav
      aria-label="Caminho"
      className="flex flex-wrap items-center gap-2 font-bold text-[0.85rem] text-muted-foreground"
    >
      <Link
        href={FAMILIA_ROUTES.aprender}
        prefetch={false}
        className="inline-flex min-h-11 items-center text-(--link) hover:underline"
      >
        Aprender
      </Link>
      <span aria-hidden>›</span>
      <span aria-current="page">Curso</span>
    </nav>
  )
}

/**
 * O curso por dentro (Mesa da família, lote 4, prancha Curso): o cabeçalho marinho com o
 * andamento, "Continuar de onde parei" e "Na minha lista", ao lado da foto de quem apresenta; as
 * aulas com o estado de cada uma ("Continue aqui" com a anotação de onde a pessoa parou); o
 * certificado; e, ao lado, os materiais, "Travou em algum ponto?" (a dúvida sobre o curso, que
 * vira conversa em Recados) e "Avaliar o curso". Só desenho: os dados chegam lidos (`readCurso`).
 */
export function CursoView({
  data,
  pratica,
  entrada,
}: {
  entrada?: ReturnType<typeof import('@/lib/entrada-curso').entradaCurso>
  data: CursoData
  pratica?: React.ReactNode
}) {
  const { course } = data
  const [saved, setSaved] = useState(data.saved)
  const next = nextLessonOf(course)
  const aqui = next && !next.lesson.completed && !next.lesson.locked ? next.lesson.id : null
  const modulos = aulasDoCursoComEstado(course, aqui)
  const { progress } = course
  const concluido = isCourseDone(course)
  const iniciado = progress.completedLessons > 0 || !!course.continueLessonId
  const foto = entrada?.cover ?? course.presenterPhotoUrl ?? course.coverImageUrl ?? null
  const fotoAlt =
    !entrada && course.presenterPhotoUrl && course.presenterName ? course.presenterName : ''
  const nota = data.nota.state === 'ok' ? data.nota.value : null
  // A anotação aparece na aula em que foi feita; sem aula, na de continuar.
  const notaEm = nota ? (nota.lessonId ?? aqui) : null
  const materiais = new Set(course.materialLessonIds ?? [])
  const comMaterial = modulos.flatMap((modulo) =>
    modulo.aulas.filter((aula) => materiais.has(aula.lesson.id)),
  )
  const primeiraTravada = modulos
    .flatMap((modulo) => modulo.aulas)
    .find((aula) => aula.estado === 'travada')?.lesson.id
  const ratingPending = course.ratingState === 'classification_pending'
  const linhaDeQuem = [
    course.presenterName ? `com ${course.presenterName}.` : null,
    course.subtitle,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="sz-page flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <Caminho />
      <header
        className={cn(
          'sz-card grid overflow-hidden p-0',
          foto && 'md:grid-cols-[minmax(0,1fr)_13rem] xl:grid-cols-[minmax(0,1fr)_20rem]',
        )}
      >
        <div className="flex min-w-0 flex-col justify-between gap-4 bg-(--escuro) p-8 text-(--texto-claro) max-md:p-5">
          <div className="flex flex-wrap gap-2">
            <span className="sz-tag bg-(--pen-cartao) text-(--escuro)">
              {entrada
                ? `Com ${entrada.name}`
                : courseKicker({ ...course, forParents: data.parents })}
            </span>
            <span className="sz-tag bg-(--topo-vidro) text-(--texto-claro)">
              {lessonCountLabel(progress.totalLessons)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="sz-h1 text-[2.33rem] text-(--texto-claro) max-md:text-[clamp(1.5rem,8.4vw,1.75rem)]">
              {course.title}
            </h1>
            {entrada && <p>{entrada.chamada}</p>}
            {!entrada && linhaDeQuem ? (
              <p className="text-(--texto-claro-2)">{linhaDeQuem}</p>
            ) : null}
            <CourseAccessNote
              reason={course.accessReason}
              className="text-(--texto-claro-2) text-[0.85rem]"
            />
          </div>
          <div className="flex max-w-[29rem] flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-(--texto-claro-2) text-[0.85rem]">
              <span>
                {progress.completedLessons} de {lessonCountLabel(progress.totalLessons)}{' '}
                {progress.completedLessons === 1 ? 'concluída' : 'concluídas'}
              </span>
              <span>{progress.percent}%</span>
            </div>
            <div
              className="sz-barra bg-(--topo-vidro) [&>i]:bg-(--estrela)"
              role="progressbar"
              aria-label={`Andamento em ${course.title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percent}
            >
              <i style={{ width: `${progress.percent}%` }} />
            </div>
            {data.accessPeriod ? (
              <p className="text-(--texto-claro-2) text-[0.85rem]">{data.accessPeriod}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {next ? (
              <Link
                href={cursoHref(course.slug, next.lesson.id)}
                prefetch={false}
                className="sz-btn bg-(--pen-cartao) text-(--escuro) hover:bg-(--chao-2) max-sm:w-full max-sm:px-3"
              >
                <Play className="fill-current" aria-hidden />
                {concluido
                  ? 'Rever o curso'
                  : iniciado
                    ? 'Continuar de onde parei'
                    : entrada
                      ? 'Começar a primeira aula'
                      : 'Começar o curso'}
              </Link>
            ) : null}
            {saved !== null ? (
              <SaveCourseButton
                variant="cabecalho"
                courseSlug={course.slug}
                courseTitle={course.title}
                saved={saved}
                onChange={setSaved}
              />
            ) : null}
          </div>
        </div>
        {foto ? (
          <div
            className={cn(
              'relative min-h-80 bg-(--parte-aprender-suave) max-md:min-h-56',
              // No celular, a foto de quem apresenta sai: as ferramentas e as aulas sobem.
              !entrada && 'max-md:hidden',
            )}
          >
            <img
              src={foto}
              alt={fotoAlt}
              className={cn(
                'absolute inset-0 size-full',
                entrada ? 'object-contain p-4' : 'object-cover',
              )}
            />
          </div>
        ) : null}
      </header>

      {!!course.courseTools?.enabled.length && (
        <CourseTools slug={course.slug} config={course.courseTools} />
      )}
      {pratica}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section
          aria-labelledby="aulas"
          className="sz-card flex min-w-0 flex-col gap-2 p-6 max-md:p-4"
        >
          {modulos.map((modulo, index) => (
            <div key={modulo.moduleId} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                {index === 0 ? (
                  <h2 id="aulas" className="sz-h2">
                    Aulas
                  </h2>
                ) : (
                  <span />
                )}
                <span className="text-[0.85rem] text-muted-foreground">
                  {modulos.length === 1 ? 'Módulo único' : `Módulo ${index + 1} · ${modulo.title}`}
                </span>
              </div>
              <ol className="m-0 flex list-none flex-col p-0">
                {modulo.aulas.map((aula) => (
                  <LinhaDaAula
                    key={aula.lesson.id}
                    slug={course.slug}
                    title={aula.lesson.title}
                    resumo={
                      entrada
                        ? (entrada.summaries as Record<string, string>)[aula.lesson.title]
                        : undefined
                    }
                    lessonId={aula.lesson.id}
                    number={aula.number}
                    estado={aula.estado}
                    comecar={aula.estado === 'aqui' && !iniciado}
                    nota={nota && notaEm === aula.lesson.id ? nota.text : null}
                    explicaTrava={aula.lesson.id === primeiraTravada}
                  />
                ))}
              </ol>
            </div>
          ))}
          {entrada && (iniciado || concluido) ? (
            <aside className="sz-cartao-parte sz-parte-criar mt-3 flex flex-col items-start gap-2 p-4">
              <b>Experimente uma ideia do curso</b>
              <p className="text-[0.9rem]">
                {entrada.ideia === 'vivi'
                  ? 'Desenhe o que acontece agora e o que vem depois para preparar uma mudança de atividade.'
                  : 'Invente uma porta que só abre com a chave e teste a regra. Até onde o personagem chega sem ela?'}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link
                  href={`${FAMILIA_ROUTES.criar}?ideia=${entrada.ideia}`}
                  prefetch={false}
                  className="sz-btn-outline min-h-11"
                >
                  Ver a ideia em Criar
                </Link>
                <Link
                  href={conviteHref(entrada.ideia)}
                  className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
                  prefetch={false}
                >
                  Levar o assunto à Comunidade
                </Link>
              </div>
            </aside>
          ) : null}
          {course.hasCertificate ? (
            <div className="sz-flat mt-2 flex flex-wrap items-center gap-3.5 p-4 max-sm:flex-col max-sm:items-start">
              <span className="sz-ico bg-(--estrela-suave) text-(--aviso-texto)">
                <Award aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <b>Certificado do curso</b>
                <span className="text-[0.85rem] text-muted-foreground">
                  {concluido
                    ? 'Você concluiu as aulas. Confira a emissão em Certificados.'
                    : `Para receber o certificado com seu nome completo, conclua ${progress.totalLessons === 1 ? 'a aula' : `as ${progress.totalLessons} aulas`}.`}
                </span>
              </div>
              {concluido ? (
                <Link
                  href={FAMILIA_ROUTES.certificados}
                  prefetch={false}
                  className={cn('sz-btn-outline', BOTAO_PEQUENO)}
                >
                  Ver certificados
                </Link>
              ) : null}
            </div>
          ) : null}
        </section>

        <aside aria-label="Apoio do curso" className="flex min-w-0 flex-col gap-4">
          {comMaterial.length ? (
            <section aria-labelledby="materiais" className="sz-card flex flex-col gap-2.5 p-5">
              <h3 id="materiais" className="sz-h3">
                Materiais de apoio
              </h3>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {comMaterial.map((aula) => (
                  <li key={aula.lesson.id} className="flex flex-wrap items-center gap-3">
                    <span className="sz-ico sz-parte-aprender">
                      {aula.estado === 'travada' ? <Lock aria-hidden /> : <FileText aria-hidden />}
                    </span>
                    <span className="flex min-w-0 flex-1 basis-32 flex-col">
                      <b className="[overflow-wrap:anywhere]">{aula.lesson.title}</b>
                      <span className="text-[0.85rem] text-muted-foreground">
                        {aula.estado === 'travada'
                          ? 'Abre com a aula'
                          : `Material da aula ${aula.number}`}
                      </span>
                    </span>
                    {aula.estado === 'travada' ? null : (
                      <Link
                        href={cursoHref(course.slug, aula.lesson.id)}
                        prefetch={false}
                        className={cn('sz-btn-outline', BOTAO_PEQUENO)}
                      >
                        <Download aria-hidden />
                        Abrir
                        <span className="sr-only">: material da aula {aula.number}</span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <div id="duvidas">
            <DuvidaDoCurso courseSlug={course.slug} />
          </div>
          {course.courseTools?.enabled.includes('dizer') && (
            <Link
              className="sz-card flex items-center gap-3 p-5"
              href={cursoHref(course.slug) + '/aconteceu-algo-estranho'}
              prefetch={false}
            >
              <ShieldCheck className="shrink-0" aria-hidden />
              <span>
                <strong className="block">Aconteceu algo estranho</strong>O que fazer se alguém
                pediu foto, contato ou segredo
              </span>
            </Link>
          )}
          <section aria-labelledby="avaliar" className="sz-card flex flex-col gap-2.5 p-5">
            <h3 id="avaliar" className="sz-h3">
              Avaliar o curso
            </h3>
            {course.myRating && !ratingPending ? (
              <>
                <Estrelas valor={course.myRating.rating} />
                <p className="text-[0.85rem] text-muted-foreground">
                  Você já avaliou este curso. Obrigado por ajudar outras famílias a escolher.
                </p>
              </>
            ) : (
              <>
                <Estrelas valor={0} />
                <p className="text-[0.85rem] text-muted-foreground">
                  Leva menos de um minuto e ajuda outras famílias a escolher.
                </p>
                <CourseRatingFlow
                  classificationPending={ratingPending}
                  trigger="quiet"
                  courseSlug={course.slug}
                  initialRating={course.myRating}
                  shareUrl={data.shareUrl}
                  viewer={data.viewer}
                />
              </>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}

/** As cinco estrelas do cartão de avaliação (desenho; quem avalia é o fluxo de sempre). */
function Estrelas({ valor }: { valor: number }) {
  return (
    <span
      className="flex gap-1"
      role="img"
      aria-label={valor ? `${valor} de 5 estrelas` : 'Ainda sem avaliação'}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={cn(
            'size-7',
            n <= Math.round(valor) ? 'fill-(--estrela) text-(--estrela)' : 'text-(--linha-forte)',
          )}
        />
      ))}
    </span>
  )
}

const ACAO_DA_AULA: Record<Exclude<EstadoDaAula, 'travada'>, string> = {
  feita: 'Rever',
  aqui: 'Continuar',
  aberta: 'Abrir',
}

function LinhaDaAula({
  slug,
  lessonId,
  title,
  number,
  estado,
  comecar,
  nota,
  resumo,
  explicaTrava,
}: {
  slug: string
  lessonId: string
  title: string
  number: number
  estado: EstadoDaAula
  comecar: boolean
  nota: string | null
  resumo?: string
  explicaTrava: boolean
}) {
  return (
    <li
      aria-current={estado === 'aqui' ? 'step' : undefined}
      className={cn(
        'flex flex-wrap items-center gap-x-3.5 gap-y-2 border-border border-b px-3 py-3',
        estado === 'aqui' && 'rounded-[14px] bg-(--parte-aprender-suave)',
        estado === 'travada' && 'text-muted-foreground',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'sz-av sz-av-sm',
          estado === 'feita'
            ? 'bg-(--ok)'
            : estado === 'aqui'
              ? 'bg-(--parte-aprender)'
              : 'border-2 border-(--linha-forte) bg-card text-muted-foreground',
        )}
      >
        {estado === 'feita' ? (
          <Check className="size-4" />
        ) : estado === 'travada' ? (
          <Lock className="size-4" />
        ) : (
          number
        )}
      </span>
      <span className="flex min-w-0 flex-[1_1_14rem] flex-col gap-0.5">
        <b className="[overflow-wrap:anywhere]">
          Aula {number} · {title}
          {estado === 'travada' ? <span className="sr-only"> (ainda fechada)</span> : null}
        </b>
        {resumo && (
          <details className="my-1 text-sm">
            <summary className="sz-link cursor-pointer">Resumo</summary>
            <p>{resumo}</p>
          </details>
        )}
        {nota ? (
          <span className="text-[0.85rem] text-muted-foreground">Onde você parou: “{nota}”</span>
        ) : null}
        {explicaTrava ? (
          <span className="text-[0.85rem]">Abre quando a anterior for concluída</span>
        ) : null}
      </span>
      <span className="ml-auto flex flex-wrap items-center gap-2.5">
        {estado === 'feita' ? (
          <span className="sz-tag sz-tag-ok">
            <Check aria-hidden />
            Concluída
          </span>
        ) : null}
        {estado === 'aqui' ? (
          <span className="sz-tag sz-tag-azul">{comecar ? 'Comece aqui' : 'Continue aqui'}</span>
        ) : null}
        {estado === 'travada' ? null : (
          <Link
            href={cursoHref(slug, lessonId)}
            prefetch={false}
            className={cn(estado === 'aqui' ? 'sz-btn' : 'sz-btn-quiet', BOTAO_PEQUENO)}
          >
            {comecar ? 'Começar' : ACAO_DA_AULA[estado]}
            <span className="sr-only">: aula {number}</span>
          </Link>
        )}
      </span>
    </li>
  )
}

/**
 * "Travou em algum ponto?": a dúvida sobre o curso inteiro (`POST
 * /api/members/courses/:slug/course-help`), que vira conversa em Recados. O mesmo `requestId` vale
 * para tentar de novo (não duplica a mensagem); depois de enviada, "Ver em Recados".
 */
function DuvidaDoCurso({ courseSlug }: { courseSlug: string }) {
  const ids = useId()
  const campo = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  // A pessoa pode começar a escrever no HTML inicial, antes do primeiro onChange.
  useEffect(() => {
    if (window.location.hash === '#duvidas') campo.current?.focus()
    const rascunho = campo.current?.value
    if (rascunho) setText(rascunho)
  }, [])
  const [state, setState] = useState<
    { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; threadId: string } | { kind: 'error' }
  >({ kind: 'idle' })
  const requestId = useRef<string | null>(null)

  async function send() {
    const body = text.trim()
    if (!body || state.kind === 'sending') return
    requestId.current ??= crypto.randomUUID()
    setState({ kind: 'sending' })
    try {
      const reply = await apiSend<{ threadId?: unknown }>(
        `/api/members/courses/${encodeURIComponent(courseSlug)}/course-help`,
        'POST',
        { body, requestId: requestId.current },
      )
      if (typeof reply?.threadId !== 'string') throw new Error('resposta sem conversa')
      requestId.current = null
      setText('')
      setState({ kind: 'sent', threadId: reply.threadId })
    } catch {
      setState({ kind: 'error' })
    }
  }

  return (
    <section aria-labelledby={`${ids}-titulo`} className="sz-card flex flex-col gap-2.5 p-5">
      <h3 id={`${ids}-titulo`} className="sz-h3">
        Travou em algum ponto?
      </h3>
      <label htmlFor={`${ids}-texto`} className="font-bold text-[0.85rem]">
        Sua dúvida sobre este curso
      </label>
      <textarea
        ref={campo}
        id={`${ids}-texto`}
        rows={3}
        value={text}
        maxLength={COURSE_HELP_BODY_MAX}
        onChange={(event) => {
          setText(event.target.value)
          if (state.kind !== 'sending') setState({ kind: 'idle' })
        }}
        placeholder="Escreva sem identificar crianças ou outras pessoas"
        className="min-h-24 w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5"
      />
      <p className="text-[0.85rem] text-muted-foreground">
        Suas dúvidas ajudam a melhorar as aulas. Quando houver uma explicação complementar, ela
        aparece aqui, sem promessa de resposta individual.
      </p>
      <button
        type="button"
        onClick={send}
        disabled={!text.trim() || state.kind === 'sending'}
        className="sz-btn-outline"
      >
        {state.kind === 'sending' ? 'Enviando…' : 'Enviar dúvida'}
      </button>
      <div role="status" className="text-[0.85rem]">
        {state.kind === 'sent' ? (
          <span className="flex flex-wrap items-center gap-x-2">
            <span>Dúvida enviada.</span>
            <Link
              href={recadoHref(state.threadId)}
              prefetch={false}
              className="sz-link -my-3 inline-block py-3"
            >
              Ver em Recados
            </Link>
          </span>
        ) : state.kind === 'error' ? (
          'Não deu para enviar agora. Tente de novo.'
        ) : null}
      </div>
    </section>
  )
}
