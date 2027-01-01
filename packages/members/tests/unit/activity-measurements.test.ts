import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { AccountSessionLearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { ActivityMeasurementService } from '../../src/application/activity-attempts/activity-measurement.service'
import { CurrentActivityLearner } from '../../src/domain/activity-attempts/activity-operation-context'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
} from '../../src/domain/activity-library/errors'
import {
  MeasurementConfirmationExpiredError,
  MeasurementPreparationExpiredError,
} from '../../src/domain/activity-measurements/confirmation'
import {
  type ActivityMeasurementCounter,
  measurementCounters,
} from '../../src/domain/activity-measurements/measurements'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { ActivityMeasurementRepository } from '../../src/domain/ports/activity-measurement-repository.port'

const build = randomUUID()
const play = randomUUID()

function view(state: 'in_progress' | 'completed' = 'in_progress'): ActivityPlayerView {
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
          { kind: 'round', afterCompletion: false, stepId: play, correct: true, firstTry: true },
          { kind: 'round', afterCompletion: false, stepId: play, correct: true, firstTry: false },
          { kind: 'round', afterCompletion: false, stepId: play, correct: false, firstTry: false },
          { kind: 'time', afterCompletion: false, stepId: play, seconds: 40 },
          { kind: 'time', afterCompletion: false, stepId: build, seconds: 120 },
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
      {
        items: [
          { kind: 'round', afterCompletion: true, stepId: play, correct: true, firstTry: true },
        ],
      },
      NOW,
    )
    expect(row?.afterCompletion).toBe(true)
  })

  test('lote coletado antes de concluir não vira retorno ao jogo por chegar atrasado', () => {
    const command = {
      items: [
        {
          kind: 'round' as const,
          stepId: play,
          correct: true,
          firstTry: false,
          afterCompletion: false,
        },
      ],
    }
    const [row] = measurementCounters(view('completed'), command, NOW)
    expect(row?.afterCompletion).toBe(false)
  })

  test('fases distintas não se misturam e conclusão inexistente não é aceita', () => {
    const round = { kind: 'round' as const, stepId: play, correct: true, firstTry: false }
    const counters = measurementCounters(
      view('completed'),
      {
        items: [
          { ...round, afterCompletion: false },
          { ...round, afterCompletion: true },
        ],
      },
      NOW,
    )
    expect(counters.map((row) => [row.afterCompletion, row.rounds])).toEqual([
      [false, 1],
      [true, 1],
    ])
    expect(() =>
      measurementCounters(view(), { items: [{ ...round, afterCompletion: true }] }, NOW),
    ).toThrow('Esta atividade ainda não foi concluída.')
  })

  test('recusa rodada fora da etapa de jogar e etapa de outra atividade', () => {
    expect(() =>
      measurementCounters(
        view(),
        {
          items: [
            {
              kind: 'round',
              afterCompletion: false,
              stepId: build,
              correct: true,
              firstTry: false,
            },
          ],
        },
        NOW,
      ),
    ).toThrow('Rodada só se conta na etapa de jogar.')
    expect(() =>
      measurementCounters(
        view(),
        { items: [{ kind: 'time', afterCompletion: false, stepId: randomUUID(), seconds: 3 }] },
        NOW,
      ),
    ).toThrow('Esta etapa não é desta atividade.')
  })
})

