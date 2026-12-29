import 'server-only'
import { cache } from 'react'
import { lerAcervoDoExplorador } from '@/lib/acervo-explorador'
import type { FerramentaComCriacoes } from '@/lib/ferramentas-do-criar'
import { readCreationsGrid } from '@/lib/home-data-read'
import { getCreativeTools } from './creative-tools'
import { listOwnCreationIndex } from './own-creation-index'
import { shell } from './shell-context'

/** O acervo do Explorador (todas as ferramentas juntas), uma vez por pedido. */
export const getAcervoDoExplorador = cache(async () => {
  const { tools } = await getCreativeTools()
  const abertas = new Set<FerramentaComCriacoes>([
    ...tools.filter((tool) => tool.state === 'available').map((tool) => tool.id),
    'sonora',
  ])
  return lerAcervoDoExplorador({
    indice: (rota, limite) => listOwnCreationIndex(rota, limite),
    // Só as ideias e os planos do Pensa: os índices das outras ferramentas são lidos acima, com o
    // cursor do "Ver mais".
    ideias: () =>
      readCreationsGrid({
        read: shell.gateway.gatewayFetchReadonly,
        cloudIndex: async () => ({ status: 200, body: { items: [], nextCursor: null } }),
        editable: (tool) => abertas.has(tool),
      }),
    abertas,
  })
})
