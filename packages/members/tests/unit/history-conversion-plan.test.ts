import { describe, expect, test } from 'bun:test'
import {
  HISTORY_CONVERSION_TABLES,
  type HistoryConversionCourse,
  planHistoryRow,
} from '../../src/domain/journey-unification/history-conversion'

const spec = (table: string) => {
  const found = HISTORY_CONVERSION_TABLES.find((entry) => entry.table === table)
  if (!found) throw new Error(`Tabela sem especificação: ${table}`)
  return found
}

const course: HistoryConversionCourse = {
  legacyCourseId: 'c-legado',
  canonicalCourseId: 'c-canonico',
  maps: {
    modules: {},
    lessons: { 'a-legado': 'a-canonico' },
    blocks: { 'b-legado': 'b-canonico' },
    sections: { 's-legado': 's-canonico' },
    attachments: { 'x-legado': 'x-canonico' },
  },
  ambiguousLegacyIds: {
    modules: [],
    lessons: [],
    blocks: ['b-duplo'],
    sections: [],
    attachments: [],
  },
}

/** Jornada única (J5): só a prova de equivalência decide o novo endereço de cada fato. */
describe('plano da conversão do histórico (J5)', () => {
  test('troca os ids da cópia pelos canônicos, inclusive o curso', () => {
    expect(
      planHistoryRow(
        { lesson_id: 'a-legado', block_id: 'b-legado', course_id: 'c-legado' },
        spec('studio_submissions'),
        course,
      ),
    ).toEqual({
      kind: 'convert',
      changes: { lesson_id: 'a-canonico', block_id: 'b-canonico', course_id: 'c-canonico' },
    })
  })

  test('fato já no canônico, ou com coluna nula, fica como está', () => {
    expect(
      planHistoryRow(
        { lesson_id: 'a-canonico', section_id: null },
        spec('lesson_navigation'),
        course,
      ),
    ).toEqual({ kind: 'unchanged' })
  })

  test('id sem mapa ou com duas origens fica pendente, sem chute', () => {
    expect(
      planHistoryRow(
        { lesson_id: 'a-sumiu', course_id: 'c-legado' },
        spec('lesson_completions'),
        course,
      ),
    ).toEqual({ kind: 'pending', reason: 'unmapped', column: 'lesson_id' })
    expect(
      planHistoryRow(
        { lesson_id: 'a-legado', block_id: 'b-duplo' },
        spec('lesson_block_progress'),
        course,
      ),
    ).toEqual({ kind: 'pending', reason: 'ambiguous', column: 'block_id' })
  })

  test('toda tabela tem a coluna do sujeito fora dos ids convertidos e a chave entre as colunas', () => {
    for (const entry of HISTORY_CONVERSION_TABLES) {
      expect(Object.keys(entry.columns)).not.toContain(entry.subject)
      for (const column of entry.key) expect(Object.keys(entry.columns)).toContain(column)
    }
  })
})
