/**
 * Virada, lote V6b: o Pensa no armazenamento canônico. A transação falsa (pg-proxy) registra o SQL de
 * cada passo; as regras do banco (gatilhos, travas, a ordem com a exclusão e a purga) ficam provadas
 * em `tests/db/pensa-native-canonical-game.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  CreationSourceMigratingError,
  LearnerProfileRemovedError,
} from '../../src/domain/creations/creation.errors'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
} from '../../src/domain/creations/creation-history'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { PensaProjectError } from '../../src/domain/pensa/project.errors'
import {
  assertCanonicalPensaWriter,
  canonicalPensaGameKey,
  canonicalPensaPartKey,
  canonicalPensaRestoreReady,
  canonicalPensaUsedBytes,
  lockCanonicalPensaGame,
  publishCanonicalPensaRestore,
  reserveCanonicalPensaRestore,
} from '../../src/infrastructure/persistence/drizzle/canonical-pensa-game-writer'
import {
  lockPensaCreationSource,
  pensaCreationIdentity,
  pensaCreationStore,
  readPensaCreationSourceMode,
  selectPensaCreation,
} from '../../src/infrastructure/persistence/drizzle/pensa-creation-source'

type Tx = Parameters<typeof reserveCanonicalPensaRestore>[0]
type Answer = (text: string, params: unknown[]) => unknown[] | undefined

/** Cada consulta cai na primeira resposta cujo trecho aparece no SQL; o resto volta vazio. */
function fakeTx(answers: Array<[string, Answer | unknown[]]> = []) {
  const log: Array<{ text: string; params: unknown[] }> = []
  const tx = drizzle(
    async (text, params) => {
      log.push({ text, params })
      for (const [fragment, answer] of answers)
        if (text.includes(fragment)) {
          const rows = typeof answer === 'function' ? answer(text, params) : answer
          if (rows) return { rows }
        }
      return { rows: [] }
    },
    { casing: 'snake_case' },
  )
  return { tx: tx as unknown as Tx, log }
}

async function refusal(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run()
  } catch (error) {
    return error
  }
  return null
}

const operation = '11111111-1111-4111-8111-111111111111'
const controlRows = {
  legacy: ['legacy', 0, null],
  frozen: ['frozen', 1, operation],
  canonical: ['canonical', 2, operation],
} as const
const control = (mode: keyof typeof controlRows): [string, unknown[]] => [
  '"creation_source_controls"',
  [[...controlRows[mode]]],
]

const profileId = randomUUID(),
  accountId = randomUUID(),
  itemId = `pensa-${randomUUID().replaceAll('-', '')}`,
  kids: LearningStorageIdentity = {
    kind: 'learner_profile',
    profileId,
    creatorAccountSnapshotId: accountId,
  },
  adult: LearningStorageIdentity = { kind: 'adult_account', accountId }
const hash = 'a'.repeat(64),
  otherHash = 'b'.repeat(64)

describe('o modo da fonte no Pensa', () => {
  test('a fotografia lê só a linha de controle, sem trava; sem a linha ou inválida, o V1', async () => {
    for (const mode of ['legacy', 'frozen', 'canonical'] as const) {
      const { tx, log } = fakeTx([control(mode)])
      expect(await readPensaCreationSourceMode(tx, 'snapshot')).toBe(mode)
      expect(log).toHaveLength(1)
      expect(log[0]?.text).toContain('"creation_source_controls"')
      expect(log[0]?.text).not.toContain('pg_advisory')
      expect(log[0]?.text).not.toContain('for share')
    }
    expect(await readPensaCreationSourceMode(fakeTx().tx, 'snapshot')).toBe('legacy')
    const invalid = fakeTx([['"creation_source_controls"', [['canonical', 1, operation]]]])
    expect(await readPensaCreationSourceMode(invalid.tx, 'snapshot')).toBe('legacy')
  })

  test('quem grava toma a trava compartilhada da fonte e lê a linha FOR SHARE', async () => {
    const { tx, log } = fakeTx([control('canonical')])
    expect(await readPensaCreationSourceMode(tx, 'share')).toBe('canonical')
    expect(log).toHaveLength(2)
    expect(log[0]?.text).toContain(
      "pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))",
    )
    expect(log[1]?.text).toContain('"creation_source_controls"')
    expect(log[1]?.text).toContain('for share')
    expect(await refusal(() => readPensaCreationSourceMode(fakeTx().tx, 'share'))).toBeInstanceOf(
      CreationHistoryUnavailableError,
    )
    const invalid = fakeTx([['"creation_source_controls"', [['frozen', 0, null]]]])
    expect(await refusal(() => readPensaCreationSourceMode(invalid.tx, 'share'))).toBeInstanceOf(
      CreationHistoryConflictError,
    )
  })

  test('a fonte que mudou entre a carga e a trava dá o 503 da pausa', async () => {
    expect(await lockPensaCreationSource(fakeTx([control('legacy')]).tx, 'legacy')).toBe('legacy')
    for (const [snapshot, locked] of [
      ['legacy', 'frozen'],
      ['frozen', 'canonical'],
      ['canonical', 'legacy'],
    ] as const)
      expect(
        await refusal(() => lockPensaCreationSource(fakeTx([control(locked)]).tx, snapshot)),
      ).toBeInstanceOf(CreationSourceMigratingError)
  })
})

