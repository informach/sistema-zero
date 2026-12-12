import { expect, test } from 'bun:test'
import { StudentTestRunsService } from '../src/application/creations/student-test-runs.service'
import type { StudentTestRunsRepository } from '../src/domain/ports/student-test-runs.port'
import { currentLearningActorFixture } from './support/learning-creation-context-fixture'

const now = new Date('2026-12-11T12:00:00Z')
const actor = {
  kind: 'adult_account' as const,
  accountId: crypto.randomUUID(),
  sessionId: crypto.randomUUID(),
  sessionExpiresAt: '2026-12-12T12:00:00.000Z',
}
const run = { projectId: 'p1', projectName: 'Minha ideia', total: 1, passed: 1, firstFailed: null }
test('cada leitura e escrita exige a fonte Auth atual, sem tocar o store quando ela recusa', async () => {
  let stored = 0,
    resolved = 0
  const store: StudentTestRunsRepository = {
    async save() {
      stored++
    },
    async failing() {
      stored++
      return []
    },
    async latest() {
      stored++
      return null
    },
  }
  const service = new StudentTestRunsService({
    actors: {
      async resolve() {
        resolved++
        throw Error('sessão encerrada')
      },
    },
    store,
    clock: () => now,
  })
  for (const call of [
    () => service.save(actor, run),
    () => service.failing(actor, now, 3),
    () => service.latest(actor, 'p1'),
  ]) {
    let error: unknown
    try {
      await call()
    } catch (caught) {
      error = caught
    }
    expect(error instanceof Error).toBe(true)
  }
  expect(resolved).toBe(3)
  expect(stored).toBe(0)
})
test('captura a identidade e o conteúdo antes de aguardar a autorização', async () => {
  const source = await currentLearningActorFixture({
    kind: 'adult_account',
    accountId: actor.accountId,
    role: 'customer',
    deliveryActor: actor,
    authCreatedAtUTC6: '2026-01-01T00:00:00.000000Z',
    clock: () => now,
  })
  let release!: () => void
  const wait = new Promise<void>((resolve) => {
    release = resolve
  })
  let captured: unknown
  const store: StudentTestRunsRepository = {
    async save(context, input) {
      context.assertCurrent()
      captured = { identity: context.identity, input }
    },
    async failing() {
      return []
    },
    async latest() {
      return null
    },
  }
  const service = new StudentTestRunsService({
    actors: {
      async resolve() {
        await wait
        return source
      },
    },
    store,
    clock: () => now,
  })
  const input = { ...run }
  const saving = service.save(actor, input)
  input.projectName = 'Nome alterado durante a espera'
  release()
  await saving
  expect(captured).toMatchObject({
    identity: { kind: 'adult_account', accountId: actor.accountId },
    input: run,
  })
})
