import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { StudioWarmup } from '@sistemazero/member-shell/components/creator/studio-warmup'
import { CriarView } from '@/components/familia/criar/criar-view'
import { ideiaValida } from '@/lib/criar'
import { readCriar } from '@/server/criar'
import { readIdeas } from '@/server/ideias'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Criar' }

/**
 * Criar (Mesa da família, lote 5, prancha Criar): a leitura é toda do `server/criar.ts` e a tela é
 * a `CriarView`. A prévia da equipe continua com a coleção dos cursos no pé, e o Estúdio é aquecido
 * quando é ele que "Nova criação" abre.
 */
export default async function CriarPage({
  searchParams,
}: {
  searchParams: Promise<{ ideia?: string | string[] }>
}) {
  // Inicia as duas leituras juntas. A agenda não deve segurar as ferramentas.
  const acervo = readIdeas()
  const [{ dados, previa, aquecerEstudio }, query] = await Promise.all([readCriar(), searchParams])
  return (
    <>
      {aquecerEstudio ? <StudioWarmup /> : null}
      <CriarView
        leituraDoAcervo={acervo}
        dados={{ ...dados, ideia: ideiaValida(query.ideia) }}
        agora={new Date().toISOString()}
      >
        {previa ? <CourseCollectionPreview courses={previa} /> : null}
      </CriarView>
    </>
  )
}
