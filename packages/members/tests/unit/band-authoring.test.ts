import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type AgeBandSettingsOverride,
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

const EQUIPE = { userId: '00000000-0000-4000-8000-0000000000ee' }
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
    [FAROL, { id: FAROL, title: 'A Chave do Farol', ageBand: null, learner: 'child' }],
    [MOEDAS, { id: MOEDAS, title: 'Moedas no caminho', ageBand: 'faisca', learner: 'child' }],
    [PAIS, { id: PAIS, title: 'Autismo no dia a dia', ageBand: null, learner: 'parents' }],
  ])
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
  async saveBandOverride(band: AgeBand, override: AgeBandSettingsOverride) {
    this.overrides.set(band, override)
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
      lessonRefs: [{ code: 'EF03CO02', text: 'Algoritmos com repetição', lessonPosition: 2 }],
    }
  }
  async saveCourseMarkings(id: string, markings: CourseBandMarkings) {
    this.markings.set(id, markings)
    const course = this.courses.get(id)
    if (course) this.courses.set(id, { ...course, ageBand: markings.ageBand })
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
    ).toStartWith('BAND_AUTHORING_INVALID')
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

  test('a migração grava exatamente as áreas padrão do core', () => {
    const sql = readFileSync(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0292_band_authoring.sql',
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
