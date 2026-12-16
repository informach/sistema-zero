import { lessonNumbers } from '@sistemazero/member-shell/lib/course-outline'
import { Play } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { cursoHref } from '@/lib/familia-routes'
import type { HomeData, NextLesson, StudyCourseDetail, StudyCourseItem } from '@/lib/home-data'
import { diaDaAnotacao } from '@/lib/inicio'

/**
 * "Continue de onde parou" no Início (Mesa da família, lote 2). `coluna` é o cartão ao lado de
 * "Precisa de você" (prancha Inicio); `largo` é o da linha de dois blocos, com a capa à esquerda
 * e a duração da próxima aula (pranchas InicioEmDia e InicioUmaCrianca). Sem o detalhe do curso,
 * o cartão sai dos dados da lista (título, capa, progresso e onde continuar).
 */
export function ContinueCard({
  variante,
  item,
  course,
  next,
  nextStep,
  nextStepNote,
  now,
}: {
  variante: 'largo' | 'coluna'
  item: StudyCourseItem
  course: StudyCourseDetail | null
  next: NextLesson | null
  nextStep: string | null
  nextStepNote: HomeData['nextStepNote']
  now: Date
}) {
  const slug = course?.slug ?? item.courseSlug
  const title = course?.title ?? item.title
  const cover = course?.coverImageUrl ?? item.coverImageUrl
  const progress = course?.progress ?? item.progress
  const { completedLessons, totalLessons } = progress
  const percent = Math.max(
    0,
    Math.min(100, Math.round(totalLessons ? (completedLessons / totalLessons) * 100 : 0)),
  )
  const largo = variante === 'largo'
  const minutos = largo ? next?.lesson.estimatedMinutes : null
  const notedLesson =
    course && nextStepNote?.lessonId
      ? (lessonNumbers(course.modules).get(nextStepNote.lessonId) ?? null)
      : null
  const notedDay = nextStepNote ? diaDaAnotacao(nextStepNote.updatedAt, now) : null
  const notedLine = [notedLesson ? `Sua anotação na aula ${notedLesson}` : 'Sua anotação', notedDay]
    .filter(Boolean)
    .join(', ')

  const capa = (
    <div className={cn('sz-capa sz-parte-conta', largo ? 'min-h-[13rem]' : 'min-h-[7.3rem]')}>
      {cover ? <img src={cover} alt="" loading="lazy" /> : null}
      <span className="sz-kicker">
        Curso · {totalLessons} {totalLessons === 1 ? 'aula' : 'aulas'}
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="sz-h3 text-[1.22rem] [overflow-wrap:anywhere]">{title}</h3>
        {next ? (
          <span className="text-[0.85rem]">
            Aula {next.number} de {totalLessons}
          </span>
        ) : null}
      </div>
    </div>
  )

  const cabecalho = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="continue" className="sz-h2">
        Continue de onde parou
      </h2>
      <span className="sz-tag sz-tag-azul">Seu curso</span>
    </div>
  )
  const corpo = (
    <>
      {nextStep ? (
        <div className="sz-flat flex flex-col gap-1 p-4">
          <span className="sz-kicker">Onde você parou</span>
          <p className={largo ? 'text-[1rem]' : undefined}>“{nextStep}”</p>
          <span className="text-[0.85rem] text-muted-foreground">{notedLine}</span>
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap justify-between gap-x-3 text-[0.85rem] text-muted-foreground">
          <span>
            {completedLessons} de {totalLessons} aulas concluídas
            {minutos ? ` · a próxima tem ${minutos} min` : ''}
          </span>
          <span>{percent}%</span>
        </div>
        <div
          className="sz-barra sz-parte-aprender"
          role="progressbar"
          aria-label={`Progresso em ${title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <i style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Link
          href={cursoHref(slug, next?.lesson.id ?? item.continueLessonId)}
          prefetch={false}
          className="sz-btn"
        >
          <Play className="fill-current" aria-hidden />
          {next ? `Continuar a aula ${next.number}` : 'Continuar'}
        </Link>
        <Link href={cursoHref(slug)} prefetch={false} className="sz-btn-outline">
          Ver aulas
        </Link>
      </div>
    </>
  )

  if (largo)
    return (
      <section
        aria-labelledby="continue"
        className="sz-card grid items-stretch gap-5 p-5 sm:grid-cols-[minmax(0,16.7rem)_minmax(0,1fr)]"
      >
        {capa}
        <div className="flex min-w-0 flex-col justify-between gap-3.5">
          {cabecalho}
          {corpo}
        </div>
      </section>
    )
  return (
    <section aria-labelledby="continue" className="sz-card flex flex-col gap-4 p-5">
      {cabecalho}
      {capa}
      {corpo}
    </section>
  )
}
