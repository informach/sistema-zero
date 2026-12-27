import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import {
  EntitlementAggregate,
  type EntitlementState,
} from '../../src/domain/entitlement/entitlement.aggregate'
import { InMemoryEntitlementRepository } from '../fakes/in-memory'
import { grantAllKidsCourses, grantCommunity } from '../helpers'

const now = new Date('2026-12-27T12:00:00Z')
const end = new Date(now.getTime() + 60000)
const userId = randomUUID(),
  profile = randomUUID()
const tools = ['estudio-completo', 'molda', 'pinta', 'pensa']

function plan(paid = false): EntitlementState {
  const row = grantAllKidsCourses(new InMemoryEntitlementRepository(), {
    userId,
    now,
    expiresAt: end,
    ...(paid ? { subscriptionId: randomUUID() } : {}),
  }).toSnapshot()
  return {
    ...row,
    snapshot: {
      ...row.snapshot,
      offerSlug: paid ? 'comunidade-dos-criadores-anual' : 'comunidade-dos-criadores-mensal',
      offerId: row.offerId as string,
      productId: row.productId,
    },
  }
}

for (const paid of [false, true]) {
  test(`oferta ${paid ? 'paga' : 'manual'} cobre as quatro oficinas do perfil mesmo sem itens antigos, só durante a vigência`, async () => {
    const repo = new InMemoryEntitlementRepository()
    let at = now
    const access = new AccessCheckService(repo, () => at)
    const row = plan(paid)
    repo.seed(EntitlementAggregate.restore(row))
    const read = () =>
      access.executeQualified(userId, [...tools, 'adult-molda', 'qualquer'], profile)
    const result = await read()
    expect(result.access.communities).toEqual(tools)
    expect(result.coverage.molda).toEqual(end)
    expect(result.nextChangeAt).toEqual(end)
    expect((await access.execute(userId, ['molda'], profile)).communities).toEqual(['molda'])
    expect((await access.execute(userId, tools)).communities).toEqual([])
    expect((await access.execute(randomUUID(), tools, profile)).communities).toEqual([])
    at = end
    expect((await read()).access.communities).toEqual([])
    at = now
    repo.seed(EntitlementAggregate.restore({ ...row, status: 'revoked', revokedAt: now }))
    expect((await read()).access.communities).toEqual([])
  })
}
test('avulso, escola, bolsa, chave de cursos e oferta futura ou inconsistente não dão oficinas', async () => {
  const row = plan()
  for (const patch of [
    { accessType: 'course' as const, courseRef: 'curso-pais' },
    { sourceId: `institution:${randomUUID()}` },
    { sourceId: `scholarship:${randomUUID()}` },
    { offerId: null },
    { grantedAt: end },
    { snapshot: { ...row.snapshot, accessStartsAt: end.toISOString() } },
    { snapshot: { ...row.snapshot, productId: randomUUID() } },
    { snapshot: { ...row.snapshot, offerSlug: 'comunidade-dos-criadores-adulto-mensal' } },
  ]) {
    const repo = new InMemoryEntitlementRepository()
    repo.seed(EntitlementAggregate.restore({ ...row, ...patch }))
    expect(
      (await new AccessCheckService(repo, () => now).execute(userId, tools, profile)).communities,
    ).toEqual([])
  }
})
test('a assinatura não duplica nem encurta um direito independente', async () => {
  const repo = new InMemoryEntitlementRepository()
  repo.seed(EntitlementAggregate.restore(plan()))
  grantCommunity(repo, { userId, communityKey: 'molda', now })
  const r = await new AccessCheckService(repo, () => now).executeQualified(
    userId,
    ['molda'],
    profile,
  )
  expect(r.access.communities).toEqual(['molda'])
  expect(r.coverage.molda).toBeNull()
})
