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
      const converted = [
        ...Object.keys(entry.columns),
        ...(entry.byType ? [entry.byType.column] : []),
      ]
      expect(converted).not.toContain(entry.subject)
      for (const column of entry.key) expect(converted).toContain(column)
    }
  })

  test('a origem do XP segue o tipo do evento; a derivada fica pendente', () => {
    const xp = spec('xp_events')
    expect(
      planHistoryRow({ source_type: 'lesson_complete', source_id: 'a-legado' }, xp, course),
    ).toEqual({
      kind: 'convert',
      changes: { source_id: 'a-canonico' },
    })
    expect(
      planHistoryRow({ source_type: 'course_complete', source_id: 'c-legado' }, xp, course),
    ).toEqual({
      kind: 'convert',
      changes: { source_id: 'c-canonico' },
    })
    expect(
      planHistoryRow({ source_type: 'mission_reward', source_id: 'qualquer' }, xp, course),
    ).toEqual({
      kind: 'unchanged',
    })
    expect(
      planHistoryRow({ source_type: 'objective_extra', source_id: 'derivado' }, xp, course),
    ).toEqual({
      kind: 'pending',
      reason: 'derived',
      column: 'source_id',
    })
  })

  test('o certificado antigo sem tipo, numa cópia adulta, ganha o tipo do adulto', () => {
    const certificates = spec('certificates_issued')
    expect(
      planHistoryRow({ course_id: 'c-legado', subject_kind: null }, certificates, course),
    ).toEqual({
      kind: 'convert',
      changes: { course_id: 'c-canonico', subject_kind: 'adult_account' },
    })
    expect(
      planHistoryRow(
        { course_id: 'c-legado', subject_kind: 'adult_account' },
        certificates,
        course,
      ),
    ).toEqual({ kind: 'convert', changes: { course_id: 'c-canonico' } })
  })
})
