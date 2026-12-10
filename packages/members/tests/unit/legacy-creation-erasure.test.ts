import { describe, expect, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  accountCanonicalCreationPrefixes,
  PurgeUserDataService,
} from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { DrizzleCreationCleanupRepository } from '../../src/infrastructure/persistence/drizzle/creation-cleanup.repository'
import { withLegacyCreationRetirement } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import {
  eraseAccountCreationsOn,
  LEGACY_CREATION_ERASURE_MAX_USERS,
  recordLegacyCreationErasureIntent,
} from '../../src/infrastructure/persistence/drizzle/legacy-creation-erasure'

/**
 * Virada, lote V2, sem banco: a purga grava a intenção do V1 antes de qualquer DELETE, cerca cada
 * perfil e apaga cada sujeito (os perfis, inclusive o de UUID igual ao da conta, e o adulto) pela
 * função da peça 1, na ordem das travas; os crons de retirada param quietos fora do `legacy`, com um
 * aviso por passada. O banco real fica em `tests/db/legacy-creation-erasure.test.ts`.
 */
const A = '22222222-2222-4222-8222-222222222222'
const P = '11111111-1111-4111-8111-111111111111'
const Q = '33333333-3333-4333-8333-333333333333'
const OPERATION = '44444444-4444-4444-8444-444444444444'
const now = new Date('2026-12-07T12:00:00.000Z')

type Entry = { sql: string; params: unknown[] }

/** pg-proxy: o SQL real do Drizzle; as respostas de um perfil só legado cercado e da conta cercada. */
function fakeErasureDb(answer: { verified?: boolean; mode?: string } = {}) {
  const log: Entry[] = []
  const db = drizzle(
    async (text, params) => {
      log.push({ sql: text, params })
      if (text.includes(' as ok')) return { rows: [{ ok: answer.verified ?? true }] }
      if (text.includes('as shared')) return { rows: [{ shared: false }] }
      if (text.includes('as closed')) return { rows: [{ closed: true }] }
      if (text.startsWith('select c.profile_id is not null as canonical'))
        return { rows: [{ canonical: false, creator: null, fenced: false, erasure_fence: true }] }
      if (text.includes('"creation_source_controls"'))
        return { rows: [{ mode: answer.mode ?? 'frozen' }] }
      if (text.startsWith('with changed as(') || text.startsWith('select count(*)::int as count'))
        return { rows: [{ count: 0 }] }
      return { rows: [] }
    },
    { casing: 'snake_case' },
  )
  return { tx: db as unknown as Parameters<typeof eraseAccountCreationsOn>[0], log }
}
const lockKeys = (log: Entry[]) =>
  log
    .filter((entry) => entry.sql.includes('pg_advisory_xact_lock(hashtextextended'))
    .map((entry) => entry.params[0])
const firstIndex = (log: Entry[], start: string) =>
  log.findIndex((entry) => entry.sql.startsWith(start))

