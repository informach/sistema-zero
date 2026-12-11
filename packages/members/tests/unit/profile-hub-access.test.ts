import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessAction } from '@sistemazero/core/access-rights'
import { HubAccessCheckRequestSchema } from '@sistemazero/core/hub-access'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import type { HubAccessReadSession } from '../../src/application/access-check/hub-access-read.port'
import { readProfileHubAccess } from '../../src/application/access-check/profile-hub-access'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'

const at = Date.parse('2026-12-05T12:00:00Z')
function fixture() {
  const profileId = randomUUID(),
    spaceId = randomUUID(),
    otherSpace = randomUUID(),
    sourceId = randomUUID()
  const request = HubAccessCheckRequestSchema.parse({
    purpose: 'hub_access_check_v1',
    actor: {
      kind: 'learner_profile',
      actor: { profileId, userId: randomUUID(), sessionId: randomUUID() },
      sessionExpiresAt: new Date(at + 60000).toISOString(),
    },
    courseRefs: [],
    communityRefs: ['mesma-chave'],
    communityTargets: [spaceId, otherSpace]
      .sort()
      .map((id) => ({ spaceId: id, readRefs: ['mesma-chave'], publishRefs: ['mesma-chave'] })),
  })
  const grant = (actions: AccessAction[], end = at + 1000): GrantEvidence => ({
    source: { kind: 'manual', id: sourceId, version: 1, state: 'confirmed' },
    allocation: null,
    familyDependency: null,
    grant: {
      id: randomUUID(),
      source: { kind: 'manual', id: sourceId, version: 1 },
      beneficiary: { kind: 'profile', profileId },
      resource: { kind: 'community', spaceId, institutionId: null },
      actions,
      status: 'active',
      startsAt: new Date(at - 1000).toISOString(),
      endsAt: new Date(end).toISOString(),
      policyVersion: 'test-v1',
    },
  })
  let evidence = [grant(['read'])],
    legacyReads = 0
  const session: HubAccessReadSession = {
    access: {
      executeQualified: async () => {
        legacyReads++
        throw new Error('Não usar a conta')
      },
    },
    controls: { forChild: async () => DEFAULT_PARENT_CONTROLS },
    positive: { profileEvidence: async () => evidence, coursesBySlugs: async () => [] },
  }
  return {
    profileId,
    spaceId,
    otherSpace,
    request,
    grant,
    session,
    legacyReads: () => legacyReads,
    setEvidence: (items: GrantEvidence[]) => {
      evidence = items
    },
  }
}
test('concessão de uma comunidade não abre outra com a mesma chave nem autoriza publicar por leitura', async () => {
  const f = fixture(),
    result = await readProfileHubAccess(f.profileId, f.request, f.session, () => at)
  expect(result.access.communities).toEqual([])
  expect(result.access.hasMasterKids).toBe(false)
  expect(result.access.fullPlan).toBe(false)
  expect(
    result.access.profileSpaces?.find((space) => space.spaceId === f.spaceId)?.readRefs,
  ).toEqual(['mesma-chave'])
  expect(
    result.access.profileSpaces?.find((space) => space.spaceId === f.spaceId)?.publishRefs,
  ).toEqual([])
  expect(
    result.access.profileSpaces?.find((space) => space.spaceId === f.otherSpace)?.readRefs,
  ).toEqual([])
  expect(result.validUntil).toBe(at + 1000)
  expect(f.legacyReads()).toBe(0)
  f.setEvidence([f.grant(['read']), f.grant(['publish'], at + 250)])
  const published = await readProfileHubAccess(f.profileId, f.request, f.session, () => at)
  expect(
    published.access.profileSpaces?.find((space) => space.spaceId === f.spaceId)?.publishRefs,
  ).toEqual(['mesma-chave'])
  expect(published.validUntil).toBe(at + 250)
})
test('outro perfil, concessão revogada e recurso escolar não viram acesso ao espaço global', async () => {
  const f = fixture(),
    base = f.grant(['read', 'publish'])
  for (const evidence of [
    {
      ...base,
      grant: { ...base.grant, beneficiary: { kind: 'profile' as const, profileId: randomUUID() } },
    },
    { ...base, grant: { ...base.grant, status: 'revoked' as const } },
    {
      ...base,
      grant: {
        ...base.grant,
        resource: { kind: 'community' as const, spaceId: f.spaceId, institutionId: randomUUID() },
      },
    },
  ]) {
    f.setEvidence([evidence])
    const result = await readProfileHubAccess(f.profileId, f.request, f.session, () => at)
    expect(
      result.access.profileSpaces?.every(
        (space) => space.readRefs.length === 0 && space.publishRefs.length === 0,
      ),
    ).toBe(true)
  }
})
