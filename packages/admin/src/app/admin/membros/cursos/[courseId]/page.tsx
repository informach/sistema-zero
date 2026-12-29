import { courseTabOf } from '@/lib/course-tabs'
import { getSession } from '@/server/session'
import { CourseEditorClient } from './course-editor-client'

export const dynamic = 'force-dynamic'

export default async function CourseEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>
  searchParams: Promise<{ aba?: string | string[] }>
}) {
  const { courseId } = await params
  const { aba } = await searchParams
  const session = await getSession()
  return (
    <CourseEditorClient
      courseId={courseId}
      currentRole={session?.role ?? ''}
      initialTab={courseTabOf(typeof aba === 'string' ? aba : null)}
    />
  )
}
