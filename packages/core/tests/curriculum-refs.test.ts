import { describe, expect, test } from 'bun:test'
import {
  LESSON_CURRICULUM_REF_CODE,
  LESSON_CURRICULUM_REF_MAX,
  parseLessonCurriculumRefs,
} from '../src/learning/curriculum-refs'

// Sistema Zero Escola, lote E6: as referências da BNCC de cada aula (a régua do Admin e do Members).

describe('as referências da BNCC', () => {
  test('o código segue a BNCC (educação infantil, fundamental e médio)', () => {
    for (const ok of ['EF05MA01', 'EF15LP03', 'EF67EF01', 'EM13MAT101', 'EM13LGG703', 'EI03ET01'])
      expect(LESSON_CURRICULUM_REF_CODE.test(ok)).toBe(true)
    for (const bad of ['EF5MA01', 'XX05MA01', 'EF05M01', 'ef05ma01', 'EF05MA1', 'EF05MAAA01'])
      expect(LESSON_CURRICULUM_REF_CODE.test(bad)).toBe(false)
  })

  test('normaliza o código e o texto, e recusa com a frase do problema', () => {
    expect(
      parseLessonCurriculumRefs([{ code: ' ef05 ma01 ', text: '  Ler   números.  ' }]),
    ).toEqual({ refs: [{ code: 'EF05MA01', text: 'Ler números.' }] })
    expect(parseLessonCurriculumRefs([])).toEqual({ refs: [] })
    const errors = [
      parseLessonCurriculumRefs('lista'),
      parseLessonCurriculumRefs([{ code: 'EF05MA1', text: 'Texto válido' }]),
      parseLessonCurriculumRefs([
        { code: 'EF05MA01', text: 'Texto válido' },
        { code: 'ef05ma01', text: 'Outro texto' },
      ]),
      parseLessonCurriculumRefs([{ code: 'EF05MA01', text: 'ab' }]),
      parseLessonCurriculumRefs([{ code: 'EF05MA01', text: 'x'.repeat(601) }]),
      parseLessonCurriculumRefs(
        Array.from({ length: LESSON_CURRICULUM_REF_MAX + 1 }, (_, i) => ({
          code: `EF05MA${String(i).padStart(2, '0')}`,
          text: 'Texto válido',
        })),
      ),
    ]
    for (const result of errors) {
      expect('error' in result).toBe(true)
      if ('error' in result) expect(result.error).not.toContain('—')
    }
  })
})
