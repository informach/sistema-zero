import { PageBody } from '@/components/community/page'
import { CabecalhoAprender } from '@/components/familia/aprender/cabecalho-aprender'
import { Oficinas } from '@/components/familia/aprender/oficinas'
import { readOficinas } from '@/server/percurso'

export const dynamic = 'force-dynamic'

/**
 * Oficinas ao vivo em Aprender (Mesa da família, lote 4, prancha Oficinas): os encontros em que o
 * adulto tem vaga, lidos no servidor pela mesma rota da agenda (`/api/live/catalog`, a pele adulta,
 * sem as classes do Kids). Nenhuma outra tela divulga os cursos ao vivo; as oficinas das crianças
 * ficam em Minha família › Fazer junto.
 */
export default async function WorkshopsPage() {
  const { agenda, temCrianca } = await readOficinas()
  return (
    <>
      <CabecalhoAprender
        atual="oficinas"
        titulo="Oficinas ao vivo"
        lead="Confira seus encontros, entre na sala ou veja as gravações disponíveis. Só pedimos acesso à câmera e ao microfone dentro da sala."
        temCrianca={temCrianca}
      />
      <PageBody>
        <Oficinas agenda={agenda} temCrianca={temCrianca} />
      </PageBody>
    </>
  )
}
