import { describe, expect, test } from 'bun:test'
import { childSkillsView } from '../../src/domain/learning/skill-practice'
import type { SkillFacts } from '../../src/domain/ports/learning-repository.port'

// Mapa de habilidades (Famílias e Escolas, lote 6): a soma das partes concluídas e dos objetivos
// cumpridos que a aula marca, na semana e no mês, e o fato da habilidade da semana.

const L1 = 'aaaaaaaa-0000-4000-8000-000000000001'
const L2 = 'aaaaaaaa-0000-4000-8000-000000000002'
const weekFrom = new Date('2026-11-23T03:00:00Z')
const monthFrom = new Date('2026-11-01T03:00:00Z')
const at = (iso: string) => new Date(iso)

const lessons: SkillFacts['lessons'] = [
  {
    lessonId: L1,
    lessonTitle: 'Nave Contra Asteroides, aula 5',
    sections: [
      { id: 's-plano', skills: ['planejar', 'dividir'] },
      {
        id: 's-nave',
        completion: {
          version: 1,
          blockIds: [],
          projectChecks: [
            { id: 'nave', label: 'Faça a nave atirar', skills: ['testar'] },
            { id: 'sem-marca', label: 'Mude a cor' },
          ],
        },
      },
      { id: 's-livre' },
    ] as never,
  },
  {
    lessonId: L2,
    lessonTitle: 'A Chave do Farol, aula 4',
    sections: [{ id: 's-passos', skills: ['passos'] }] as never,
  },
]

describe('childSkillsView', () => {
  test('conta partes e objetivos marcados, cada objetivo só na primeira vez que passa', () => {
    const view = childSkillsView(
      {
        lessons,
        completions: [
          { lessonId: L1, sectionId: 's-plano', completedAt: at('2026-11-24T12:00:00Z') },
          { lessonId: L1, sectionId: 's-livre', completedAt: at('2026-11-24T12:00:00Z') },
          { lessonId: L2, sectionId: 's-passos', completedAt: at('2026-11-10T12:00:00Z') },
        ],
        verifications: [
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-05T10:00:00Z'),
            results: [{ checkId: 'nave', passed: true }],
          },
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-24T10:00:00Z'),
            results: [{ checkId: 'nave', passed: false }],
          },
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-24T10:05:00Z'),
            results: [{ checkId: 'nave', passed: false }],
          },
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-24T10:10:00Z'),
            results: [
              { checkId: 'nave', passed: true },
              { checkId: 'sem-marca', passed: true },
            ],
          },
          // Verificar de novo um objetivo que já passou não soma outra vez.
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-25T10:00:00Z'),
            results: [{ checkId: 'nave', passed: true }],
          },
        ],
        passedBefore: [],
      },
      { weekFrom, monthFrom },
    )
    // "nave" passou pela primeira vez no dia 5: conta no mês e não na semana.
    expect(view.week).toEqual([
      { skill: 'planejar', count: 1 },
      { skill: 'dividir', count: 1 },
    ])
    expect(view.month).toEqual([
      { skill: 'planejar', count: 1 },
      { skill: 'dividir', count: 1 },
      { skill: 'passos', count: 1 },
      { skill: 'testar', count: 1 },
    ])
    // A mais praticada na semana é "planejar" (empate segue a ordem da lista), contada por partes.
    expect(view.highlight).toEqual({
      skill: 'planejar',
      kind: 'sections',
      count: 1,
      lessonTitle: 'Nave Contra Asteroides, aula 5',
    })
  })

  test('o fato do objetivo conta as verificações da parte até passar', () => {
    const view = childSkillsView(
      {
        lessons,
        completions: [],
        verifications: [1, 2, 3].map((n) => ({
          lessonId: L1,
          sectionId: 's-nave',
          createdAt: at(`2026-11-24T10:0${n}:00Z`),
          results: [{ checkId: 'nave', passed: n === 3 }],
        })),
        passedBefore: [],
      },
      { weekFrom, monthFrom },
    )
    expect(view.week).toEqual([{ skill: 'testar', count: 1 }])
    expect(view.highlight).toEqual({
      skill: 'testar',
      kind: 'objective',
      label: 'Faça a nave atirar',
      attempts: 3,
      lessonTitle: 'Nave Contra Asteroides, aula 5',
    })
  })

  test('sem nada marcado praticado, as listas vêm vazias e não há fato', () => {
    const view = childSkillsView(
      {
        lessons,
        completions: [
          { lessonId: L1, sectionId: 's-livre', completedAt: at('2026-11-24T12:00:00Z') },
        ],
        verifications: [
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-24T10:00:00Z'),
            results: [{ checkId: 'sem-marca', passed: true }],
          },
        ],
        passedBefore: [],
      },
      { weekFrom, monthFrom },
    )
    expect(view).toEqual({ week: [], month: [], highlight: null })
  })

  test('reabrir um projeto antigo e verificar não conta de novo o objetivo cumprido antes', () => {
    const view = childSkillsView(
      {
        lessons,
        completions: [],
        verifications: [
          {
            lessonId: L1,
            sectionId: 's-nave',
            createdAt: at('2026-11-24T10:00:00Z'),
            results: [{ checkId: 'nave', passed: true }],
          },
        ],
        passedBefore: [{ lessonId: L1, sectionId: 's-nave', checkId: 'nave' }],
      },
      { weekFrom, monthFrom },
    )
    expect(view).toEqual({ week: [], month: [], highlight: null })
  })
})
