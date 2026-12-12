import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  LearningStorageContext,
  OwnedLearningProfileScope,
  ResolvedOwnedLearningProfile,
} from '@sistemazero/core/learning-identity'
import { currentLearningStorageContext } from '@sistemazero/core/learning-identity/current-actor'
import { LearnerCertificateNameService } from '../../src/application/learning/learner-certificate-name.service'
import { ProfileIdentityRequiredError } from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearnerCertificateIdentityAuthority } from '../../src/domain/ports/learner-certificate-identity-authority.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

function ownedFixture() {
  const at = Date.parse('2026-12-12T12:00:00.000Z')
  let now = at,
    studyReads = 0
  const clock = () => new Date(now),
    current = freeToolActorFixture({ clock, kind: 'owned_learner_profile' }),
    context = currentLearningStorageContext(current)
  if (context.kind !== 'owned_learner_profile') throw Error('Perfil próprio de teste ausente.')
  let mutate: (proof: ResolvedOwnedLearningProfile) => OwnedLearningProfileScope = (proof) => proof
  const source: LearnerCertificateIdentityAuthority = {
    read: async () => {
      studyReads++
      throw Error('Não fabricar uma Study para a sessão regular.')
    },
    readOwned: async (request) =>
      mutate({
        ...context.scope,
        request,
        session: { ...context.scope.session, validUntil: new Date(at + 1000).toISOString() },
        validUntil: new Date(at + 1000).toISOString(),
        certificateIdentity: { fullName: ' Nome confirmado do perfil P ', confirmed: true },
      }),
  }
  return {
    at,
    context,
    source,
    current,
    service: () => new LearnerCertificateNameService(source, clock),
    studyReads: () => studyReads,
    change: (fn: typeof mutate) => {
      mutate = fn
    },
    advance: () => {
      now = at + 1200
    },
  }
}

test('titular D recebe o nome confirmado de P com autoria A preservada e sem Study infantil', async () => {
  const f = ownedFixture(),
    result = await f.service().resolve(f.context)
  expect(result.fullName).toBe('Nome confirmado do perfil P')
  expect(result.context.kind).toBe('owned_learner_profile')
  expect(result.context.kind === 'owned_learner_profile' && result.context.scope.identity).toEqual(
    f.context.scope.identity,
  )
  expect(result.context.executionWindow?.validUntil).toBe(new Date(f.at + 1000).toISOString())
  expect(f.studyReads()).toBe(0)
})

test('nome não confirmado do titular exige correção cadastral e não usa o nome da conta D', async () => {
  const f = ownedFixture()
  f.change((proof) => ({
    ...proof,
    certificateIdentity: { fullName: 'Nome ainda não confirmado', confirmed: false },
  }))
  await expect(f.service().resolve(f.context)).rejects.toBeInstanceOf(ProfileIdentityRequiredError)
  expect(f.studyReads()).toBe(0)
})

test('a identidade do certificado próprio não pode trocar sessão, origem, geração, titularidade ou idade', async () => {
  const changes: Array<(proof: ResolvedOwnedLearningProfile) => OwnedLearningProfileScope> = [
    (proof) => ({ ...proof, ownershipVersion: proof.ownershipVersion + 1 }),
    (proof) => ({ ...proof, profileAgeVersion: proof.profileAgeVersion + 1 }),
    (proof) => ({
      ...proof,
      session: { ...proof.session, userVersion: proof.session.userVersion + 1 },
    }),
    (proof) => ({ ...proof, session: { ...proof.session, role: 'admin' } }),
    (proof) => ({
      ...proof,
      identity: {
        kind: 'learner_profile',
        profileId: proof.identity.profileId,
        creatorAccountSnapshotId: randomUUID(),
      },
    }),
    (proof) => ({ ...proof, authCreatedAtUTC6: '2019-01-01T00:00:00.000001Z' }),
    (proof) => ({
      ...proof,
      request: { ...proof.request, actor: { ...proof.request.actor, sessionId: randomUUID() } },
    }),
  ]
  for (const change of changes) {
    const f = ownedFixture()
    f.change(change)
    await expect(f.service().resolve(f.context)).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(f.studyReads()).toBe(0)
  }
})

test('fonte própria ausente ou tardia não usa o protocolo Study e não renova a janela', async () => {
  const missing = ownedFixture()
  missing.source.readOwned = undefined
  await expect(missing.service().resolve(missing.context)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  expect(missing.studyReads()).toBe(0)
  const late = ownedFixture()
  late.change((proof) => {
    late.advance()
    return proof
  })
  await expect(late.service().resolve(late.context)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  expect(late.studyReads()).toBe(0)
})

function fixture() {
  const at = Date.parse('2026-12-02T12:00:00Z'),
    actor = { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
    identity = {
      kind: 'learner_profile' as const,
      profileId: actor.profileId,
      creatorAccountSnapshotId: randomUUID(),
    },
    context: LearningStorageContext = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor,
        identity,
        verifiedActor: {
          kind: 'learner',
          actorId: actor.userId,
          sessionId: actor.sessionId,
          effectiveProfileId: actor.profileId,
          familyId: null,
          authorizationVersion: 5,
          supportCaseId: null,
        },
        authorizationVersion: 5,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 1500).toISOString(),
      },
    }
  let now = at
  const source: LearnerCertificateIdentityAuthority = {
    read: async (request) => ({
      state: 'resolved',
      request,
      identity,
      authorizationVersion: 5,
      certificateIdentity: { fullName: 'Nome confirmado da criança', confirmed: true },
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 1000).toISOString(),
    }),
  }
  return {
    at,
    context,
    identity,
    source,
    service: () => new LearnerCertificateNameService(source, () => new Date(now)),
    advance: (ms: number) => {
      now = at + ms
    },
  }
}
test('autorizador B recebe nome confirmado do perfil e preserva criador A e menor janela original', async () => {
  const f = fixture(),
    resolved = await f.service().resolve(f.context)
  expect(resolved.fullName).toBe('Nome confirmado da criança')
  expect(
    resolved.context.kind === 'learner_profile' &&
      resolved.context.scope.identity.creatorAccountSnapshotId,
  ).toBe(f.identity.creatorAccountSnapshotId)
  expect(resolved.context.executionWindow?.validUntil).toBe(new Date(f.at + 1000).toISOString())
})
test('nome não confirmado é pendência cadastral e versão/origem divergentes não emitem', async () => {
  const f = fixture(),
    read = f.source.read
  f.source.read = async (request) => {
    const proof = await read(request)
    return proof.state === 'resolved'
      ? { ...proof, certificateIdentity: { fullName: 'Nome privado', confirmed: false } }
      : proof
  }
  await expect(f.service().resolve(f.context)).rejects.toBeInstanceOf(ProfileIdentityRequiredError)
  f.source.read = async (request) => {
    const proof = await read(request)
    return proof.state === 'resolved'
      ? { ...proof, identity: { ...proof.identity, creatorAccountSnapshotId: randomUUID() } }
      : proof
  }
  await expect(f.service().resolve(f.context)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  f.source.read = async (request) => {
    const proof = await read(request)
    return proof.state === 'resolved' ? { ...proof, authorizationVersion: 6 } : proof
  }
  await expect(f.service().resolve(f.context)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test('resposta que chega no fim da janela não renova prazo para a persistência', async () => {
  const f = fixture(),
    read = f.source.read
  f.source.read = async (request) => {
    const proof = await read(request)
    f.advance(1000)
    return proof
  }
  await expect(f.service().resolve(f.context)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
