import { describe, expect, test } from 'bun:test'
import {
  SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED,
  type SchoolWorkshopCourseView,
  schoolWorkshopCourseFormats,
  schoolWorkshopLessonsOf,
  schoolWorkshopOfferingIssue,
  schoolWorkshopOfferingPatchIssue,
} from '../src/institutions'

const curso: SchoolWorkshopCourseView = {
  courseId: 'c1',
  slug: 'jogos',
  title: 'Jogos ao vivo',
  description: '',
  lessons: [
    { id: 'a1', title: 'Aula 1' },
    { id: 'a2', title: 'Aula 2' },
    { id: 'a3', title: 'Aula 3' },
  ],
  formats: schoolWorkshopCourseFormats(null),
  onsiteIssue: null,
}
const valida = {
  courseId: 'c1',
  format: 'onsite',
  title: 'Oficina de jogos do 5º ano',
  logistics: 'Sala de informática, tablets carregados.',
  lessonIds: ['a1', 'a3'],
}
const contrato = ['onsite', 'classroom'] as const

describe('a oferta das oficinas da escola', () => {
  test('os formatos do curso: o presencial só com a qualificação no tablet', () => {
    expect(schoolWorkshopCourseFormats(null)).toEqual(['onsite', 'guided_group', 'classroom'])
    expect(schoolWorkshopCourseFormats('qualifique')).toEqual(['guided_group', 'classroom'])
  })

  test('a régua da oferta nova: conteúdo publicado, formato do curso e do contrato, recorte em ordem', () => {
    expect(schoolWorkshopOfferingIssue(valida, curso, contrato)).toBeNull()
    const semTablet = {
      ...curso,
      formats: schoolWorkshopCourseFormats(
        'Antes da turma presencial, qualifique no tablet: Pinta.',
      ),
      onsiteIssue: 'Antes da turma presencial, qualifique no tablet: Pinta.',
    }
    const recusas: [unknown, SchoolWorkshopCourseView | null, string][] = [
      [{ ...valida, blocks: [{ kind: 'studio' }] }, curso, SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED],
      [{ ...valida, parts: ['p1'] }, curso, SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED],
      [valida, null, 'Este curso não está disponível para as oficinas da escola.'],
      [{ ...valida, format: 'guided_group' }, curso, 'O contrato da escola não tem este formato.'],
      [valida, semTablet, 'Antes da turma presencial, qualifique no tablet: Pinta.'],
      [{ ...valida, title: 'Oi' }, curso, 'O título tem de 3 a 120 letras.'],
      [{ ...valida, logistics: 'x'.repeat(1001) }, curso, 'As orientações têm até 1000 letras.'],
      [{ ...valida, lessonIds: [] }, curso, 'Escolha as aulas do curso que entram na oficina.'],
      [{ ...valida, lessonIds: ['a9'] }, curso, 'Escolha as aulas do curso que entram na oficina.'],
      [
        { ...valida, lessonIds: ['a1', 'a1'] },
        curso,
        'Escolha as aulas do curso que entram na oficina.',
      ],
      [{ ...valida, lessonIds: ['a3', 'a1'] }, curso, 'As aulas seguem a ordem do curso.'],
    ]
    for (const [input, fonte, frase] of recusas)
      expect(schoolWorkshopOfferingIssue(input, fonte, contrato)).toBe(frase)
  })

  test('a mudança: versão obrigatória, o curso não muda e o recorte segue a régua', () => {
    expect(
      schoolWorkshopOfferingPatchIssue({ version: 2, title: 'Novo título' }, curso, contrato),
    ).toBeNull()
    expect(schoolWorkshopOfferingPatchIssue({ title: 'Novo título' }, curso, contrato)).toBe(
      'Abra a oficina de novo antes de mudar.',
    )
    expect(schoolWorkshopOfferingPatchIssue({ version: 1, courseId: 'c2' }, curso, contrato)).toBe(
      SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED,
    )
    expect(
      schoolWorkshopOfferingPatchIssue({ version: 1, lessonIds: ['a2', 'a1'] }, curso, contrato),
    ).toBe('As aulas seguem a ordem do curso.')
    expect(schoolWorkshopLessonsOf(['a3', 'a1'], curso).map((l) => l.id)).toEqual(['a1', 'a3'])
  })
})
