import { describe, expect, test } from 'bun:test'
import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { galleryCopyItemPrefix, pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  type CreationErasureSubject,
  CreationSubjectErasureConflictError,
} from '../../src/domain/creations/creation-subject-erasure'
import {
  canonicalSubjectCreationPrefix,
  canonicalSubjectLessonCreationPrefix,
  creationSubjectErasurePrefixes,
  creationSubjectErasurePrefixesValid,
  DrizzleCreationSubjectErasureQueue,
  eraseCanonicalSubjectCreationsOn,
  legacySubjectCreationPrefix,
} from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure'
import { galleryCopyAttemptPrefix } from '../../src/infrastructure/persistence/drizzle/gallery-copy.repository'

/**
 * Virada, peça 1: o apagamento das criações de UM sujeito. Aqui, sem banco: os prefixos saem das
 * funções de chave existentes, o caso do UUID igual estreita a varredura, e a ordem dos comandos
 * (travas, registro antes dos DELETEs, antigo pendente fora do `legacy`). O banco real fica nos
 * testes de `tests/db/`.
 */
const P = '11111111-1111-4111-8111-111111111111'
const A = '22222222-2222-4222-8222-222222222222'
const OTHER = '33333333-3333-4333-8333-333333333333'
const BLOCK = '44444444-4444-4444-8444-444444444444'
const REQUEST = '55555555-5555-4555-8555-555555555555'
const COPY_GENERATION = '66666666-6666-4666-8666-666666666666'
const BIRTH = '2026-11-01T12:00:00.123456Z'
const learner: CreationErasureSubject = {
  kind: 'learner_profile',
  profileId: P,
  creatorAccountSnapshotId: A,
}
const adult: CreationErasureSubject = { kind: 'adult_account', accountId: A }
const copy = (userId: string) =>
  galleryCopyAttemptPrefix({
    userId,
    blockId: BLOCK,
    requestId: REQUEST,
    generation: COPY_GENERATION,
  })

