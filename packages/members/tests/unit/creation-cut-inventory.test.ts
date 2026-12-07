import { describe, expect, test } from 'bun:test'
import type { SQL } from 'drizzle-orm'
import { PgDialect } from 'drizzle-orm/pg-core'
import {
  CREATION_CUT_BLOCKERS,
  CREATION_CUT_NOTICES,
} from '../../src/domain/creations/creation-cut-inventory'
import {
  unanchoredSubjectHistoryByRowSql,
  withCreationCutInventoryTransaction,
} from '../../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { hasUnanchoredSubjectHistoryOn } from '../../src/infrastructure/persistence/drizzle/unanchored-subject-history'

const dialect = new PgDialect()
const tables = (text: string) =>
  new Set([...text.matchAll(/members\."?([a-z_0-9]+)"?/g)].map((match) => match[1]))

/** O SQL que `hasUnanchoredSubjectHistoryOn` manda ao banco para um sujeito. */
async function guardSql(identity: Parameters<typeof hasUnanchoredSubjectHistoryOn>[1]) {
  let captured = ''
  const tx = {
    execute: async (query: SQL) => {
      captured = dialect.sqlToQuery(query).sql
      return [{ exists: false }]
    },
  } as unknown as Pick<Database, 'execute'>
  await hasUnanchoredSubjectHistoryOn(tx, identity, async () => {})
  return captured
}

describe('inventário da virada (V0)', () => {
  test('a condição por linha lê exatamente as tabelas de hasUnanchoredSubjectHistoryOn', async () => {
    const profile = await guardSql({
      kind: 'learner_profile',
      profileId: '11111111-1111-4111-8111-111111111111',
      creatorAccountSnapshotId: '22222222-2222-4222-8222-222222222222',
    })
    const adult = await guardSql({
      kind: 'adult_account',
      accountId: '22222222-2222-4222-8222-222222222222',
    })
    const guard = new Set([...tables(profile), ...tables(adult)])
    const inventory = tables(dialect.sqlToQuery(unanchoredSubjectHistoryByRowSql()).sql)
    expect(guard.size).toBeGreaterThan(20)
    expect([...inventory].sort()).toEqual([...guard].sort())
    // A parte só do perfil e a parte só do adulto continuam separadas pelo tipo do sujeito.
    const byRow = dialect.sqlToQuery(unanchoredSubjectHistoryByRowSql()).sql
    expect(byRow).toContain(`o.subject_kind='learner_profile' and`)
    expect(byRow).toContain(`o.subject_kind='adult_account' and`)
    for (const table of tables(profile))
      if (!tables(adult).has(table))
        expect(byRow.indexOf(`members."${table}"`)).toBeGreaterThan(
          byRow.indexOf(`o.subject_kind='learner_profile' and`),
        )
  })

  test('a transação do inventário é READ ONLY em REPEATABLE READ e acerta o fuso', async () => {
    const calls: unknown[] = []
    const statements: string[] = []
    const db = {
      transaction: async (work: (tx: unknown) => Promise<unknown>, config: unknown) => {
        calls.push(config)
        return work({
          execute: async (query: SQL) => {
            statements.push(dialect.sqlToQuery(query).sql)
            return []
          },
        })
      },
    } as unknown as Database
    const result = await withCreationCutInventoryTransaction(db, async () => 'ok')
    expect(result).toBe('ok')
    expect(calls).toEqual([{ isolationLevel: 'repeatable read', accessMode: 'read only' }])
    expect(statements).toEqual([`set local time zone 'UTC'`])
  })

  test('bloqueios e avisos têm rótulo curto em português, sem travessão', () => {
    for (const label of [
      ...Object.values(CREATION_CUT_BLOCKERS),
      ...Object.values(CREATION_CUT_NOTICES),
    ]) {
      expect(label.length).toBeLessThanOrEqual(90)
      expect(label).not.toContain('—')
    }
  })
})
