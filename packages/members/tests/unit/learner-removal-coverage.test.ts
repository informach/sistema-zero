import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core'
import { MEMBERS_LEARNER_COVERAGE } from '../../src/infrastructure/persistence/drizzle/learner-removal-coverage'
import * as schema from '../../src/infrastructure/persistence/drizzle/schema'

/**
 * Exclusão definitiva do perfil da criança: toda tabela do members com coluna de pessoa tem de
 * estar classificada. Sem isso, uma tabela nova ficaria para trás calada e a finalização apagaria
 * o perfil no Auth mesmo assim (revisão do lote 3, 06/12/2026).
 */
const DIR = path.join(import.meta.dir, '../../src/infrastructure/persistence/drizzle')
const PERSON = new Set([
  'user_id',
  'profile_id',
  'learner_id',
  'subject_id',
  'writer_profile_id',
  'institution_profile_id',
  'actor_id',
  'author_id',
  'owner_id',
  'account_id',
  'game_profile_id',
  'requested_by',
  'created_by',
  'assignee_profile_id',
  // Lote M: os dois perfis da junção do perfil da escola no da família.
  'source_profile_id',
  'target_profile_id',
])
/** Colunas que guardam a linha inteira de outra tabela (um livro com `to_jsonb`): dado de pessoa. */
const ROW_COPY = new Set(['original'])
/** Apagadas em cascata pela tabela-mãe (a renovação do vínculo revisado sai com o vínculo, lote V7a). */
const CASCADED = new Set([
  'teacher_messages',
  'learning_conversation_messages',
  'pedagogical_observations',
  'creation_subject_binding_renewals',
])

/** As tabelas do `schema.ts`: as que o Drizzle migra (arquivos soltos de esquema não existem no banco). */
function membersTables() {
  const found = new Map<string, string[]>()
  for (const value of Object.values(schema))
    if (value instanceof PgTable) {
      const config = getTableConfig(value)
      if (config.schema === 'members')
        found.set(
          config.name,
          config.columns.map((column) => column.name),
        )
    }
  return found
}

describe('exclusão da criança: cobertura das tabelas do members', () => {
  test('toda tabela com coluna de pessoa está classificada, e a classificação confere', () => {
    const tables = membersTables()
    const unclassified = [...tables]
      .filter(([, columns]) => columns.some((column) => PERSON.has(column) || ROW_COPY.has(column)))
      .map(([name]) => name)
      .filter((name) => !MEMBERS_LEARNER_COVERAGE[name])
    expect(unclassified).toEqual([])
    expect(Object.keys(MEMBERS_LEARNER_COVERAGE).filter((name) => !tables.has(name))).toEqual([])
    // As criações saem pela função da virada; as tabelas dela estão nas listas do domínio.
    const source = [
      'learner-removal-peer.repository.ts',
      'live-purge.ts',
      '../../../domain/creations/creation-subject-erasure.ts',
    ]
      .map((file) => readFileSync(path.join(DIR, file), 'utf8'))
      .join('\n')
    const camel = (name: string) =>
      name.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
    for (const [name, rule] of Object.entries(MEMBERS_LEARNER_COVERAGE)) {
      const columns = tables.get(name) ?? []
      if (rule.action === 'retained') {
        const need = rule.by === 'subject' ? ['subject_kind', 'subject_id'] : [rule.by]
        expect({ name, missing: need.filter((column) => !columns.includes(column)) }).toEqual({
          name,
          missing: [],
        })
      }
      if (rule.action === 'deleted' && !CASCADED.has(name))
        expect({
          name,
          stepped: source.includes(`'${name}'`) || source.includes(camel(name)),
        }).toEqual({
          name,
          stepped: true,
        })
    }
  })
})
