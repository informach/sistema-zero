import { describe, expect, test } from 'bun:test'
import {
  isLessonBrief,
  LESSON_BRIEF_LIMITS,
  lessonBriefFromForm,
  lessonBriefIssue,
  lessonBriefView,
} from './lesson-brief'

describe('lessonBriefIssue', () => {
  test('ausente e completo passam', () => {
    expect(lessonBriefIssue(undefined)).toBeNull()
    expect(
      lessonBriefIssue({
        publico: 'A turma do 6º ano, no tablet',
        criterios: ['Dá para ver à noite', 'Parece que protege'],
        pedirTeste: true,
      }),
    ).toBeNull()
    expect(lessonBriefIssue({ publico: 'Colegas' })).toBeNull()
    expect(lessonBriefIssue({ criterios: ['Um'] })).toBeNull()
    expect(lessonBriefIssue({ pedirTeste: true })).toBeNull()
  })

  test('forma torta, chave desconhecida ou vazia', () => {
    for (const raw of [null, 'texto', 3, ['a']])
      expect(lessonBriefIssue(raw)).toBe('A proposta da parte está inválida.')
    expect(lessonBriefIssue({ objetivo: 'x' })).toContain('desconhecidos')
    expect(lessonBriefIssue({})).toBe('A proposta da parte está vazia.')
  })

  test('público numa linha, aparado e no teto', () => {
    for (const publico of ['', ' turma', 'turma ', 'a\nb', 7])
      expect(lessonBriefIssue({ publico })).toContain('público numa linha')
    expect(lessonBriefIssue({ publico: 'x'.repeat(LESSON_BRIEF_LIMITS.publico) })).toBeNull()
    expect(lessonBriefIssue({ publico: 'x'.repeat(LESSON_BRIEF_LIMITS.publico + 1) })).toContain(
      `${LESSON_BRIEF_LIMITS.publico} caracteres`,
    )
  })

  test('critérios: lista com até seis, cada um numa linha, sem repetir', () => {
    expect(lessonBriefIssue({ criterios: [] })).toContain('pelo menos um')
    expect(lessonBriefIssue({ criterios: 'um' })).toContain('pelo menos um')
    const sete = Array.from({ length: LESSON_BRIEF_LIMITS.criterios + 1 }, (_, i) => `C${i}`)
    expect(lessonBriefIssue({ criterios: sete })).toContain(`${LESSON_BRIEF_LIMITS.criterios}`)
    for (const criterio of ['', ' a', 'a\tb', 1])
      expect(lessonBriefIssue({ criterios: [criterio] })).toContain('cada critério')
    expect(
      lessonBriefIssue({ criterios: ['x'.repeat(LESSON_BRIEF_LIMITS.criterio + 1)] }),
    ).toContain(`${LESSON_BRIEF_LIMITS.criterio} caracteres`)
    expect(lessonBriefIssue({ criterios: ['Claro', 'claro'] })).toBe(
      'Os critérios não podem se repetir.',
    )
  })

  test('pedirTeste só ligado', () => {
    for (const pedirTeste of [false, 'sim', 1])
      expect(lessonBriefIssue({ pedirTeste })).toContain('só pode estar ligado')
  })
})

describe('isLessonBrief e lessonBriefView', () => {
  test('a tela recebe o objetivo e o brief, ou só o objetivo', () => {
    expect(isLessonBrief(undefined)).toBe(false)
    expect(isLessonBrief({ pedirTeste: true })).toBe(true)
    const criterios = ['Dá para ver']
    const vista = lessonBriefView('  Guardiã da ilha  ', {
      publico: 'Colegas',
      criterios,
      pedirTeste: true,
    })
    expect(vista).toEqual({
      objetivo: 'Guardiã da ilha',
      publico: 'Colegas',
      criterios: ['Dá para ver'],
      pedirTeste: true,
    })
    // Cópia: mexer na vista não mexe no bloco.
    expect(vista.criterios).not.toBe(criterios)
    for (const torto of [undefined, null, { publico: ' x' }, { outra: 1 }])
      expect(lessonBriefView('Parte', torto)).toEqual({
        objetivo: 'Parte',
        publico: '',
        criterios: [],
        pedirTeste: false,
      })
  })
})

describe('lessonBriefFromForm', () => {
  test('apara, tira vazios e repetidos, corta no teto', () => {
    const brief = lessonBriefFromForm({
      publico: '  A turma \n do 6º ano ',
      criterios: `Dá para ver\n\n  dá  para ver \nParece que protege\n${'c'.repeat(200)}\nC4\nC5\nC6\nC7`,
      pedirTeste: true,
    })
    expect(brief?.publico).toBe('A turma do 6º ano')
    expect(brief?.criterios).toEqual([
      'Dá para ver',
      'Parece que protege',
      'c'.repeat(LESSON_BRIEF_LIMITS.criterio),
      'C4',
      'C5',
      'C6',
    ])
    expect(brief?.pedirTeste).toBe(true)
    expect(lessonBriefIssue(brief)).toBeNull()
  })

  test('nada preenchido = sem a chave', () => {
    expect(lessonBriefFromForm({ publico: '  ', criterios: '\n \n', pedirTeste: false })).toBe(
      undefined,
    )
    expect(lessonBriefFromForm({ publico: '', criterios: '', pedirTeste: true })).toEqual({
      pedirTeste: true,
    })
  })
})
