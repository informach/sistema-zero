import { MeuDiario } from '@/components/kids/espaco/diario'
import { KidsBand } from '@/components/kids/kids-band'
import { exigirMeuEspaco } from '@/server/meu-espaco'

export const dynamic = 'force-dynamic'

/** Meu diário, do Inventor em diante: os testes das investigações das aulas. */
export default async function DiarioPage() {
  const { session } = await exigirMeuEspaco('inventor')
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <MeuDiario viewerId={session.id} />
    </KidsBand>
  )
}
