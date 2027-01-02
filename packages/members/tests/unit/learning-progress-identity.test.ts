import { expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import type { LearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import {
  LearningIdentityUnavailableError,
  LearningNavigationConfirmationExpiredError,
  LearningProgressConfirmationExpiredError,
} from '../../src/domain/learning/learning-identity.errors'

function scenario(
  delay: number,
  phase: 'before' | 'save' | 'after' | 'denied' | 'confirmed' | 'ok' = 'before',
  revoked = false,
  adulto = false,
) {
  let time = 0
  const checks: unknown[] = []
  let writes = 0
  let reads = 0
  let profileId = 'profile'
  const updatedAt = new Date(0).toISOString()
  const publication = {
    courseId: 'course',
    modality: 'recorded' as const,
    structureRevision: 'v1',
    blocks: [],
  }
  const navigation = { sectionId: 'one', publication: { ...publication } }
  const stored = {
    blockId: 'block',
    revision: 'v1',
    positionSeconds: 7,
    answers: {},
    hintsUsed: 0,
    attemptsCount: 0,
    result: null,
    updatedAt,
  }
  const request: LearningExecutionRequest = {
    actor: {
      userId: 'profile',
      accountId: 'account',
      privileged: false,
      session: { app: 'kids', subjectKind: 'learner_profile', schoolStaff: false },
    },
    storage: {
      resolve: async () => {
        throw new Error('O teste usa a autorização simulada.')
      },
    },
  }
  let admissions = 0
  if (adulto)
    Object.assign(request.actor, {
      userId: 'account',
      session: { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
      regularSessionId: 'sid',
      sessionExpiresAt: '2030-01-01T00:00:00Z',
    })
  const service = new LearningExecutionService({
    parentAdmission: async () => {
      expect(writes).toBe(0)
      admissions++
    },
    clock: () => new Date(time),
    authorization: {
      async lesson(_actor: unknown, provider: unknown) {
        checks.push(provider)
        if (checks.length > 1 && revoked) throw new ForbiddenError('Acesso retirado.')
        return {
          privileged: false,
          course: { sequentialLock: false },
          context: adulto
            ? { kind: 'adult_account', accountId: 'account' }
            : {
                kind: 'learner_profile',
                scope: {
                  identity: { profileId: checks.length === 1 ? 'profile' : profileId },
                  actor: { userId: 'account' },
                  authorizationVersion: 1,
                  verifiedActor: { familyId: 'family' },
                },
              },
          assertCurrent() {
            time += delay
            if (phase === 'denied') throw new ForbiddenError('Sem acesso.')
            if ((phase === 'before' && checks.length === 1) || (phase === 'after' && writes > 0))
              throw new LearningIdentityUnavailableError()
            return time
          },
        }
      },
    },
    sections: {
      async assertSectionReadOnly() {
        reads++
        return {
          facts: {
            learning: { sectionId: navigation.sectionId },
            publication: navigation.publication,
          },
        }
      },
      async assertBlockReadOnly() {
        reads++
        return { facts: { learning: { blocks: [stored] } } }
      },
    },
    activities: {
      async navigate() {
        writes++
        if (phase === 'confirmed') throw new LearningNavigationConfirmationExpiredError(publication)
        if (phase === 'save') throw new LearningIdentityUnavailableError()
        return { ok: true }
      },
      async save() {
        writes++
        if (phase === 'confirmed') throw new LearningProgressConfirmationExpiredError(updatedAt)
        if (phase === 'save') throw new LearningIdentityUnavailableError()
        return {
          blockId: 'block',
          revision: 'v1',
          positionSeconds: 7,
          answers: {},
          hintsUsed: 0,
          attemptsCount: 0,
          result: null,
          updatedAt: new Date(time).toISOString(),
        }
      },
    },
  } as unknown as ConstructorParameters<typeof LearningExecutionService>[0])
  return {
    request,
    checks,
    admissions: () => admissions,
    writes: () => writes,
    stored,
    reads: () => reads,
    navigation,
    navigate: () => service.navigate(request, 'lesson', 'one'),
    switchProfile: () => {
      profileId = 'other'
    },
    run: () =>
      service.save(request, 'lesson', 'block', {
        revision: 'v1',
        answers: {},
        hintsUsed: 0,
        positionSeconds: 7,
      }),
  }
}

test('perfil Kids: expiração na auditoria permite uma nova autorização antes da escrita', async () => {
  const f = scenario(3362)
  expect((await f.run()).positionSeconds).toBe(7)
  expect(f.checks).toHaveLength(2)
  for (const provider of f.checks) expect(provider).toBe(f.request.storage)
  expect(f.writes()).toBe(1)
})
test('a nova verificação respeita revogação e não salva', async () => {
  const f = scenario(2000, 'before', true)
  await expect(f.run()).rejects.toBeInstanceOf(ForbiddenError)
  expect(f.checks).toHaveLength(2)
  expect(f.writes()).toBe(0)
})
test('não repete uma escrita iniciada nem depois de confirmar o progresso', async () => {
  for (const phase of ['save', 'after'] as const) {
    const f = scenario(3362, phase)
    await expect(f.run()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
    expect(f.checks).toHaveLength(1)
    expect(f.writes()).toBe(1)
  }
})
test('falha imediata, demora excessiva, recusa, prévia e adulto não entram na recuperação', async () => {
  const adult = scenario(3000)
  adult.request.actor.session = { app: 'familia', subjectKind: 'adult_account', schoolStaff: false }
  const preview = scenario(3000)
  preview.request.actor.contentPreview = true
  for (const f of [scenario(1999), scenario(5000), scenario(2500, 'denied'), preview, adult]) {
    await expect(f.run()).rejects.toThrow()
    expect(f.checks).toHaveLength(1)
    expect(f.writes()).toBe(0)
  }
})

test('COMMIT confirmado depois do prazo: confere o acesso e relê só o bloco salvo', async () => {
  const f = scenario(0, 'confirmed')
  expect(await f.run()).toEqual(f.stored)
  expect(f.checks).toEqual([f.request.storage, f.request.storage])
  expect(f.reads()).toBe(1)
  expect(f.writes()).toBe(1)
})

test('confirmação tardia não aceita outra gravação, revisão, resposta ou posição', async () => {
  for (const delta of [
    { updatedAt: new Date(50).toISOString() },
    { revision: 'v2' },
    { answers: { x: 'outro' } },
    { positionSeconds: 8 },
    { blockId: 'outro' },
  ]) {
    const f = scenario(0, 'confirmed')
    Object.assign(f.stored, delta)
    await expect(f.run()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
    expect(f.reads()).toBe(1)
    expect(f.writes()).toBe(1)
  }
})

test('confirmação tardia não lê o bloco após revogação ou troca do perfil', async () => {
  const trocou = scenario(0, 'confirmed')
  trocou.switchProfile()
  for (const f of [trocou, scenario(0, 'confirmed', true)]) {
    await expect(f.run()).rejects.toThrow()
    expect(f.reads()).toBe(0)
    expect(f.writes()).toBe(1)
  }
})

test('navegação: uma autorização nova antes da escrita ou uma releitura após commit confirmado', async () => {
  for (const phase of ['before', 'confirmed'] as const) {
    const f = scenario(2808, phase)
    expect(await f.navigate()).toEqual({ ok: true })
    expect(f.checks).toHaveLength(2)
    expect(f.writes()).toBe(1)
    expect(f.reads()).toBe(phase === 'confirmed' ? 1 : 0)
  }
})

test('navegação: commit incerto, autorização trocada e prévia nunca são reconciliados', async () => {
  const changed = scenario(2808, 'confirmed')
  changed.switchProfile()
  const preview = scenario(2808, 'confirmed')
  preview.request.actor.contentPreview = true
  for (const f of [scenario(2808, 'save'), scenario(2808, 'after'), changed, preview]) {
    await expect(f.navigate()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
    expect(f.writes()).toBe(1)
    expect(f.reads()).toBe(0)
  }
  const revoked = scenario(2808, 'confirmed', true)
  await expect(revoked.navigate()).rejects.toBeInstanceOf(ForbiddenError)
  expect(revoked.reads()).toBe(0)
})
test('navegação: só confirma a mesma seção da mesma publicação', async () => {
  const otherSection = scenario(2808, 'confirmed')
  otherSection.navigation.sectionId = 'two'
  const otherPublication = scenario(2808, 'confirmed')
  otherPublication.navigation.publication.structureRevision = 'v2'
  for (const f of [otherSection, otherPublication]) {
    await expect(f.navigate()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
    expect(f.writes()).toBe(1)
    expect(f.reads()).toBe(1)
  }
})

test('Família confirma a conta antes da primeira escrita também no curso compartilhado', async () => {
  const f = scenario(0, 'ok', false, true)
  await f.run()
  expect(f.admissions()).toBeGreaterThan(0)
  expect(f.writes()).toBe(1)
})