describe('prefixos do apagamento das criações do sujeito', () => {
  test('saem das funções de chave existentes (V1, canônico livre, canônico da aula, galeria)', () => {
    expect(legacySubjectCreationPrefix(learner)).toBe(`creations/${P}/`)
    expect(legacySubjectCreationPrefix(adult)).toBe(`creations/adult/${A}/`)
    expect(canonicalSubjectCreationPrefix(learner)).toBe(
      `subject-creations/v1/learner_profile/creations/${P}/`,
    )
    expect(canonicalSubjectCreationPrefix(adult)).toBe(
      `subject-creations/v1/adult_account/creations/adult/${A}/`,
    )
    expect(canonicalSubjectLessonCreationPrefix(learner, BIRTH)).toBe(
      `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
    )
    const identity = {
      kind: 'learner_profile' as const,
      profileId: P,
      creatorAccountSnapshotId: A,
    }
    for (const tool of ['studio', 'pinta', 'molda'] as const) {
      const physical = creationStorageKey(P, tool, 'obra-1', 3)
      expect(physical.startsWith(`creations/${P}/${tool}/`)).toBe(true)
      expect(
        canonicalCreationObjectKey(identity, physical).startsWith(
          canonicalSubjectCreationPrefix(learner),
        ),
      ).toBe(true)
    }
    const part = creationPartStorageKey(A, 'studio', 'obra-1', 'a'.repeat(64), 2, 'adult')
    expect(
      canonicalCreationObjectKey({ kind: 'adult_account', accountId: A }, part).startsWith(
        canonicalSubjectCreationPrefix(adult),
      ),
    ).toBe(true)
    const lesson = creationStorageKey(P, 'lesson-pinta', BLOCK, 2)
    expect(
      canonicalLessonCreationObjectKey(identity, BIRTH, lesson).startsWith(
        canonicalSubjectLessonCreationPrefix(learner, BIRTH),
      ),
    ).toBe(true)
    // A pasta da cópia é a mesma das chaves das entregas (Pinta e galeria da aula).
    expect(pintaLessonDeliveryKey(P, BLOCK, REQUEST, COPY_GENERATION).startsWith(copy(P))).toBe(
      true,
    )
    expect(
      galleryCopyItemPrefix({
        userId: P,
        blockId: BLOCK,
        requestId: REQUEST,
        generation: COPY_GENERATION,
        itemId: 'obra-1',
        revision: 2,
      }).startsWith(copy(P)),
    ).toBe(true)
  })

  test('perfil: a pasta V1 inteira e os dois prefixos canônicos; sem âncora, sem o da aula', () => {
    expect(
      creationSubjectErasurePrefixes({
        subject: learner,
        generation: BIRTH,
        sharedLegacyPrefix: false,
        galleryCopies: [copy(P)],
      }),
    ).toEqual({
      prefixes: [
        `creations/${P}/`,
        `subject-creations/v1/learner_profile/creations/${P}/`,
        `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
      ],
      legacySweep: 'whole_prefix',
    })
    expect(
      creationSubjectErasurePrefixes({
        subject: learner,
        generation: null,
        sharedLegacyPrefix: false,
        galleryCopies: [],
      }).prefixes,
    ).toEqual([`creations/${P}/`, `subject-creations/v1/learner_profile/creations/${P}/`])
  })

  test('UUID igual ao da conta: só as pastas das ferramentas Kids e as cópias exatas da criança', () => {
    const shared = { kind: 'learner_profile' as const, profileId: A, creatorAccountSnapshotId: A }
    const plan = creationSubjectErasurePrefixes({
      subject: shared,
      generation: null,
      sharedLegacyPrefix: true,
      galleryCopies: [copy(A)],
    })
    expect(plan.legacySweep).toBe('kids_tools_only')
    expect(plan.prefixes).toEqual(
      [
        copy(A),
        ...['studio', 'pinta', 'molda', 'lesson-studio', 'lesson-pinta', 'lesson-molda'].map(
          (tool) => `creations/${A}/${tool}/`,
        ),
        `subject-creations/v1/learner_profile/creations/${A}/`,
      ].sort(),
    )
    // Nunca a pasta inteira (Pensa, voz e cópias do adulto) nem todas as entregas.
    expect(plan.prefixes).not.toContain(`creations/${A}/`)
    expect(plan.prefixes.some((prefix) => prefix.endsWith('/lesson-submissions/'))).toBe(false)
    expect(plan.prefixes.some((prefix) => prefix.includes('/pensa/'))).toBe(false)
  })

  test('adulto: `creations/adult/<conta>/`, as cópias exatas dele e os prefixos canônicos', () => {
    expect(
      creationSubjectErasurePrefixes({
        subject: adult,
        generation: BIRTH,
        sharedLegacyPrefix: true,
        galleryCopies: [copy(A)],
      }),
    ).toEqual({
      prefixes: [
        copy(A),
        `creations/adult/${A}/`,
        `subject-creations/v1/adult_account/creations/adult/${A}/`,
        `subject-lesson-creations/v1/adult_account/${BIRTH}/creations/adult/${A}/`,
      ],
      legacySweep: 'whole_prefix',
    })
  })

  test('a régua do CHECK recusa prefixo largo, de outro sujeito, de outro tipo e com `@`', () => {
    expect(creationSubjectErasurePrefixesValid(learner, [`creations/${P}/`])).toBe(true)
    for (const prefixes of [
      [],
      ['creations/'],
      [`creations/${OTHER}/`],
      [`creations/${P}/`, `subject-creations/v1/learner_profile/creations/${OTHER}/`],
      [`creations/adult/${P}/`],
      [`creations/${P}/lesson-submissions/`],
      [`creations/${P}/pensa/`],
      ['creations/@/'],
      [`subject-creations/v1/adult_account/creations/adult/${P}/`],
    ])
      expect({ prefixes, valid: creationSubjectErasurePrefixesValid(learner, prefixes) }).toEqual({
        prefixes,
        valid: false,
      })
    expect(creationSubjectErasurePrefixesValid(adult, [`creations/${A}/`])).toBe(false)
    expect(creationSubjectErasurePrefixesValid(adult, [copy(A), `creations/adult/${A}/`])).toBe(
      true,
    )
  })
})

