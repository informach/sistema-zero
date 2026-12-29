import { describe, expect, test } from 'bun:test'
import { missingCapabilityDependencies, normalizeCapabilities } from '../creator-tools'
import {
  AGE_BAND_DEFAULT_CAPABILITIES,
  AGE_BAND_DEFINITIONS,
  AGE_BANDS,
  ageBandForAge,
  ageBandForBirthDate,
  ageInFullYears,
  birthdayForAge,
  EffectiveAgeBandSchema,
  earlierAgeBands,
  effectiveAgeBand,
  isCalendarDay,
  laterAgeBand,
  nextAgeBand,
  nextAgeBandChangeOn,
  ProfileAgeBandsRequestSchema,
  ProfileAgeBandsResponseSchema,
  previousAgeBand,
  profileAgeBandFact,
  rankingVisibleByDefault,
  suggestedAgeBandForGrade,
} from './index'

describe('faixas pela idade', () => {
  test('cada idade cai numa faixa só, sem buraco nem sobreposição', () => {
    expect(ageBandForAge(0)).toBe('faisca')
    expect(ageBandForAge(4)).toBe('faisca')
    expect(ageBandForAge(5)).toBe('faisca')
    expect(ageBandForAge(6)).toBe('faisca')
    expect(ageBandForAge(7)).toBe('explorador')
    expect(ageBandForAge(8)).toBe('explorador')
    expect(ageBandForAge(9)).toBe('construtor')
    expect(ageBandForAge(10)).toBe('construtor')
    expect(ageBandForAge(11)).toBe('inventor')
    expect(ageBandForAge(12)).toBe('inventor')
    expect(ageBandForAge(13)).toBe('arquiteto')
    expect(ageBandForAge(14)).toBe('arquiteto')
    expect(ageBandForAge(15)).toBe('visionario')
    expect(ageBandForAge(17)).toBe('visionario')
    expect(ageBandForAge(18)).toBe('realizador')
    expect(ageBandForAge(70)).toBe('realizador')
    expect(() => ageBandForAge(-1)).toThrow()
    expect(() => ageBandForAge(7.5)).toThrow()
  })

  test('as definições seguem a ordem e encadeiam as idades', () => {
    for (let index = 1; index < AGE_BANDS.length; index += 1) {
      const previous = AGE_BAND_DEFINITIONS[AGE_BANDS[index - 1] as (typeof AGE_BANDS)[number]]
      const current = AGE_BAND_DEFINITIONS[AGE_BANDS[index] as (typeof AGE_BANDS)[number]]
      expect(current.minAge).toBe((previous.maxAge ?? 0) + 1)
    }
  })

  test('anos completos respeitam o dia do aniversário', () => {
    expect(ageInFullYears('2018-05-14', '2027-05-13')).toBe(8)
    expect(ageInFullYears('2018-05-14', '2027-05-14')).toBe(9)
    expect(ageInFullYears('2018-05-14', '2017-01-01')).toBeNull()
    expect(ageInFullYears('2018-02-30', '2027-01-01')).toBeNull()
    expect(ageBandForBirthDate('2018-05-14', '2027-05-13')).toBe('explorador')
    expect(ageBandForBirthDate('2018-05-14', '2027-05-14')).toBe('construtor')
    expect(ageBandForBirthDate(null, '2027-05-14')).toBeNull()
  })

  test('quem nasceu em 29/02 faz aniversário em 01/03 nos anos comuns', () => {
    expect(isCalendarDay('2020-02-29')).toBe(true)
    expect(isCalendarDay('2021-02-29')).toBe(false)
    expect(birthdayForAge('2020-02-29', 9)).toBe('2029-03-01')
    expect(birthdayForAge('2020-02-29', 8)).toBe('2028-02-29')
    expect(ageInFullYears('2020-02-29', '2029-02-28')).toBe(8)
    expect(ageInFullYears('2020-02-29', '2029-03-01')).toBe(9)
  })

  test('a próxima mudança de faixa é o aniversário que abre a faixa seguinte', () => {
    expect(nextAgeBandChangeOn('2018-05-14', '2026-12-07')).toBe('2027-05-14')
    expect(nextAgeBandChangeOn('2021-03-10', '2026-12-07')).toBe('2028-03-10')
    expect(nextAgeBandChangeOn('2000-01-01', '2026-12-07')).toBeNull()
    expect(nextAgeBandChangeOn(null, '2026-12-07')).toBeNull()
  })
})

