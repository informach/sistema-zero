import { notFound } from 'next/navigation'
import { CreateGame } from '@/components/familia/course-tools/create-game'
import { LockedGame } from '@/components/familia/course-tools/locked-game'
import { readCursoBase } from '@/server/aprender-curso'
import { suggestions } from '@/server/course-child-suggestions'
import { getSession } from '@/server/session'

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [result, session] = await Promise.all([readCursoBase(slug), getSession()])
  if (result.kind === 'previa' && result.course.courseTools?.gates.jogo?.open)
    return (
      <CreateGame
        key={slug}
        slug={slug}
        preview
        title={result.course.title}
        adult="Equipe"
        outline={result.course.modules.flatMap((m) => m.lessons.map((l) => l.id))}
        suggestions={[]}
      />
    )
  if (result.kind !== 'curso' || !result.course.courseTools?.enabled.includes('jogo')) notFound()
  const { course } = result
  const gate = course.courseTools?.gates.jogo
  if (!gate) notFound()
  if (!gate.open) return <LockedGame title={course.title} slug={slug} gate={gate} />
  return (
    <CreateGame
      key={slug}
      slug={slug}
      title={course.title}
      adult={session?.firstName || 'quem começou'}
      outline={course.modules.flatMap((m) => m.lessons.map((l) => l.id))}
      suggestions={await suggestions(session)}
    />
  )
}
