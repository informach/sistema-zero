import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { initialKidsJourneyPolicy } from '@sistemazero/core/journey'
import { KidsJourneyQueryService } from '../../src/application/kids-journey/kids-journey-query.service'
import {
  KidsJourneyInitializingError,
  KidsJourneyUnavailableError,
} from '../../src/domain/kids-journey/kids-journey.errors'
import type {
  KidsJourneyOwner,
  KidsJourneySnapshot,
} from '../../src/domain/ports/kids-journey-repository.port'

const first = { userId: randomUUID(), accountId: randomUUID() }
function snapshot(owners: readonly KidsJourneyOwner[] = [first]): KidsJourneySnapshot {
  return {
    policy: {
      phase: 'published',
      version: 1,
      policy: initialKidsJourneyPolicy(),
      updatedAt: new Date(0),
    },
    catalog: [],
    profiles: new Map(
      owners.map((owner) => [
        owner.userId,
        {
          ...owner,
          registered: true,
          milestones: [],
          earned: {
            level: 'coder',
            capabilities: ['studio', 'pinta'],
            courseAccess: { entry: [], expanded: [], reward: [] },
          },
        },
      ]),
    ),
  }
}

/*
 * Lote FK (07/12/2026): do serviço da Jornada Kids sobra o currículo dos cursos da criança
 * (`courseCurriculum`, sai no lote FC). O posto, a prévia da equipe e as Maestrias saíram.
 */
test('a política em preparação ou inválida nunca vira um currículo vazio', async () => {
  for (const state of [
    { phase: 'initializing' as const, version: 0, error: KidsJourneyInitializingError },
    { phase: 'initializing' as const, version: 1, error: KidsJourneyUnavailableError },
    { phase: 'published' as const, version: 0, error: KidsJourneyUnavailableError },
  ]) {
    const current = snapshot()
    current.policy = { ...current.policy, phase: state.phase, version: state.version }
    const service = new KidsJourneyQueryService({
      async readSnapshot() {
        return current
      },
    })
    await expect(service.courseCurriculum(first)).rejects.toBeInstanceOf(state.error)
  }
})

test('o perfil sem registro ou de outra conta é indisponível; o registrado lê os marcos', async () => {
  const service = new KidsJourneyQueryService({
    async readSnapshot() {
      return snapshot()
    },
  })
  await expect(
    service.courseCurriculum({ userId: randomUUID(), accountId: randomUUID() }),
  ).rejects.toBeInstanceOf(KidsJourneyUnavailableError)
  await expect(
    service.courseCurriculum({ userId: first.userId, accountId: randomUUID() }),
  ).rejects.toBeInstanceOf(KidsJourneyUnavailableError)
  const read = await service.courseCurriculum(first)
  expect(read.curriculum).toBeUndefined()
  expect(read.milestones.size).toBe(0)
})

test('a falha ao ler o retrato da Jornada propaga a falha', async () => {
  const failure = new Error('Storage unavailable')
  const failing = new KidsJourneyQueryService({
    async readSnapshot() {
      throw failure
    },
  })
  await expect(failing.courseCurriculum(first)).rejects.toBe(failure)
})