describe('faixa efetiva', () => {
  test('a turma vigente vence, mesmo acima ou abaixo da idade', () => {
    expect(
      effectiveAgeBand({
        ageBand: 'construtor',
        activeClassBand: 'explorador',
        lastEndedClassBand: null,
      }),
    ).toEqual({ band: 'explorador', source: 'class' })
    expect(
      effectiveAgeBand({
        ageBand: 'faisca',
        activeClassBand: 'explorador',
        lastEndedClassBand: 'inventor',
      }),
    ).toEqual({ band: 'explorador', source: 'class' })
  })

  test('quando a turma termina, a faixa não desce', () => {
    expect(
      effectiveAgeBand({
        ageBand: 'explorador',
        activeClassBand: null,
        lastEndedClassBand: 'construtor',
      }),
    ).toEqual({ band: 'construtor', source: 'class-floor' })
    expect(
      effectiveAgeBand({ ageBand: null, activeClassBand: null, lastEndedClassBand: 'faisca' }),
    ).toEqual({
      band: 'faisca',
      source: 'class-floor',
    })
  })

  test('a idade alcança o piso e volta a mandar', () => {
    expect(
      effectiveAgeBand({
        ageBand: 'construtor',
        activeClassBand: null,
        lastEndedClassBand: 'construtor',
      }),
    ).toEqual({ band: 'construtor', source: 'age' })
    expect(
      effectiveAgeBand({
        ageBand: 'inventor',
        activeClassBand: null,
        lastEndedClassBand: 'explorador',
      }),
    ).toEqual({ band: 'inventor', source: 'age' })
  })

  test('o contrato recusa combinações impossíveis', () => {
    expect(EffectiveAgeBandSchema.safeParse({ band: null, source: 'class' }).success).toBe(false)
    expect(EffectiveAgeBandSchema.safeParse({ band: 'faisca', source: 'none' }).success).toBe(false)
    expect(EffectiveAgeBandSchema.safeParse({ band: 'faisca', source: 'age' }).success).toBe(true)
  })

  test('sem data e sem turma não há faixa', () => {
    expect(
      effectiveAgeBand({ ageBand: null, activeClassBand: null, lastEndedClassBand: null }),
    ).toEqual({
      band: null,
      source: 'none',
    })
  })
})

describe('navegação entre faixas', () => {
  test('anterior, seguinte, anteriores e a maior de duas', () => {
    expect(nextAgeBand('faisca')).toBe('explorador')
    expect(nextAgeBand('realizador')).toBeNull()
    expect(previousAgeBand('faisca')).toBeNull()
    expect(previousAgeBand('construtor')).toBe('explorador')
    expect(earlierAgeBands('construtor')).toEqual(['faisca', 'explorador'])
    expect(earlierAgeBands('faisca')).toEqual([])
    expect(laterAgeBand('faisca', 'inventor')).toBe('inventor')
    expect(laterAgeBand(null, 'inventor')).toBe('inventor')
    expect(laterAgeBand(null, null)).toBeNull()
  })

  test('a faixa sugerida para cada ano escolar segue o guia', () => {
    expect(suggestedAgeBandForGrade('ef1')).toBe('faisca')
    expect(suggestedAgeBandForGrade('ef3')).toBe('explorador')
    expect(suggestedAgeBandForGrade('ef5')).toBe('construtor')
    expect(suggestedAgeBandForGrade('ef7')).toBe('inventor')
    expect(suggestedAgeBandForGrade('ef9')).toBe('arquiteto')
    expect(suggestedAgeBandForGrade('em2')).toBe('visionario')
  })

  test('o ranking começa desligado só na Faísca e sem faixa', () => {
    expect(rankingVisibleByDefault('faisca')).toBe(false)
    expect(rankingVisibleByDefault(null)).toBe(false)
    expect(rankingVisibleByDefault('explorador')).toBe(true)
    expect(rankingVisibleByDefault('realizador')).toBe(true)
  })
})