/** Um banco de mentira (pg-proxy): o SQL real do Drizzle, as respostas do cenário. */
type Scenario = {
  anchor?: { creator: string | null; generation: string }
  profile?: { creator: string | null; fenced: boolean }
  sharedProbe?: boolean
  mode: 'legacy' | 'frozen' | 'canonical'
  copies?: { generation: string; block_id: string; request_id: string | null }[]
  rows?: Record<string, number>
}
function fakeDatabase(scenario: Scenario, store?: ErasureStore) {
  const log: { sql: string; params: unknown[] }[] = []
  const tableOf = (text: string) => /"members"\."([a-z_]+)"/.exec(text)?.[1] ?? ''
  const db = drizzle(
    async (text, params) => {
      log.push({ sql: text, params })
      const stored = store?.handle(text, params)
      if (stored) return stored
      const rows = scenario.rows ?? {}
      if (text.includes('as shared')) return { rows: [{ shared: scenario.sharedProbe === true }] }
      if (text.includes('from "members"."creation_subject_generations" where subject_kind='))
        return { rows: scenario.anchor ? [scenario.anchor] : [] }
      if (text.includes('from "members"."canonical_learner_profiles" where profile_id='))
        return { rows: scenario.profile ? [scenario.profile] : [] }
      if (text.includes('"creation_source_controls"')) return { rows: [{ mode: scenario.mode }] }
      if (text.includes(`snapshot->>'requestId'`)) return { rows: scenario.copies ?? [] }
      if (text.startsWith('with changed as(delete from'))
        return { rows: [{ count: rows[tableOf(text)] ?? 0 }] }
      if (text.startsWith('select count(*)::int as count from'))
        return { rows: [{ count: rows[tableOf(text)] ?? 0 }] }
      if (text.startsWith('delete from "members"."gallery_copy_attempts"'))
        return { rows: params.slice(2).map((generation) => [generation]) }
      return { rows: [] }
    },
    { casing: 'snake_case' },
  )
  // O pg-proxy não abre transação: a fila roda o trabalho direto (cada comando é atômico aqui).
  const queueDb = Object.assign(db, {
    transaction: async (work: (tx: typeof db) => Promise<unknown>) => work(db),
  })
  return {
    tx: db as unknown as Parameters<typeof eraseCanonicalSubjectCreationsOn>[0],
    db: queueDb as unknown as ConstructorParameters<typeof DrizzleCreationSubjectErasureQueue>[0],
    log,
  }
}

/**
 * Uma tabela `creation_subject_erasures` em memória que interpreta o SQL que o Drizzle gera para
 * ela (select/insert/update com `=`, `<`, `<=`, `is null`, `is not null`, `and`, `or`). Só para
 * provar a ficha da fila sem banco; o banco real prova o mesmo em `tests/db/`.
 */
