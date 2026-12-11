import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ACCESS_ACTIONS, AccessGrantSchema } from '@sistemazero/core/access-rights'
import { decideCurrentAccess } from '../src/domain/access-rights/access-decision'
import {
  buildWorkContinuity,
  type WorkContinuityCommand,
} from '../src/domain/access-rights/work-continuity'

const profileId = randomUUID(),
  workId = randomUUID()
const endedAt = '2026-11-29T12:00:00.000Z',
  from = '2026-11-01T12:00:00.000Z'
const now = new Date(endedAt),
  day = 86_400_000
function command(): WorkContinuityCommand {
  const grant = AccessGrantSchema.parse({
    id: randomUUID(),
    beneficiary: { kind: 'profile', profileId },
    source: { kind: 'purchase', id: randomUUID(), version: 1 },
    resource: { kind: 'free_tool', tool: 'studio' },
    actions: ['start', 'read', 'edit', 'execute', 'export'],
    startsAt: from,
    endsAt: endedAt,
    policyVersion: 'tool-v1',
    status: 'active',
  })
  return {
    grantAtCoverage: grant,
    allocationAtCoverage: null,
    cause: 'period_ended',
    grantIds: { edit: randomUUID(), consult: randomUUID() },
    receipt: {
      id: randomUUID(),
      profileId,
      resource: { kind: 'created_work', workId, tool: 'studio' },
      sourceGrantId: grant.id,
      source: grant.source,
      licensedResource: grant.resource,
      workStartedAt: '2026-11-10T12:00:00.000Z',
      coveredFrom: '2026-11-10T12:00:00.000Z',
      coveredUntil: endedAt,
      allowedActions: ['continue', 'edit', 'execute', 'read', 'export'],
    },
  }
}
function access(
  grants: ReturnType<typeof buildWorkContinuity>,
  action: 'start' | 'edit' | 'read' | 'export',
  at: Date,
) {
  return decideCurrentAccess(
    { profileId, resource: { kind: 'created_work', workId, tool: 'studio' }, action },
    {
      identity: {
        profileId,
        admission: 'ready',
        actorAllowed: true,
        authorizationVersion: 1,
        validUntil: '2027-06-01T12:00:00.000Z',
      },
      policy: {
        state: 'available',
        actions: ACCESS_ACTIONS,
        validUntil: '2027-06-01T12:00:00.000Z',
      },
      grants: grants.map((grant) => ({
        grant,
        allocation: null,
        familyDependency: null,
        source: { ...grant.source, state: 'confirmed' },
      })),
    },
    at,
  )
}

