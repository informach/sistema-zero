import { describe, expect, test } from 'bun:test'
import {
  type ActivityAssessmentStepFact,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'
import type { ActivityLearnerInput } from '../../src/application/activity-attempts/activity-attempt.service'
import {
  RealizadorSummaryService,
  shareFirstName,
  shareTokenHash,
} from '../../src/application/activity-attempts/realizador-summary.service'
import {
  AssessmentShareLinksLimitError,
  AssessmentShareNotFoundError,
  RealizadorPlacementNotFoundError,
  RealizadorSummaryNotFoundError,
} from '../../src/domain/activity-attempts/realizador-summary.errors'
import type {
  AssessmentShareLinkRow,
  RealizadorPlacementRow,
} from '../../src/domain/ports/realizador-summary.port'

const PROFILE = '22222222-2222-4222-8222-222222222222'
const ATTEMPT = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-19T15:00:00.000Z')
const TOKEN = 'A'.repeat(43)
const input = {} as ActivityLearnerInput

const steps: ActivityAssessmentStepFact[] = Array.from({ length: 15 }, (_, i) => ({
  title: `Questão ${i + 1}`,
  criterion: null,
  skillKey: 'realizador-aula-49',
  problemFamilyKey: 'simulado-realizador:base',
  kind: 'choice',
  choices: [
    { id: 'a', label: 'R$ 26,60' },
    { id: 'b', label: 'R$ 27,60' },
  ],
  answerId: 'a',
  feedbackByChoiceId: { b: 'Errou a vírgula.' },
  response: {
    result: i % 3 ? 'passed' : 'not_yet',
    submitted: true,
    choiceId: i % 3 ? 'a' : 'b',
    summary: 'x',
    feedback: 'y',
    calculator: i < 4,
    activeSeconds: 60,
  },
}))
const summaryOf = (audience: 'owner' | 'link-scores' | 'link-process') => ({
  title: 'Prova de base',
  completedAt: '2026-12-19T14:00:00.000Z',
  report: activityAssessmentReport({
    startedAt: '2026-12-19T13:00:00.000Z',
    completedAt: '2026-12-19T14:00:00.000Z',
    steps,
    audience,
  }),
})

function fakes(options: { summary?: boolean; limit?: boolean } = {}) {
  const links: (AssessmentShareLinkRow & {
    tokenHash: string
    firstName: string | null
    revoked: boolean
  })[] = []
  let placement: RealizadorPlacementRow | null = null
  const audiences: string[] = []
  const service = new RealizadorSummaryService({
    attempts: {
      learner: async () => ({ profileId: PROFILE, assertCurrent: () => 0 }) as never,
    },
    // O dublê do `inLearnerRead` chama o trabalho com tx e budget vazios.
    repository: {
      inLearnerRead: ((_who: unknown, work: (tx: never, budget: never) => unknown) =>
        work(undefined as never, undefined as never)) as never,
    },
    learning: {
      realizadorSummary: async (_tx, _budget, profileId, attemptId, audience) => {
        expect(profileId).toBe(PROFILE)
        expect(attemptId).toBe(ATTEMPT)
        audiences.push(audience)
        return options.summary === false ? null : summaryOf(audience)
      },
    },
    shareLinks: {
      live: async () => links.filter((link) => !link.revoked),
      create: async (command) => {
        if (options.limit) throw new AssessmentShareLinksLimitError()
        const row = {
          id: command.id,
          level: command.level,
          createdAt: command.at,
          expiresAt: command.expiresAt,
        }
        links.push({
          ...row,
          tokenHash: command.tokenHash,
          firstName: command.firstName,
          revoked: false,
        })
        return row
      },
      revoke: async (_profileId, _attemptId, linkId) => {
        const link = links.find((item) => item.id === linkId && !item.revoked)
        if (link) link.revoked = true
        return !!link
      },
      resolve: async (hash) => {
        const link = links.find((item) => item.tokenHash === hash && !item.revoked)
        return link
          ? {
              profileId: PROFILE,
              attemptId: ATTEMPT,
              level: link.level,
              firstName: link.firstName,
              expiresAt: link.expiresAt,
            }
          : null
      },
      inPublicRead: (async (work: (tx: never, budget: never) => unknown) =>
        work(undefined as never, undefined as never)) as never,
    },
    placements: {
      read: async () => placement,
      write: async (_profileId, value, at) => {
        placement = { ...value, updatedAt: at }
        return placement
      },
    },
    clock: () => NOW,
    token: () => TOKEN,
    newId: () => '33333333-3333-4333-8333-333333333333',
  })
  return { service, links, audiences }
}

describe('o resumo do Realizador', () => {
  test('a pessoa lê o completo, com a calculadora', async () => {
    const { service, audiences } = fakes()
    const own = await service.own(input, ATTEMPT)
    expect(audiences).toEqual(['owner'])
    expect(own.report.calculatorQuestions).toBe(4)
    expect(own.objective).toBeNull()
    expect(own.report.questions.every((question) => question.explained === null)).toBe(true)
  })

  test('sem resumo (não é dela, não acabou ou não é do Realizador): 404', async () => {
    const { service } = fakes({ summary: false })
    await expect(service.own(input, ATTEMPT)).rejects.toBeInstanceOf(RealizadorSummaryNotFoundError)
    await expect(service.own(input, 'nao-e-uuid')).rejects.toBeInstanceOf(
      RealizadorSummaryNotFoundError,
    )
  })

  test('gerar o link: o token sai uma vez, o banco guarda só o hash e o primeiro nome', async () => {
    const { service, links } = fakes()
    const created = await service.createLink(input, ATTEMPT, { level: 'scores' }, 'Ana%20Paula')
    expect(created.token).toBe(TOKEN)
    expect(created.expiresAt).toBe('2027-01-18T15:00:00.000Z')
    expect(links[0]?.tokenHash).toBe(shareTokenHash(TOKEN))
    expect(links[0]?.tokenHash).not.toContain(TOKEN)
    expect(links[0]?.firstName).toBe('Ana')
    const list = await service.links(input, ATTEMPT)
    expect(JSON.stringify(list)).not.toContain(TOKEN)
    expect(list.links).toHaveLength(1)
    await expect(service.createLink(input, ATTEMPT, { level: 'done' }, undefined)).rejects.toThrow(
      'Escolha o que o link mostra',
    )
  })

  test('o teto de links vivos vira 409', async () => {
    const { service } = fakes({ limit: true })
    await expect(
      service.createLink(input, ATTEMPT, { level: 'process' }, undefined),
    ).rejects.toBeInstanceOf(AssessmentShareLinksLimitError)
  })

  test('o link mostra só o nível escolhido; desfeito, vira o mesmo 404 do token ruim', async () => {
    const { service, audiences } = fakes()
    const created = await service.createLink(input, ATTEMPT, { level: 'scores' }, 'Bia')
    const shared = await service.shared(TOKEN)
    expect(audiences.at(-1)).toBe('link-scores')
    expect(shared.firstName).toBe('Bia')
    expect(shared.level).toBe('scores')
    expect(shared.report.calculatorQuestions).toBeUndefined()
    expect(shared.report.questions.every((question) => question.activeSeconds === null)).toBe(true)
    await service.revokeLink(input, ATTEMPT, created.id)
    await expect(service.shared(TOKEN)).rejects.toBeInstanceOf(AssessmentShareNotFoundError)
    await expect(service.shared('curto')).rejects.toBeInstanceOf(AssessmentShareNotFoundError)
    await expect(service.revokeLink(input, ATTEMPT, created.id)).rejects.toBeInstanceOf(
      AssessmentShareNotFoundError,
    )
  })

  test('a sondagem: 404 antes de fazer; grava o objetivo e a escolha, nunca as respostas', async () => {
    const { service } = fakes()
    await expect(service.placement(input)).rejects.toBeInstanceOf(RealizadorPlacementNotFoundError)
    const saved = await service.savePlacement(input, {
      objective: 'dia',
      suggested: 'intermediaria',
      chosen: 'base',
    })
    expect(saved).toEqual({
      objective: 'dia',
      suggested: 'intermediaria',
      chosen: 'base',
      updatedAt: NOW.toISOString(),
    })
    await expect(
      service.savePlacement(input, { objective: 'dia', suggested: null, chosen: 'x' }),
    ).rejects.toThrow('Sondagem inválida')
    await expect(
      service.savePlacement(input, {
        objective: 'dia',
        suggested: null,
        chosen: 'base',
        answers: [1, 2],
      }),
    ).rejects.toThrow('Sondagem inválida')
  })

  test('o primeiro nome: decodificado, uma palavra, sem caractere de controle', () => {
    expect(shareFirstName('Jo%C3%A3o%20Silva')).toBe('João')
    expect(shareFirstName(undefined)).toBeNull()
    expect(shareFirstName('%E0%A4%A')).toBeNull()
    expect(shareFirstName('   ')).toBeNull()
  })
})
