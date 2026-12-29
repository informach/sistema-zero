import { lessonNumbers } from '@sistemazero/member-shell/lib/course-outline'
import { Play } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { entradaCurso } from '@/lib/entrada-curso'
import { cursoHref } from '@/lib/familia-routes'
import type { HomeData, NextLesson, StudyCourseDetail, StudyCourseItem } from '@/lib/home-data'
import { diaDaAnotacao } from '@/lib/inicio'
import { Prazo } from './curso-familia'

/**
 * "Continue de onde parou" no Início (Mesa da família, lote 2). `coluna` é o cartão ao lado de
 * "Precisa de você" (prancha Inicio); `largo` é o da linha de dois blocos, com a capa à esquerda
 * e a duração da próxima aula (pranchas InicioEmDia e InicioUmaCrianca); `dupla` é o do Início sem
 * criança, ao lado do jogo em andamento (capa e anotação lado a lado, os botões embaixo). Sem o
 * detalhe do curso, o cartão sai dos dados da lista (título, capa, progresso e onde continuar).
 *
 * No celular (menos de 768 px) as três ficam iguais à prancha InicioCelular: o título, a capa
 * baixa com "Aula N de M", a anotação, a barra e "Continuar" na largura toda.
 */
export function ContinueCard({
  variante,
  item,
  course,
  next,
  nextStep,
  nextStepNote,
  now,
  etiqueta = 'Seu curso',
}: {
  variante: 'largo' | 'coluna' | 'dupla'
  item: StudyCourseItem
  course: StudyCourseDetail | null
  next: NextLesson | null
  nextStep: string | null
  nextStepNote: HomeData['nextStepNote']
  now: Date
  /** A etiqueta do canto ("Seu curso"; sem criança, a resposta das boas-vindas). */
  etiqueta?: string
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
  const minutos = !next?.lesson.locked ? next?.lesson.estimatedMinutes : null
  const notedLesson =
    course && nextStepNote?.lessonId
      ? (lessonNumbers(course.modules).get(nextStepNote.lessonId) ?? null)
      : null
  const notedDay = nextStepNote ? diaDaAnotacao(nextStepNote.updatedAt, now) : null
  const notedLine = [notedLesson ? `Sua anotação na aula ${notedLesson}` : 'Sua anotação', notedDay]
    .filter(Boolean)
    .join(', ')
  const aula = next && !next.lesson.locked ? `Aula ${next.number} de ${totalLessons}` : null

  const entrada = entradaCurso(slug)
  const capa = entrada ? (
    <div className="sz-parte-aprender flex min-w-0 flex-col justify-center gap-2 rounded-2xl bg-(--parte-suave) p-4">
      <img src={entrada.cover} alt="" className="h-28 w-full object-contain" />
      <span className="sz-kicker text-(--parte)">Curso com a {entrada.name}</span>
      <h3 className="sz-h3 [overflow-wrap:anywhere]">{title}</h3>
    </div>
  ) : (
    <div
      className={cn(
        'sz-capa sz-parte-conta max-md:min-h-[6.1rem] max-md:justify-end max-md:gap-1',
        largo ? 'min-h-[13rem]' : variante === 'dupla' ? 'min-h-[10rem]' : 'min-h-[7.3rem]',
      )}
    >
      {cover ? <img src={cover} alt="" loading="lazy" /> : null}
      <span className="sz-kicker max-md:hidden">
        Curso · {totalLessons} {totalLessons === 1 ? 'aula' : 'aulas'}
      </span>
      {aula ? <span className="sz-kicker md:hidden">{aula}</span> : null}
      <div className="flex flex-col gap-1">
        <h3 className="sz-h3 text-[1.22rem] [overflow-wrap:anywhere] max-md:text-[1.1rem]">
          {title}
        </h3>
        {aula ? <span className="text-[0.85rem] max-md:hidden">{aula}</span> : null}
      </div>
    </div>
  )

  const cabecalho = (
    <div className="flex items-start justify-between gap-2 max-md:order-first">
      <h2 id="continue" className="sz-h2 min-w-0 max-md:text-[1.11rem]">
        Continue de onde parou
      </h2>
      <span className="sz-tag sz-tag-azul mt-1 shrink-0 max-md:hidden">{etiqueta}</span>
    </div>
  )
  const nota = (
    <>
      {next && !next.lesson.locked && next.lesson.title ? (
        <p className="text-[0.95rem]">
          <strong>Aula {next.number}</strong> · {next.lesson.title}
        </p>
      ) : null}
      {nextStep ? (
        <div className="sz-flat flex flex-col gap-1 p-4 max-md:gap-0.5 max-md:p-3">
          <span className="sz-kicker">{notedLine}</span>
          <p className={cn(largo && 'text-[1rem]', 'max-md:text-[0.9rem]')}>“{nextStep}”</p>
        </div>
      ) : null}
      <Prazo item={item} />
    </>
  )
  const barra = (
    <div className="flex flex-col gap-1.5">
      <div
        className={cn(
          'flex items-end justify-between gap-x-3 text-[0.85rem] text-muted-foreground',
          variante === 'coluna' && 'max-md:hidden',
        )}
      >
        <span>
          {completedLessons} de {totalLessons} {totalLessons === 1 ? 'aula' : 'aulas'}
          <span className="max-md:hidden"> {totalLessons === 1 ? 'concluída' : 'concluídas'}</span>
          {minutos ? ` · ${minutos} min de aula` : ''}
        </span>
        <span className="shrink-0">{percent}%</span>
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
  )
  const botoes = (
    <div className="flex flex-wrap gap-2.5">
      <Link
        href={cursoHref(
          slug,
          next?.lesson.locked ? null : (next?.lesson.id ?? item.continueLessonId),
        )}
        prefetch={false}
        className="sz-btn max-md:w-full"
      >
        <Play className="fill-current" aria-hidden />
        {next?.lesson.locked
          ? 'Ver o curso'
          : next
            ? `Continuar a aula ${next.number}`
            : 'Continuar'}
      </Link>
      {!next?.lesson.locked && (next || item.continueLessonId) ? (
        <Link href={cursoHref(slug)} prefetch={false} className="sz-btn-outline max-md:w-full">
          Ver aulas
        </Link>
      ) : null}
    </div>
  )

  if (largo)
    return (
      <section
        aria-labelledby="continue"
        className="sz-card flex flex-col gap-3 p-5 max-md:p-4 md:grid md:grid-cols-[minmax(0,16.7rem)_minmax(0,1fr)] md:items-stretch md:gap-5"
      >
        {capa}
        <div className="flex min-w-0 flex-col justify-between gap-3.5 max-md:contents">
          {cabecalho}
          {nota}
          {barra}
          {botoes}
        </div>
      </section>
    )
  if (variante === 'dupla')
    return (
      <section
        aria-labelledby="continue"
        className="sz-card flex flex-col gap-4 p-5 max-md:gap-3 max-md:p-4"
      >
        {cabecalho}
        <div className="flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4">
          {capa}
          <div className="flex min-w-0 flex-col gap-3">
            {nota}
            {barra}
          </div>
        </div>
        <div className="mt-auto">{botoes}</div>
      </section>
    )
  return (
    <section
      aria-labelledby="continue"
      className="sz-card flex flex-col gap-4 p-5 max-md:gap-3 max-md:p-4"
    >
      {cabecalho}
      {capa}
      {nota}
      {barra}
      {botoes}
    </section>
  )
}