type ErasureStore = ReturnType<typeof erasureStore>
function erasureStore() {
  const TABLE = '"members"."creation_subject_erasures"'
  const rows: Record<string, unknown>[] = []
  let transactionId = 1000
  const column = (name: string) => `${TABLE}."${name}"`
  const value = (token: string, params: unknown[]) =>
    token === 'pg_current_xact_id()::text'
      ? String(transactionId)
      : params[Number(token.slice(1)) - 1]
  function matches(where: string, row: Record<string, unknown>, params: unknown[]): boolean {
    const tokens =
      where.match(
        /\(|\)|\band\b|\bor\b|"[^"]+"\."[^"]+"\."[a-z_]+" (?:= \$\d+|<= \$\d+|< \$\d+|is not null|is null)/g,
      ) ?? []
    let at = 0
    const atom = (token: string) => {
      const [, name, op, param] =
        /\."([a-z_]+)" (=|<=|<|is not null|is null)(?: (\$\d+))?$/.exec(token) ?? []
      const left = row[name as string] ?? null
      if (op === 'is null') return left === null
      if (op === 'is not null') return left !== null
      const right = value(param as string, params)
      if (op === '=') return left === right
      if (left === null || right === null) return false
      return op === '<' ? String(left) < String(right) : String(left) <= String(right)
    }
    const factor = (): boolean => {
      const token = tokens[at++] as string
      if (token !== '(') return atom(token)
      const inner = expression()
      at++
      return inner
    }
    const term = (): boolean => {
      let result = factor()
      while (tokens[at] === 'and') {
        at++
        result = factor() && result
      }
      return result
    }
    const expression = (): boolean => {
      let result = term()
      while (tokens[at] === 'or') {
        at++
        result = term() || result
      }
      return result
    }
    return expression()
  }
  const whereOf = (text: string) =>
    / where (.*?)(?: order by | limit | for update| returning |$)/.exec(text)?.[1] ?? ''
  function handle(text: string, params: unknown[]): { rows: unknown[] } | null {
    if (text.startsWith(`insert into ${TABLE} `)) {
      const [, names = '', values = ''] = /\(([^)]*)\) values \((.*)\)$/.exec(text) ?? []
      const defaults: Record<string, unknown> = {
        transaction_id: String(transactionId),
        attempts: 0,
      }
      const row: Record<string, unknown> = {}
      const valueTokens = values.split(', ')
      names.split(', ').forEach((quoted, index) => {
        const name = quoted.replaceAll('"', '')
        const token = valueTokens[index] as string
        row[name] = token === 'default' ? (defaults[name] ?? null) : value(token, params)
      })
      rows.push(row)
      return { rows: [] }
    }
    if (text.startsWith(`update ${TABLE} set `)) {
      const assignments = [
        ...(/ set (.*?) where /.exec(text)?.[1] ?? '').matchAll(
          /"([a-z_]+)" = (\$\d+|pg_current_xact_id\(\)::text)/g,
        ),
      ]
      const hit = rows.filter((row) => matches(whereOf(text), row, params))
      for (const row of hit)
        for (const [, name, token] of assignments)
          row[name as string] = value(token as string, params)
      return { rows: text.includes(' returning "id"') ? hit.map((row) => [row.id]) : [] }
    }
    if (text.startsWith('select ') && text.includes(` from ${TABLE} `)) {
      const names = (/^select (.*?) from /.exec(text)?.[1] ?? '')
        .split(', ')
        .map((quoted) => quoted.replaceAll('"', ''))
      let hit = rows.filter((row) => matches(whereOf(text), row, params))
      if (text.includes(`order by ${column('not_before')} asc`))
        hit = [...hit].sort((a, b) => String(a.not_before).localeCompare(String(b.not_before)))
      const limit = / limit (\$\d+)/.exec(text)?.[1]
      if (limit) hit = hit.slice(0, Number(value(limit, params)))
      return { rows: hit.map((row) => names.map((name) => row[name] ?? null)) }
    }
    return null
  }
  return {
    handle,
    rows,
    /** Cada chamada do apagamento roda numa transação nova. */
    nextTransaction: () => {
      transactionId += 1
    },
  }
}
const now = new Date('2026-12-06T12:00:00.000Z')
const lockKeys = (log: { sql: string; params: unknown[] }[]) =>
  log
    .filter((entry) => entry.sql.includes('pg_advisory_xact_lock(hashtextextended'))
    .map((entry) => entry.params[0])
