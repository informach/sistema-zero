import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import Link from 'next/link'
import { mainTrack } from '@/lib/band-tracks'
import { pickContinueCourse } from '@/lib/course-state'
import type { MyCourseView } from '@/lib/types'

/** Convite sem pré-requisito de avatar, questionário ou publicação. Não infere ausência de projetos. */
export function PlatformWelcome({
  band,
  hasCourseActivity,
  courses,
  tracks,
}: {
  band: AgeBand | null
  hasCourseActivity: boolean
  courses: readonly MyCourseView[]
  tracks: LearnerTracksView | null
}) {
  if (hasCourseActivity) return null
  const presentation = kidsPlatformPresentation(band)
  const track = tracks ? mainTrack(tracks) : null
  const course = pickContinueCourse(courses, tracks)
  const href = track
    ? `/trilhas/${track.id}`
    : course
      ? `/cursos/${encodeURIComponent(course.courseSlug)}?de=inicio`
      : '/trilhas'
  return (
    <section
      className="kids-carta my-6 flex flex-col gap-4 p-6 md:p-8"
      aria-labelledby="platform-start-title"
    >
      <h2 id="platform-start-title" className="sz-display text-2xl md:text-3xl">
        {band === 'explorador' || band === 'inventor'
          ? 'Escolha uma experiência para começar'
          : presentation.startTitle}
      </h2>
      <p className="max-w-2xl text-lg text-muted-foreground">{presentation.startDescription}</p>
      {track ? (
        <p className="font-semibold">
          {track.name} · {track.objective}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Link
          href={href}
          prefetch={false}
          className="sz-btn-gradient inline-flex min-h-14 items-center px-6"
        >
          {track || course ? 'Conhecer a proposta' : 'Abrir Aprender'}
        </Link>
        <Link
          href="/criar"
          prefetch={false}
          className="sz-btn-gradient sz-btn-contorno inline-flex min-h-14 items-center px-6"
        >
          Ver minhas criações e ferramentas
        </Link>
        <Link
          href="/como-fazer"
          prefetch={false}
          className="inline-flex min-h-14 items-center px-4 font-bold underline"
        >
          {presentation.helpLabel}
        </Link>
      </div>
    </section>
  )
}
