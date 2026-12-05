import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityMeasurementService } from '../../src/application/activity-attempts/activity-measurement.service'
import {
  type ActivityMeasurementCounter,
  measurementCounters,
} from '../../src/domain/activity-measurements/measurements'
import type { ActivityMeasurementRepository } from '../../src/domain/ports/activity-measurement-repository.port'

const build = randomUUID()
const play = randomUUID()

function view(state: 'active' | 'completed' = 'active'): ActivityPlayerView {
  return {
    attempt: {
      id: randomUUID(),
      activityId: 'a0000000-0000-4000-8000-000000000001',
      revisionId: randomUUID(),
      variantId: randomUUID(),
      state,
    },
    content: {
      steps: [
        { id: build, workspace: { kind: 'project' } },
        { id: play, workspace: { kind: 'playtest', projectStepId: build } },
      ],
    },
    steps: [
      { stepId: build, stage: 'create' },
      { stepId: play, stage: 'play' },
    ],
  } as unknown as ActivityPlayerView
}

const NOW = new Date('2026-12-05T02:30:00Z') // 4 de dezembro em São Paulo

describe('measurementCounters', () => {
  test('soma por etapa, no dia de São Paulo, sem perfil', () => {
    const counters = measurementCounters(
      view(),
      {
        items: [
          { kind: 'round', stepId: play, correct: true, firstTry: true },
          { kind: 'round', stepId: play, correct: true, firstTry: false },
          { kind: 'round', stepId: play, correct: false, firstTry: false },
          { kind: 'time', stepId: play, seconds: 40 },
          { kind: 'time', stepId: build, seconds: 120 },
        ],
      },
      NOW,
    )
    const playRow = counters.find((row) => row.stepId === play)
    expect(playRow).toMatchObject({
      stage: 'play',
      day: '2026-12-04',
      afterCompletion: false,
      rounds: 3,
      correctRounds: 2,
      firstTryRounds: 1,
      seconds: 40,
      timeReports: 1,
    })
    expect(counters.find((row) => row.stepId === build)?.seconds).toBe(120)
    expect(Object.keys(playRow ?? {}).some((key) => /profile|attempt|family/i.test(key))).toBe(
      false,
    )
  })

  test('depois de concluir marca a linha', () => {
    const [row] = measurementCounters(
      view('completed'),
      { items: [{ kind: 'round', stepId: play, correct: true, firstTry: true }] },
      NOW,
    )
    expect(row?.afterCompletion).toBe(true)
  })

  test('recusa rodada fora da etapa de jogar e etapa de outra atividade', () => {
    expect(() =>
      measurementCounters(
        view(),
        { items: [{ kind: 'round', stepId: build, correct: true, firstTry: false }] },
        NOW,
      ),
    ).toThrow('Rodada só se conta na etapa de jogar.')
    expect(() =>
      measurementCounters(
        view(),
        { items: [{ kind: 'time', stepId: randomUUID(), seconds: 3 }] },
        NOW,
      ),
    ).toThrow('Esta etapa não é desta atividade.')
  })
})

describe('ActivityMeasurementService', () => {
  function service(current = view()) {
    const added: ActivityMeasurementCounter[][] = []
    const repository: ActivityMeasurementRepository = {
      add: async (counters) => {
        added.push([...counters])
      },
      report: async () => [],
    }
    const input = { subject: {}, actor: { userId: randomUUID() } } as never
    const svc = new ActivityMeasurementService({
      attempts: { get: async () => current },
      repository,
      clock: () => NOW,
    })
    return { svc, added, input }
  }

  test('grava pela tentativa autorizada e devolve quantos itens entraram', async () => {
    const { svc, added, input } = service()
    const receipt = await svc.record(input, randomUUID(), {
      items: [{ kind: 'time', stepId: build, seconds: 10 }],
    })
    expect(receipt).toEqual({ recorded: 1 })
    expect(added.length).toBe(1)
  })

  test('pedido fora do contrato não chega à tentativa', async () => {
    const { svc, added, input } = service()
    for (const body of [
      { items: [] },
      { items: [{ kind: 'round', stepId: play, correct: false, firstTry: true }] },
      { items: [{ kind: 'time', stepId: build, seconds: 0 }] },
      { items: [{ kind: 'time', stepId: build, seconds: 10, profileId: randomUUID() }] },
    ]) {
      const error = await svc.record(input, randomUUID(), body).then(
        () => null,
        (e: Error) => e,
      )
      expect(error?.message).toBe('Medição inválida para esta atividade.')
    }
    expect(added.length).toBe(0)
  })

  test('o relatório olha os últimos 90 dias de São Paulo', async () => {
    const { svc } = service()
    const report = await svc.report('a0000000-0000-4000-8000-000000000001')
    expect(report.since).toBe('2026-09-06')
    expect(report.rows).toEqual([])
  })
})
