import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearnerCertificateNameService } from '../../src/application/learning/learner-certificate-name.service'
import { ProfileIdentityRequiredError } from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearnerCertificateIdentityAuthority } from '../../src/domain/ports/learner-certificate-identity-authority.port'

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
