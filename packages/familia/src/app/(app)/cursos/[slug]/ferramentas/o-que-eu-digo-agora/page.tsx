import { dizerTool } from '@sistemazero/core/course-tools'
import { notFound } from 'next/navigation'
import { PageBody } from '@/components/community/page'
import { dizerAccess, readMaterial } from '@/components/familia/course-tools/dizer/access'
import { Dizer } from '@/components/familia/course-tools/dizer/dizer'
import { LockedGame } from '@/components/familia/course-tools/locked-game'
import { readCursoBase } from '@/server/aprender-curso'
import { suggestions } from '@/server/course-child-suggestions'
import { getSession } from '@/server/session'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const result = await readCursoBase(slug)
  if (result.kind !== 'curso' && result.kind !== 'previa') notFound()
  const { course } = result
  const gate = dizerAccess(result.kind, course.courseTools)
  if (!gate) notFound()
  if (!gate.open)
    return <LockedGame title={course.title} slug={slug} gate={gate} tool={dizerTool} />
  const preview = result.kind === 'previa'
  const [material, children] = await Promise.all([
    readMaterial(result.kind, course.courseTools),
    preview ? [] : getSession().then(suggestions),
  ])
  if (!material) notFound()
  const outline = course.modules.flatMap((m) =>
    m.lessons.map((l) => ({ id: l.id, completed: 'completed' in l && l.completed === true })),
  )
  return (
    <PageBody className="pt-0">
      <Dizer
        key={slug}
        slug={slug}
        course={course.title}
        material={material}
        preview={preview}
        suggestions={children}
        outline={outline}
      />
    </PageBody>
  )
}
