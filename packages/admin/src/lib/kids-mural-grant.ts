import type { HubSpaceView } from './hub-types'
import type { Paginated } from './types'

const slug = 'mural-dos-criadores'

// O UUID muda por ambiente. Uma vitrine homônima ou a Mostra adulta não dão acesso ao Kids.
export async function kidsMuralGrant(get: (url: string) => Promise<Paginated<HubSpaceView>>) {
  let offset = 0
  while (true) {
    const page = await get(
      `/api/hub/admin/spaces?audience=kids&status=active&limit=50&offset=${offset}`,
    )
    const wall = page.items.find(
      (s) =>
        s.slug === slug &&
        s.audience === 'kids' &&
        s.status === 'active' &&
        s.accessConfig.visibility === 'community_gated' &&
        s.accessConfig.communities?.includes(slug),
    )
    if (wall)
      return {
        resource: { kind: 'community', spaceId: wall.id, institutionId: null },
        actions: ['read'],
      }
    offset += page.items.length
    if (!page.items.length || offset >= page.total)
      throw new Error('Não encontrei o Mural ativo do Kids. Confira a configuração no Hub.')
  }
}
