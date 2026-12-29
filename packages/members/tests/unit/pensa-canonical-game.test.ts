/**
 * Virada, lote V6b: o Pensa no armazenamento canônico. A transação falsa (pg-proxy) registra o SQL de
 * cada passo; as regras do banco (gatilhos, travas, a ordem com a exclusão e a purga) ficam provadas
 * em `tests/db/pensa-native-canonical-game.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { getTableColumns } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  CreationNotFoundError,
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
  canonicalPensaNextRevision,
  canonicalPensaPartKey,
  canonicalPensaRestoreReady,
  canonicalPensaUsedBytes,
  lockCanonicalPensaGame,
  publishCanonicalPensaRestore,
  reserveCanonicalPensaRestore,
} from '../../src/infrastructure/persistence/drizzle/canonical-pensa-game-writer'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePensaCanonicalCreations } from '../../src/infrastructure/persistence/drizzle/pensa-canonical-creations.reader'
import {
  lockPensaCreationSource,
  pensaCreationIdentity,
  pensaCreationStore,
  pensaDeletionPrefixes,
  pensaGameObjectKeys,
  readPensaCreationSourceMode,
  selectPensaCreation,
} from '../../src/infrastructure/persistence/drizzle/pensa-creation-source'
import { learningCreations } from '../../src/infrastructure/persistence/drizzle/schema'
import { activationRecordFixture } from '../support/creation-source-activation-record-fixture'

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
  // Lote V7a: em canonical, o registro da ativação (V2) e o vínculo com o corte ativado.
  const activation = activationRecordFixture(operation)
  const activated = (
    record: unknown[] | null = activation.row,
    linked = true,
  ): Array<[string, Answer | unknown[]]> => [
    ['"creation_source_operations"', record ? [record] : []],
    ['"creation_source_cuts"', [{ ok: linked }]],
  ]
  const noLock = (log: Array<{ text: string }>) => {
    for (const entry of log) {
      expect(entry.text).not.toContain('pg_advisory')
      expect(entry.text).not.toContain('for share')
    }
  }

  test('a fotografia: legacy e frozen leem só a linha de controle; canonical confere o registro da ativação; sem a linha ou inválida, o V1', async () => {
    for (const mode of ['legacy', 'frozen'] as const) {
      const { tx, log } = fakeTx([control(mode), ...activated()])
      expect(await readPensaCreationSourceMode(tx, 'snapshot')).toBe(mode)
      expect(log).toHaveLength(1)
      expect(log[0]?.text).toContain('"creation_source_controls"')
      noLock(log)
    }
    const { tx, log } = fakeTx([control('canonical'), ...activated()])
    expect(await readPensaCreationSourceMode(tx, 'snapshot')).toBe('canonical')
    expect(log.map((entry) => entry.text)).toHaveLength(3)
    expect(log[0]?.text).toContain('"creation_source_controls"')
    expect(log[1]?.text).toContain('"creation_source_operations"')
    expect(log[2]?.text).toContain('"creation_source_cuts"')
    noLock(log)
    expect(await readPensaCreationSourceMode(fakeTx().tx, 'snapshot')).toBe('legacy')
    const invalid = fakeTx([['"creation_source_controls"', [['canonical', 1, operation]]]])
    expect(await readPensaCreationSourceMode(invalid.tx, 'snapshot')).toBe('legacy')
  })

  test('quem grava toma a trava compartilhada da fonte, lê a linha FOR SHARE e, em canonical, o registro da ativação', async () => {
    const { tx, log } = fakeTx([control('canonical'), ...activated()])
    expect(await readPensaCreationSourceMode(tx, 'share')).toBe('canonical')
    expect(log).toHaveLength(4)
    expect(log[0]?.text).toContain(
      "pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))",
    )
    expect(log[1]?.text).toContain('"creation_source_controls"')
    expect(log[1]?.text).toContain('for share')
    expect(log[2]?.text).toContain('"creation_source_operations"')
    expect(log[3]?.text).toContain('"creation_source_cuts"')
    // Fora de canonical, nenhum registro é lido.
    for (const mode of ['legacy', 'frozen'] as const) {
      const blocked = fakeTx([control(mode), ...activated()])
      expect(await readPensaCreationSourceMode(blocked.tx, 'share')).toBe(mode)
      expect(blocked.log).toHaveLength(2)
    }
    expect(await refusal(() => readPensaCreationSourceMode(fakeTx().tx, 'share'))).toBeInstanceOf(
      CreationHistoryUnavailableError,
    )
    const invalid = fakeTx([['"creation_source_controls"', [['frozen', 0, null]]]])
    expect(await refusal(() => readPensaCreationSourceMode(invalid.tx, 'share'))).toBeInstanceOf(
      CreationHistoryConflictError,
    )
  })

  test('canonical sem um registro de ativação íntegro e igual à linha de controle recusa', async () => {
    // O registro ausente, o registro adulterado, o de outra ativação e o corte que não está mais
    // ativado: os dois acessos recusam (na fotografia, a releitura vê a mesma linha).
    const forged = [...activation.row]
    forged[6] = {}
    const other = activationRecordFixture(randomUUID()).row
    for (const answers of [
      activated(null),
      activated(forged),
      activated(other),
      activated(activation.row, false),
    ])
      for (const access of ['share', 'snapshot'] as const)
        expect(
          await refusal(() =>
            readPensaCreationSourceMode(fakeTx([control('canonical'), ...answers]).tx, access),
          ),
        ).toBeInstanceOf(CreationHistoryConflictError)
  })

  test('na fotografia, o conflito relê a linha de controle uma vez: igual recusa, mudou vale o estado novo', async () => {
    const second = randomUUID(),
      secondActivation = activationRecordFixture(second)
    /** A linha de controle muda na segunda leitura; o registro existe só para `withRecord`. */
    function changing(after: unknown[] | null, withRecord?: string) {
      let reads = 0
      return fakeTx([
        [
          '"creation_source_controls"',
          () => {
            reads += 1
            return reads === 1 ? [[...controlRows.canonical]] : after ? [after] : []
          },
        ],
        [
          '"creation_source_operations"',
          (_text, params) =>
            withRecord && params.includes(withRecord) ? [secondActivation.row] : [],
        ],
        ['"creation_source_cuts"', [{ ok: true }]],
      ])
    }
    // Uma desativação cometeu entre a linha e o registro: vale a pausa (o V1).
    const paused = changing(['frozen', 1, randomUUID()])
    expect(await readPensaCreationSourceMode(paused.tx, 'snapshot')).toBe('frozen')
    expect(
      paused.log.filter((entry) => entry.text.includes('"creation_source_controls"')),
    ).toHaveLength(2)
    // A linha de controle sumiu na releitura: o V1, como sem a linha.
    expect(await readPensaCreationSourceMode(changing(null).tx, 'snapshot')).toBe('legacy')
    // Uma ativação nova, com o registro íntegro: canonical de novo, conferido.
    const reactivated = changing(['canonical', 2, second], second)
    expect(await readPensaCreationSourceMode(reactivated.tx, 'snapshot')).toBe('canonical')
    // A mesma linha: o conflito fica.
    expect(
      await refusal(() =>
        readPensaCreationSourceMode(changing([...controlRows.canonical]).tx, 'snapshot'),
      ),
    ).toBeInstanceOf(CreationHistoryConflictError)
    // Quem grava não relê: o conflito sai direto.
    expect(
      await refusal(() =>
        readPensaCreationSourceMode(changing(['frozen', 1, randomUUID()]).tx, 'share'),
      ),
    ).toBeInstanceOf(CreationHistoryConflictError)
  })

  test('a fonte que mudou entre a carga e a trava dá o 503 da pausa', async () => {
    expect(
      await lockPensaCreationSource(fakeTx([control('legacy'), ...activated()]).tx, 'legacy'),
    ).toBe('legacy')
    for (const [snapshot, locked] of [
      ['legacy', 'frozen'],
      ['frozen', 'canonical'],
      ['canonical', 'legacy'],
    ] as const)
      expect(
        await refusal(() =>
          lockPensaCreationSource(fakeTx([control(locked), ...activated()]).tx, snapshot),
        ),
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

  test('os endereços do jogo levam o público nos dois armazenamentos (o adulto corrigido no V1)', () => {
    const v1Kids = pensaGameObjectKeys(
      pensaCreationStore('legacy'),
      { profileId, accountId },
      itemId,
    )
    expect(v1Kids.main(3)).toBe(`creations/${profileId}/studio/${itemId}/3.json.gz`)
    expect(v1Kids.part(hash, 3)).toBe(`creations/${profileId}/studio/${itemId}/parts/${hash}.3.gz`)
    const v1Adult = pensaGameObjectKeys(
      pensaCreationStore('frozen'),
      { profileId: accountId, accountId, audience: 'adult' },
      itemId,
    )
    expect(v1Adult.main(3)).toBe(`creations/adult/${accountId}/studio/${itemId}/3.json.gz`)
    expect(v1Adult.part(hash, 3)).toBe(
      `creations/adult/${accountId}/studio/${itemId}/parts/${hash}.3.gz`,
    )
    const canonical = pensaGameObjectKeys(
      pensaCreationStore('canonical'),
      { profileId: accountId, accountId, audience: 'adult' },
      itemId,
    )
    expect(canonical.main(3)).toBe(canonicalPensaGameKey(adult, itemId, 3))
    expect(canonical.part(hash, 3)).toBe(canonicalPensaPartKey(adult, itemId, { hash, rev: 3 }))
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
    // A condição repete a régua: a revisão nova fica acima da reservada e da viva.
    expect(reserved?.text).toContain('"last_reserved_revision" < ')
    expect(reserved?.text).toContain('"learning_creations"."revision" < ')
    expect(reserved?.params).toContain(5)
    expect(log.indexOf(registered!)).toBeLessThan(log.indexOf(reserved!))
    // Sem a linha (outro sujeito, ou a revisão já passou), nada passa.
    const missing = fakeTx()
    const error = await refusal(() =>
      reserveCanonicalPensaRestore(missing.tx, kids, {
        creationId,
        itemId,
        revision: 5,
        parts: [],
        at,
      }),
    )
    expect(error).toBeInstanceOf(PensaProjectError)
    expect(error instanceof PensaProjectError && error.code).toBe('REVISION_CONFLICT')
  })

  test('a revisão nova fica acima da reservada, da viva e da pendente', () => {
    expect(
      canonicalPensaNextRevision({ lastReservedRevision: 3, revision: 3, pendingRevision: null }),
    ).toBe(4)
    // A V4 copia os contadores como estão: a reservada + 1 seria a chave da revisão viva.
    expect(
      canonicalPensaNextRevision({ lastReservedRevision: 3, revision: 4, pendingRevision: null }),
    ).toBe(5)
    expect(
      canonicalPensaNextRevision({ lastReservedRevision: 3, revision: 2, pendingRevision: 6 }),
    ).toBe(7)
  })

  test('a limpeza do Pensa nunca leva um destino canônico', () => {
    const live = canonicalPensaGameKey(kids, itemId, 4)
    expect(
      pensaDeletionPrefixes([
        `creations/${profileId}/pensa/projeto/checkpoints/a/game.json.gz`,
        `creations/${profileId}/studio/${itemId}/5.json.gz`,
        live,
        canonicalPensaPartKey(kids, itemId, { hash, rev: 5 }),
      ]),
    ).toEqual([
      `creations/${profileId}/pensa/projeto/checkpoints/a/game.json.gz`,
      `creations/${profileId}/studio/${itemId}/5.json.gz`,
    ])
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
      baseRevision: 4,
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
    // A defesa em profundidade: a reserva ainda vale, nada pendente e a revisão viva é a base.
    expect(published?.text).toContain('"last_reserved_revision" >= ')
    expect(published?.text).toContain('"pending_revision" is null')
    expect(published?.text).toContain('"learning_creations"."revision" = ')
    expect(published?.params).toContain(4)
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

  test('o publicar sem a linha nas condições da troca recusa como conflito', async () => {
    const error = await refusal(() =>
      publishCanonicalPensaRestore(fakeTx().tx, kids, {
        current: { id: creationId, storageRef: null, parts: [] },
        itemId,
        baseRevision: 4,
        revision: 5,
        storageRef: canonicalPensaGameKey(kids, itemId, 5),
        creation: {
          name: 'Jogo',
          kind: 'pro',
          bytes: 1,
          formatVersion: 1,
          contentFingerprint: null,
          parts: [],
        },
        at,
      }),
    )
    expect(error instanceof PensaProjectError && error.code).toBe('REVISION_CONFLICT')
  })

  test('a cota soma o uso canônico do sujeito pela seleção canônica', async () => {
    const { tx, log } = fakeTx([['from "members"."learning_creations"', [['studio', 1, '30']]]])
    expect(await canonicalPensaUsedBytes(tx, kids)).toBe(30)
    expect(log[0]?.text).toContain('"subject_kind" = ')
    expect(log[0]?.text).toContain('"storage_ref" is not null')
  })
})

describe('o contexto da equipe no canônico', () => {
  /** A linha inteira na ordem das colunas da tabela (o pg-proxy devolve posições). */
  function canonicalRow(values: Record<string, unknown>) {
    return Object.keys(getTableColumns(learningCreations)).map((key) =>
      key in values ? values[key] : null,
    )
  }
  const row = (creator: string | null) =>
    canonicalRow({
      id: randomUUID(),
      audience: 'kids',
      userId: profileId,
      accountId: creator,
      tool: 'studio',
      itemId,
      name: 'Jogo dos pares',
      kind: 'pro',
      itemUpdatedAt: '2026-12-08T12:00:00.000Z',
      revision: 2,
      formatVersion: 1,
      lastReservedRevision: 2,
      bytes: 10,
      storageRef: canonicalPensaGameKey(kids, itemId, 2),
      parts: [],
      createdAt: '2026-12-08T12:00:00.000Z',
      syncedAt: '2026-12-08T12:00:00.000Z',
      subjectKind: 'learner_profile',
      storageOriginKey: creator ?? 'institution',
      provenance: 'native_intent',
    })
  const reader = (tx: Tx) => new DrizzlePensaCanonicalCreations(tx as unknown as Database)

  test('as listas filtram o criador, como a escrita do Pensa', async () => {
    const { tx, log } = fakeTx()
    expect(await reader(tx).list(kids, 'molda')).toEqual([])
    expect(log[0]?.text).toContain('"subject_kind" = ')
    expect(log[0]?.text).toContain('"creator_account_snapshot_id" = ')
    expect(log[0]?.params).toContain(accountId)
  })

  test('o perfil de origem escolar assumido em casa (criador nulo) não mostra nada', async () => {
    const institutional: LearningStorageIdentity = {
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      },
    }
    const { tx, log } = fakeTx([['from "members"."learning_creations"', [row(null)]]])
    expect(await reader(tx).list(institutional, 'molda')).toEqual([])
    expect(await reader(tx).get(institutional, 'studio', itemId)).toBeNull()
    expect(log).toHaveLength(0)
  })

  test('o jogo e a baixa só valem com o mesmo criador', async () => {
    const same = fakeTx([['from "members"."learning_creations"', [row(accountId)]]])
    expect((await reader(same.tx).get(kids, 'studio', itemId))?.revision).toBe(2)
    expect((await reader(same.tx).download(kids, 'studio', itemId)).storageKey).toBe(
      canonicalPensaGameKey(kids, itemId, 2),
    )
    const other = fakeTx([['from "members"."learning_creations"', [row(randomUUID())]]])
    expect(await reader(other.tx).get(kids, 'studio', itemId)).toBeNull()
    expect(await refusal(() => reader(other.tx).download(kids, 'studio', itemId))).toBeInstanceOf(
      CreationNotFoundError,
    )
  })
})
