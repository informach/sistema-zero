/** Synthetic Auth/license facts, real Members projection and Hub correlation; no provider proof. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { familyGraceAccessEnd } from '@sistemazero/core/family-commerce'
import { beginHubOperationAccess } from '../../../hub/src/domain/access/hub-operation-access'
import { HubActorIdentityUnavailableError } from '../../../hub/src/domain/identity/hub-actor-identity'
import { HubAccessCheckService } from '../../src/application/access-check/hub-access-check.service'
import type { HubAccessReadSession } from '../../src/application/access-check/hub-access-read.port'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import {
  FamilyAdultLicenseSnapshot,
  FamilyAdultSourceEvidenceSchema,
} from '../../src/domain/access-rights/family-adult-license'
import type { Course } from '../../src/domain/course/course'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

function fixture(kind: 'owned_learner_profile' | 'adult_account' = 'owned_learner_profile') {
  let at = Date.parse('2026-12-12T12:00:00.000Z')
  const clock = () => new Date(at),
    familyId = randomUUID(),
    spaceId = randomUUID(),
    otherSpace = randomUUID(),
    context = freeToolActorFixture({
      clock,
      kind,
      role: kind === 'owned_learner_profile' ? 'admin' : 'customer',
      familyMemberships: [
        {
          familyId,
          familyVersion: 1,
          membershipVersion: 1,
          startsAt: '2026-01-01T00:00:00.000Z',
          endsAt: null,
        },
      ],
    }),
    request = {
      purpose: 'hub_access_check_v1',
      actor: context.actor,
      courseRefs: [],
      communityRefs: ['mesma-chave'],
      communityTargets: [spaceId, otherSpace].sort().map((id) => ({
        spaceId: id,
        readRefs: ['mesma-chave'],
        publishRefs: ['mesma-chave'],
      })),
    },
    source = { kind: 'purchase', id: randomUUID(), version: 1 },
    startsAt = '2026-12-01T00:00:00.000Z',
    endsAt = '2027-01-01T00:00:00.000Z'
  let evidence: GrantEvidence[] = []
  let courses: Course[] = []
  let family = FamilyAdultSourceEvidenceSchema.parse({
    source: { ...source, state: 'confirmed' },
    familyId,
    profileCapacity: 2,
    periodsRecorded: true,
    currentPeriods: [
      {
        startsAt,
        endsAt,
        pricingMode: 'subscription',
        baseSourceId: null,
        additionalProfiles: null,
      },
    ],
    grants: [
      {
        id: randomUUID(),
        source,
        beneficiary: { kind: 'family', familyId },
        resource: { kind: 'community', spaceId, institutionId: null },
        actions: ['read', 'publish'],
        startsAt,
        endsAt: familyGraceAccessEnd(endsAt),
        policyVersion: 'v1',
        status: 'active',
      },
    ],
  })
  const profileReads: string[] = []
  const familyRequests: boolean[] = []
  let legacyReads = 0,
    controlReads = 0,
    familyReads = 0,
    transactionReads = 0
  const session: HubAccessReadSession = {
    access: {
      executeQualified: async () => {
        legacyReads++
        if (kind === 'owned_learner_profile') throw Error('Não herdar os fatos da conta D.')
        return {
          access: {
            grants: [],
            communities: ['mesma-chave'],
            hasMaster: false,
            hasMasterKids: false,
            fullPlan: false,
            familyTier: 'nenhum',
          },
          nextChangeAt: null,
          coverage: {},
        }
      },
    },
    controls: {
      forChild: async () => {
        controlReads++
        throw Error('Titular não é sessão infantil.')
      },
    },
    positive: {
      family: async (membership) => {
        familyReads++
        const snapshot = FamilyAdultLicenseSnapshot.capture(membership, [family])
        if (!snapshot) throw Error('Fonte de teste inválida.')
        return snapshot
      },
      profileEvidence: async (id) => {
        profileReads.push(id)
        return evidence
      },
      coursesBySlugs: async () => courses,
    },
  }
  const service = new HubAccessCheckService({
    actors: {
      resolve: async (actor, _signal, requirements) => {
        expect(actor).toEqual(context.actor)
        familyRequests.push(requirements?.includeFamilyMembership === true)
        return context
      },
    },
    reader: {
      read: async (window, work) => {
        transactionReads++
        expect(window.validUntil).toBe(context.validUntil)
        window.assertCurrent()
        return work(session)
      },
    },
  })
  return {
    context,
    request,
    service,
    session,
    spaceId,
    otherSpace,
    profileReads,
    familyRequests,
    transactions: () => transactionReads,
    counts: () => ({ legacyReads, controlReads, familyReads }),
    revoke: () => {
      family = { ...family, source: { ...family.source, state: 'revoked' } }
    },
    advance: () => {
      at += 2100
    },
    shorten: () => {
      family = {
        ...family,
        grants: family.grants.map((grant) => ({
          ...grant,
          endsAt: new Date(at + 350).toISOString(),
        })),
      }
    },
    direct: () => {
      family = { ...family, grants: [] }
      if (context.identity.kind !== 'learner_profile') throw Error('Perfil esperado.')
      const profileId = context.identity.profileId,
        source = { kind: 'manual' as const, id: randomUUID(), version: 1 }
      evidence = [
        {
          source: { ...source, state: 'confirmed' },
          allocation: null,
          familyDependency: null,
          grant: {
            id: randomUUID(),
            source,
            beneficiary: { kind: 'profile', profileId },
            resource: { kind: 'community', spaceId, institutionId: null },
            actions: ['read'],
            startsAt,
            endsAt,
            policyVersion: 'v1',
            status: 'active',
          },
        },
      ]
    },
    catalog: (direct = false) => {
      const original = family.grants[0]
      if (!original) throw Error('Concessão de teste ausente.')
      family = {
        ...family,
        grants: [{ ...original, resource: { kind: 'digital_catalog', audience: 'family' } }],
      }
      courses = (['published', 'archived', 'draft'] as const).map(
        (status): Course => ({
          id: randomUUID(),
          version: 0,
          slug: status,
          title: status,
          subtitle: null,
          description: null,
          coverImageUrl: null,
          status,
          audience: 'adult',
          level: 'iniciante',
          track: '2d',
          sequentialLock: true,
          videoBeforeActivity: false,
          workloadHours: 1,
          modality: 'recorded',
          learner: 'child',
          origin: 'app_specific',
          destination: 'familia',
          metadata: null,
          createdAt: clock(),
          updatedAt: clock(),
        }),
      )
      const base = courses[0]
      if (!base) throw Error('Curso de teste ausente.')
      courses.push(
        { ...base, id: randomUUID(), slug: 'live', modality: 'live' },
        { ...base, id: randomUUID(), slug: 'school', destination: 'escola' },
      )
      if (direct) {
        if (context.identity.kind !== 'learner_profile') throw Error('Perfil esperado.')
        const profileId = context.identity.profileId,
          source = { kind: 'manual' as const, id: randomUUID(), version: 1 }
        evidence = courses
          .filter((course) => course.status !== 'published')
          .map((course) => ({
            source: { ...source, state: 'confirmed' },
            allocation: null,
            familyDependency: null,
            grant: {
              id: randomUUID(),
              source,
              beneficiary: { kind: 'profile', profileId },
              resource: { kind: 'course', courseId: course.id },
              actions: ['read'],
              startsAt,
              endsAt,
              policyVersion: 'v1',
              status: 'active',
            },
          }))
      }
      return courses.map((course) => course.slug).sort()
    },
  }
}

test('titular conserva P/A/D distintos e a família concede somente o espaço próprio', async () => {
  const f = fixture(),
    result = await f.service.execute(f.request)
  if (result.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(result.identity).toEqual(f.context.identity)
  expect(result.authorizerAccountId).toBe(f.context.authorizerAccountId)
  expect(
    result.identity.kind === 'learner_profile' &&
      result.identity.profileId !== result.authorizerAccountId,
  ).toBe(true)
  expect(
    result.identity.kind === 'learner_profile' &&
      result.identity.creatorAccountSnapshotId !== result.authorizerAccountId,
  ).toBe(true)
  expect(result.profileAgeVersion).toBe(1)
  expect(f.familyRequests).toEqual([true])
  expect(result.currentRole).toBe('admin')
  expect(
    result.access.profileSpaces?.find((target) => target.spaceId === f.spaceId)?.publishRefs,
  ).toEqual(['mesma-chave'])
  expect(
    result.access.profileSpaces?.find((target) => target.spaceId === f.otherSpace)?.readRefs,
  ).toEqual([])
  expect(result.access).toMatchObject({
    hasMaster: false,
    hasMasterKids: false,
    fullPlan: false,
    clube: null,
    communities: [],
  })
  expect(f.profileReads).toEqual([
    f.context.identity.kind === 'learner_profile' ? f.context.identity.profileId : '',
  ])
  expect(f.counts()).toEqual({ legacyReads: 0, controlReads: 0, familyReads: 1 })
  f.revoke()
  const revoked = await f.service.execute(f.request)
  expect(
    revoked.state === 'resolved' &&
      revoked.access.profileSpaces?.every(
        (target) => !target.readRefs.length && !target.publishRefs.length,
      ),
  ).toBe(true)
})

test('a licença direta de P permite ler sem herdar publicação ou chaves infantis', async () => {
  const f = fixture()
  f.direct()
  const result = await f.service.execute(f.request)
  if (result.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(result.access.profileSpaces?.find((target) => target.spaceId === f.spaceId)).toEqual({
    spaceId: f.spaceId,
    readRefs: ['mesma-chave'],
    publishRefs: [],
  })
  expect(
    result.access.profileSpaces?.find((target) => target.spaceId === f.otherSpace)?.readRefs,
  ).toEqual([])
  expect(f.counts()).toEqual({ legacyReads: 0, controlReads: 0, familyReads: 1 })
})

test('o Hub aceita a mesma versão de idade e sela a operação se o Members trocar essa versão', async () => {
  const f = fixture(),
    frame = await f.service.execute(f.request)
  if (frame.state !== 'resolved') throw Error('Acesso não resolvido.')
  const valid = beginHubOperationAccess(f.context)
  expect(valid.access.accept({ scope: frame, assertCurrent: f.context.assertCurrent })).toBe(
    frame.access,
  )
  const changed = beginHubOperationAccess(f.context)
  expect(() =>
    changed.access.accept({
      scope: { ...frame, profileAgeVersion: 2 },
      assertCurrent: f.context.assertCurrent,
    }),
  ).toThrow(HubActorIdentityUnavailableError)
  expect(() => changed.context.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
  f.advance()
  expect(() => valid.context.assertCurrent()).toThrow()
})

test('a concessão legítima da conta adulta continua valendo junto à nova licença familiar', async () => {
  const f = fixture('adult_account'),
    result = await f.service.execute(f.request)
  if (result.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(result.profileAgeVersion).toBeUndefined()
  expect(f.profileReads).toEqual([])
  expect(f.counts()).toEqual({ legacyReads: 1, controlReads: 0, familyReads: 1 })
  expect(result.access.communities).toEqual(['mesma-chave'])
  expect(
    result.access.profileSpaces?.find((target) => target.spaceId === f.otherSpace)?.readRefs,
  ).toEqual([])
})

test('catálogo familiar cobre curso publicado gravado; licença própria conserva arquivado, sem abrir rascunho/escola/live', async () => {
  const f = fixture()
  let courseRefs = f.catalog()
  const first = await f.service.execute({ ...f.request, courseRefs })
  if (first.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(first.access.granted).toEqual(['published'])
  expect(
    first.access.profileSpaces?.every(
      (target) => !target.readRefs.length && !target.publishRefs.length,
    ),
  ).toBe(true)
  courseRefs = f.catalog(true)
  const direct = await f.service.execute({ ...f.request, courseRefs })
  if (direct.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(direct.access.granted).toEqual(['archived', 'published'])
})

test('a licença encurta a janela original e uma fonte financeira indisponível não vira permissão', async () => {
  const f = fixture()
  f.shorten()
  const result = await f.service.execute(f.request)
  if (result.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(Date.parse(result.validUntil) - Date.parse(result.checkedAt)).toBe(350)
  const unavailable = fixture()
  if (!unavailable.session.positive) throw Error('Leitor de teste ausente.')
  unavailable.session.positive.family = undefined
  await expect(unavailable.service.execute(unavailable.request)).rejects.toThrow()
  expect(unavailable.counts()).toEqual({ legacyReads: 0, controlReads: 0, familyReads: 0 })
})

test('uma consulta pública sem referências comerciais não lê licenças, controles ou composição financeira', async () => {
  const f = fixture()
  const result = await f.service.execute({ ...f.request, communityRefs: [], communityTargets: [] })
  if (result.state !== 'resolved') throw Error('Acesso não resolvido.')
  expect(result.identity).toEqual(f.context.identity)
  expect(result.access.profileSpaces).toEqual([])
  expect(f.counts()).toEqual({ legacyReads: 0, controlReads: 0, familyReads: 0 })
  expect(f.profileReads).toEqual([])
  expect(f.familyRequests).toEqual([false])
  expect(f.transactions()).toBe(0)
})
