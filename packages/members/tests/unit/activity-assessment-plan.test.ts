import { describe, expect, test } from 'bun:test'
import { ActivityAssessmentPlanService } from '../../src/application/activity-attempts/activity-assessment-plan.service'
import type { ActivityLearnerInput } from '../../src/application/activity-attempts/activity-attempt.service'
import { ActivityAssessmentPlanClosedError } from '../../src/domain/activity-attempts/activity-assessment-plan.errors'
import type {
  ActivityAssessmentPlanRow,
  ActivityAssessmentPlansRepository,
} from '../../src/domain/ports/activity-assessment-plans.port'

const ATTEMPT = '11111111-1111-4111-8111-111111111111'
const PROFILE = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-18T15:00:00.000Z')
const input = {} as ActivityLearnerInput

/** O repositório de mentira aplica a mesma régua do Drizzle: estratégia e meta só com a prova aberta. */
function fakes(options: { assessment?: boolean; open?: boolean } = {}) {
  const rows = new Map<string, ActivityAssessmentPlanRow>()
  let checks = 0
  const repository: ActivityAssessmentPlansRepository = {
    async read(attemptId, profileId) {
      expect(profileId).toBe(PROFILE)
      return rows.get(attemptId) ?? null
    },
    async write({ attemptId, input, at }) {
      if (options.assessment === false)
        throw new ActivityAssessmentPlanClosedError('Esta atividade não é uma prova.')
      if (
        (input.strategy !== undefined ||
          input.goalMinutes !== undefined ||
          input.todaySections !== undefined) &&
        options.open === false
      )
        throw new ActivityAssessmentPlanClosedError()
      const before = rows.get(attemptId)
      const row = {
        attemptId,
        strategy: input.strategy ?? before?.strategy ?? 'two_passes',
        goalMinutes: input.goalMinutes ?? before?.goalMinutes ?? 38,
        shareProcess:
          input.shareLevel !== undefined
            ? input.shareLevel === 'process'
            : (input.shareProcess ?? before?.shareProcess ?? false),
        shareLevel:
          input.shareLevel ??
          (input.shareProcess !== undefined ? null : (before?.shareLevel ?? null)),
        todaySections:
          input.todaySections !== undefined ? input.todaySections : (before?.todaySections ?? null),
        calculator: input.calculator ?? before?.calculator ?? null,
        updatedAt: at,
      }
      rows.set(attemptId, row)
      return row
    },
  }
  const service = new ActivityAssessmentPlanService({
    attempts: {
      readForAssessmentPlan: async () => ({
        learner: {
          assertCurrent: () => {
            checks++
            return 0
          },
        } as never,
        attemptId: ATTEMPT,
        profileId: PROFILE,
        assessment: options.assessment ?? true,
      }),
    },
    repository,
    clock: () => NOW,
  })
  return { service, checks: () => checks }
}

describe('o plano da prova do Arquiteto', () => {
  test('sem plano gravado, a leitura devolve o padrão: duas voltas, 38 min e o processo guardado', async () => {
    const { service, checks } = fakes()
    expect(await service.read(input, ATTEMPT)).toEqual({
      attemptId: ATTEMPT,
      strategy: 'two_passes',
      goalMinutes: 38,
      shareProcess: false,
      shareLevel: null,
      todaySections: null,
      calculator: null,
      updatedAt: NOW.toISOString(),
    })
    expect(checks()).toBe(1)
  })

  test('grava a estratégia e a meta, e depois a escolha de mostrar o processo, sem perder o resto', async () => {
    const { service } = fakes()
    await service.write(input, ATTEMPT, { strategy: 'order', goalMinutes: 45 })
    const shared = await service.write(input, ATTEMPT, { shareProcess: true })
    expect(shared).toMatchObject({ strategy: 'order', goalMinutes: 45, shareProcess: true })
    const hidden = await service.write(input, ATTEMPT, { shareProcess: false })
    expect(hidden.shareProcess).toBe(false)
  })

  test('recusa corpo fora do contrato: vazio, meta que a prova não tem, campo estranho', async () => {
    const { service } = fakes()
    for (const body of [{}, { goalMinutes: 50 }, { shareProcess: true, perfil: PROFILE }])
      await expect(service.write(input, ATTEMPT, body)).rejects.toThrow('Plano inválido')
  })

  test('depois de entregar, só o "mostrar o processo" muda', async () => {
    const { service } = fakes({ open: false })
    await expect(service.write(input, ATTEMPT, { goalMinutes: 30 })).rejects.toBeInstanceOf(
      ActivityAssessmentPlanClosedError,
    )
    expect((await service.write(input, ATTEMPT, { shareProcess: true })).shareProcess).toBe(true)
  })

  test('atividade que não é prova não tem plano', async () => {
    const { service } = fakes({ assessment: false })
    await expect(service.read(input, ATTEMPT)).rejects.toBeInstanceOf(
      ActivityAssessmentPlanClosedError,
    )
    await expect(service.write(input, ATTEMPT, { shareProcess: true })).rejects.toBeInstanceOf(
      ActivityAssessmentPlanClosedError,
    )
  })
})

describe('o plano da prova do Visionário: o nível do adulto e o plano do dia', () => {
  test('grava o plano do dia e o nível; o nível mantém o processo em sincronia', async () => {
    const { service } = fakes()
    expect((await service.write(input, ATTEMPT, { todaySections: 2 })).todaySections).toBe(2)
    const processo = await service.write(input, ATTEMPT, { shareLevel: 'process' })
    expect(processo).toMatchObject({ shareLevel: 'process', shareProcess: true, todaySections: 2 })
    const so = await service.write(input, ATTEMPT, { shareLevel: 'done' })
    expect(so).toMatchObject({ shareLevel: 'done', shareProcess: false })
    expect((await service.write(input, ATTEMPT, { todaySections: null })).todaySections).toBeNull()
  })

  test('recusa nível e processo juntos, e plano do dia fora da régua', async () => {
    const { service } = fakes()
    for (const body of [
      { shareLevel: 'process', shareProcess: true },
      { todaySections: 3 },
      { shareLevel: 'tudo' },
    ])
      await expect(service.write(input, ATTEMPT, body)).rejects.toThrow('Plano inválido')
  })

  test('depois de entregar, o nível muda e o plano do dia não', async () => {
    const { service } = fakes({ open: false })
    await expect(service.write(input, ATTEMPT, { todaySections: 1 })).rejects.toBeInstanceOf(
      ActivityAssessmentPlanClosedError,
    )
    expect((await service.write(input, ATTEMPT, { shareLevel: 'scores' })).shareLevel).toBe(
      'scores',
    )
  })
})

describe('o plano da prova do Realizador', () => {
  test('grava sem meta e a calculadora da olímpica, e devolve os dois', async () => {
    const { service } = fakes()
    const plano = await service.write(input, ATTEMPT, { goalMinutes: 0 })
    expect(plano.goalMinutes).toBe(0)
    const sem = await service.write(input, ATTEMPT, { calculator: 'off' })
    expect(sem).toMatchObject({ goalMinutes: 0, calculator: 'off' })
    await expect(service.write(input, ATTEMPT, { calculator: 'talvez' })).rejects.toThrow(
      'Plano inválido',
    )
  })
})