describe('recursos padrão das faixas', () => {
  test('cada faixa respeita as dependências e contém a anterior', () => {
    for (let index = 0; index < AGE_BANDS.length; index += 1) {
      const band = AGE_BANDS[index] as (typeof AGE_BANDS)[number]
      expect(missingCapabilityDependencies(AGE_BAND_DEFAULT_CAPABILITIES[band])).toEqual([])
      if (index > 0) {
        const previous =
          AGE_BAND_DEFAULT_CAPABILITIES[AGE_BANDS[index - 1] as (typeof AGE_BANDS)[number]]
        for (const capability of previous)
          expect(AGE_BAND_DEFAULT_CAPABILITIES[band]).toContain(capability)
      }
    }
  })

  test('a tabela aprovada, faixa por faixa', () => {
    const arquiteto = [
      'studio',
      'pinta',
      'pinta-complete',
      'molda',
      'molda-intermediate',
      'molda-professional',
      'pensa',
      'ai',
      'bridge',
      'pro',
    ]
    const ordered = (band: (typeof AGE_BANDS)[number]) =>
      normalizeCapabilities(AGE_BAND_DEFAULT_CAPABILITIES[band])
    expect(ordered('faisca')).toEqual(['studio', 'pinta', 'molda'])
    expect(ordered('explorador')).toEqual(['studio', 'pinta', 'molda'])
    expect(ordered('construtor')).toEqual([
      'studio',
      'pinta',
      'pinta-complete',
      'molda',
      'molda-intermediate',
      'pensa',
      'ai',
    ])
    expect(ordered('inventor')).toEqual([
      'studio',
      'pinta',
      'pinta-complete',
      'molda',
      'molda-intermediate',
      'pensa',
      'ai',
      'bridge',
    ])
    expect<unknown>(ordered('arquiteto')).toEqual(arquiteto)
    expect<unknown>(ordered('visionario')).toEqual(arquiteto)
    expect<unknown>(ordered('realizador')).toEqual(arquiteto)
  })
})

describe('contrato da faixa etária do Auth', () => {
  const ID = '8F14E45F-CEEA-467A-9575-1B2C3D4E5F60'

  test('pedido: 1 a 100 uuids, estrito, em minúsculas', () => {
    expect(ProfileAgeBandsRequestSchema.parse({ profileIds: [ID] })).toEqual({
      profileIds: [ID.toLowerCase()],
    })
    expect(ProfileAgeBandsRequestSchema.safeParse({ profileIds: [] }).success).toBe(false)
    const many = Array.from({ length: 101 }, () => crypto.randomUUID())
    expect(ProfileAgeBandsRequestSchema.safeParse({ profileIds: many }).success).toBe(false)
    expect(ProfileAgeBandsRequestSchema.safeParse({ profileIds: many.slice(0, 100) }).success).toBe(
      true,
    )
    expect(ProfileAgeBandsRequestSchema.safeParse({ profileIds: [ID], extra: 1 }).success).toBe(
      false,
    )
    expect(ProfileAgeBandsRequestSchema.safeParse({ profileIds: ['x'] }).success).toBe(false)
  })

  test('fato: só a faixa, sem a data nem o dia da mudança', () => {
    const fact = profileAgeBandFact(ID.toLowerCase(), '2018-05-14', '2026-12-07')
    expect(fact).toEqual({ profileId: ID.toLowerCase(), band: 'explorador' })
    expect(profileAgeBandFact(ID, null, '2026-12-07').band).toBeNull()
    const response = { today: '2026-12-07', bands: [fact] }
    expect(ProfileAgeBandsResponseSchema.parse(response)).toEqual(response)
    expect(
      ProfileAgeBandsResponseSchema.safeParse({
        today: '2026-12-07',
        bands: [{ ...fact, nextChangeOn: '2027-05-14' }],
      }).success,
    ).toBe(false)
  })
})
