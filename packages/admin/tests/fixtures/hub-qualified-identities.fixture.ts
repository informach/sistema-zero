import { expect, mock, test } from 'bun:test'
import type { HubPendingItemView, HubReportView } from '../../src/lib/hub-types'

mock.module('server-only', () => ({}))
const same = '11111111-1111-4111-8111-111111111111',
  creator = '22222222-2222-4222-8222-222222222222',
  profileCalls: string[][] = [],
  adultCalls: string[][] = []
mock.module('@/server/users', () => ({
  batchGetProfiles: async (ids: string[]) => {
    profileCalls.push(ids)
    return {
      status: 200,
      body: { profiles: [{ id: same, accountUserId: creator, name: 'Nome da criança' }] },
    }
  },
  batchGetUsers: async (ids: string[]) => {
    adultCalls.push(ids)
    return {
      status: 200,
      body: {
        users: [
          { id: same, firstName: 'Conta', lastName: 'Adulta', email: 'adulto@example.test' },
          {
            id: creator,
            firstName: 'Criador',
            lastName: 'Antigo',
            email: 'nao-expor@example.test',
          },
        ],
      },
    }
  },
}))
const { hydratePendingItems, hydrateReportItems } = await import('../../src/server/hub-moderation')
function content(kind: HubPendingItemView['authorKind']): HubPendingItemView {
  return {
    authorKind: kind,
    type: 'thread',
    id: kind,
    spaceId: 'space',
    channelId: 'channel',
    threadId: null,
    authorId: same,
    authorAccountId: creator,
    authorDisplayName: 'Snapshot',
    title: 'Projeto',
    body: 'Texto',
    createdAt: '2026-12-03T12:00:00.000Z',
    attachments: [],
    context: {
      spaceName: 'Espaço',
      spaceAudience: 'adult',
      channelName: 'Canal',
      thread: null,
      replyTo: null,
    },
  }
}
test('UUIDigual usa namespaces distintos; origemA não vira guarda nem consulta privada', async () => {
  const rows = await hydratePendingItems([
    content('learner_profile'),
    content('adult_account'),
    content('unknown'),
  ])
  expect(profileCalls).toEqual([[same]])
  expect(adultCalls).toEqual([[same]])
  expect(rows[0]?.authorIdentity).toEqual({
    childName: 'Nome da criança',
    accountName: null,
    accountEmail: null,
  })
  expect(rows[1]?.authorIdentity).toEqual({
    childName: null,
    accountName: 'Conta Adulta',
    accountEmail: 'adulto@example.test',
  })
  expect(rows[2]?.authorIdentity).toEqual({
    childName: null,
    accountName: null,
    accountEmail: null,
  })
  expect(JSON.stringify(rows)).not.toContain('nao-expor@example.test')
})
test('denunciante é qualificado independentemente da audiência e do autor do conteúdo', async () => {
  const row: HubReportView = {
    reporterKind: 'learner_profile',
    id: 'report',
    targetType: 'thread',
    targetId: 'target',
    spaceId: 'space',
    spaceAudience: 'adult',
    reporterId: same,
    reporterAccountId: creator,
    reporterDisplayName: 'Snapshot',
    reason: 'Conferir',
    status: 'open',
    resolvedBy: null,
    resolvedAt: null,
    createdAt: '2026-12-03T12:00:00.000Z',
    content: { ...content('adult_account'), status: 'visible' },
  }
  const [result] = await hydrateReportItems([row])
  expect(result?.reporterIdentity).toMatchObject({
    childName: 'Nome da criança',
    accountEmail: null,
  })
  expect(result?.content?.authorIdentity).toMatchObject({
    childName: null,
    accountName: 'Conta Adulta',
  })
})