describe('o armazenamento do jogo', () => {
  test('legacy e frozen leem o V1 de sempre; canonical lê o canônico pelo tipo do sujeito', async () => {
    const owner = { userId: profileId, audience: 'kids' as const, accountId }
    const item = { tool: 'studio' as const, itemId }
    for (const mode of ['legacy', 'frozen'] as const) {
      const { tx, log } = fakeTx()
      await selectPensaCreation(tx, pensaCreationStore(mode), owner, item, 'update')
      expect(log[0]?.text).toContain('from "members"."creations"')
      expect(log[0]?.text).not.toContain('"subject_kind"')
      expect(log[0]?.text).toContain('"account_id" = ')
      expect(log[0]?.text).toContain('for update')
    }
    const { tx, log } = fakeTx()
    await selectPensaCreation(tx, pensaCreationStore('canonical'), owner, item, null)
    expect(log[0]?.text).toContain('from "members"."learning_creations"')
    expect(log[0]?.text).toContain('"subject_kind" = ')
    expect(log[0]?.text).toContain('"creator_account_snapshot_id" = ')
    expect(log[0]?.text).not.toContain('for update')
    expect(log[0]?.params).toContain('learner_profile')
  })

  test('a conferência das artes da restauração segue sem o público no V1, e o canônico filtra', async () => {
    const owner = {
      userId: profileId,
      audience: 'adult' as const,
      anyLegacyAudience: true as const,
    }
    const item = { tool: 'pinta' as const, itemId: 'arte' }
    const legacy = fakeTx()
    await selectPensaCreation(legacy.tx, pensaCreationStore('legacy'), owner, item, null)
    expect(legacy.log[0]?.text).not.toContain('"audience" = ')
    const canonical = fakeTx()
    await selectPensaCreation(canonical.tx, pensaCreationStore('canonical'), owner, item, null)
    expect(canonical.log[0]?.text).toContain('"audience" = ')
    expect(canonical.log[0]?.params).toContain('adult_account')
  })

  test('o sujeito: o perfil com a conta dele, ou a conta adulta', () => {
    expect(pensaCreationIdentity({ profileId, accountId })).toEqual(kids)
    expect(pensaCreationIdentity({ profileId, accountId, audience: 'kids' })).toEqual(kids)
    expect(pensaCreationIdentity({ profileId: accountId, accountId, audience: 'adult' })).toEqual(
      adult,
    )
  })

  test('os endereços canônicos usam as funções fixas do core, com o público', () => {
    expect(canonicalPensaGameKey(kids, itemId, 7)).toBe(
      `subject-creations/v1/learner_profile/creations/${profileId}/studio/${itemId}/7.json.gz`,
    )
    expect(canonicalPensaPartKey(kids, itemId, { hash, rev: 7 })).toBe(
      `subject-creations/v1/learner_profile/creations/${profileId}/studio/${itemId}/parts/${hash}.7.gz`,
    )
    expect(canonicalPensaGameKey(adult, itemId, 3)).toBe(
      `subject-creations/v1/adult_account/creations/adult/${accountId}/studio/${itemId}/3.json.gz`,
    )
    expect(canonicalPensaPartKey(adult, itemId, { hash, rev: 3 })).toBe(
      `subject-creations/v1/adult_account/creations/adult/${accountId}/studio/${itemId}/parts/${hash}.3.gz`,
    )
  })

  test('a trava do item é a da reserva nativa', async () => {
    const { tx, log } = fakeTx()
    await lockCanonicalPensaGame(tx, kids, itemId)
    expect(log[0]?.text).toContain('pg_advisory_xact_lock(hashtextextended(')
    expect(log[0]?.params).toContain(`creation:${profileId}:studio:${itemId}`)
  })
})

