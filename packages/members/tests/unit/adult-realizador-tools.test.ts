import { describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { CREATOR_CAPABILITIES, type CreatorCapability } from '@sistemazero/core/creator-tools'
import { RealizadorToolGate } from '../../src/application/creator-tools/adult-tool-gate'
import { ToolAccessService } from '../../src/application/creator-tools/tool-access.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { ADULT_LEARNER_BAND_READING } from '../../src/domain/learner-band/learner-band-snapshot'

/**
 * Lote FA (07/12/2026): as ferramentas do adulto são a faixa Realizador ∪ o que a Jornada adulta já
 * tinha dado à conta (`adult_journey_grants`, nunca retirado). Fonte única: o `ToolAccessService`.
 */
function setup(granted: Record<string, CreatorCapability[]> = {}) {
  const policy = new Map<AgeBand, CreatorCapability[]>()
  const asked: string[] = []
  const service = new ToolAccessService({
    policy: {
      policy: async () => new Map(policy),
      entries: async () =>
        [...policy].map(([band, capabilities]) => ({
          band,
          capabilities,
          revision: '2026-12-11T00:00:00.000000Z',
        })),
      history: async () => [],
      save: async (band, capabilities) => {
        policy.set(band, [...capabilities])
        return { capabilities, revision: '2026-12-11T00:00:00.000001Z' }
      },
    },
    learners: {
      retained: async () => [],
      retain: async () => {},
      legacyJourney: async () => [],
      adultGranted: async (userId) => {
        asked.push(userId)
        return granted[userId] ?? []
      },
    },
    bands: { readings: async () => new Map() },
    logger: { warn: () => {} },
  })
  return { policy, asked, service, gate: new RealizadorToolGate(service) }
}

const ANA = '11111111-1111-4111-8111-111111111111'

describe('ferramentas do adulto (faixa Realizador)', () => {
  test('a política padrão do Realizador tem todas as ferramentas', async () => {
    const { service } = setup()
    const view = await service.ofAdult(ANA)
    expect(view.band).toBe('realizador')
    expect([...view.capabilities].sort()).toEqual([...CREATOR_CAPABILITIES].sort())
    expect(view.upcoming).toEqual([])
  })

  test('com a política restrita, o que a Jornada adulta já tinha dado continua valendo', async () => {
    const { policy, service, asked } = setup({ [ANA]: ['pinta'] })
    policy.set('realizador', ['studio'])
    // O Pinta da Jornada antiga era o Pinta inteiro (a mesma regra da criança, `learnerToolsView`).
    expect([...(await service.capabilitiesOf({ kind: 'adult', userId: ANA }))].sort()).toEqual([
      'pinta',
      'pinta-complete',
      'studio',
    ])
    // Outra conta não herda o "já ganho" de ninguém.
    expect(
      await service.capabilitiesOf({
        kind: 'adult',
        userId: '22222222-2222-4222-8222-222222222222',
      }),
    ).toEqual(['studio'])
    expect(asked).toContain(ANA)
  })

  test('a sessão adulta lê a conta da identidade', async () => {
    const { policy, service, asked } = setup({ [ANA]: ['molda'] })
    policy.set('realizador', ['studio'])
    const view = await service.forSession(
      { kind: 'adult_account', accountId: ANA },
      ADULT_LEARNER_BAND_READING,
      false,
    )
    expect([...view.capabilities].sort()).toEqual(['molda', 'studio'])
    expect(asked).toEqual([ANA])
  })

  test('o portão respeita a mesma política em contas comuns e da equipe', async () => {
    const { policy, gate } = setup({ [ANA]: ['pinta'] })
    policy.set('realizador', ['studio'])
    await expect(gate.assert(ANA, 'studio')).resolves.toBeUndefined()
    await expect(gate.assert(ANA, 'pinta')).resolves.toBeUndefined()
    const refused = await gate.assert(ANA, 'pensa').then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused).toBeInstanceOf(AccessDeniedError)
    expect((refused as Error).message).toBe(
      'Esta ferramenta não está liberada para a faixa Realizador.',
    )
    const staffRefused = await gate.assert(ANA, 'pensa', true).then(
      () => null,
      (error: unknown) => error,
    )
    expect(staffRefused).toBeInstanceOf(AccessDeniedError)
  })
})
