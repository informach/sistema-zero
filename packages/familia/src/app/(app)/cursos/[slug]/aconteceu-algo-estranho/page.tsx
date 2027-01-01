import { notFound } from 'next/navigation'
import { PageBody } from '@/components/community/page'
import { CourseSafety } from '@/components/familia/course-tools/dizer/course-safety'
import { readCursoBase } from '@/server/aprender-curso'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const result = await readCursoBase(slug)
  if (
    (result.kind !== 'curso' && result.kind !== 'previa') ||
    !result.course.courseTools?.enabled.includes('dizer')
  )
    notFound()
  return (
    <PageBody className="pt-0">
      <CourseSafety
        key={slug}
        slug={slug}
        course={result.course.title}
        preview={result.kind === 'previa'}
      />
    </PageBody>
  )
}
