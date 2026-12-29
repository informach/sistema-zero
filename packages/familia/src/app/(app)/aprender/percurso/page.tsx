import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { PageBody } from '@/components/community/page'
import { CabecalhoAprender } from '@/components/familia/aprender/cabecalho-aprender'
import { Percurso } from '@/components/familia/aprender/percurso'
import { readFrameChildren } from '@/server/family-children'
import { readPercurso } from '@/server/percurso'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Seu percurso (Mesa da família, lote 4, prancha Percurso; substitui "Seu progresso"): a semana, os
 * cursos, "Onde parei", as conquistas e o ranking opcional. A leitura é do servidor
 * (`server/percurso.ts`, cada parte um `Read<T>`); a prévia da equipe só mostra os cursos.
 */
export default async function PercursoPage() {
  const percurso = await readPercurso()
  if (percurso.kind === 'previa')
    return <CourseCollectionPreview courses={percurso.courses} skin="adult" />
  const session = await getSession().catch(() => null)
  const frame = await readFrameChildren(session, { includeBands: false }).catch(() => null)
  return (
    <>
      <CabecalhoAprender
        atual="percurso"
        titulo="Seu percurso"
        lead="Relembre o que estudou, retome uma aula ou escolha uma ideia para experimentar no dia a dia."
        temCrianca={frame?.temCrianca ?? true}
      />
      <PageBody>
        <Percurso dados={percurso.dados} viewerId={session?.id ?? null} />
      </PageBody>
    </>
  )
}
