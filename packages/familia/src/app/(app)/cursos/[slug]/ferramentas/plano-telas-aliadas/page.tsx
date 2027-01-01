import { planTool } from '@sistemazero/core/course-tools'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { notFound } from 'next/navigation'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { LockedGame } from '@/components/familia/course-tools/locked-game'
import { ScreenPlan } from '@/components/familia/course-tools/plan/screen-plan'
import { canViewParentArea } from '@/lib/parent-view-session'
import { profileAgeOn } from '@/lib/profile-age'
import { readCurso } from '@/server/aprender-curso'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'

async function suggestions() {
  if (!canViewParentArea(await getSession())) return []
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
  const result = await readCurso(slug)
  if (result.kind === 'previa' && result.course.courseTools?.gates.plano?.open)
    return (
      <ScreenPlan
        key={slug}
        slug={slug}
        preview
        title={result.course.title}
        outline={result.course.modules.flatMap((m) => m.lessons.map((l) => l.id))}
        suggestions={[]}
      />
    )
  if (result.kind !== 'curso' || !result.data.course.courseTools?.enabled.includes('plano'))
    notFound()
  const { course } = result.data
  const gate = course.courseTools?.gates.plano
  if (!gate) notFound()
  if (!gate.open) return <LockedGame tool={planTool} title={course.title} slug={slug} gate={gate} />
  return (
    <ScreenPlan
      key={slug}
      slug={slug}
      title={course.title}
      viewerId={(await getSession())?.id ?? null}
      outline={course.modules.flatMap((m) => m.lessons.map((l) => l.id))}
      suggestions={await suggestions()}
    />
  )
}
