import { describe, expect, test } from 'bun:test'
import type { SQL } from 'drizzle-orm'
import { PgDialect } from 'drizzle-orm/pg-core'
import {
  CREATION_CUT_BLOCKERS,
  CREATION_CUT_NOTICES,
} from '../../src/domain/creations/creation-cut-inventory'
import {
  activeUnanchoredHistoryWithoutV1Sql,
  unanchoredHistoryWithoutV1Sql,
  unanchoredSubjectHistoryByRowSql,
  withCreationCutInventoryTransaction,
} from '../../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import {
  CREATION_ANCHORING_V1_TABLES,
  creationAnchoringHistoryOnlySql,
  creationAnchoringSelectionSql,
} from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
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

  test('depois da virada: o histórico sem âncora e sem V1 sai das mesmas fontes do guarda, sem a âncora e sem as seis tabelas V1', async () => {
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
    const candidates = dialect.sqlToQuery(unanchoredHistoryWithoutV1Sql()).sql
    // A união dos candidatos lê cada fonte do guarda, uma vez cada: estar nela é a condição por linha.
    const enumeration = candidates.slice(0, candidates.indexOf(') f where'))
    expect([...tables(enumeration)].sort()).toEqual([...guard].sort())
    expect(enumeration.split(' from members.').length - 1).toBe(guard.size)
    // E o resto: só a âncora e as seis tabelas V1 do próprio público.
    expect([...tables(candidates)].sort()).toEqual(
      [
        ...new Set([...guard, 'creation_subject_generations', ...CREATION_ANCHORING_V1_TABLES]),
      ].sort(),
    )
    // Barata na janela de 2 s da ativação: nenhum OR de EXISTS por linha (subplanos com custo que
    // dispara o JIT); a âncora e as seis tabelas V1 são NOT EXISTS no AND de cima (anti-junções).
    expect(candidates).not.toContain(dialect.sqlToQuery(unanchoredSubjectHistoryByRowSql()).sql)
    expect(candidates).not.toContain(' or exists(')
    expect(candidates.split('exists(').length - 1).toBe(7)
    expect(candidates.split('not exists(').length - 1).toBe(7)
    expect(candidates).toContain('not exists(select 1 from members.creation_subject_generations g')
    for (const table of CREATION_ANCHORING_V1_TABLES)
      expect(candidates).toContain(`not exists(select 1 from members."${table}" v
        where v.user_id=o.user_id and v.audience::text=o.audience)`)
    // As chaves de cada ramo: o público da linha, o tipo do sujeito nas nativas, e só perfil ou só
    // adulto nas fontes do perfil e da Jornada adulta.
    expect(candidates).toContain(
      `select "user_id" as user_id, audience::text as audience from members."xp_events"`,
    )
    expect(candidates).toContain(
      `select "subject_id" as user_id, case when subject_kind='adult_account' then 'adult' else 'kids' end as audience from members."learning_lesson_subjects"`,
    )
    expect(candidates).toContain(
      `select "user_id" as user_id, 'kids' as audience from members."kids_journey_earned"`,
    )
    expect(candidates).toContain(
      `select "learner_id" as user_id, 'kids' as audience from members."live_enrollments"`,
    )
    expect(candidates).toContain(
      `select "user_id" as user_id, 'adult' as audience from members."adult_journey_grants"`,
    )
    // Os ativos (ativação e inventário): sem a origem escola e sem o sujeito fechado.
    const active = dialect.sqlToQuery(activeUnanchoredHistoryWithoutV1Sql()).sql
    expect(active).toContain('creation_profile_origins')
    expect(active).toContain('members.learner_profile_creations_closed(h.user_id)')
    expect(active).toContain('creation_subject_erasures')
    expect(active).toContain('account_deletion_fences')
    expect(active).toContain('order by h.subject_kind, h.user_id')
    expect(active).not.toContain('collate')
  })

  test('a seleção do qualify: os donos V1 como antes e, à parte, o histórico sem âncora e sem V1', () => {
    const owners = dialect.sqlToQuery(creationAnchoringSelectionSql()).sql
    // A seleção dos donos V1 é a mesma da importação: nada de histórico sem V1 nela.
    expect(owners).not.toContain('kids_journey_earned" where')
    expect(owners).not.toContain('adult_journey_grants')
    const history = dialect.sqlToQuery(creationAnchoringHistoryOnlySql()).sql
    expect(history).toContain(dialect.sqlToQuery(unanchoredHistoryWithoutV1Sql()).sql)
    for (const column of [
      'as subject_id',
      'as kind',
      'as creations_origin',
      'as journey_origins',
      'false as anchored',
      'as anchor_creator',
      'as anchor_birth',
      'as fenced',
      'as erased',
      'as school_origin',
      'as canonical_profile',
      'as conflicting',
      'as same_uuid',
    ])
      expect(history).toContain(column)
    // O mesmo UUID olha as linhas V1 do outro público, nunca as do próprio.
    for (const table of CREATION_ANCHORING_V1_TABLES)
      expect(history).toContain(`members."${table}" v
        where v.user_id=h.user_id and v.audience::text<>h.audience`)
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