const deletedTables = (log: { sql: string }[]) =>
  log
    .filter((entry) => /^(with changed as\()?delete from/.test(entry.sql))
    .map((entry) => /"members"\."([a-z_]+)"/.exec(entry.sql)?.[1])

describe('eraseCanonicalSubjectCreationsOn (sem banco)', () => {
  test('perfil com a fonte antiga ativa: travas na ordem, registro antes de apagar, recibo', async () => {
    const { tx, log } = fakeDatabase({
      anchor: { creator: A, generation: BIRTH },
      profile: { creator: A, fenced: true },
      mode: 'legacy',
      copies: [{ generation: COPY_GENERATION, block_id: BLOCK, request_id: REQUEST }],
      rows: {
        learning_creations: 2,
        creations: 3,
        gallery_copy_attempts: 1,
        studio_sealed_heads: 1,
      },
    })
    let budget = 0
    const receipt = await eraseCanonicalSubjectCreationsOn(
      tx,
      learner,
      async () => {
        budget += 1
      },
      { now },
    )
    expect(lockKeys(log)).toEqual([
      `members-account:${A}`,
      `learner-profile:${P}`,
      `creation-quota:${P}`,
    ])
    const register = log.findIndex((entry) =>
      entry.sql.startsWith('insert into "members"."creation_subject_erasures"'),
    )
    const firstDelete = log.findIndex((entry) => /^(with changed as\()?delete from/.test(entry.sql))
    expect(register).toBeGreaterThan(-1)
    expect(register).toBeLessThan(firstDelete)
    expect(deletedTables(log)).toEqual([
      'learning_lesson_creation_objects',
      'lesson_creation_intents',
      'numbered_creation_intents',
      'learning_molda_objects',
      'learning_pinta_causal_objects',
      'learning_pinta_causal_units',
      'learning_studio_sealed_objects',
      'learning_creations',
      'learning_studio_sealed_heads',
      'learning_creation_inventory_floors',
      'pinta_causal_objects',
      'pinta_causal_units',
      'studio_sealed_objects',
      'creations',
      'studio_sealed_heads',
      'creation_inventory_floors',
      'creation_subject_bindings',
      'gallery_copy_attempts',
      'studio_builder_jobs',
      'studio_builder_project_deletions',
    ])
    // As âncoras, os marcadores, o livro da virada e o Pensa nunca entram.
    for (const kept of [
      'creation_subject_generations',
      'subject_domain_origins',
      'creation_profile_origins',
      'creation_source_cut_items',
      'pensa_projects',
    ])
      expect(deletedTables(log)).not.toContain(kept)
    // O orçamento de quem chama roda antes de cada comando.
    expect(budget).toBe(log.length)
    expect(receipt).toMatchObject({
      policy: 'members-creation-subject-erasure-v1',
      subject: { kind: 'learner_profile', profileId: P },
      sourceMode: 'legacy',
      deleted: {
        learning_creations: 2,
        creations: 3,
        gallery_copy_attempts: 1,
        studio_sealed_heads: 1,
      },
      scheduled: {
        prefixes: [
          `creations/${P}/`,
          `subject-creations/v1/learner_profile/creations/${P}/`,
          `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
        ],
        legacySweep: 'whole_prefix',
        notBefore: '2026-12-06T12:20:00.000Z',
      },
      pending: [],
      erasedAt: now.toISOString(),
    })
    const stored = log.at(-1)
    expect(
      stored?.sql.startsWith('update "members"."creation_subject_erasures" set "receipt"'),
    ).toBe(true)
  })

  test('fonte pausada: o canônico sai, o antigo é só contado e volta pendente', async () => {
    const { tx, log } = fakeDatabase({
      anchor: { creator: A, generation: BIRTH },
      profile: { creator: A, fenced: true },
      mode: 'frozen',
      rows: { learning_creations: 1, creations: 4, creation_inventory_floors: 1 },
    })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    const deleted = deletedTables(log)
    expect(deleted).toContain('learning_creations')
    for (const legacy of ['creations', 'creation_inventory_floors', 'studio_sealed_heads'])
      expect(deleted).not.toContain(legacy)
    expect(receipt.sourceMode).toBe('frozen')
    expect(receipt.pending).toEqual([
      {
        part: 'legacy_rows',
        reason: 'creation_source_paused',
        sourceMode: 'frozen',
        counts: { creations: 4, creation_inventory_floors: 1 },
      },
    ])
    expect(receipt.deleted.learning_creations).toBe(1)
    expect(receipt.deleted.creations).toBeUndefined()
  })

  test('perfil com o UUID da conta: varredura estreita e cópias exatas; cópia sem pasta fica', async () => {
    const shared = { kind: 'learner_profile' as const, profileId: A, creatorAccountSnapshotId: A }
    const { tx, log } = fakeDatabase({
      profile: { creator: A, fenced: true },
      mode: 'legacy',
      copies: [
        { generation: COPY_GENERATION, block_id: BLOCK, request_id: REQUEST },
        { generation: OTHER, block_id: BLOCK, request_id: 'sem-pasta' },
      ],
    })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, shared, async () => {}, { now })
    expect(log.some((entry) => entry.sql.includes('as shared'))).toBe(false)
    expect(receipt.scheduled.legacySweep).toBe('kids_tools_only')
    expect(receipt.scheduled.prefixes).toContain(copy(A))
    expect(receipt.scheduled.prefixes).not.toContain(`creations/${A}/`)
    const galleryDelete = log.find((entry) =>
      entry.sql.startsWith('delete from "members"."gallery_copy_attempts"'),
    )
    expect(galleryDelete?.params).toEqual([A, 'learner_profile', COPY_GENERATION])
    expect(receipt.deleted.gallery_copy_attempts).toBe(1)
    expect(receipt.pending).toEqual([
      {
        part: 'gallery_copies',
        reason: 'gallery_copy_unresolved',
        counts: { gallery_copy_attempts: 1 },
      },
    ])
  })

  test('a sonda do banco também estreita (uma conta com o UUID do perfil)', async () => {
    const { tx } = fakeDatabase({
      profile: { creator: A, fenced: true },
      sharedProbe: true,
      mode: 'legacy',
    })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    expect(receipt.scheduled.legacySweep).toBe('kids_tools_only')
  })

  test('adulto: as tabelas do adulto, a pasta adulta e as linhas do público adulto', async () => {
    const { tx, log } = fakeDatabase({ mode: 'legacy', rows: { creations: 2 } })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, adult, async () => {}, { now })
    expect(lockKeys(log)).toEqual([`members-account:${A}`, `creation-quota:${A}`])
    expect(deletedTables(log)).toContain('adult_studio_builder_project_deletions')
    expect(deletedTables(log)).not.toContain('studio_builder_project_deletions')
    const legacyDelete = log.find((entry) =>
      entry.sql.startsWith('with changed as(delete from "members"."creations"'),
    )
    expect(legacyDelete?.params).toEqual([A, 'adult'])
    expect(receipt.scheduled.prefixes).toEqual([
      `creations/adult/${A}/`,
      `subject-creations/v1/adult_account/creations/adult/${A}/`,
    ])
  })

  test('perfil sem a cerca, ou com outro criador na âncora: nada é gravado nem apagado', async () => {
    for (const scenario of [
      { profile: { creator: A, fenced: false }, mode: 'legacy' as const },
      {
        anchor: { creator: OTHER, generation: BIRTH },
        profile: { creator: A, fenced: true },
        mode: 'legacy' as const,
      },
    ]) {
      const { tx, log } = fakeDatabase(scenario)
      let refused: unknown = null
      try {
        await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
      } catch (error) {
        refused = error
      }
      expect(refused instanceof CreationSubjectErasureConflictError).toBe(true)
      expect(log.some((entry) => /^(insert|update|delete|with changed)/.test(entry.sql))).toBe(
        false,
      )
    }
  })
})

describe('fila da retirada: a ficha do claim cerca o ack velho', () => {
  const minutes = (n: number) => new Date(now.getTime() + n * 60_000)
  const lease = (at: Date) => new Date(at.getTime() - 10 * 60_000)

  test('claim, repetição com prefixo a mais, ack velho não fecha; novo claim fecha', async () => {
    const store = erasureStore()
    const profile = { creator: A, fenced: true }
    // 1º apagamento, ainda sem âncora: dois prefixos.
    const first = fakeDatabase({ profile, mode: 'legacy' }, store)
    await eraseCanonicalSubjectCreationsOn(first.tx, learner, async () => {}, { now })
    expect(store.rows).toHaveLength(1)
    const id = store.rows[0]?.id as string
    const queue = new DrizzleCreationSubjectErasureQueue(first.db)
    // Antes do prazo das URLs, nada sai.
    expect(await queue.claim(minutes(5), lease(minutes(5)))).toBeNull()
    const stale = await queue.claim(minutes(21), lease(minutes(21)))
    expect(stale).toMatchObject({
      id,
      scope: 'subject-erasure',
      accountId: null,
      userIds: [],
      attempts: 1,
      prefixes: [`creations/${P}/`, `subject-creations/v1/learner_profile/creations/${P}/`],
    })
    const staleToken = (stale as { leaseToken: string }).leaseToken
    expect(staleToken).toMatch(/^[0-9a-f-]{36}$/)

    // Repetição em outra transação, agora com a âncora: o prefixo da aula entra.
    store.nextTransaction()
    const second = fakeDatabase(
      { anchor: { creator: A, generation: BIRTH }, profile, mode: 'legacy' },
      store,
    )
    await eraseCanonicalSubjectCreationsOn(second.tx, learner, async () => {}, { now: minutes(22) })
    const merged = [
      `creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
      `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
    ]
    expect(store.rows).toHaveLength(1)
    expect(store.rows[0]?.transaction_id).toBe('1001')
    expect(store.rows[0]?.lease_token).toBeNull()

    // O ack e a falha do claim velho não mudam nada: a linha segue aberta com a lista unida.
    expect(await queue.complete(id, minutes(23), staleToken)).toBe(false)
    expect(await queue.fail(id, 'R2 fora', minutes(23), minutes(24), staleToken)).toBe(false)
    expect(store.rows[0]?.completed_at).toBeNull()
    expect(JSON.parse(store.rows[0]?.prefixes as string)).toEqual(merged)

    // A retirada foi reagendada: só depois do novo prazo.
    expect(await queue.claim(minutes(30), lease(minutes(30)))).toBeNull()
    const current = await queue.claim(minutes(43), lease(minutes(43)))
    expect(current).toMatchObject({ id, prefixes: merged, attempts: 2 })
    const token = (current as { leaseToken: string }).leaseToken
    expect(token).not.toBe(staleToken)
    expect(await queue.complete(id, minutes(44), staleToken)).toBe(false)
    expect(await queue.complete(id, minutes(44), token)).toBe(true)
    expect(store.rows[0]?.completed_at).toBe(minutes(44).toISOString())
    expect(store.rows[0]?.lease_token).toBeNull()
    expect(await queue.claim(minutes(60), lease(minutes(60)))).toBeNull()
    // Sem ficha (um worker antigo), a fila nunca confirma.
    expect(await queue.complete(id, minutes(61), '')).toBe(false)
  })

  test('claim depois do prazo do arrendamento troca a ficha: o primeiro worker não confirma', async () => {
    const store = erasureStore()
    const { tx, db } = fakeDatabase(
      { profile: { creator: A, fenced: true }, mode: 'legacy' },
      store,
    )
    await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    const queue = new DrizzleCreationSubjectErasureQueue(db)
    const first = (await queue.claim(minutes(21), lease(minutes(21)))) as {
      id: string
      leaseToken: string
    }
    expect(await queue.claim(minutes(25), lease(minutes(25)))).toBeNull()
    const second = (await queue.claim(minutes(32), lease(minutes(32)))) as { leaseToken: string }
    expect(second.leaseToken).not.toBe(first.leaseToken)
    expect(await queue.complete(first.id, minutes(33), first.leaseToken)).toBe(false)
    expect(await queue.fail(first.id, 'R2 fora', minutes(33), minutes(34), second.leaseToken)).toBe(
      true,
    )
    expect(store.rows[0]?.last_error).toBe('R2 fora')
    expect(store.rows[0]?.completed_at).toBeNull()
  })
})
