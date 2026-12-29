import { expect, test } from 'bun:test'
import type { HubSpaceView } from '../src/lib/hub-types'
import { kidsMuralGrant } from '../src/lib/kids-mural-grant'

const slug = 'mural-dos-criadores'
const kids = {
  id: crypto.randomUUID(),
  slug,
  audience: 'kids',
  status: 'active',
  accessConfig: { visibility: 'community_gated', communities: [slug] },
} as HubSpaceView
const page = (items: HubSpaceView[], total = items.length) => ({
  items,
  total,
  offset: 0,
  limit: 50,
})
test('a licença temporária do Mural só dá leitura no espaço infantil ativo, inclusive na segunda página', async () => {
  const result = await kidsMuralGrant(async (url) =>
    url.endsWith('offset=0')
      ? page([{ ...kids, id: crypto.randomUUID(), audience: 'adult' }], 2)
      : page([kids], 2),
  )
  expect(result).toEqual({
    resource: { kind: 'community', spaceId: kids.id, institutionId: null },
    actions: ['read'],
  })
})
test('sem o Mural ativo não concede outra comunidade', async () => {
  await expect(
    kidsMuralGrant(async () =>
      page([
        { ...kids, status: 'archived' },
        { ...kids, slug: `${slug}-adulto` },
        { ...kids, accessConfig: { ...kids.accessConfig, communities: [] } },
      ]),
    ),
  ).rejects.toThrow('Mural ativo')
})
