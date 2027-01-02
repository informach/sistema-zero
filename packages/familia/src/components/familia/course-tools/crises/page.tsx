import { crisisTools } from '@sistemazero/core/course-tools'
import type { ToolKey } from '@sistemazero/core/course-tools/crises'
import { notFound } from 'next/navigation'
import { readCurso } from '@/server/aprender-curso'
import { getSession } from '@/server/session'
import { LockedGame } from '../locked-game'
import { Workspace } from './workspace'
export async function CrisisPage({ slug, tool }: { slug: string; tool: ToolKey }) {
  const result = await readCurso(slug)
  const course =
    result.kind === 'previa' ? result.course : result.kind === 'curso' ? result.data.course : null
  const def = crisisTools[tool]
  const config = course?.courseTools
  const gate = config?.gates[tool]
  if (!course || !config || !config.enabled.includes(tool) || !gate) notFound()
  if (!gate.open) return <LockedGame tool={def} title={course.title} gate={gate} slug={slug} />
  return (
    <Workspace
      key={slug}
      slug={slug}
      title={course.title}
      tool={tool}
      preview={result.kind === 'previa'}
      viewer={(await getSession())?.id ?? ''}
      unlocked={config.enabled.filter((k) => config.gates[k]?.open)}
      outline={course.modules.flatMap((m) => m.lessons.map((l) => l.id))}
    />
  )
}
