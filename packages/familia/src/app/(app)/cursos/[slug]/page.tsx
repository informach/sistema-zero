import { CourseContentPreview } from '@sistemazero/member-shell/components/course-content-preview'
import { PraticaFinanceira } from '@sistemazero/member-shell/components/pratica-financeira'
import { bibliotecasFinanceiras } from '@sistemazero/member-shell/server/bibliotecas-financeiras'
import { notFound, redirect } from 'next/navigation'
import { CursoView } from '@/components/familia/aprender/cursos/curso-view'
import { cursoHref } from '@/lib/familia-routes'
import { readCurso } from '@/server/aprender-curso'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * O curso (Mesa da família, lote 4, prancha Curso): a leitura em `server/aprender-curso.ts`
 * (`readCurso`) e a tela em `CursoView`. A prévia da equipe continua a `CourseContentPreview`; a
 * cópia antiga que mudou de endereço redireciona. A trava das aulas é do servidor.
 */
export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const read = await readCurso(slug)
  if (read.kind === 'nao-encontrado') notFound()
  if (read.kind === 'mudou') redirect(cursoHref(read.slug))
  if (read.kind === 'previa') return <CourseContentPreview course={read.course} />
  const bibliotecas = read.data.parents ? bibliotecasFinanceiras('familia', read.data.course) : null
  const viewer = bibliotecas ? (await getSession())?.id : null
  return (
    <CursoView
      data={read.data}
      pratica={
        bibliotecas && viewer ? (
          <PraticaFinanceira key={viewer} viewer={viewer} bibliotecas={bibliotecas} />
        ) : null
      }
    />
  )
}
