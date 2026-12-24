import type { ReactNode } from 'react'
import { CriarDoExplorador, type EscolhaDoCriar } from '../../src/components/kids/explorador/criar'
import { KidsBand } from '../../src/components/kids/kids-band'
import { KidsBandLockedTool } from '../../src/components/kids/kids-band-locked-tool'
import { KidsLockedMolda } from '../../src/components/kids/kids-locked-molda'
import { KidsPensaUnavailable } from '../../src/components/kids/kids-pensa-unavailable'
import { KidsStudioUnavailable } from '../../src/components/kids/kids-studio-unavailable'
import { KidsStudioWithoutTools } from '../../src/components/kids/kids-studio-without-tools'
import type { HomeCreation } from '../../src/lib/home-model'

const TODAS = ['estudio-completo', 'pinta', 'molda', 'pensa'] as const
const abertas: EscolhaDoCriar[] = TODAS.map((id) => ({ id, estado: 'abre' }))
const CRIACOES = [
  ['pinta', 'dragao-verde', 'd-dragao'],
  ['estudio-completo', 'O robô e o foguete', 'h-robo'],
  ['molda', 'casa-da-praia', 'm-casa'],
  ['pensa', 'O sapo e o robô', 'p-sapo'],
  ['estudio-completo', 'Peixes que somam', 'v-peixes'],
  ['pinta', 'fantasminha', 'd-fantasma'],
  ['molda', 'foguete-vermelho', 'm-foguete'],
  ['pensa', 'Ideia sem desenho', null],
] as const
const criacoes: HomeCreation[] = CRIACOES.map(([tool, title, arte], i) => ({
  kind: 'creation',
  tool,
  title,
  href: `/criacao-${i}`,
  description: '',
  itemId: `item-${i}`,
  coverImageUrl: arte && `/ilustra/explorador/${arte}.svg`,
  updatedAt: new Date(Date.now() - (i + 1) * 86_400_000).toISOString(),
}))

const pagina = (props: Partial<Parameters<typeof CriarDoExplorador>[0]>): ReactNode => (
  <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
    <CriarDoExplorador escolhas={abertas} criacoes={criacoes} completo {...props} />
  </KidsBand>
)

function criar(cena: string): ReactNode {
  if (cena === 'vazia') return pagina({ criacoes: [] })
  if (cena === 'falha') return pagina({ criacoes: null, completo: false })
  if (cena === 'algumas') return pagina({ completo: false })
  if (cena === 'fechada')
    return pagina({
      escolhas: [
        { id: 'estudio-completo', estado: 'cursos' },
        { id: 'pinta', estado: 'abre' },
        { id: 'molda', estado: 'adulto' },
        { id: 'pensa', estado: 'falhou' },
      ],
    })
  return pagina({})
}

const PORTAS: Record<string, ReactNode> = {
  fechada: <KidsLockedMolda opensAt="explorador" />,
  guardada: <KidsLockedMolda opensAt="explorador" earned />,
  faixa: <KidsBandLockedTool tool="estudio" opensAt="construtor" moldaAberto />,
  naoabriu: <KidsStudioUnavailable />,
  pensa: <KidsPensaUnavailable />,
  semblocos: <KidsStudioWithoutTools />,
}

export const TELAS_DO_CRIAR: Record<string, (cena: string) => ReactNode> = {
  criar,
  porta: (cena) => PORTAS[cena],
}
