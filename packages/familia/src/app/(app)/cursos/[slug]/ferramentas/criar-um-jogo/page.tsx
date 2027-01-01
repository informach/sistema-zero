import { saoPauloDayKey } from '@sistemazero/core/time'
import { notFound } from 'next/navigation'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { CreateGame } from '@/components/familia/course-tools/create-game'
import { LockedGame } from '@/components/familia/course-tools/locked-game'
import { canViewParentArea } from '@/lib/parent-view-session'
import { profileAgeOn } from '@/lib/profile-age'
import { readCursoBase } from '@/server/aprender-curso'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'

async function suggestions(session: Awaited<ReturnType<typeof getSession>>) {
  if (!canViewParentArea(session)) return []
  const dir = await readParentLearnerDirectory().catch(() => null)
  if (dir?.kind !== 'ok') return []
  const { legacy, guarded } = parentDirectoryGroups(dir.value)
  const day = saoPauloDayKey()
  return [
    ...legacy.map((p) => ({ name: p.name, age: profileAgeOn(p.birthDate, day) })),
    ...guarded
      .filter((p) => p.guardian.permissions.includes('organize_activities'))
      .map((p) => ({ name: p.label, age: null })),
  ].flatMap(({ name, age }, i) => {
    const first = name?.trim().split(/\s+/)[0]
    return first && (age === null || age < 18)
      ? [{ first, age: age ?? undefined, key: String(i) }]
      : []
  })
}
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
