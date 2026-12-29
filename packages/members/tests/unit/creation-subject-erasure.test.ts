import { describe, expect, test } from 'bun:test'
import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { ForbiddenError } from '@sistemazero/core/http'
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
import { assertCreationSubjectOpen } from '../../src/infrastructure/persistence/drizzle/creation-subject-fence'
import { galleryCopyAttemptPrefix } from '../../src/infrastructure/persistence/drizzle/gallery-copy.repository'

/**
 * Virada, peça 1: o apagamento das criações de UM sujeito. Aqui, sem banco: os prefixos saem das
 * funções de chave existentes, o caso do UUID igual estreita a varredura, e a ordem dos comandos
 * (travas, registro antes dos DELETEs, o antigo apagado em qualquer modo da fonte desde o lote V2).
 * O banco real fica nos testes de `tests/db/`.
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
/** O perfil só legado: sem linha canônica, quem chama passa o criador nulo. */
const legacyOnly: CreationErasureSubject = {
  kind: 'learner_profile',
  profileId: P,
  creatorAccountSnapshotId: null,
}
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
    for (const tool of ['studio', 'pinta', 'molda', 'sonora'] as const) {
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
        ...[
          'studio',
          'pinta',
          'molda',
          'sonora',
          'lesson-studio',
          'lesson-pinta',
          'lesson-molda',
          'lesson-pensa',
        ].map((tool) => `creations/${A}/${tool}/`),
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
  /** A linha canônica do perfil (ausente = perfil só legado). */
  profile?: { creator: string | null; fenced: boolean }
  /** A cerca do perfil sem linha canônica (`learner_profile_erasure_fences`). */
  erasureFence?: boolean
  /** A cerca do adulto (`isAdultNamespaceClosed`). */
  adultClosed?: boolean
  sharedProbe?: boolean
  mode: 'legacy' | 'frozen' | 'canonical'
  copies?: { generation: string; block_id: string; request_id: string | null }[]
  rows?: Record<string, number>
}
/** A linha que `readLearnerCreationFence` lê (canônica + cerca do perfil sem linha canônica). */
function fenceRow(answers: Pick<Scenario, 'profile' | 'erasureFence'>) {
  return {
    canonical: answers.profile !== undefined,
    creator: answers.profile?.creator ?? null,
    fenced: answers.profile?.fenced ?? false,
    erasure_fence: answers.erasureFence === true,
  }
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
      if (text.includes('as closed')) return { rows: [{ closed: scenario.adultClosed === true }] }
      if (text.includes('from "members"."creation_subject_generations" where subject_kind='))
        return { rows: scenario.anchor ? [scenario.anchor] : [] }
      if (text.includes('learner_profile_erasure_fences')) return { rows: [fenceRow(scenario)] }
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
        revision: 1,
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
        studio_builder_project_deletions: 2,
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
      'learning_sonora_objects',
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
    ])
    // As âncoras, os marcadores, o livro da virada, o Pensa e as cercas curtas do construtor do
    // Estúdio (ficam até vencer) nunca entram.
    for (const kept of [
      'creation_subject_generations',
      'subject_domain_origins',
      'creation_profile_origins',
      'creation_source_cut_items',
      'pensa_projects',
      'studio_builder_project_deletions',
      'adult_studio_builder_project_deletions',
    ])
      expect(deletedTables(log)).not.toContain(kept)
    // O orçamento de quem chama roda antes de cada comando.
    expect(budget).toBe(log.length)
    expect(receipt).toMatchObject({
      policy: 'members-creation-subject-erasure-v2',
      subject: { kind: 'learner_profile', profileId: P },
      sourceMode: 'legacy',
      deleted: {
        learning_creations: 2,
        creations: 3,
        gallery_copy_attempts: 1,
        studio_sealed_heads: 1,
      },
      kept: { studio_builder_project_deletions: 2 },
      scheduled: {
        prefixes: [
          `creations/${P}/`,
          `subject-creations/v1/learner_profile/creations/${P}/`,
          `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
        ],
        legacySweep: 'whole_prefix',
        notBefore: '2026-12-06T12:20:00.000Z',
        revision: 1,
      },
      pending: [],
      erasedAt: now.toISOString(),
    })
    const stored = log.at(-1)
    expect(
      stored?.sql.startsWith('update "members"."creation_subject_erasures" set "receipt"'),
    ).toBe(true)
  })

  test.each([
    'frozen',
    'canonical',
  ] as const)('fonte %s (lote V2): o canônico e o antigo saem, sem pendência', async (mode) => {
    const { tx, log } = fakeDatabase({
      anchor: { creator: A, generation: BIRTH },
      profile: { creator: A, fenced: true },
      mode,
      rows: { learning_creations: 1, creations: 4, creation_inventory_floors: 1 },
    })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    const deleted = deletedTables(log)
    for (const table of [
      'learning_creations',
      'creations',
      'creation_inventory_floors',
      'studio_sealed_heads',
      'creation_subject_bindings',
    ])
      expect(deleted).toContain(table)
    // A intenção do V1 é a linha do apagamento desta transação, gravada antes do primeiro DELETE.
    const register = log.findIndex((entry) =>
      entry.sql.startsWith('insert into "members"."creation_subject_erasures"'),
    )
    const legacyDelete = log.findIndex((entry) =>
      entry.sql.startsWith('with changed as(delete from "members"."pinta_causal_objects"'),
    )
    expect(register).toBeGreaterThan(-1)
    expect(register).toBeLessThan(legacyDelete)
    // Nenhuma contagem no lugar do DELETE.
    expect(
      log.some((entry) =>
        entry.sql.startsWith('select count(*)::int as count from "members"."creations"'),
      ),
    ).toBe(false)
    expect(receipt.sourceMode).toBe(mode)
    expect(receipt.pending).toEqual([])
    expect(receipt.deleted).toMatchObject({
      learning_creations: 1,
      creations: 4,
      creation_inventory_floors: 1,
    })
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

  test('adulto encerrado: as tabelas do adulto, a pasta adulta e as linhas do público adulto', async () => {
    const { tx, log } = fakeDatabase({
      adultClosed: true,
      mode: 'legacy',
      rows: { creations: 2, adult_studio_builder_project_deletions: 1 },
    })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, adult, async () => {}, { now })
    expect(lockKeys(log)).toEqual([`members-account:${A}`, `creation-quota:${A}`])
    expect(deletedTables(log)).not.toContain('adult_studio_builder_project_deletions')
    expect(receipt.kept).toEqual({ adult_studio_builder_project_deletions: 1 })
    const legacyDelete = log.find((entry) =>
      entry.sql.startsWith('with changed as(delete from "members"."creations"'),
    )
    expect(legacyDelete?.params).toEqual([A, 'adult'])
    expect(receipt.scheduled.prefixes).toEqual([
      `creations/adult/${A}/`,
      `subject-creations/v1/adult_account/creations/adult/${A}/`,
    ])
  })

  test.each([
    ['perfil sem a cerca', learner, { profile: { creator: A, fenced: false } }],
    // Perfil só legado: sem linha canônica e sem `learner_profile_erasure_fences`, nada sai.
    ['perfil sem linha canônica e sem a cerca da exclusão', legacyOnly, {}],
    // Com a cerca, mas quem chama diz que há um criador: não confere com a falta de linha canônica.
    ['perfil sem linha canônica chamado com criador', learner, { erasureFence: true }],
    [
      'perfil com outro criador na âncora',
      learner,
      { anchor: { creator: OTHER, generation: BIRTH }, profile: { creator: A, fenced: true } },
    ],
    [
      'perfil com outro criador na linha canônica',
      learner,
      { profile: { creator: OTHER, fenced: true } },
    ],
    ['adulto sem a cerca da conta nem a remoção adulta', adult, { adultClosed: false }],
  ] as const)('%s: recusa sem gravar nem apagar nada', async (_case, subject, scenario) => {
    {
      const { tx, log } = fakeDatabase({ ...scenario, mode: 'legacy' })
      let refused: unknown = null
      try {
        await eraseCanonicalSubjectCreationsOn(tx, subject, async () => {}, { now })
      } catch (error) {
        refused = error
      }
      expect(refused instanceof CreationSubjectErasureConflictError).toBe(true)
      expect(log.some((entry) => /^(insert|update|delete|with changed)/.test(entry.sql))).toBe(
        false,
      )
    }
  })

  test('perfil só legado com a cerca da exclusão: sem trava de conta, apaga e agenda', async () => {
    const store = erasureStore()
    const { tx, log } = fakeDatabase(
      { erasureFence: true, mode: 'legacy', rows: { creations: 2 } },
      store,
    )
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, legacyOnly, async () => {}, { now })
    // Não há conta criadora: só `learner-profile` → `creation-quota`.
    expect(lockKeys(log)).toEqual([`learner-profile:${P}`, `creation-quota:${P}`])
    expect(receipt).toMatchObject({
      subject: { kind: 'learner_profile', profileId: P },
      deleted: { creations: 2 },
      scheduled: {
        prefixes: [`creations/${P}/`, `subject-creations/v1/learner_profile/creations/${P}/`],
        legacySweep: 'whole_prefix',
        revision: 1,
      },
      pending: [],
    })
    expect(store.rows[0]?.creator_account_snapshot_id).toBeNull()
  })

  test('perfil só legado com âncora revisada de outro criador: a âncora só dá a geração', async () => {
    const { tx } = fakeDatabase({
      erasureFence: true,
      anchor: { creator: A, generation: BIRTH },
      mode: 'legacy',
    })
    const receipt = await eraseCanonicalSubjectCreationsOn(tx, legacyOnly, async () => {}, { now })
    expect(receipt.scheduled.prefixes).toContain(
      `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
    )
  })

  test('repetir com a fonte pausada e de volta ao legado: a mesma linha, a mesma versão, a transação nova', async () => {
    const store = erasureStore()
    const frozen = fakeDatabase(
      { profile: { creator: A, fenced: true }, mode: 'frozen', rows: { creations: 3 } },
      store,
    )
    const first = await eraseCanonicalSubjectCreationsOn(frozen.tx, learner, async () => {}, {
      now,
    })
    expect(first.pending).toEqual([])
    expect(first.deleted.creations).toBe(3)
    store.nextTransaction()
    const legacyAgain = fakeDatabase(
      { profile: { creator: A, fenced: true }, mode: 'legacy', rows: { creations: 0 } },
      store,
    )
    const retry = await eraseCanonicalSubjectCreationsOn(legacyAgain.tx, learner, async () => {}, {
      now: new Date(now.getTime() + 60_000),
    })
    expect(retry.pending).toEqual([])
    expect(retry.deleted.creations).toBe(0)
    expect(retry.scheduled).toEqual({ ...first.scheduled })
    expect(store.rows).toHaveLength(1)
    // A autorização é sempre da transação atual.
    expect(store.rows[0]?.transaction_id).toBe('1001')
  })
})

