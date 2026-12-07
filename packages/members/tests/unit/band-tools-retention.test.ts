import { describe, expect, test } from 'bun:test'
import {
  AGE_BAND_DEFAULT_CAPABILITIES,
  type AgeBand,
  type LearnerAgeBandView,
} from '@sistemazero/core/age-bands'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import {
  retainedBandOf,
  ToolAccessService,
} from '../../src/application/creator-tools/tool-access.service'

/**
 * Proteção do menor (decisão de 07/12/2026): o que a faixa da TURMA libera vale enquanto a turma
 * vale, mas não fica guardado para sempre em `learner_retained_capabilities`. Só a faixa da idade
 * gera retenção.
 */
const CRIANCA = '33333333-3333-4333-8333-333333333333'

function setup(view: LearnerAgeBandView, alreadyRetained: CreatorCapability[] = []) {
  const kept = new Map<string, Set<CreatorCapability>>([[CRIANCA, new Set(alreadyRetained)]])
  const retains: { band: AgeBand; capabilities: readonly CreatorCapability[] }[] = []
  const service = new ToolAccessService({
    policy: { policy: async () => new Map(), save: async () => {} },
    learners: {
      retained: async (profileId) => [...(kept.get(profileId) ?? [])],
      retain: async (profileId, band, capabilities) => {
        retains.push({ band, capabilities })
        const set = kept.get(profileId) ?? new Set<CreatorCapability>()
        for (const capability of capabilities) set.add(capability)
        kept.set(profileId, set)
      },
      legacyJourney: async () => [],
      adultGranted: async () => [],
    },
    bands: { ofProfiles: async (ids) => new Map(ids.map((id) => [id, view])) },
    logger: { warn: () => {} },
  })
  return { service, retains, kept }
}

const reading = (band: AgeBand, source: 'age' | 'class' | 'class-floor'): LearnerAgeBandView => ({
  band,
  source,
  classEndsOn: source === 'class' ? '2027-12-15' : null,
  stale: false,
})

describe('o que a turma liberou não fica guardado para sempre', () => {
  test('só a faixa da idade gera retenção', () => {
    expect(retainedBandOf(reading('construtor', 'age'))).toBe('construtor')
    expect(retainedBandOf(reading('construtor', 'class'))).toBeNull()
    expect(retainedBandOf(reading('inventor', 'class-floor'))).toBeNull()
    expect(retainedBandOf({ band: null, source: 'none' })).toBeNull()
  })

  test('criança Faísca numa turma Explorador: vale a faixa da turma agora, nada da turma fica guardado', async () => {
    const { service, retains, kept } = setup(reading('explorador', 'class'))
    const view = await service.ofProfile(CRIANCA)
    expect(view.band).toBe('explorador')
    expect(view.capabilities).not.toContain('ai')
    expect(retains).toEqual([])
    expect([...(kept.get(CRIANCA) ?? [])]).toEqual([])
  })

  test('numa turma Construtor, o Zappy da turma não fica guardado (nem pelo piso, depois)', async () => {
    const turma = setup(reading('construtor', 'class'))
    await turma.service.ofProfile(CRIANCA)
    expect(turma.retains).toEqual([])
    const piso = setup(reading('construtor', 'class-floor'))
    await piso.service.ofProfile(CRIANCA)
    expect(piso.retains).toEqual([])
    expect([...(piso.kept.get(CRIANCA) ?? [])]).not.toContain('ai')
  })

  test('criança de 9 anos fora da turma guarda o que a faixa da idade dá', async () => {
    const { service, retains, kept } = setup(reading('construtor', 'age'))
    const view = await service.ofProfile(CRIANCA)
    expect(view.capabilities).toContain('ai')
    expect(retains.map((retain) => [retain.band, [...retain.capabilities].sort()])).toEqual([
      ['construtor', [...AGE_BAND_DEFAULT_CAPABILITIES.construtor].sort()],
    ])
    expect([...(kept.get(CRIANCA) ?? [])].sort()).toEqual(
      [...AGE_BAND_DEFAULT_CAPABILITIES.construtor].sort(),
    )
  })

  test('criança de 9 anos numa turma Construtor mantém o que a faixa da idade já guardou', async () => {
    const { service, retains } = setup(reading('construtor', 'class'), [
      ...AGE_BAND_DEFAULT_CAPABILITIES.construtor,
    ])
    const view = await service.forSession(
      {
        kind: 'learner_profile',
        profileId: CRIANCA,
        creatorAccountSnapshotId: '44444444-4444-4444-8444-444444444444',
      },
      reading('construtor', 'class'),
      false,
    )
    expect([...view.capabilities].sort()).toEqual(
      [...AGE_BAND_DEFAULT_CAPABILITIES.construtor].sort(),
    )
    expect(retains).toEqual([])
  })
})
