import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { type CohortScope, CurrentCohortWindow } from '../../src/domain/gamification/current-cohort'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGamificationCohortRepository } from '../../src/infrastructure/persistence/drizzle/gamification-cohort.repository'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

const liga: CohortScope = {
  kind: 'league',
  audience: 'kids',
  weekKey: 'w:2026-12-28',
  tier: 'bronze',
}
class Teste extends DrizzleGamificationCohortRepository {
  ler(
    window: CurrentCohortWindow,
    simular: (antes: () => Promise<void>) => Promise<void>,
    escrita = false,
    scope = liga,
  ) {
    return this.run(window, (_tx, antes) => simular(antes), escrita, scope)
  }
}
function preparar() {
  let agora = Date.now()
  const clock = () => new Date(agora)
  const id = randomUUID()
  const viewer = currentLearningActorFixture({
    kind: 'learner_profile',
    profileId: randomUUID(),
    creatorAccountSnapshotId: id,
    authorizerAccountId: id,
    familyId: randomUUID(),
    financialOriginAccountId: id,
    clock,
    authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
  })
  const janela = CurrentCohortWindow.begin(viewer, clock, randomUUID())
  const configurar = mock(async () => [])
  const db = {
    transaction: async (fn: (tx: unknown) => unknown) => fn({ execute: configurar }),
  } as unknown as Database
  const repo = new Teste(db, { readOn: async () => [] })
  return {
    janela,
    repo,
    configurar,
    passar: (ms: number) => {
      agora += ms
    },
  }
}
test('a liga reutiliza o prazo só dentro da transação e o reduz quando a janela encolhe', async () => {
  const { janela, repo, configurar, passar } = preparar()
  await repo.ler(janela, async (antes) => {
    await antes()
    passar(40)
    await antes()
    expect(configurar).toHaveBeenCalledTimes(1)
    janela.narrow(new Date(Date.parse(janela.checkedAt) + 600).toISOString())
    await antes()
    expect(configurar).toHaveBeenCalledTimes(2)
  })
  await repo.ler(janela, (antes) => antes())
  expect(configurar).toHaveBeenCalledTimes(3)
})
test('a expiração é conferida mesmo ao reutilizar o prazo', async () => {
  const { janela, repo, configurar, passar } = preparar()
  await expect(
    repo.ler(janela, async (antes) => {
      await antes()
      passar(2001)
      await antes()
    }),
  ).rejects.toThrow()
  expect(configurar).toHaveBeenCalledTimes(1)
})
test('gravações e liga de adultos continuam configurando cada comando', async () => {
  const { janela, repo, configurar } = preparar()
  const duas = async (antes: () => Promise<void>) => {
    await antes()
    await antes()
  }
  await repo.ler(janela, duas, true)
  await repo.ler(janela, duas, false, { ...liga, audience: 'adult' })
  expect(configurar).toHaveBeenCalledTimes(4)
})