describe('fila da retirada: a versão da lista cerca o ack velho', () => {
  const minutes = (n: number) => new Date(now.getTime() + n * 60_000)
  const lease = (at: Date) => new Date(at.getTime() - 10 * 60_000)
  const profile = { creator: A, fenced: true }
  type Claimed = { id: string; revision: number; prefixes: string[] }

  test('claim, prazo vence, novo claim: o primeiro trabalhador ainda fecha a mesma lista', async () => {
    const store = erasureStore()
    const { tx, db } = fakeDatabase({ profile, mode: 'legacy' }, store)
    await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    const queue = new DrizzleCreationSubjectErasureQueue(db)
    // Antes do prazo das URLs, nada sai.
    expect(await queue.claim(minutes(5), lease(minutes(5)))).toBeNull()
    const first = (await queue.claim(minutes(21), lease(minutes(21)))) as Claimed
    expect(first).toMatchObject({
      scope: 'subject-erasure',
      accountId: null,
      userIds: [],
      attempts: 1,
      revision: 1,
    })
    // O arrendamento de 10 minutos ainda vale; depois dele, outro trabalhador pega a mesma versão.
    expect(await queue.claim(minutes(25), lease(minutes(25)))).toBeNull()
    const second = (await queue.claim(minutes(32), lease(minutes(32)))) as Claimed
    expect(second).toMatchObject({ id: first.id, revision: 1, attempts: 2 })
    // O primeiro termina depois e fecha (apagar é idempotente); o segundo ack não muda nada.
    expect(await queue.complete(first.id, minutes(33), first.revision)).toBe(true)
    expect(await queue.complete(second.id, minutes(34), second.revision)).toBe(false)
    expect(store.rows[0]?.completed_at).toBe(minutes(33).toISOString())
    expect(await queue.claim(minutes(60), lease(minutes(60)))).toBeNull()
    // Sem versão, essa fila nunca confirma.
    expect(await queue.complete(first.id, minutes(61), 0)).toBe(false)
  })

  test('repetição com prefixo a mais: versão nova, o ack da velha não fecha; o novo claim fecha', async () => {
    const store = erasureStore()
    const first = fakeDatabase({ profile, mode: 'legacy' }, store)
    await eraseCanonicalSubjectCreationsOn(first.tx, learner, async () => {}, { now })
    const queue = new DrizzleCreationSubjectErasureQueue(first.db)
    const stale = (await queue.claim(minutes(21), lease(minutes(21)))) as Claimed
    expect(stale.prefixes).toEqual([
      `creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
    ])
    // Outra transação, agora com a âncora: o prefixo da aula entra e a versão sobe.
    store.nextTransaction()
    const second = fakeDatabase(
      { anchor: { creator: A, generation: BIRTH }, profile, mode: 'legacy' },
      store,
    )
    const receipt = await eraseCanonicalSubjectCreationsOn(second.tx, learner, async () => {}, {
      now: minutes(22),
    })
    const merged = [
      `creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
      `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${P}/`,
    ]
    expect(store.rows).toHaveLength(1)
    expect(store.rows[0]?.transaction_id).toBe('1001')
    expect(store.rows[0]?.revision).toBe(2)
    expect(receipt.scheduled).toMatchObject({ prefixes: merged, revision: 2 })
    // O ack e a falha da versão velha não mudam nada: a linha segue aberta com a lista unida.
    expect(await queue.complete(stale.id, minutes(23), stale.revision)).toBe(false)
    expect(await queue.fail(stale.id, 'R2 fora', minutes(23), minutes(24), stale.revision)).toBe(
      false,
    )
    expect(store.rows[0]?.completed_at).toBeNull()
    expect(JSON.parse(store.rows[0]?.prefixes as string)).toEqual(merged)
    // A retirada foi reagendada: só depois do novo prazo, com a lista nova.
    expect(await queue.claim(minutes(30), lease(minutes(30)))).toBeNull()
    const current = (await queue.claim(minutes(43), lease(minutes(43)))) as Claimed
    expect(current).toMatchObject({ id: stale.id, prefixes: merged, revision: 2 })
    expect(await queue.complete(current.id, minutes(44), current.revision)).toBe(true)
    expect(store.rows[0]?.completed_at).toBe(minutes(44).toISOString())
  })

  test('repetição com a mesma lista: a versão fica e a retirada já feita não reabre', async () => {
    const store = erasureStore()
    const { tx, db } = fakeDatabase({ profile, mode: 'legacy' }, store)
    await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    const queue = new DrizzleCreationSubjectErasureQueue(db)
    const claimed = (await queue.claim(minutes(21), lease(minutes(21)))) as Claimed
    expect(await queue.complete(claimed.id, minutes(22), claimed.revision)).toBe(true)
    store.nextTransaction()
    const again = fakeDatabase({ profile, mode: 'legacy' }, store)
    const receipt = await eraseCanonicalSubjectCreationsOn(again.tx, learner, async () => {}, {
      now: minutes(40),
    })
    expect(store.rows[0]).toMatchObject({
      revision: 1,
      transaction_id: '1001',
      completed_at: minutes(22).toISOString(),
    })
    expect(receipt.scheduled).toMatchObject({
      revision: 1,
      notBefore: '2026-12-06T12:20:00.000Z',
    })
  })

  test('repetição que estreita: a pasta inteira sai da lista guardada e do recibo', async () => {
    const store = erasureStore()
    const first = fakeDatabase({ profile, mode: 'legacy' }, store)
    await eraseCanonicalSubjectCreationsOn(first.tx, learner, async () => {}, { now })
    expect(JSON.parse(store.rows[0]?.prefixes as string)).toContain(`creations/${P}/`)
    // Na segunda vez quem chama conhece a conta com o UUID do perfil.
    store.nextTransaction()
    const second = fakeDatabase(
      {
        profile,
        mode: 'legacy',
        copies: [{ generation: COPY_GENERATION, block_id: BLOCK, request_id: REQUEST }],
      },
      store,
    )
    const receipt = await eraseCanonicalSubjectCreationsOn(second.tx, learner, async () => {}, {
      now: minutes(5),
      accountIds: [P],
    })
    const stored = JSON.parse(store.rows[0]?.prefixes as string) as string[]
    expect(stored).not.toContain(`creations/${P}/`)
    expect(stored).toContain(`creations/${P}/studio/`)
    expect(stored).toContain(copy(P))
    expect(receipt.scheduled.prefixes).toEqual(stored)
    expect(receipt.scheduled).toMatchObject({ legacySweep: 'kids_tools_only', revision: 2 })
    // Estreitar é para sempre: uma terceira chamada sem o sinal não volta à pasta inteira.
    store.nextTransaction()
    const third = fakeDatabase({ profile, mode: 'legacy' }, store)
    const after = await eraseCanonicalSubjectCreationsOn(third.tx, learner, async () => {}, {
      now: minutes(6),
    })
    expect(after.scheduled.prefixes).not.toContain(`creations/${P}/`)
    expect(after.scheduled).toMatchObject({ legacySweep: 'kids_tools_only', revision: 2 })
  })

  test('falha sem a versão (job malformado) ainda chega à linha pelo id e grava o erro', async () => {
    const store = erasureStore()
    const { tx, db } = fakeDatabase({ profile, mode: 'legacy' }, store)
    await eraseCanonicalSubjectCreationsOn(tx, learner, async () => {}, { now })
    const queue = new DrizzleCreationSubjectErasureQueue(db)
    const claimed = (await queue.claim(minutes(21), lease(minutes(21)))) as Claimed
    expect(await queue.fail(claimed.id, 'Job inválido', minutes(22), minutes(23))).toBe(true)
    expect(store.rows[0]).toMatchObject({
      last_error: 'Job inválido',
      locked_at: null,
      not_before: minutes(23).toISOString(),
      completed_at: null,
    })
  })
})

describe('cerca do sujeito no construtor do Estúdio', () => {
  function fenceDatabase(answers: {
    profileFenced?: boolean
    erasureFence?: boolean
    adultClosed?: boolean
  }) {
    const log: { sql: string; params: unknown[] }[] = []
    const db = drizzle(
      async (text, params) => {
        log.push({ sql: text, params })
        if (text.includes('as closed')) return { rows: [{ closed: answers.adultClosed === true }] }
        if (text.includes('learner_profile_erasure_fences'))
          return {
            rows: [
              fenceRow({
                profile:
                  answers.profileFenced === undefined
                    ? undefined
                    : { creator: A, fenced: answers.profileFenced },
                erasureFence: answers.erasureFence,
              }),
            ],
          }
        return { rows: [] }
      },
      { casing: 'snake_case' },
    )
    return { db: db as unknown as Parameters<typeof assertCreationSubjectOpen>[0], log }
  }
  async function refusal(work: () => Promise<unknown>) {
    try {
      await work()
      return null
    } catch (error) {
      return error
    }
  }

  test('perfil cercado não abre trabalho novo; a trava do perfil vem antes da leitura', async () => {
    const fenced = fenceDatabase({ profileFenced: true })
    const error = await refusal(() =>
      assertCreationSubjectOpen(fenced.db, { accountId: A, userId: P, audience: 'kids' }),
    )
    expect(error instanceof ForbiddenError).toBe(true)
    expect(fenced.log[0]?.params).toEqual([`learner-profile:${P}`])
    // O perfil só legado com a cerca da exclusão (sem linha canônica) também é recusado.
    const legacyFenced = fenceDatabase({ erasureFence: true })
    expect(
      (await refusal(() =>
        assertCreationSubjectOpen(legacyFenced.db, { accountId: A, userId: P }),
      )) instanceof ForbiddenError,
    ).toBe(true)
    for (const answers of [{ profileFenced: false }, {}]) {
      const open = fenceDatabase(answers)
      expect(
        await refusal(() => assertCreationSubjectOpen(open.db, { accountId: A, userId: P })),
      ).toBeNull()
    }
  })

  test('adulto encerrado não abre trabalho novo; adulto aberto segue', async () => {
    const closed = fenceDatabase({ adultClosed: true })
    expect(
      (await refusal(() =>
        assertCreationSubjectOpen(closed.db, { accountId: A, userId: A, audience: 'adult' }),
      )) instanceof ForbiddenError,
    ).toBe(true)
    const open = fenceDatabase({ adultClosed: false })
    expect(
      await refusal(() =>
        assertCreationSubjectOpen(open.db, { accountId: A, userId: A, audience: 'adult' }),
      ),
    ).toBeNull()
    expect(open.log.some((entry) => entry.sql.includes('learner-profile'))).toBe(false)
  })
})
