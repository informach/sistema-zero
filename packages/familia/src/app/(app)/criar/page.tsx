import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { StudioWarmup } from '@sistemazero/member-shell/components/creator/studio-warmup'
import { CriarView } from '@/components/familia/criar/criar-view'
import { readCriar } from '@/server/criar'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Criar' }

/**
 * Criar (Mesa da família, lote 5, prancha Criar): a leitura é toda do `server/criar.ts` e a tela é
 * a `CriarView`. A prévia da equipe continua com a coleção dos cursos no pé, e o Estúdio é aquecido
 * quando é ele que "Nova criação" abre.
 */
export default async function CriarPage() {
  const { dados, previa, aquecerEstudio } = await readCriar()
  return (
    <>
      {aquecerEstudio ? <StudioWarmup /> : null}
      <CriarView dados={dados} agora={new Date().toISOString()}>
        {previa ? <CourseCollectionPreview courses={previa} /> : null}
      </CriarView>
    </>
  )
}
