import { Acervo } from '@/components/kids/explorador/espaco/acervo'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { getAcervoDoExplorador } from '@/server/acervo-explorador'
import { exigirExplorador } from '@/server/explorador-espaco'

export const dynamic = 'force-dynamic'

/** Minhas criações: as quatro ferramentas juntas (só o Explorador; as outras faixas têm o Criar). */
export default async function AcervoPage() {
  const session = await exigirExplorador('/criar#acervo')
  const acervo = await getAcervoDoExplorador()
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo="Minhas criações"
        fala={['Minhas criações', 'Escolha uma para abrir de novo.']}
        voltar={voltarPara('/criar')}
      />
      <Acervo viewerId={session.id} inicial={acervo} criar="/criar" />
    </KidsBand>
  )
}
