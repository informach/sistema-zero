import { expect, test } from 'bun:test'
import {
  type AdminIdea,
  activeIdeas,
  adminIdeaSchema,
  saveCreationIdeaSchema,
} from '@sistemazero/core/creation-ideas'
import { creationIdeasRoutes } from '../../src/interfaces/http/routes/creation-ideas.routes'

const sql = await Bun.file(
  new URL(
    '../../src/infrastructure/persistence/drizzle/migrations/0358_family_creation_ideas.sql',
    import.meta.url,
  ),
).text()
const originals = Array.from(sql.matchAll(/\('([^']+)', '(.+)'::jsonb\)/g), ([, id, data]) =>
  adminIdeaSchema.parse({
    id,
    versao: 1,
    atualizada: new Date().toISOString(),
    ...JSON.parse(data!),
  }),
)
const items = [
  ...originals,
  ...Array.from({ length: 3 }, () =>
    adminIdeaSchema.parse({ ...originals[0], id: crypto.randomUUID(), estado: 'rascunho' }),
  ),
]
const monday = Date.parse('2027-01-04T03:00:00.000Z')
test('seis originais e três rascunhos de teste, com destaque semanal estável em Brasília', () => {
  expect(originals).toHaveLength(6)
  expect(items).toHaveLength(9)
  const list = activeIdeas(items, monday)
  expect(list).toHaveLength(6)
  expect(list).toEqual(activeIdeas([...items].reverse(), monday + 86400000))
  expect(list[0]?.id).not.toBe(activeIdeas(items, monday - 1)[0]?.id)
  expect(list.every((x) => !('estado' in x || 'versao' in x))).toBe(true)
})
test('agenda, expiração, prioridade da novidade, arquivo e rejeição de conteúdo fora do contrato', () => {
  const nova: AdminIdea = {
    ...items[6]!,
    estado: 'publicada',
    inicio: new Date(monday).toISOString(),
    fim: new Date(monday + 60000).toISOString(),
  }
  expect(activeIdeas([nova], monday - 1)).toHaveLength(0)
  expect(activeIdeas([...items, nova], monday)[0]?.id).toBe(nova.id)
  expect(activeIdeas([nova], monday + 60000)).toHaveLength(0)
  expect(activeIdeas([{ ...nova, estado: 'arquivada' }], monday)).toHaveLength(0)
  const { atualizada: _, ...input } = nova
  expect(saveCreationIdeaSchema.safeParse(input).success).toBe(true)
  for (const bad of [
    { fim: nova.inicio },
    { id: null },
    { versao: 0 },
    { ideia: { ...input.ideia, imagem: 'https://example.com' } },
    { ideia: { ...input.ideia, passos: ['um'] } },
  ]) {
    expect(saveCreationIdeaSchema.safeParse({ ...input, ...bad }).success).toBe(false)
  }
})
test('sessão própria, permissão, isolamento de rascunhos e edição concorrente', async () => {
  const scopes: string[] = []
  let saves = 0
  const app = creationIdeasRoutes({
    internalToken: 'qa',
    store: {
      list: async (scope) => {
        scopes.push(scope)
        return items
      },
      save: async () => {
        saves++
        return null
      },
    },
  })
  const headers = {
    'x-internal-token': 'qa',
    'x-auth-app': 'familia',
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-auth-user-id': crypto.randomUUID(),
    'x-auth-user-name': 'Teste',
    'content-type': 'application/json',
  }
  const { atualizada: _, ...body } = items[0]!
  function call(scope: string, other: Record<string, string> = {}, post = false) {
    return app.handle(
      new Request(`http://localhost/members/${scope}/creation-ideas`, {
        headers: { ...headers, ...other },
        ...(post ? { method: 'POST', body: JSON.stringify(body) } : {}),
      }),
    )
  }
  expect(await (await call('admin')).json()).toHaveLength(9)
  expect(await (await call('parents')).json()).toHaveLength(6)
  expect(scopes).toEqual(['all', 'published'])
  for (const extra of [
    { 'x-auth-app': '' },
    { 'x-auth-app': 'kids' },
    { 'x-auth-account-id': crypto.randomUUID() },
    { 'x-auth-kids-context': '1' },
    { 'x-internal-token': 'wrong' },
  ] as Record<string, string>[]) {
    expect((await call('parents', extra)).ok).toBe(false)
  }
  expect(scopes).toHaveLength(2)
  for (const extra of [
    { 'x-auth-app': '' },
    { 'x-auth-user-role': 'staff' },
    { 'x-auth-impersonator-id': 'other' },
    { 'x-internal-token': 'wrong' },
    { 'x-auth-app': 'kids' },
    { 'x-auth-app': 'escola' },
  ] as Record<string, string>[]) {
    expect((await call('admin', extra, true)).ok).toBe(false)
  }
  expect(saves).toBe(0)
  expect((await call('admin', {}, true)).status).toBe(409)
  expect(saves).toBe(1)
})
