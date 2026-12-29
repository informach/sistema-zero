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

function setup(
  reading: LearnerBandReading,
  policy: ReadonlyMap<AgeBand, CreatorCapability[]> = new Map(),
  legacyJourney: readonly CreatorCapability[] = [],
) {
  const editablePolicy = new Map(policy)
  const kept = new Map<string, Set<CreatorCapability>>([[CRIANCA, new Set()]])
  const retains: { band: AgeBand; capabilities: readonly CreatorCapability[] }[] = []
  const asked: (AgeBand | null)[] = []
  const service = new ToolAccessService({
    policy: {
      policy: async () => new Map(editablePolicy),
      entries: async () =>
        [...editablePolicy].map(([band, capabilities]) => ({
          band,
          capabilities,
          revision: '2026-12-11T00:00:00.000000Z',
        })),
      history: async () => [],
      save: async (band, capabilities) => {
        editablePolicy.set(band, [...capabilities])
        return { capabilities, revision: '2026-12-11T00:00:00.000001Z' }
      },
    },
    learners: {
      retained: async (profileId, ageBand) => {
        asked.push(ageBand)
        return [...(kept.get(profileId) ?? [])]
      },
      retain: async (profileId, band, capabilities) => {
        retains.push({ band, capabilities })
        const set = kept.get(profileId) ?? new Set<CreatorCapability>()
        for (const capability of capabilities) set.add(capability)
        kept.set(profileId, set)
      },
      legacyJourney: async () => [...legacyJourney],
      adultGranted: async () => [],
    },
    bands: { readings: async (ids) => new Map(ids.map((id) => [id, reading])) },
    logger: { warn: () => {} },
  })
  return { service, retains, kept, asked }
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
  test('Faísca de 5 anos numa turma Explorador com o Zappy na autoria: sem Zappy, nada guardado da turma', async () => {
    // A autoria liberou o Zappy (e o Pensa) na Explorador: a turma o daria; a idade (Faísca) não.
    const explorador: CreatorCapability[] = ['studio', 'pinta', 'molda', 'ai', 'pensa']
    const { service, retains, kept, asked } = setup(
      reading('explorador', 'class', 'faisca'),
      new Map([['explorador', explorador]]),
    )
    const view = await service.ofProfile(CRIANCA)
    expect(view.band).toBe('explorador')
    expect(view.capabilities).not.toContain('ai')
    expect(view.capabilities).not.toContain('pensa')
    // O guardado é lido só até a faixa da idade.
    expect(asked).toEqual(['faisca'])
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

  test('9 anos numa turma Explorador: o Zappy e o Pensa da idade, que a turma não daria', async () => {
    const { service, retains } = setup(reading('explorador', 'class', 'construtor'))
    const view = await service.ofProfile(CRIANCA)
    // A política padrão da Explorador não tem Zappy nem Pensa: vêm da idade (Construtor).
    expect(AGE_BAND_DEFAULT_CAPABILITIES.explorador).not.toContain('ai')
    expect(sorted(view.capabilities)).toEqual(sorted(AGE_BAND_DEFAULT_CAPABILITIES.construtor))
    expect(retains.map((retain) => retain.band)).toEqual(['construtor'])
  })

  test('Zappy e Pensa congelados da Jornada antiga também seguem a faixa da idade; o resto continua', async () => {
    const jornada: CreatorCapability[] = ['studio', 'pinta', 'ai', 'pensa', 'bridge']
    // Seis anos (Faísca pela idade), em casa: sem Zappy nem Pensa, com o resto da Jornada.
    const seisAnos = setup(reading('faisca', 'age', 'faisca'), new Map(), jornada)
    const view = await seisAnos.service.ofProfile(CRIANCA)
    expect(view.capabilities).not.toContain('ai')
    expect(view.capabilities).not.toContain('pensa')
    expect(view.capabilities).toEqual(
      expect.arrayContaining(['studio', 'pinta', 'pinta-complete', 'bridge']),
    )
    // Pela sessão (o caminho do `/gamification/me`): o mesmo.
    const sessao = await seisAnos.service.forSession(
      IDENTIDADE,
      reading('faisca', 'age', 'faisca'),
      false,
    )
    expect(sessao.capabilities).not.toContain('ai')
    // Sem data de nascimento: também sem o Zappy da Jornada.
    const semIdade = setup(reading('construtor', 'class', null), new Map(), jornada)
    expect((await semIdade.service.ofProfile(CRIANCA)).capabilities).not.toContain('ai')
    // Nove anos (Construtor pela idade): o Zappy e o Pensa continuam.
    const noveAnos = setup(reading('explorador', 'class', 'construtor'), new Map(), jornada)
    expect((await noveAnos.service.ofProfile(CRIANCA)).capabilities).toEqual(
      expect.arrayContaining(['ai', 'pensa', 'bridge']),
    )
  })

  test('12 anos numa turma Construtor: a Ponte do Inventor (a idade) já na primeira leitura', async () => {
    const { service, retains } = setup(reading('construtor', 'class', 'inventor'))
    expect(AGE_BAND_DEFAULT_CAPABILITIES.construtor).not.toContain('bridge')
    expect((await service.ofProfile(CRIANCA)).capabilities).toEqual(
      expect.arrayContaining(['ai', 'pensa', 'bridge']),
    )
    expect(retains.map((retain) => retain.band)).toEqual(['inventor'])
  })
})

describe('perfis infantis da equipe usam a faixa real', () => {
  for (const band of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ] as const) {
    test(`${band}: papel de equipe não amplia capacidades ou repertório`, async () => {
      const state = reading(band, 'age', band)
      const { service } = setup(state)
      const normal = await service.forSession(IDENTIDADE, state, false)
      const staff = await service.forSession(IDENTIDADE, state, true)
      expect(staff).toEqual(normal)
      expect(staff.band).toBe(band)
      expect(staff.catalog).toBe('earned')
      if (band === 'faisca' || band === 'explorador') expect(staff.capabilities).not.toContain('ai')
    })
  }
})