describe('a autoridade do gravador canônico', () => {
  const profile = (deletedAt: string | null, creator: string): [string, unknown[]] => [
    '"canonical_learner_profiles"',
    [[deletedAt, creator]],
  ]
  test('a criança com o registro vivo e do mesmo criador grava; a proveniência é conferida', async () => {
    const { tx, log } = fakeTx([profile(null, accountId)])
    expect(await refusal(() => assertCanonicalPensaWriter(tx, kids))).toBeNull()
    expect(log.some((entry) => entry.text.includes('learner_profile_erasure_fences'))).toBe(false)
    expect(log.at(-1)?.text).toContain('members.learning_creations')
  })

  test('o registro apagado, o criador diferente e a cerca da exclusão recusam', async () => {
    expect(
      await refusal(() =>
        assertCanonicalPensaWriter(fakeTx([profile('2026-12-08T10:00:00Z', accountId)]).tx, kids),
      ),
    ).toBeInstanceOf(LearnerProfileRemovedError)
    expect(
      await refusal(() =>
        assertCanonicalPensaWriter(fakeTx([profile(null, randomUUID())]).tx, kids),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    const fenced = fakeTx([['"learner_profile_erasure_fences"', [[profileId]]]])
    expect(await refusal(() => assertCanonicalPensaWriter(fenced.tx, kids))).toBeInstanceOf(
      LearnerProfileRemovedError,
    )
    const open = fakeTx()
    expect(await refusal(() => assertCanonicalPensaWriter(open.tx, kids))).toBeNull()
    expect(open.log.some((entry) => entry.text.includes('learner_profile_erasure_fences'))).toBe(
      true,
    )
  })

  test('o adulto com o namespace encerrado recusa', async () => {
    const closed = fakeTx([['as closed', [{ closed: true }]]])
    const error = await refusal(() => assertCanonicalPensaWriter(closed.tx, adult))
    expect(error).toBeInstanceOf(PensaProjectError)
    expect(error instanceof PensaProjectError && error.code).toBe('PROJECT_GONE')
    const open = fakeTx([['as closed', [{ closed: false }]]])
    expect(await refusal(() => assertCanonicalPensaWriter(open.tx, adult))).toBeNull()
  })
})

describe('a restauração canônica', () => {
  const at = new Date('2026-12-08T12:00:00.000Z'),
    creationId = randomUUID()

  test('a reserva registra os objetos da revisão nova e só sobe o contador', async () => {
    const { tx, log } = fakeTx([['update "members"."learning_creations"', [[creationId]]]])
    await reserveCanonicalPensaRestore(tx, kids, {
      creationId,
      itemId,
      revision: 5,
      parts: [{ hash, bytes: 4, rev: 2 }],
      at,
    })
    const registered = log.find((entry) =>
      entry.text.includes('insert into "members"."learning_studio_sealed_objects"'),
    )
    expect(registered?.params).toContain(canonicalPensaGameKey(kids, itemId, 5))
    expect(registered?.params).toContain(canonicalPensaPartKey(kids, itemId, { hash, rev: 5 }))
    const reserved = log.find((entry) =>
      entry.text.includes('update "members"."learning_creations"'),
    )
    expect(reserved?.text).toContain('set "last_reserved_revision" = ')
    expect(reserved?.text).not.toContain('"pending_revision"')
    expect(reserved?.text).not.toContain('"revision" = ')
    expect(reserved?.params).toContain(5)
    expect(log.indexOf(registered!)).toBeLessThan(log.indexOf(reserved!))
    // Sem a linha (outro sujeito), nada passa.
    const missing = fakeTx()
    expect(
      await refusal(() =>
        reserveCanonicalPensaRestore(missing.tx, kids, {
          creationId,
          itemId,
          revision: 5,
          parts: [],
          at,
        }),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
  })

  test('o publicar exige os destinos exatos da revisão reservada e os objetos promovíveis', async () => {
    const files = [
      { destination: canonicalPensaGameKey(kids, itemId, 5) },
      { destination: canonicalPensaPartKey(kids, itemId, { hash, rev: 5 }) },
    ]
    const ready = fakeTx()
    expect(
      await canonicalPensaRestoreReady(ready.tx, kids, {
        itemId,
        revision: 5,
        parts: [{ hash }],
        files,
      }),
    ).toBe(true)
    expect(ready.log[0]?.text).toContain('jsonb_array_elements_text')
    const v1 = fakeTx()
    expect(
      await canonicalPensaRestoreReady(v1.tx, kids, {
        itemId,
        revision: 5,
        parts: [{ hash }],
        files: [{ destination: `creations/${profileId}/studio/${itemId}/5.json.gz` }, files[1]!],
      }),
    ).toBe(false)
    expect(v1.log).toHaveLength(0)
    const claimed = fakeTx([['jsonb_array_elements_text', [{ '?column?': 1 }]]])
    expect(
      await canonicalPensaRestoreReady(claimed.tx, kids, {
        itemId,
        revision: 5,
        parts: [{ hash }],
        files,
      }),
    ).toBe(false)
  })

  test('o publicar grava as colunas da restauração do V1 e retira o que foi substituído', async () => {
    const { tx, log } = fakeTx([['update "members"."learning_creations"', [[creationId]]]])
    const previous = canonicalPensaGameKey(kids, itemId, 4)
    await publishCanonicalPensaRestore(tx, kids, {
      current: {
        id: creationId,
        storageRef: previous,
        parts: [
          { hash, bytes: 4, rev: 2 },
          { hash: otherHash, bytes: 6, rev: 4 },
        ],
      },
      itemId,
      revision: 5,
      storageRef: canonicalPensaGameKey(kids, itemId, 5),
      creation: {
        name: 'Jogo dos pares',
        kind: 'pro',
        bytes: 10,
        formatVersion: 1,
        contentFingerprint: null,
        parts: [{ hash, bytes: 4, rev: 1 }],
      },
      at,
    })
    const published = log.find((entry) =>
      entry.text.includes('update "members"."learning_creations"'),
    )
    for (const column of [
      'revision',
      'storage_ref',
      'name',
      'kind',
      'bytes',
      'format_version',
      'content_fingerprint',
      'parts',
      'item_updated_at',
      'synced_at',
    ])
      expect(published?.text).toContain(`"${column}" = `)
    for (const untouched of ['pending_revision', 'last_reserved_revision', 'thumb', 'deleted_at'])
      expect(published?.text).not.toContain(`"${untouched}" = `)
    expect(published?.params).toContain(JSON.stringify([{ hash, bytes: 4, rev: 5 }]))
    const retired = log.find(
      (entry) =>
        entry.text.includes('insert into "members"."learning_studio_sealed_objects"') &&
        log.indexOf(entry) > log.indexOf(published!),
    )
    expect(retired?.params).toContain(previous)
    expect(retired?.params).toContain(canonicalPensaPartKey(kids, itemId, { hash, rev: 2 }))
    expect(retired?.params).toContain(
      canonicalPensaPartKey(kids, itemId, { hash: otherHash, rev: 4 }),
    )
    expect(retired?.params).not.toContain(canonicalPensaGameKey(kids, itemId, 5))
    expect(retired?.params).not.toContain(canonicalPensaPartKey(kids, itemId, { hash, rev: 5 }))
  })

  test('a cota soma o uso canônico do sujeito pela seleção canônica', async () => {
    const { tx, log } = fakeTx([['from "members"."learning_creations"', [['studio', 1, '30']]]])
    expect(await canonicalPensaUsedBytes(tx, kids)).toBe(30)
    expect(log[0]?.text).toContain('"subject_kind" = ')
    expect(log[0]?.text).toContain('"storage_ref" is not null')
  })
})
