import { ageBandIndex } from '@sistemazero/core/age-bands'
import { redirect } from 'next/navigation'
import { escolhasDoCriar } from '@/components/kids/criar/ferramentas'
import { PorFerramenta } from '@/components/kids/criar/por-ferramenta'
import { TodasAsCriacoes } from '@/components/kids/criar/todas'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { getAcervoDoExplorador } from '@/server/acervo-explorador'
import { getCreativeTools } from '@/server/creative-tools'
import { getCriacoesPorFerramenta } from '@/server/criacoes-por-ferramenta'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const ESPACO = 'flex flex-col gap-[calc(var(--fx-vao)*1.2)]'

/**
 * Minhas criações numa página só. No Explorador, todas juntas, com o filtro; do Construtor ao
 * Arquiteto, separadas por ferramenta, com a porta de cada galeria. Nas outras faixas, Criar já
 * mostra tudo.
 */
export default async function AcervoPage() {
  const [session, { presentationBand: faixa }] = await Promise.all([
    getSession(),
    getKidsPlatformContext(),
  ])
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')
  if (faixa === 'explorador')
    return (
      <KidsBand tone="creme" innerClassName={ESPACO}>
        <AltoDaPagina
          titulo="Minhas criações"
          fala={['Minhas criações', 'Escolha uma para abrir de novo.']}
          voltar={voltarPara('/criar')}
        />
        <TodasAsCriacoes viewerId={session.id} inicial={await getAcervoDoExplorador()} />
      </KidsBand>
    )
  const temPagina =
    faixa !== null &&
    ageBandIndex(faixa) >= ageBandIndex('construtor') &&
    ageBandIndex(faixa) <= ageBandIndex('arquiteto')
  if (!temPagina) redirect('/criar#acervo')

  const { tools, learner } = await getCreativeTools()
  const abertas = escolhasDoCriar(tools, faixa, String).flatMap(({ id, estado }) =>
    estado === 'abre' ? [id] : [],
  )
  const [titulo, frase] =
    faixa === 'arquiteto'
      ? ['Organizar criações', 'Criações guardadas na conta e seus planos.']
      : ['Por ferramenta', 'O que está guardado na conta, em cada ferramenta.']
  return (
    <KidsBand tone="creme" innerClassName={ESPACO}>
      <AltoDaPagina
        titulo={titulo}
        frase={frase}
        fala={[titulo, frase]}
        voltar={voltarPara('/criar')}
      />
      <PorFerramenta
        {...(await getCriacoesPorFerramenta(
          abertas,
          learner?.capabilities.includes('pensa') ?? false,
        ))}
      />
    </KidsBand>
  )
}