describe('ActivityMeasurementService', () => {
  async function service(current = view()) {
    // Synthetic Auth frame + real nominal capture. This unit does not qualify real Auth/SQL.
    const profileId = randomUUID(),
      accountId = randomUUID(),
      sessionId = randomUUID(),
      familyId = randomUUID()
    const capture = () =>
      CurrentActivityLearner.capture(
        {
          resolve: async () =>
            AccountSessionLearningStorageContextSchema.parse({
              kind: 'learner_profile',
              scope: {
                state: 'resolved',
                actor: { userId: accountId, profileId, sessionId },
                verifiedActor: {
                  kind: 'learner',
                  actorId: accountId,
                  sessionId,
                  familyId,
                  effectiveProfileId: profileId,
                  supportCaseId: null,
                  authorizationVersion: 1,
                },
                identity: {
                  kind: 'learner_profile',
                  profileId,
                  creatorAccountSnapshotId: accountId,
                },
                authorizationVersion: 1,
                checkedAt: NOW.toISOString(),
                validUntil: new Date(NOW.getTime() + 2000).toISOString(),
              },
            }),
        },
        profileId,
        new Date(NOW.getTime() + 60000).toISOString(),
        () => NOW,
      )
    const added: ActivityMeasurementCounter[][] = []
    const repository: ActivityMeasurementRepository = {
      add: async (_current, counters) => {
        added.push([...counters])
      },
      report: async () => [],
    }
    const input = { subject: {}, actor: { userId: randomUUID() } } as never
    const attempts = {
      readForMeasurement: async () => ({ learner: await capture(), view: current }),
    }
    const svc = new ActivityMeasurementService({
      attempts,
      repository,
      clock: () => NOW,
    })
    return { svc, added, input, attempts, repository }
  }

  test('grava pela tentativa autorizada e devolve quantos itens entraram', async () => {
    const { svc, added, input } = await service()
    const receipt = await svc.record(input, randomUUID(), {
      items: [{ kind: 'time', afterCompletion: false, stepId: build, seconds: 10 }],
    })
    expect(receipt).toEqual({ recorded: 1 })
    expect(added.length).toBe(1)
  })

  const batch = { items: [{ kind: 'time', afterCompletion: false, stepId: build, seconds: 10 }] }

  test('janela vencida na leitura: confere de novo e soma uma vez', async () => {
    const { svc, added, input, attempts } = await service()
    const read = attempts.readForMeasurement
    let reads = 0
    attempts.readForMeasurement = async () => {
      if (++reads === 1) throw new LearningIdentityUnavailableError()
      return read()
    }
    expect(await svc.record(input, randomUUID(), batch)).toEqual({ recorded: 1 })
    expect(reads).toBe(2)
    expect(added).toHaveLength(1)
  })

  test('com pouco tempo para o banco, reautoriza uma vez antes da única soma', async () => {
    const { svc, added, input, attempts, repository } = await service()
    const read = attempts.readForMeasurement
    const first = await read()
    first.learner.limitTo(NOW.getTime() + 60)
    const next = await read()
    let reads = 0
    attempts.readForMeasurement = async () => (++reads === 1 ? first : next)
    const add = repository.add
    repository.add = async (ctx, counters) => {
      expect(ctx.learner).toBe(next.learner)
      await add(ctx, counters)
    }
    expect(await svc.record(input, randomUUID(), batch)).toEqual({ recorded: 1 })
    expect(reads).toBe(2)
    expect(added).toHaveLength(1)
  })

  test('a autorização curta não permite gravar após recusa ou cancelamento na nova consulta', async () => {
    for (const recusa of [true, false]) {
      const { svc, added, input, attempts } = await service()
      const controller = new AbortController()
      const read = attempts.readForMeasurement
      let reads = 0
      attempts.readForMeasurement = async () => {
        const current = await read()
        if (++reads === 1) current.learner.limitTo(NOW.getTime() + 50)
        else if (recusa) throw new ActivityAccessDeniedError()
        else controller.abort()
        return current
      }
      await expect(svc.record(input, randomUUID(), batch, controller.signal)).rejects.toThrow()
      expect(reads).toBe(2)
      expect(added).toHaveLength(0)
    }
  })

  test('fila de auditoria lenta em duas leituras: terceira autorização, uma única soma', async () => {
    const { svc, added, input, attempts } = await service()
    const read = attempts.readForMeasurement
    let reads = 0
    attempts.readForMeasurement = async () => {
      if (++reads === 1) {
        await Bun.sleep(2000)
        throw new ActivityAccessUnavailableError()
      }
      if (reads === 2) throw new LearningIdentityUnavailableError()
      return read()
    }
    expect(await svc.record(input, randomUUID(), batch)).toEqual({ recorded: 1 })
    expect(reads).toBe(3)
    expect(added).toHaveLength(1)
  }, 8000)

  test('indisponibilidade persistente, recusa e cancelamento não gravam', async () => {
    const { svc, added, input, attempts } = await service()
    let reads = 0
    attempts.readForMeasurement = async () => {
      reads++
      throw new ActivityAccessUnavailableError()
    }
    await expect(svc.record(input, randomUUID(), batch)).rejects.toThrow(
      ActivityAccessUnavailableError,
    )
    expect(reads).toBe(2)
    const controller = new AbortController()
    controller.abort()
    await expect(svc.record(input, randomUUID(), batch, controller.signal)).rejects.toThrow()
    expect(reads).toBe(2)
    attempts.readForMeasurement = async () => {
      reads++
      throw new ActivityAccessDeniedError()
    }
    await expect(svc.record(input, randomUUID(), batch)).rejects.toThrow(ActivityAccessDeniedError)
    expect(reads).toBe(3)
    expect(added).toHaveLength(0)
  })

  test('só retoma o preparo antes do INSERT e com a mesma identidade', async () => {
    for (const mudou of [true, false]) {
      const { svc, added, input, attempts, repository } = await service()
      const other = await service()
      const add = repository.add
      let calls = 0
      repository.add = async (ctx, counters) => {
        if (++calls === 1) {
          if (mudou) attempts.readForMeasurement = other.attempts.readForMeasurement
          throw new MeasurementPreparationExpiredError()
        }
        await add(ctx, counters)
      }
      const result = svc.record(input, randomUUID(), batch)
      if (mudou) await expect(result).rejects.toThrow(MeasurementPreparationExpiredError)
      else expect(await result).toEqual({ recorded: 1 })
      expect(added).toHaveLength(mudou ? 0 : 1)
    }
  })

  test('COMMIT tardio: reautoriza a mesma tentativa sem repetir a soma', async () => {
    const { svc, added, input, repository, attempts } = await service()
    const add = repository.add
    repository.add = async (ctx, counters) => {
      await add(ctx, counters)
      throw new MeasurementConfirmationExpiredError()
    }
    const read = attempts.readForMeasurement
    let reads = 0
    attempts.readForMeasurement = async () => {
      reads++
      return read()
    }
    expect(await svc.record(input, randomUUID(), batch)).toEqual({ recorded: 1 })
    expect(reads).toBe(2)
    expect(added).toHaveLength(1)
  })

  test('COMMIT tardio: troca de identidade ou recusa não produz recibo', async () => {
    for (const changed of [true, false]) {
      const { svc, added, input, repository, attempts } = await service()
      const other = await service()
      const add = repository.add
      repository.add = async (ctx, counters) => {
        await add(ctx, counters)
        attempts.readForMeasurement = async () => {
          if (!changed) throw new ActivityAccessDeniedError()
          const next = await other.attempts.readForMeasurement()
          return { learner: next.learner, view: ctx.view as ActivityPlayerView }
        }
        throw new MeasurementConfirmationExpiredError()
      }
      await expect(svc.record(input, randomUUID(), batch)).rejects.toThrow(
        changed ? MeasurementConfirmationExpiredError : ActivityAccessDeniedError,
      )
      expect(added).toHaveLength(1)
    }
  })

  test('confirmação incerta após a soma nunca repete a escrita', async () => {
    const { svc, added, input, repository } = await service()
    const add = repository.add
    repository.add = async (ctx, counters) => {
      await add(ctx, counters)
      throw new LearningIdentityUnavailableError()
    }
    await expect(svc.record(input, randomUUID(), batch)).rejects.toThrow(
      LearningIdentityUnavailableError,
    )
    expect(added).toHaveLength(1)
  })

  test('pedido fora do contrato não chega à tentativa', async () => {
    const { svc, added, input } = await service()
    for (const body of [
      { items: [] },
      {
        items: [
          { kind: 'round', afterCompletion: false, stepId: play, correct: false, firstTry: true },
        ],
      },
      { items: [{ kind: 'time', afterCompletion: false, stepId: build, seconds: 0 }] },
      {
        items: [
          {
            kind: 'time',
            afterCompletion: false,
            stepId: build,
            seconds: 10,
            profileId: randomUUID(),
          },
        ],
      },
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
    const { svc } = await service()
    const report = await svc.report('a0000000-0000-4000-8000-000000000001')
    expect(report.since).toBe('2026-09-06')
    expect(report.rows).toEqual([])
  })
})