describe('a purga apaga as criações de cada sujeito sob a intenção dela', () => {
  test('intenção, cercas e os sujeitos na ordem; a conta entra mesmo fora da lista', async () => {
    const { tx, log } = fakeErasureDb()
    let budget = 0
    const receipts = await eraseAccountCreationsOn(
      tx,
      { operationId: OPERATION, accountId: A, userIds: [Q, P], now },
      async () => {
        budget += 1
      },
    )
    const intent = firstIndex(log, 'insert into "members"."legacy_creation_erasure_intents"')
    const fence = firstIndex(log, 'insert into "members"."learner_profile_erasure_fences"')
    const erasure = firstIndex(log, 'insert into "members"."creation_subject_erasures"')
    const deletion = log.findIndex((entry) => /^(with changed as\()?delete from/.test(entry.sql))
    expect(intent).toBeGreaterThan(-1)
    expect(intent).toBeLessThan(fence)
    expect(fence).toBeLessThan(erasure)
    expect(erasure).toBeLessThan(deletion)
    // A intenção: a conta, os ids em ordem (a conta incluída), a txid desta transação.
    const upsert = log[intent] as Entry
    expect(upsert.sql).toContain('on conflict ("operation_id") do update set')
    expect(upsert.sql).toContain('"transaction_id" = pg_current_xact_id()::text')
    // O Drizzle manda o uuid[] como o literal de array do Postgres.
    expect(upsert.params).toContain(`{"${[P, A, Q].sort().join('","')}"}`)
    expect(upsert.params).toContain(A)
    // Uma cerca por perfil, antes de qualquer apagamento.
    expect(
      log
        .filter((entry) =>
          entry.sql.startsWith('insert into "members"."learner_profile_erasure_fences"'),
        )
        .map((entry) => entry.params[0]),
    ).toEqual([P, A, Q].sort())
    // Cada perfil só legado (sem conta criadora): perfil → quota; o adulto: conta → quota.
    const sorted = [P, A, Q].sort()
    expect(lockKeys(log)).toEqual([
      ...sorted.flatMap((id) => [`learner-profile:${id}`, `creation-quota:${id}`]),
      `members-account:${A}`,
      `creation-quota:${A}`,
    ])
    expect(receipts.map((receipt) => receipt.subject)).toEqual([
      ...sorted.map((profileId) => ({ kind: 'learner_profile' as const, profileId })),
      { kind: 'adult_account' as const, accountId: A },
    ])
    for (const receipt of receipts) {
      expect(receipt.sourceMode).toBe('frozen')
      expect(receipt.pending).toEqual([])
    }
    // O perfil com o UUID da conta estreita a varredura (a pasta é também do adulto).
    expect(receipts[sorted.indexOf(A)]?.scheduled.legacySweep).toBe('kids_tools_only')
    // O orçamento de quem chama roda antes de cada comando (a peça 1 também o chama antes da
    // cópia exata da galeria que acaba sem comando).
    expect(budget).toBeGreaterThanOrEqual(log.length)
  })

  test('a intenção que não confere desfaz tudo antes de apagar', async () => {
    const { tx, log } = fakeErasureDb({ verified: false })
    let refused: unknown = null
    try {
      await recordLegacyCreationErasureIntent(
        tx,
        { operationId: OPERATION, accountId: A, userIds: [P], now },
        async () => {},
      )
    } catch (error) {
      refused = error
    }
    expect(refused instanceof Error).toBe(true)
    expect(log.some((entry) => /^(with changed as\()?delete from/.test(entry.sql))).toBe(false)
  })

  test('perfis demais: recusa antes de qualquer SQL', async () => {
    const { tx, log } = fakeErasureDb()
    const many = Array.from(
      { length: LEGACY_CREATION_ERASURE_MAX_USERS },
      (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    )
    let refused: unknown = null
    try {
      await eraseAccountCreationsOn(
        tx,
        { operationId: OPERATION, accountId: A, userIds: many, now },
        async () => {},
      )
    } catch (error) {
      refused = error
    }
    expect(refused instanceof Error).toBe(true)
    expect(log).toEqual([])
  })
})

describe('o job da conta leva as pastas canônicas', () => {
  test('a de cada perfil (inclusive o de UUID igual) e a do adulto; a da aula fica com cada sujeito', async () => {
    expect(accountCanonicalCreationPrefixes(A, [A, P])).toEqual([
      `subject-creations/v1/learner_profile/creations/${A}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
      `subject-creations/v1/adult_account/creations/adult/${A}/`,
    ])
    const prefixes: string[][] = []
    await new PurgeUserDataService(
      {
        isFenced: async () => false,
        purgeForUser: async ({ cleanup }) => {
          prefixes.push(cleanup.prefixes)
        },
      },
      () => now,
      () => OPERATION,
    ).execute({ userId: A, profileIds: [P] })
    expect(prefixes[0]).toEqual([
      `creations/${A}/`,
      `creations/adult/${A}/`,
      `creations/${P}/`,
      `creations/adult/${P}/`,
      `subject-creations/v1/learner_profile/creations/${A}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
      `subject-creations/v1/adult_account/creations/adult/${A}/`,
      `cenarios/${A}/`,
    ])
    expect(prefixes[0]?.some((prefix) => prefix.startsWith('subject-lesson-creations/'))).toBe(
      false,
    )
  })
})

/** O erro do driver como o Drizzle entrega: o SQLSTATE na causa. */
function sqlFailure(code: string) {
  return Object.assign(new Error('Failed query: update "members"."pinta_causal_objects"'), {
    cause: Object.assign(new Error('Legacy creation source paused'), { code }),
  })
}
function fakeQueueDb(mode: string) {
  const log: string[] = []
  const db = drizzle(
    async (text) => {
      log.push(text)
      if (text.includes('"creation_source_controls"')) return { rows: [[mode]] }
      return { rows: [] }
    },
    { casing: 'snake_case' },
  )
  const queue = Object.assign(db, {
    transaction: async (work: (tx: typeof db) => Promise<unknown>) => work(db),
  })
  return { db: queue as unknown as Database, log }
}

describe('a retirada V1 para quieta fora do legacy', () => {
  test.each([
    'frozen',
    'canonical',
  ])('%s: um aviso por passada, nada do V1 tocado', async (mode) => {
    const { db, log } = fakeQueueDb(mode)
    const warnings: { message: string; context?: Record<string, unknown> }[] = []
    const queue = new DrizzleCreationCleanupRepository(db, {
      warn: (message, context) => {
        warnings.push({ message, context })
      },
    })
    const lease = new Date(now.getTime() - 600_000)
    expect(await queue.claimDue(now, lease, ['pinta', 'studio-seal', 'subject-erasure'])).toBe(null)
    expect(warnings).toEqual([
      {
        message: 'creation_retirement.paused',
        context: { mode, scopes: ['pinta', 'studio-seal'] },
      },
    ])
    for (const table of ['pinta_causal_units', 'pinta_causal_objects', 'studio_sealed_objects'])
      expect({ table, touched: log.some((text) => text.includes(`"members"."${table}"`)) }).toEqual(
        { table, touched: false },
      )
    // O apagamento dos sujeitos segue na mesma passada.
    expect(log.some((text) => text.includes('"members"."creation_subject_erasures"'))).toBe(true)
  })

  test('legacy: sem aviso, a retirada consulta como antes; sem os escopos, nem lê o modo', async () => {
    const legacy = fakeQueueDb('legacy')
    const warnings: string[] = []
    const queue = new DrizzleCreationCleanupRepository(legacy.db, {
      warn: (message) => {
        warnings.push(message)
      },
    })
    const lease = new Date(now.getTime() - 600_000)
    expect(await queue.claimDue(now, lease, ['pinta', 'studio-seal'])).toBe(null)
    expect(warnings).toEqual([])
    expect(legacy.log.some((text) => text.includes('"members"."pinta_causal_objects"'))).toBe(true)
    expect(legacy.log.some((text) => text.includes('"members"."studio_sealed_objects"'))).toBe(true)
    const other = fakeQueueDb('frozen')
    expect(
      await new DrizzleCreationCleanupRepository(other.db).claimDue(now, lease, [
        'subject-erasure',
      ]),
    ).toBe(null)
    expect(other.log.some((text) => text.includes('"creation_source_controls"'))).toBe(false)
  })

  test('a recusa do gatilho vira o valor quieto; outro erro segue', async () => {
    for (const mode of ['frozen', 'canonical']) {
      const { db } = fakeQueueDb(mode)
      expect(
        await withLegacyCreationRetirement(db, 'quieto', async () => {
          throw sqlFailure('PZ003')
        }),
      ).toBe('quieto')
    }
    const { db } = fakeQueueDb('frozen')
    let unrelated: unknown = null
    try {
      await withLegacyCreationRetirement(db, null, async () => {
        throw sqlFailure('23505')
      })
    } catch (error) {
      unrelated = error
    }
    expect(unrelated instanceof Error).toBe(true)
    expect(await withLegacyCreationRetirement(db, null, async () => 'feito')).toBe('feito')
  })
})
