import { expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import type { LearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

function scenario(
  delay: number,
  phase: 'before' | 'save' | 'after' | 'denied' = 'before',
  revoked = false,
) {
  let time = 0
  const checks: unknown[] = []
  let writes = 0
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
  const service = new LearningExecutionService({
    clock: () => new Date(time),
    authorization: {
      async lesson(_actor: unknown, provider: unknown) {
        checks.push(provider)
        if (checks.length > 1 && revoked) throw new ForbiddenError('Acesso retirado.')
        return {
          privileged: false,
          course: { sequentialLock: false },
          context: { kind: 'learner_profile' },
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
    activities: {
      async save() {
        writes++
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
    writes: () => writes,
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
