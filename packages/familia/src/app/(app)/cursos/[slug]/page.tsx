import { standaloneFamilyCourse } from '@sistemazero/core/course/family-standalone-courses'
import { CourseContentPreview } from '@sistemazero/member-shell/components/course-content-preview'
import { PraticaFinanceira } from '@sistemazero/member-shell/components/pratica-financeira'
import { bibliotecasFinanceiras } from '@sistemazero/member-shell/server/bibliotecas-financeiras'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { CursoView } from '@/components/familia/aprender/cursos/curso-view'
import { CourseTools } from '@/components/familia/course-tools/profiles'
import { entradaCurso } from '@/lib/entrada-curso'
import { cursoHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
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
  if (read.kind === 'nao-encontrado') {
    // O link de compra pode ser aberto na conta errada ou depois do vencimento.
    // Só usamos a lista pública. O Members continua sendo a única fonte de acesso.
    const publico = standaloneFamilyCourse(slug)
    if (!publico) notFound()
    return (
      <section className="sz-card mx-auto flex w-full max-w-2xl flex-col gap-4 p-5 sm:p-8">
        <p className="sz-label text-muted-foreground">Aprender</p>
        <h1 className="sz-h2 wrap-anywhere">{publico.title}</h1>
        <p>Não foi possível abrir este curso nesta conta.</p>
        <p>
          Se você já comprou, confira se entrou com o e-mail da compra. Em Compras e assinatura,
          veja a situação do pagamento e o prazo de acesso.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link className="sz-btn" href={FAMILIA_ROUTES.compras} prefetch={false}>
            Ver minhas compras
          </Link>
          <Link className="sz-btn-outline" href={FAMILIA_ROUTES.ajuda} prefetch={false}>
            Pedir ajuda
          </Link>
        </div>
        <Link
          className="sz-link inline-flex min-h-11 items-center self-start"
          href={FAMILIA_ROUTES.aprender}
          prefetch={false}
        >
          Voltar a Aprender
        </Link>
      </section>
    )
  }
  if (read.kind === 'mudou') redirect(cursoHref(read.slug))
  if (read.kind === 'previa')
    return (
      <>
        {read.course.courseTools && (
          <CourseTools config={read.course.courseTools} slug={read.course.slug} preview />
        )}
        <CourseContentPreview course={read.course} />
      </>
    )
  const bibliotecas = read.data.parents ? bibliotecasFinanceiras('familia', read.data.course) : null
  const viewer = bibliotecas ? (await getSession())?.id : null
  return (
    <CursoView
      data={read.data}
      entrada={
        process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
        process.env.RAILWAY_ENVIRONMENT_NAME === 'production'
          ? entradaCurso(slug)
          : null
      }
      pratica={
        bibliotecas && viewer ? (
          <PraticaFinanceira key={viewer} viewer={viewer} bibliotecas={bibliotecas} />
        ) : null
      }
    />
  )
}
