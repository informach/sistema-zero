import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { learningDeliveryActor } from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { captureFreeToolAccessRead } = await import('../src/server/free-tool-access-read')
const base = Date.parse('2027-04-01T12:00:00.000Z'),
  id = randomUUID(),
  sid = randomUUID()
const user: SessionUser = {
  id,
  email: 'fixture@example.test',
  firstName: 'Pessoa',
  lastName: 'QA',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
  sessionExpiresAt: new Date(base + 60000).toISOString(),
}
const selection = {
  resource: { kind: 'free_tool', tool: 'pinta' },
  operation: 'export_own',
  catalogAudience: 'adult',
}
function receipt() {
  return {
    purpose: 'free_tool_access_read_v1',
    request: {
      purpose: 'free_tool_access_v1',
      actor: {
        kind: 'adult_account',
        accountId: id,
        sessionId: sid,
        sessionExpiresAt: user.sessionExpiresAt,
      },
      selection,
    },
    identity: { kind: 'adult_account', accountId: id },
    generationCreatedAt: '2020-01-01T00:00:00.123456Z',
    observationHash: 'a'.repeat(64),
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(base + 1500).toISOString(),
  }
}
test('prova do perfil próprio exige a mesma seleção explícita, sem tomar o namespace da conta', () => {
  const profileId = randomUUID(),
    actor = learningDeliveryActor(user, profileId)
  if (!actor) throw new Error('Ator declarado inválido.')
  const original = receipt(),
    owned = {
      ...original,
      request: { ...original.request, actor },
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
    }
  expect(() => captureFreeToolAccessRead(owned, user, selection, base, () => base)).toThrow()
  expect(
    captureFreeToolAccessRead(owned, user, selection, base, () => base, actor).receipt.identity,
  ).toMatchObject({ kind: 'learner_profile', profileId })
  const other = learningDeliveryActor(user, randomUUID())
  if (!other) throw new Error('Outro ator declarado inválido.')
  expect(() => captureFreeToolAccessRead(owned, user, selection, base, () => base, other)).toThrow()
})
test('recibo não amplia prazo original e não revive depois de expiry/recuo', () => {
  let now = base + 100
  const read = captureFreeToolAccessRead(receipt(), user, selection, base, () => now)
  read.assertCurrent()
  now = base + 1500
  expect(() => read.assertCurrent()).toThrow()
  now = base + 200
  expect(() => read.assertCurrent()).toThrow()
})
test('troca de SID, sessão de suporte ou operação não herdam a leitura privada', () => {
  expect(() =>
    captureFreeToolAccessRead(
      receipt(),
      { ...user, regularSessionId: randomUUID() },
      selection,
      base,
      () => base,
    ),
  ).toThrow()
  expect(() =>
    captureFreeToolAccessRead(
      receipt(),
      { ...user, act: { sub: randomUUID(), mode: 'readonly' } },
      selection,
      base,
      () => base,
    ),
  ).toThrow()
  expect(() =>
    captureFreeToolAccessRead(
      receipt(),
      user,
      { ...selection, operation: 'reserve' },
      base,
      () => base,
    ),
  ).toThrow()
  expect(() =>
    captureFreeToolAccessRead(
      receipt(),
      user,
      { ...selection, resource: { kind: 'free_tool', tool: 'studio' } },
      base,
      () => base,
    ),
  ).toThrow()
})
test('mesmo UUID de perfil não vira conta; geração sem precisão ou checkedAt futuro falham', () => {
  expect(() =>
    captureFreeToolAccessRead(
      {
        ...receipt(),
        identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: id },
      },
      user,
      selection,
      base,
      () => base,
    ),
  ).toThrow()
  expect(() =>
    captureFreeToolAccessRead(
      { ...receipt(), generationCreatedAt: '2020-01-01T00:00:00.123Z' },
      user,
      selection,
      base,
      () => base,
    ),
  ).toThrow()
  expect(() =>
    captureFreeToolAccessRead(
      { ...receipt(), checkedAt: new Date(base + 100).toISOString() },
      user,
      selection,
      base,
      () => base,
    ),
  ).toThrow()
})