describe('continuidade restrita do trabalho próprio por 30/90 dias', () => {
  test('criação livre não tem continuidade por Jornada, curso ou biblioteca (P1-03)', () => {
    for (const resource of [
      { kind: 'journey', audience: 'kids' },
      { kind: 'course', courseId: randomUUID() },
      { kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' },
    ] as const) {
      const base = command()
      const grant = AccessGrantSchema.parse({ ...base.grantAtCoverage, resource })
      expect(() =>
        buildWorkContinuity(
          {
            ...base,
            grantAtCoverage: grant,
            receipt: { ...base.receipt, licensedResource: resource },
          },
          now,
        ),
      ).toThrow()
    }
  })

  for (const [label, licensed, unrelated] of [
    [
      'tentativa',
      { kind: 'activity_attempt', attemptId: randomUUID() },
      { kind: 'activity_attempt', attemptId: randomUUID() },
    ],
    [
      'execução',
      { kind: 'journey_execution', executionId: randomUUID() },
      { kind: 'journey_execution', executionId: randomUUID() },
    ],
    [
      'resposta',
      { kind: 'assignment_variation_response', responseId: randomUUID() },
      { kind: 'assignment_variation_response', responseId: randomUUID() },
    ],
  ] as const) {
    test(`continuidade de ${label} não atravessa para outro registro`, () => {
      const base = command()
      expect(() =>
        buildWorkContinuity(
          {
            ...base,
            grantAtCoverage: { ...base.grantAtCoverage, resource: licensed },
            receipt: { ...base.receipt, licensedResource: licensed, resource: unrelated },
          },
          now,
        ),
      ).toThrow()
    })
  }

  test('editar termina na borda de 30 dias; consultar/exportar termina na de 90', () => {
    const grants = buildWorkContinuity(command(), now)
    expect(grants).toHaveLength(2)
    expect(access(grants, 'edit', new Date(now.getTime() + 30 * day - 1)).status).toBe('allowed')
    expect(access(grants, 'edit', new Date(now.getTime() + 30 * day))).toEqual({
      status: 'denied',
      reason: 'expired',
    })
    expect(access(grants, 'read', new Date(now.getTime() + 30 * day)).status).toBe('allowed')
    expect(access(grants, 'export', new Date(now.getTime() + 90 * day - 1)).status).toBe('allowed')
    expect(access(grants, 'export', new Date(now.getTime() + 90 * day))).toEqual({
      status: 'denied',
      reason: 'expired',
    })
  })

  test('não abre novo trabalho, outro trabalho ou o editor livre', () => {
    const grants = buildWorkContinuity(command(), now)
    expect(access(grants, 'start', now)).toEqual({ status: 'denied', reason: 'not_covered' })
    expect(grants.every((grant) => grant.resource.kind === 'created_work')).toBe(true)
    expect(
      grants.every(
        (grant) => !grant.actions.includes('assist') && !grant.actions.includes('publish'),
      ),
    ).toBe(true)
    const scope = {
      identity: {
        profileId,
        admission: 'ready' as const,
        actorAllowed: true,
        authorizationVersion: 1,
        validUntil: '2027-06-01T12:00:00.000Z',
      },
      policy: {
        state: 'available' as const,
        actions: ACCESS_ACTIONS,
        validUntil: '2027-06-01T12:00:00.000Z',
      },
      grants: grants.map((grant) => ({
        grant,
        allocation: null,
        familyDependency: null,
        source: { ...grant.source, state: 'confirmed' as const },
      })),
    }
    expect(
      decideCurrentAccess(
        {
          profileId,
          resource: { kind: 'created_work', workId: randomUUID(), tool: 'studio' },
          action: 'edit',
        },
        scope,
        now,
      ).status,
    ).toBe('denied')
    expect(
      decideCurrentAccess(
        { profileId, resource: { kind: 'free_tool', tool: 'studio' }, action: 'start' },
        scope,
        now,
      ).status,
    ).toBe('denied')
  })

  test('reprocessar usa os mesmos IDs e o término real, sem ganhar dias pelo atraso do worker', () => {
    const input = command()
    const first = buildWorkContinuity(input, now)
    const retry = buildWorkContinuity(input, new Date(now.getTime() + 2 * day))
    expect(retry).toEqual(first)
    expect(first.map((grant) => grant.id)).toEqual([input.grantIds.edit, input.grantIds.consult])
    const firstGrant = first[0]
    if (!firstGrant) throw new Error('Grant inicial ausente.')
    expect(Reflect.set(firstGrant.source, 'kind', 'purchase')).toBe(false)
  })

  test('continuidade não renova a si mesma e direitos não confirmados não são inventados', () => {
    const base = command()
    const [continued] = buildWorkContinuity(base, now)
    if (!continued || continued.endsAt === null) throw new Error('Grant de edição ausente.')
    const continuedUntil = continued.endsAt
    expect(() =>
      buildWorkContinuity(
        {
          ...base,
          grantAtCoverage: continued,
          receipt: {
            ...base.receipt,
            source: continued.source,
            sourceGrantId: continued.id,
            licensedResource: continued.resource,
            coveredFrom: endedAt,
            coveredUntil: continuedUntil,
          },
        },
        new Date(continuedUntil),
      ),
    ).toThrow()
    expect(() =>
      buildWorkContinuity(
        { ...base, receipt: { ...base.receipt, sourceGrantId: randomUUID() } },
        now,
      ),
    ).toThrow()
    expect(() =>
      buildWorkContinuity(
        { ...base, grantIds: { edit: base.grantAtCoverage.id, consult: randomUUID() } },
        now,
      ),
    ).toThrow()
  })

  test('sem direito anterior de exportar o conteúdo, não acrescenta esse direito ao recibo', () => {
    const base = command()
    const grants = buildWorkContinuity(
      { ...base, receipt: { ...base.receipt, allowedActions: ['continue', 'edit', 'read'] } },
      now,
    )
    expect(grants.every((grant) => !grant.actions.includes('export'))).toBe(true)
    expect(access(grants, 'export', now).status).toBe('denied')
  })

  test('recibo verifica perfil e ferramenta; licença de jogo não vira projeto no Studio', () => {
    const base = command()
    expect(() =>
      buildWorkContinuity({ ...base, receipt: { ...base.receipt, profileId: randomUUID() } }, now),
    ).toThrow()
    expect(() =>
      buildWorkContinuity(
        {
          ...base,
          receipt: { ...base.receipt, resource: { kind: 'created_work', workId, tool: 'molda' } },
        },
        now,
      ),
    ).toThrow()
    expect(() =>
      buildWorkContinuity(
        {
          ...base,
          grantAtCoverage: {
            ...base.grantAtCoverage,
            resource: { kind: 'arquipelago', worldRef: 'vagalume' },
          },
          receipt: {
            ...base.receipt,
            licensedResource: { kind: 'arquipelago', worldRef: 'vagalume' },
          },
        },
        now,
      ),
    ).toThrow()
  })

  test('trabalho anterior à renovação mantém cobertura comprovada no período novo', () => {
    const base = command()
    expect(
      buildWorkContinuity(
        { ...base, receipt: { ...base.receipt, workStartedAt: '2026-10-01T12:00:00.000Z' } },
        now,
      ),
    ).toHaveLength(2)
    expect(() =>
      buildWorkContinuity({ ...base, receipt: { ...base.receipt, workStartedAt: endedAt } }, now),
    ).toThrow()
    expect(() => buildWorkContinuity(base, new Date(now.getTime() - 1))).toThrow()
  })

  test('alocação familiar encerrada é prova histórica delimitada e não responsabilidade financeira', () => {
    const base = command(),
      familyId = randomUUID()
    const source = { ...base.grantAtCoverage, beneficiary: { kind: 'family' as const, familyId } }
    const allocation = {
      grantId: source.id,
      profileId,
      owner: { kind: 'family' as const, familyId },
      state: 'ended' as const,
      startsAt: from,
      endsAt: endedAt,
      version: 2,
    }
    expect(
      buildWorkContinuity(
        { ...base, grantAtCoverage: source, allocationAtCoverage: allocation },
        now,
      ),
    ).toHaveLength(2)
    expect(() => buildWorkContinuity({ ...base, grantAtCoverage: source }, now)).toThrow()
    expect(() =>
      buildWorkContinuity(
        {
          ...base,
          grantAtCoverage: source,
          allocationAtCoverage: {
            ...allocation,
            owner: { kind: 'family', familyId: randomUUID() },
          },
        },
        now,
      ),
    ).toThrow()
  })

  test('encerramento por segurança não emite graça automática e fonte desconhecida não é ajustada', () => {
    const base = command()
    expect(buildWorkContinuity({ ...base, cause: 'security_revoked' }, now)).toEqual([])
    expect(() =>
      buildWorkContinuity(
        { ...base, receipt: { ...base.receipt, source: { ...base.receipt.source, version: 2 } } },
        now,
      ),
    ).toThrow()
    expect(() =>
      buildWorkContinuity(
        { ...base, receipt: { ...base.receipt, coveredUntil: '2026-12-01T12:00:00.000Z' } },
        new Date('2026-12-02T12:00:00.000Z'),
      ),
    ).toThrow()
  })
})
