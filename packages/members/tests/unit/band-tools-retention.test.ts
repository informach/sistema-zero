import { describe, expect, test } from 'bun:test'
import {
  AGE_BAND_DEFAULT_CAPABILITIES,
  type AgeBand,
  type EffectiveAgeBandSource,
} from '@sistemazero/core/age-bands'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { ToolAccessService } from '../../src/application/creator-tools/tool-access.service'
import type { LearnerBandReading } from '../../src/domain/learner-band/learner-band-snapshot'

/**
 * Proteção do menor (decisão de 07/12/2026): a faixa da TURMA decide o conteúdo, mas o Zappy (`ai`,
 * e o Pensa junto) só vale se a faixa da IDADE o libera, e só a faixa da idade fica guardada em
 * `learner_retained_capabilities`, qualquer que seja a faixa que vale.
 */
const CRIANCA = '33333333-3333-4333-8333-333333333333'
const IDENTIDADE = {
  kind: 'learner_profile' as const,
  profileId: CRIANCA,
  creatorAccountSnapshotId: '44444444-4444-4444-8444-444444444444',
}

function setup(reading: LearnerBandReading, alreadyRetained: CreatorCapability[] = []) {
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
    bands: { readings: async (ids) => new Map(ids.map((id) => [id, reading])) },
    logger: { warn: () => {} },
  })
  return { service, retains, kept }
}

const reading = (
  band: AgeBand | null,
  source: EffectiveAgeBandSource,
  ageBand: AgeBand | null,
): LearnerBandReading => ({
  view: { band, source, classEndsOn: source === 'class' ? '2027-12-15' : null, stale: false },
  ageBand,
})

const sorted = (values: Iterable<CreatorCapability>) => [...values].sort()

describe('em casa, o Zappy e o que fica guardado seguem a faixa da idade', () => {
  test('Faísca de 5 anos numa turma Explorador: sem Zappy, e nada da turma fica guardado', async () => {
    const { service, retains, kept } = setup(reading('explorador', 'class', 'faisca'))
    const view = await service.ofProfile(CRIANCA)
    expect(view.band).toBe('explorador')
    expect(view.capabilities).not.toContain('ai')
    // Guarda só o que a Faísca (a idade) libera.
    expect(retains.map((retain) => [retain.band, sorted(retain.capabilities)])).toEqual([
      ['faisca', sorted(AGE_BAND_DEFAULT_CAPABILITIES.faisca)],
    ])
    expect(sorted(kept.get(CRIANCA) ?? [])).toEqual(sorted(AGE_BAND_DEFAULT_CAPABILITIES.faisca))
  })

  test('Faísca numa turma Construtor (escola de antes da régua): o resto da turma, sem Zappy nem Pensa', async () => {
    const turma = reading('construtor', 'class', 'faisca')
    const { service, kept } = setup(turma)
    const view = await service.forSession(IDENTIDADE, turma, false)
    expect(view.capabilities).toEqual(
      expect.arrayContaining(['pinta-complete', 'molda-intermediate']),
    )
    expect(view.capabilities).not.toContain('ai')
    expect(view.capabilities).not.toContain('pensa')
    expect(sorted(kept.get(CRIANCA) ?? [])).not.toContain('ai')
    // Depois da turma, pelo piso: o mesmo.
    const piso = setup(reading('construtor', 'class-floor', 'faisca'))
    expect((await piso.service.ofProfile(CRIANCA)).capabilities).not.toContain('ai')
  })

  test('sem data de nascimento: sem Zappy pela faixa e nada guardado', async () => {
    const { service, retains } = setup(reading('construtor', 'class', null))
    expect((await service.ofProfile(CRIANCA)).capabilities).not.toContain('ai')
    expect(retains).toEqual([])
  })

  test('9 anos numa turma Construtor: o que a idade dá, e a idade fica guardada', async () => {
    const { service, retains } = setup(reading('construtor', 'class', 'construtor'))
    const view = await service.ofProfile(CRIANCA)
    expect(sorted(view.capabilities)).toEqual(sorted(AGE_BAND_DEFAULT_CAPABILITIES.construtor))
    expect(retains.map((retain) => retain.band)).toEqual(['construtor'])
  })

  test('12 anos numa turma Construtor: o que a idade dá continua (guardado pela idade)', async () => {
    const { service, retains } = setup(reading('construtor', 'class', 'inventor'))
    expect((await service.ofProfile(CRIANCA)).capabilities).toEqual(
      expect.arrayContaining(['ai', 'pensa']),
    )
    expect(retains.map((retain) => retain.band)).toEqual(['inventor'])
    // Na leitura seguinte, o que a faixa da idade guardou soma à da turma.
    expect((await service.ofProfile(CRIANCA)).capabilities).toContain('bridge')
  })
})
