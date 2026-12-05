import { escolaCoursePage } from '@/server/course-pages'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Jornada' }

/** A4: o curso dentro da área Jornada (molde e regras em `server/course-pages.tsx`). */
export default async function CursoPage({ params }: { params: Promise<{ slug: string }> }) {
  return escolaCoursePage('jornada', (await params).slug)
}
