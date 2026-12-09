import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  type AgeBandSettingsOverride,
  type AgeBandSettingsPatch,
  type CourseBandMarkings,
  DEFAULT_LEARNING_AREAS,
  type LearningAreaView,
} from '@sistemazero/core/band-authoring'
import { BandAuthoringService } from '../../src/application/band-authoring/band-authoring.service'
import {
  BandAuthoringError,
  type BandAuthoringRepository,
  type BandCourseBrief,
  type LearningAreaRecord,
} from '../../src/domain/band-authoring/band-authoring'
import { pedagogicalClassification } from '../support/pedagogical-classification'

const EQUIPE = { userId: '00000000-0000-4000-8000-0000000000ee' }
function curso(id: string, title: string, ageBand: AgeBand | null): BandCourseBrief {
  return {
    id,
    title,
    ageBand,
    learner: 'child',
    audience: 'kids',
    modality: 'recorded',
    primaryArea: null,
  }
}
const FAROL = '00000000-0000-4000-8000-000000000001'
const MOEDAS = '00000000-0000-4000-8000-000000000002'
const PAIS = '00000000-0000-4000-8000-000000000003'

class MemoryBandAuthoring implements BandAuthoringRepository {
  areas = new Map<string, LearningAreaView>(
    DEFAULT_LEARNING_AREAS.map((area, index) => [
      area.slug,
      { ...area, sortOrder: index * 10, archived: false },
    ]),
  )
  overrides = new Map<AgeBand, AgeBandSettingsOverride>()
  courses = new Map<string, BandCourseBrief>([
    [FAROL, curso(FAROL, 'A Chave do Farol', null)],
    [MOEDAS, curso(MOEDAS, 'Moedas no caminho', 'faisca')],
    [PAIS, { ...curso(PAIS, 'Autismo no dia a dia', null), learner: 'parents' }],
  ])
  supports = new Map<string, string>()
  markings = new Map<string, CourseBandMarkings>()
  async listAreas() {
    return [...this.areas.values()].sort((a, b) => a.sortOrder - b.sortOrder)
  }
  async findArea(slug: string) {
    return this.areas.get(slug) ?? null
  }
  async createArea(area: LearningAreaRecord) {
    if (this.areas.has(area.slug)) return false
    this.areas.set(area.slug, area)
    return true
  }
  async updateArea(area: LearningAreaRecord) {
    this.areas.set(area.slug, area)
  }
  async bandOverrides() {
    return new Map(this.overrides)
  }
  async patchBandOverride(band: AgeBand, patch: AgeBandSettingsPatch) {
    const current = this.overrides.get(band)
    const pick = <K extends keyof AgeBandSettingsOverride>(key: K) =>
      (patch[key] === undefined
        ? (current?.[key] ?? null)
        : patch[key]) as AgeBandSettingsOverride[K]
    this.overrides.set(band, {
      displayName: pick('displayName'),
      color: pick('color'),
      phrase: pick('phrase'),
      suggestedGrades: pick('suggestedGrades'),
      guideCourseId: pick('guideCourseId'),
    })
    return 'ok' as const
  }
  async coursesSupportedBy(id: string) {
    return [...this.supports.entries()]
      .filter(([, support]) => support === id)
      .flatMap(([dependent]) => {
        const course = this.courses.get(dependent)
        return course ? [course] : []
      })
  }
  tracksOutside = 0
  trackBands = new Map<string, AgeBand[]>()
  async kidsTrackBandsOfCourse(id: string) {
    return this.trackBands.get(id) ?? []
  }
  async tracksOutsideArea() {
    return this.tracksOutside
  }
  async coursesOutsideArea(
    slug: string,
    span: { fromBand: AgeBand; toBand: AgeBand; archived: boolean },
  ) {
    const order = AGE_BANDS
    return [...this.courses.values()].filter(
      (course) =>
        course.primaryArea === slug &&
        (span.archived ||
          (course.ageBand !== null &&
            (order.indexOf(course.ageBand) < order.indexOf(span.fromBand) ||
              order.indexOf(course.ageBand) > order.indexOf(span.toBand)))),
    ).length
  }
  async courseBrief(id: string) {
    return this.courses.get(id) ?? null
  }
  async courseMarkings(id: string) {
    const course = this.courses.get(id)
    if (!course) return null
    const marked = this.markings.get(id)
    return {
      course,
      allAges: marked?.allAges ?? false,
      primaryArea: marked?.primaryArea ?? null,
      supportCourseId: marked?.supportCourseId ?? null,
      courseCodes: marked?.bnccCodes ?? [],
      socioSkills: marked?.socioSkills ?? [],
      pedagogicalClassifications: marked?.pedagogicalClassifications,
      lessonRefs: [{ code: 'EF03CO02', text: 'Algoritmos com repetição', lessonPosition: 2 }],
    }
  }
  async saveCourseMarkings(id: string, markings: CourseBandMarkings) {
    this.markings.set(id, {
      ...markings,
      ...(markings.pedagogicalClassifications === undefined && this.markings.has(id)
        ? { pedagogicalClassifications: this.markings.get(id)?.pedagogicalClassifications }
        : {}),
    })
    const course = this.courses.get(id)
    if (course)
      this.courses.set(id, {
        ...course,
        ageBand: markings.ageBand,
        primaryArea: markings.primaryArea,
      })
    if (markings.supportCourseId) this.supports.set(id, markings.supportCourseId)
    else this.supports.delete(id)
    return 'ok' as const
  }
}

