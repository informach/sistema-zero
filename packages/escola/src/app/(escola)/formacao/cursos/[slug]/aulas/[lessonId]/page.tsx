import { escolaLessonPage } from '@/server/course-pages'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Formação' }

/** A4: a aula dentro da área Formação, com as peças de aula do member-shell (`server/course-pages.tsx`). */
export default async function AulaPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>
}) {
  const { slug, lessonId } = await params
  return escolaLessonPage('formacao', slug, lessonId)
}
