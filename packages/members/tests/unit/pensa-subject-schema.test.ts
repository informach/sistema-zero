import { expect, test } from 'bun:test'
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import { creationSubjectGenerations } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation.schema'
import * as s from '../../src/infrastructure/persistence/drizzle/pensa-subject-schema'

/** Metadata only: no database, generation, migration or proof of PostgreSQL behavior. */
const tables: PgTable[] = [
  s.learningPensaBindings,
  s.learningPensaProjects,
  s.learningPensaParticipants,
  s.learningPensaRevisions,
  s.learningPensaDrafts,
  s.learningPensaProgress,
  s.learningPensaMessages,
  s.learningPensaCommands,
  s.learningPensaEffects,
  s.learningPensaOperations,
  s.learningPensaObjects,
  s.learningPensaManifests,
  s.learningPensaManifestObjects,
  s.learningPensaCheckpoints,
  s.learningPensaNarrations,
  s.learningPensaCleanupJobs,
]

test('cada FK proposta aponta para PK/UNIQUE exata, sem depender de subconjunto inexistente', () => {
  let checked = 0
  for (const table of tables) {
    const config = getTableConfig(table)
    expect(config.schema).toBe('members')
    for (const key of config.foreignKeys) {
      const ref = key.reference(),
        target = getTableConfig(ref.foreignTable)
      const candidates = [
        ...target.primaryKeys.map((value) => value.columns.map((column) => column.name)),
        ...target.uniqueConstraints.map((value) => value.columns.map((column) => column.name)),
        ...target.columns.filter((column) => column.primary).map((column) => [column.name]),
      ]
      expect({
        constraint: key.getName(),
        valid: candidates.some(
          (columns) =>
            columns.length === ref.foreignColumns.length &&
            columns.every((name, index) => name === ref.foreignColumns[index]?.name),
        ),
      }).toEqual({ constraint: key.getName(), valid: true })
      expect(ref.columns.length).toBe(ref.foreignColumns.length)
      checked++
    }
  }
  expect(checked).toBeGreaterThan(20)
})
test('chaves canônicas incluem namespace e geração; recibos não dependem do head vivo', () => {
  const subject = getTableConfig(creationSubjectGenerations),
    participants = getTableConfig(s.learningPensaParticipants)
  expect(subject.primaryKeys[0]?.columns.map((column) => column.name)).toEqual([
    'subject_kind',
    'subject_id',
  ])
  expect(participants.primaryKeys[0]?.columns.map((column) => column.name)).toEqual([
    'project_id',
    'subject_kind',
    'subject_id',
  ])
  const binding = getTableConfig(s.learningPensaProjects).foreignKeys.find(
    (key) => key.getName() === 'learning_pensa_project_binding_fk',
  )
  expect(binding?.reference().columns.map((column) => column.name)).toEqual([
    'binding_id',
    'subject_kind',
    'subject_id',
    'creator_account_snapshot_id',
    'auth_created_at',
  ])
  const subjectFk = getTableConfig(s.learningPensaBindings).foreignKeys.find(
    (key) => key.getName() === 'learning_pensa_binding_subject_fk',
  )
  expect(subjectFk?.reference().foreignTable).toBe(creationSubjectGenerations)
  expect(subjectFk?.reference().foreignColumns.map((column) => column.name)).toEqual([
    'subject_kind',
    'subject_id',
    'creator_account_snapshot_id',
    'auth_created_at',
  ])
  expect(s.learningPensaBindings.generationCreatedAt.dataType).toBe('string')
  expect(s.learningPensaBindings.generationCreatedAt.getSQLType()).toBe(
    'timestamp(6) with time zone',
  )
  const commandFk = getTableConfig(s.learningPensaEffects).foreignKeys.find(
    (key) => key.getName() === 'learning_pensa_effect_command_fk',
  )
  expect(commandFk?.reference().columns.map((column) => column.name)).toEqual([
    'project_id',
    'command_request_id',
    'command_hash_version',
    'command_sha256',
  ])
  for (const table of [s.learningPensaCommands, s.learningPensaEffects, s.learningPensaCleanupJobs])
    expect(
      getTableConfig(table).foreignKeys.some(
        (key) => key.reference().foreignTable === s.learningPensaProjects,
      ),
    ).toBe(false)
})