async function recusa(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn()
  } catch (error) {
    if (error instanceof BandAuthoringError) return `${error.code}: ${error.message}`
    throw error
  }
  throw new Error('não recusou')
}

const marcacoes = (extra: Partial<CourseBandMarkings> = {}): CourseBandMarkings => ({
  ageBand: 'explorador',
  allAges: false,
  primaryArea: 'criacao-de-jogos',
  supportCourseId: null,
  bnccCodes: [],
  socioSkills: [],
  ...extra,
})

describe('a autoria das faixas (T5)', () => {
  test('a classificação relativa à faixa é explícita, sobrevive ao cliente antigo e aceita retirar', async () => {
    const repo = new MemoryBandAuthoring()
    const service = new BandAuthoringService(repo)
    const entries = [pedagogicalClassification()]
    const saved = await service.updateCourseMarkings(
      FAROL,
      marcacoes({ pedagogicalClassifications: entries }),
    )
    expect(saved.pedagogicalClassifications).toEqual(entries)
    expect(
      (await service.updateCourseMarkings(FAROL, marcacoes())).pedagogicalClassifications,
    ).toEqual(entries)
    expect(
      await recusa(() =>
        service.updateCourseMarkings(
          FAROL,
          marcacoes({
            pedagogicalClassifications: [
              pedagogicalClassification({ difficulty: { from: 'advanced', to: 'basic' } }),
            ],
          }),
        ),
      ),
    ).toStartWith('BAND_AUTHORING_INVALID')
    expect(repo.markings.get(FAROL)?.pedagogicalClassifications).toEqual(entries)
    expect(
      (await service.updateCourseMarkings(FAROL, marcacoes({ pedagogicalClassifications: [] })))
        .pedagogicalClassifications,
    ).toEqual([])
  })

  test('as faixas: o padrão do core e só o que mudou; o guia precisa existir', async () => {
    const repo = new MemoryBandAuthoring()
    const service = new BandAuthoringService(repo)
    expect((await service.bands()).map((band) => band.displayName)).toContain('Explorador')
    const mudou = await service.updateBand(EQUIPE, 'explorador', {
      phrase: 'Seguir e explicar sequências curtas.',
      guideCourseId: FAROL,
    })
    expect([mudou.displayName, mudou.phrase, mudou.guideCourseId]).toEqual([
      'Explorador',
      'Seguir e explicar sequências curtas.',
      FAROL,
    ])
    // O que não veio fica como estava.
    expect((await service.updateBand(EQUIPE, 'explorador', { color: '#123456' })).phrase).toBe(
      'Seguir e explicar sequências curtas.',
    )
    expect(
      (await service.updateBand(EQUIPE, 'explorador', { guideCourseId: null })).guideCourseId,
    ).toBeNull()
    expect(
      await recusa(() =>
        service.updateBand(EQUIPE, 'explorador', {
          guideCourseId: '00000000-0000-4000-8000-0000000000ff',
        }),
      ),
    ).toStartWith('BAND_AUTHORING_INVALID')
    expect(
      await recusa(() => service.updateBand(EQUIPE, 'adulto', { color: '#123456' })),
    ).toStartWith('BAND_AUTHORING_NOT_FOUND')
  })

  test('as áreas: criar uma vez, mudar com as faixas conferidas, arquivar', async () => {
    const service = new BandAuthoringService(new MemoryBandAuthoring())
    const robotica = await service.createArea(EQUIPE, {
      slug: 'robotica',
      name: 'Robótica',
      fromBand: 'construtor',
      toBand: 'visionario',
      audience: 'learners',
    })
    expect(robotica.sortOrder).toBe(80)
    expect(
      await recusa(() =>
        service.createArea(EQUIPE, {
          slug: 'robotica',
          name: 'Outra',
          fromBand: 'faisca',
          toBand: 'faisca',
          audience: 'learners',
        }),
      ),
    ).toStartWith('BAND_AUTHORING_CONFLICT')
    expect(
      await recusa(() => service.updateArea(EQUIPE, 'robotica', { toBand: 'faisca' })),
    ).toStartWith('BAND_AUTHORING_INVALID')
    expect(
      await recusa(() => service.updateArea(EQUIPE, 'para-pais', { fromBand: 'faisca' })),
    ).toBe('BAND_AUTHORING_INVALID: As trilhas para pais ficam só na faixa Realizador.')
    expect((await service.updateArea(EQUIPE, 'robotica', { archived: true })).archived).toBe(true)
    expect(
      await recusa(() => service.updateArea(EQUIPE, 'nao-existe', { name: 'Xadrez' })),
    ).toStartWith('BAND_AUTHORING_NOT_FOUND')
  })

  test('as marcações do curso: área em uso que cobre a faixa, apoio anterior, pais à parte', async () => {
    const repo = new MemoryBandAuthoring()
    const service = new BandAuthoringService(repo)
    const view = await service.updateCourseMarkings(
      FAROL,
      marcacoes({
        supportCourseId: MOEDAS,
        bnccCodes: ['EF03CI02'],
        socioSkills: ['persistir-diante-do-erro'],
      }),
    )
    expect(view).toMatchObject({
      courseId: FAROL,
      ageBand: 'explorador',
      primaryArea: 'criacao-de-jogos',
      supportCourse: { id: MOEDAS, title: 'Moedas no caminho', ageBand: 'faisca' },
      socioSkills: ['persistir-diante-do-erro'],
    })
    expect(view.bncc.map((ref) => [ref.code, ref.from])).toEqual([
      ['EF03CI02', 'course'],
      ['EF03CO02', 'lessons'],
    ])
    for (const [torta, mensagem] of [
      [marcacoes({ ageBand: 'faisca', primaryArea: 'ciencias' }), 'Esta área não tem trilha'],
      [marcacoes({ primaryArea: 'para-pais' }), 'A área para pais é só'],
      [marcacoes({ supportCourseId: FAROL }), 'O curso de apoio é outro curso.'],
      [marcacoes({ ageBand: 'faisca', supportCourseId: MOEDAS }), 'faixa anterior'],
      [marcacoes({ ageBand: null, supportCourseId: MOEDAS }), 'faixa anterior'],
      [marcacoes({ primaryArea: 'nao-existe' }), 'Escolha uma área que está em uso.'],
    ] as const)
      expect(await recusa(() => service.updateCourseMarkings(FAROL, torta))).toContain(mensagem)
    await service.updateArea(EQUIPE, 'arte', { archived: true })
    expect(
      await recusa(() => service.updateCourseMarkings(FAROL, marcacoes({ primaryArea: 'arte' }))),
    ).toContain('em uso')
    // Curso para pais: Realizador e a área dos pais.
    expect(
      await recusa(() =>
        service.updateCourseMarkings(PAIS, marcacoes({ primaryArea: 'para-pais' })),
      ),
    ).toContain('Realizador')
    expect(
      (
        await service.updateCourseMarkings(
          PAIS,
          marcacoes({ ageBand: 'realizador', primaryArea: 'para-pais' }),
        )
      ).ageBand,
    ).toBe('realizador')
    expect(
      await recusa(() =>
        service.updateCourseMarkings(
          PAIS,
          marcacoes({ ageBand: 'realizador', primaryArea: 'criacao-de-jogos' }),
        ),
      ),
    ).toContain('área para pais')
    expect(
      await recusa(() => service.updateCourseMarkings(FAROL, { ...marcacoes(), extra: 1 })),
    ).toBe('BAND_AUTHORING_INVALID: Confira o pedido.')
    expect(
      await recusa(() =>
        service.updateCourseMarkings(FAROL, marcacoes({ bnccCodes: ['EF99XX99'] })),
      ),
    ).toBe('BAND_AUTHORING_INVALID: Habilidade fora do catálogo da BNCC.')
    expect(
      await recusa(() => service.courseMarkings('00000000-0000-4000-8000-0000000000ff')),
    ).toStartWith('BAND_AUTHORING_NOT_FOUND')
  })

  test('revisão: voltar ao padrão, área em uso, apoio dos dois lados, pais e id em maiúsculas', async () => {
    const repo = new MemoryBandAuthoring()
    const service = new BandAuthoringService(repo)
    await service.updateBand(EQUIPE, 'faisca', { displayName: 'Faiscas', color: '#123456' })
    const padrao = await service.updateBand(EQUIPE, 'faisca', { displayName: null })
    expect([padrao.displayName, padrao.color]).toEqual(['Faísca', '#123456'])
    expect(
      await recusa(() => service.updateBand(EQUIPE, 'adulto', { color: '#123456' })),
    ).toStartWith('BAND_AUTHORING_NOT_FOUND')
    // Moedas (Faísca) apoia o Farol (Explorador): Moedas não pode subir para o Explorador.
    await service.updateCourseMarkings(FAROL.toUpperCase(), marcacoes({ supportCourseId: MOEDAS }))
    expect(
      await recusa(() =>
        service.updateCourseMarkings(MOEDAS, marcacoes({ ageBand: 'explorador' })),
      ),
    ).toStartWith('BAND_AUTHORING_CONFLICT: 1 curso usa este como apoio')
    // Arte com um curso da Faísca não estreita nem arquiva.
    await service.updateCourseMarkings(
      MOEDAS,
      marcacoes({ ageBand: 'faisca', primaryArea: 'arte' }),
    )
    expect(
      await recusa(() => service.updateArea(EQUIPE, 'arte', { fromBand: 'explorador' })),
    ).toStartWith('BAND_AUTHORING_CONFLICT: 1 curso tem esta área')
    expect(await recusa(() => service.updateArea(EQUIPE, 'arte', { archived: true }))).toStartWith(
      'BAND_AUTHORING_CONFLICT',
    )
    // A área que já estava no curso continua mesmo arquivada (aqui, depois de tirar o curso dela).
    repo.areas.set('arte', { ...(repo.areas.get('arte') as LearningAreaView), archived: true })
    expect(
      (
        await service.updateCourseMarkings(
          MOEDAS,
          marcacoes({ ageBand: 'faisca', primaryArea: 'arte', socioSkills: ['pedir-ajuda'] }),
        )
      ).socioSkills,
    ).toEqual(['pedir-ajuda'])
    // Apoio de outro aplicativo ou ao vivo não serve.
    repo.courses.set(MOEDAS, { ...curso(MOEDAS, 'Moedas', 'faisca'), modality: 'live' })
    expect(
      await recusa(() =>
        service.updateCourseMarkings(FAROL, marcacoes({ supportCourseId: MOEDAS })),
      ),
    ).toContain('curso gravado do mesmo aplicativo')
    // O curso numa trilha do Construtor não muda de faixa (a não ser "para todas as idades").
    repo.courses.set(FAROL, curso(FAROL, 'A Chave do Farol', 'construtor'))
    repo.trackBands.set(FAROL, ['construtor'])
    expect(
      await recusa(() =>
        service.updateCourseMarkings(FAROL, marcacoes({ ageBand: 'inventor', primaryArea: null })),
      ),
    ).toContain('trilha da faixa construtor')
    expect(
      (
        await service.updateCourseMarkings(
          FAROL,
          marcacoes({ ageBand: 'inventor', primaryArea: null, allAges: true }),
        )
      ).allAges,
    ).toBe(true)
    // Curso para pais não entra em "Para todas as idades".
    expect(
      await recusa(() =>
        service.updateCourseMarkings(
          PAIS,
          marcacoes({ ageBand: 'realizador', primaryArea: 'para-pais', allAges: true }),
        ),
      ),
    ).toContain('Para todas as idades')
  })

  test('a migração grava exatamente as áreas padrão do core', () => {
    const sql = readFileSync(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0297_band_authoring.sql',
      ),
      'utf8',
    )
    const rows = [
      ...sql.matchAll(/\('([a-z0-9-]+)', '([^']+)', '(\w+)', '(\w+)', '(\w+)', (\d+)\)/g),
    ].map(([, slug, name, fromBand, toBand, audience]) => ({
      slug,
      name,
      fromBand,
      toBand,
      audience,
    }))
    expect(rows).toEqual(DEFAULT_LEARNING_AREAS.map((area) => ({ ...area })))
  })
})
