import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import {
  AgeBandSettingsPatchSchema,
  ageBandSettingsView,
  ageBandSettingsViews,
  bandCoverageView,
  CourseBandMarkingsSchema,
  DEFAULT_LEARNING_AREAS,
  effectiveCourseBncc,
  LearningAreaCreateSchema,
  LearningAreaPatchSchema,
  learningAreaCoversBand,
  learningAreaSpanIssue,
} from './index'

describe('áreas', () => {
  test('as padrão têm slug válido, sem repetir, e só "Para pais" é dos pais', () => {
    const slugs = DEFAULT_LEARNING_AREAS.map((area) => area.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const area of DEFAULT_LEARNING_AREAS) {
      expect(LearningAreaCreateSchema.safeParse(area).success).toBe(true)
      expect(learningAreaSpanIssue(area)).toBeNull()
    }
    expect(DEFAULT_LEARNING_AREAS.filter((area) => area.audience === 'parents')).toEqual([
      expect.objectContaining({ slug: 'para-pais', fromBand: 'realizador' }),
    ])
  })

  test('faixas fora de ordem, pais fora do Realizador e slug torto são recusados', () => {
    const base = {
      slug: 'robotica',
      name: 'Robótica',
      fromBand: 'construtor',
      toBand: 'visionario',
      audience: 'learners',
    }
    expect(LearningAreaCreateSchema.safeParse(base).success).toBe(true)
    for (const torta of [
      { ...base, fromBand: 'visionario', toBand: 'construtor' },
      { ...base, audience: 'parents' },
      { ...base, slug: 'Robótica' },
      { ...base, extra: 1 },
    ])
      expect(LearningAreaCreateSchema.safeParse(torta).success).toBe(false)
    expect(LearningAreaPatchSchema.safeParse({}).success).toBe(false)
    expect(LearningAreaPatchSchema.safeParse({ archived: true }).success).toBe(true)
    const ciencias = DEFAULT_LEARNING_AREAS.find((area) => area.slug === 'ciencias')
    if (!ciencias) throw new Error('sem ciências')
    expect([
      learningAreaCoversBand(ciencias, 'faisca'),
      learningAreaCoversBand(ciencias, 'inventor'),
    ]).toEqual([false, true])
  })
})

describe('configurações das faixas', () => {
  test('o padrão vem do core; o banco guarda só o que mudou', () => {
    expect(ageBandSettingsView('explorador', null)).toEqual({
      band: 'explorador',
      displayName: 'Explorador',
      ageLabel: '7 e 8 anos',
      minAge: 7,
      maxAge: 8,
      color: '#0b6b74',
      phrase:
        'Ajudar a criança a seguir, alterar e explicar pequenas sequências, mantendo apoio visual e oral.',
      suggestedGrades: ['ef2', 'ef3'],
      guideCourseId: null,
    })
    const views = ageBandSettingsViews(
      new Map([
        [
          'faisca',
          {
            displayName: 'Faiscas',
            color: null,
            phrase: null,
            suggestedGrades: null,
            guideCourseId: null,
          },
        ],
      ]),
    )
    expect(views.map((view) => view.band)).toEqual([...AGE_BANDS])
    expect(views[0]?.displayName).toBe('Faiscas')
    expect(views[0]?.color).toBe('#a34a00')
  })

  test('o pedido de mudança é estrito', () => {
    expect(AgeBandSettingsPatchSchema.safeParse({ color: '#0B6B74' }).success).toBe(false)
    expect(AgeBandSettingsPatchSchema.safeParse({ suggestedGrades: ['ef1', 'ef1'] }).success).toBe(
      false,
    )
    expect(AgeBandSettingsPatchSchema.safeParse({ guideCourseId: null }).success).toBe(true)
    expect(AgeBandSettingsPatchSchema.safeParse({}).success).toBe(false)
  })
})

describe('marcações do curso', () => {
  const marcacoes = {
    ageBand: 'explorador',
    allAges: false,
    primaryArea: 'criacao-de-jogos',
    supportCourseId: null,
    bnccCodes: ['EF03CI02'],
    socioSkills: ['persistir-diante-do-erro'],
  }

  test('só habilidades do catálogo, sem repetir', () => {
    expect<unknown>(CourseBandMarkingsSchema.parse(marcacoes)).toEqual(marcacoes)
    for (const torta of [
      { ...marcacoes, bnccCodes: ['EF99XX99'] },
      { ...marcacoes, bnccCodes: ['EF03CI02', 'EF03CI02'] },
      { ...marcacoes, socioSkills: ['pedir-ajuda', 'pedir-ajuda'] },
      { ...marcacoes, primaryArea: 'Arte' },
    ])
      expect(CourseBandMarkingsSchema.safeParse(torta).success).toBe(false)
  })

  test('a BNCC efetiva: a do curso primeiro, depois as das aulas sem repetir', () => {
    const bncc = effectiveCourseBncc(
      ['EF03CI02'],
      [
        { code: 'EF03CO02', text: 'Criar e simular algoritmos', lessonPosition: 3 },
        { code: 'EF03CO02', text: 'Criar e simular algoritmos', lessonPosition: 2 },
        { code: 'EF03CI02', text: 'outro texto', lessonPosition: 1 },
      ],
    )
    expect(bncc.map((ref) => [ref.code, ref.from, ref.lessons])).toEqual([
      ['EF03CI02', 'course', []],
      ['EF03CO02', 'lessons', [2, 3]],
    ])
    expect(bncc[0]?.text.length).toBeGreaterThan(10)
  })
})

describe('cobertura da BNCC por faixa', () => {
  test('cada habilidade dos anos da faixa com os itens que a trabalham; fora da faixa não conta', () => {
    const view = bandCoverageView('explorador', [
      {
        kind: 'course',
        id: 'farol',
        title: 'A Chave do Farol',
        bnccCodes: ['EF03CO01', 'EF03CO02', 'EF09MA01'],
        socioSkills: ['persistir-diante-do-erro'],
      },
      {
        kind: 'course',
        id: 'farol',
        title: 'A Chave do Farol',
        bnccCodes: ['EF03CO02'],
        socioSkills: [],
      },
      {
        kind: 'activity',
        id: 'robo',
        title: 'Caminho do robô',
        bnccCodes: ['EF03CO02'],
        socioSkills: [],
      },
    ])
    const computacao = view.components.find((component) =>
      component.skills.some((skill) => skill.code === 'EF03CO02'),
    )
    expect(computacao?.skills.find((skill) => skill.code === 'EF03CO02')?.items).toEqual([
      { kind: 'course', id: 'farol', title: 'A Chave do Farol' },
      { kind: 'activity', id: 'robo', title: 'Caminho do robô' },
    ])
    expect(computacao?.covered).toBe(2)
    expect(
      view.components
        .flatMap((component) => component.skills)
        .some((skill) => skill.code === 'EF09MA01'),
    ).toBe(false)
    expect(
      view.socio.find((item) => item.skill === 'persistir-diante-do-erro')?.items,
    ).toHaveLength(1)
    expect(view.socio).toHaveLength(6)
  })

  test('na Faísca, a Educação Infantil e o Ensino Fundamental ficam em grupos separados', () => {
    const view = bandCoverageView('faisca', [])
    const keys = view.components.map((component) => component.component)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys.some((key) => key.startsWith('EI:'))).toBe(true)
    expect(keys.some((key) => key.startsWith('EF:'))).toBe(true)
    for (const component of view.components)
      expect(
        component.skills.every((skill) => skill.code.startsWith(component.component.slice(0, 2))),
      ).toBe(true)
  })
})
