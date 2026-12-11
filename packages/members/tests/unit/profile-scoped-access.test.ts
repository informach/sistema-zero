import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { ProfileScopedAccessService } from '../../src/application/access-check/profile-scoped-access.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

const base = Date.parse('2026-12-05T12:00:00Z')
test('o perfil assumido não consulta nem herda produtos da conta, e outra criança não usa sua concessão', async () => {
  const a = randomUUID(),
    b = randomUUID(),
    account = randomUUID(),
    id = randomUUID(),
    sourceId = randomUUID()
  const evidence: GrantEvidence = {
    familyDependency: null,
    source: { kind: 'manual', id: sourceId, version: 1, state: 'confirmed' },
    allocation: null,
    grant: {
      id,
      source: { kind: 'manual', id: sourceId, version: 1 },
      beneficiary: { kind: 'profile', profileId: a },
      resource: { kind: 'free_tool', tool: 'studio' },
      actions: ['start'],
      startsAt: new Date(base - 1000).toISOString(),
      endsAt: null,
      status: 'active',
      policyVersion: 'test-v1',
    },
  }
  let reads = 0
  const scope = new ProfileScopedAccessService({
    clock: () => new Date(base),
    origin: {
      read: async (profileId) => ({
        profileId,
        model: 'profile_allocation',
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      }),
    },
    inventory: { profileEvidence: async () => [evidence] },
    courses: { findCourseBySlug: async () => null },
  })
  const service = new AccessCheckService(
    {
      listActiveByUser: async () => {
        reads++
        throw new Error('A conta não é fonte para este perfil.')
      },
    },
    () => new Date(base),
    { forChild: async () => DEFAULT_PARENT_CONTROLS },
    scope,
  )
  const first = await service.execute(account, ['estudio-completo', 'pinta'], a)
  const second = await service.execute(account, ['estudio-completo', 'pinta'], b)
  expect(first.communities).toEqual(['estudio-completo'])
  expect(second.communities).toEqual([])
  expect(first.hasMasterKids).toBe(false)
  expect(first.fullPlan).toBe(false)
  expect(reads).toBe(0)
})

test('a família legada conserva sua regra; falha na classificação não vira ausência de compra', async () => {
  const id = randomUUID()
  const scope = new ProfileScopedAccessService({
    clock: () => new Date(base),
    origin: {
      read: async (profileId) => ({
        profileId,
        model: 'legacy_account',
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      }),
    },
    inventory: {
      profileEvidence: async () => {
        throw Error('O legado não lê a licença nova.')
      },
    },
    courses: { findCourseBySlug: async () => null },
  })
  expect(await scope.read(id, ['pinta'])).toBeNull()
  const bad = new ProfileScopedAccessService({
    clock: () => new Date(base),
    origin: {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
    },
    inventory: { profileEvidence: async () => [] },
    courses: { findCourseBySlug: async () => null },
  })
  await expect(bad.read(id, ['pinta'])).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
