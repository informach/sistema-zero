/**
 * Virada, lote V6b: o Pensa no armazenamento canônico, no PostgreSQL real (as migrations reais, um
 * banco descartável por prova, como as outras `pensa-native-*`).
 *
 * - `legacy`: as suítes `pensa-native-*` de antes seguem iguais (nenhuma mudou).
 * - `frozen` (o freeze de verdade): a carga, a cópia e as missões leem o V1; a restauração recebe o
 *   503 da pausa sem gravar; o abort segue.
 * - `canonical` (só pela `withCreationSourceMode`): a carga, a cópia, as missões e o contexto da
 *   equipe leem o canônico; a restauração de uma cópia de antes e de depois da ativação, e de um
 *   jogo guardado pela primeira vez depois dela, deixa as mesmas invariantes de uma escrita nativa
 *   (a revisão, a reserva, a impressão digital, o registro dos objetos e a retirada dos
 *   substituídos, conferida pelo trabalhador canônico de verdade).
 * - A restauração disputando com a exclusão da criança e com a purga da conta: sem deadlock; ou ela
 *   confirma antes e depois é apagada, ou a cerca a recusa.
 */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import type * as P from '@sistemazero/core/pensa'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { CreationSourceMigratingError } from '../../src/domain/creations/creation.errors'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import {
  canonicalPensaGameKey,
  canonicalPensaPartKey,
} from '../../src/infrastructure/persistence/drizzle/canonical-pensa-game-writer'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { pensaCreationIdentity } from '../../src/infrastructure/persistence/drizzle/pensa-creation-source'
import { pensaGameId } from '../../src/infrastructure/persistence/drizzle/pensa-project.repository'
import {
  accountDeletionFences,
  creations,
  learningCreations,
  learningStudioSealedObjects,
  pensaCheckpoints,
  pensaOperations,
  pensaProjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { withCreationSourceMode } from '../support/creation-source-mode-fixture'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { nativePensa } from './pensa-native-fixture'

const enabled = Boolean(process.env.PENSA_TEST_DATABASE_URL)
type Fixture = Awaited<ReturnType<typeof nativePensa>>
type Part = { hash: string; bytes: number; rev: number }
type CopiedFile = { source: string; destination: string }

const H1 = '1'.repeat(64),
  H2 = '2'.repeat(64),
  H3 = '3'.repeat(64),
  fpA = `v1:${'a'.repeat(64)}`,
  fpB = `v1:${'b'.repeat(64)}`,
  fpC = `v1:${'c'.repeat(64)}`

async function rejected(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Expected this operation to reject')
}

function identityOf(f: Fixture): LearningStorageIdentity {
  return pensaCreationIdentity(f.actor)
}
const item = (f: Fixture) => pensaGameId(f.projectId)

/** A mesma prova administrativa sintética das baterias da virada (a pausa só sai por ela). */
const freezeAt = Date.parse('2027-03-12T12:00:00.000Z')
function authority(): CreationHistoryAuthorityInput {
  const actorId = randomUUID(),
    actor = { userId: actorId, sessionId: randomUUID() },
    records: HistoryIdentityRecord[] = [
      {
        id: actorId,
        account: {
          id: actorId,
          createdAt: '2026-12-01T00:00:00.000001Z',
          status: 'active',
          version: 1,
          removalMarked: false,
        },
        profile: null,
        creation: null,
      },
    ],
    request = { actor, ids: records.map((record) => record.id) }
  return {
    startedAt: freezeAt,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(freezeAt).toISOString(),
        validUntil: new Date(freezeAt + 2000).toISOString(),
      },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
    }),
  }
}
async function freeze(f: Fixture) {
  const accepted = await new DrizzleCreationSourceRepository(
    f.conn.db,
    () => new Date(freezeAt),
  ).freeze(authority(), { id: randomUUID(), action: 'freeze', expectedVersion: 0 })
  expect(accepted.state).toBe('recorded')
}

function protect(f: Fixture, action: Parameters<Fixture['checkpoints']['protect']>[2]) {
  return f.checkpoints.protect(f.actor, f.projectId, action, f.capabilities)
}
async function baseRevisionId(f: Fixture) {
  const revision = (await f.repo.get(f.actor, f.projectId)).revision
  if (!revision) throw new Error('No accepted revision')
  return revision.id
}
/** Uma cópia protegida pronta (prepare + commit), como o BFF faz depois de copiar os arquivos. */
async function checkpoint(f: Fixture, saveRevision: string) {
  const id = randomUUID()
  const prepared = await protect(f, {
    type: 'prepare',
    id,
    baseRevisionId: await baseRevisionId(f),
    saveRevision,
  })
  await protect(f, { type: 'commit', id })
  const files: CopiedFile[] = prepared.files
  return { id, files }
}
async function prepareRestore(f: Fixture, checkpointId: string, saveRevision: string) {
  const id = randomUUID()
  const ticket = await protect(f, {
    type: 'restore_prepare',
    id,
    checkpointId,
    baseRevisionId: await baseRevisionId(f),
    saveRevision,
  })
  const files: CopiedFile[] = ticket.files
  return { id, files }
}

async function v1Game(f: Fixture) {
  const [row] = await f.conn.db
    .select()
    .from(creations)
    .where(and(eq(creations.userId, f.actor.profileId), eq(creations.itemId, item(f))))
  return row
}
async function canonicalGame(f: Fixture) {
  const [row] = await f.conn.db
    .select()
    .from(learningCreations)
    .where(
      and(
        eq(learningCreations.subjectKind, 'learner_profile'),
        eq(learningCreations.userId, f.actor.profileId),
        eq(learningCreations.itemId, item(f)),
      ),
    )
  return row
}
async function registered(f: Fixture, keys: string[]) {
  const rows = await f.conn.db
    .select({
      objectKey: learningStudioSealedObjects.objectKey,
      notBefore: learningStudioSealedObjects.notBefore,
    })
    .from(learningStudioSealedObjects)
    .where(inArray(learningStudioSealedObjects.objectKey, keys))
  return new Map(rows.map((row) => [row.objectKey, row.notBefore.getTime()]))
}

/** Em `legacy`: as partes e a impressão digital do jogo no V1 (o gatilho 0219 deixa). */
async function setV1Game(f: Fixture, parts: Part[], fingerprint: string) {
  await f.conn.db
    .update(creations)
    .set({ parts, contentFingerprint: fingerprint, bytes: 10 })
    .where(and(eq(creations.userId, f.actor.profileId), eq(creations.itemId, item(f))))
}

/** A geração do sujeito e a cópia da V4: a mesma linha (id, item, revisão, reserva). */
async function importV1Game(f: Fixture) {
  await insertCreationSubjectGenerationFixture(f.conn.db, {
    identity: identityOf(f),
    authCreatedAtUTC6: '2026-10-01T00:00:00.000000Z',
    acceptedAt: new Date('2026-10-01T00:00:00.000Z'),
  })
  await f.conn.db.execute(sql`insert into members.learning_creations
    (id,subject_kind,subject_id,creator_account_snapshot_id,audience,tool,item_id,name,kind,
     item_updated_at,revision,format_version,last_reserved_revision,bytes,storage_ref,parts,
     content_fingerprint,synced_at,created_at)
    select id,'learner_profile',user_id,account_id,audience,tool,item_id,name,kind,
     item_updated_at,revision,format_version,last_reserved_revision,bytes,
     'subject-creations/v1/learner_profile/' || storage_ref,parts,content_fingerprint,synced_at,
     created_at
    from members.creations where user_id=${f.actor.profileId}::uuid and item_id=${item(f)}`)
}

/** Em `canonical`: o Estúdio guarda uma revisão nova sem selo no canônico (o V1 não muda). */
async function canonicalSave(f: Fixture, revision: number, parts: Part[], fingerprint: string) {
  await f.conn.db
    .update(learningCreations)
    .set({
      revision,
      lastReservedRevision: revision,
      storageRef: canonicalPensaGameKey(identityOf(f), item(f), revision),
      parts,
      contentFingerprint: fingerprint,
    })
    .where(
      and(
        eq(learningCreations.subjectKind, 'learner_profile'),
        eq(learningCreations.userId, f.actor.profileId),
        eq(learningCreations.itemId, item(f)),
      ),
    )
}

const gameRef = (f: Fixture, saveRevision: number, fingerprint: string): P.PensaCreationRef => ({
  tool: 'studio',
  profileId: f.actor.profileId,
  creationId: item(f),
  saveRevision: String(saveRevision),
  contentFingerprint: fingerprint,
})

/**
 * O trabalhador de retirada canônico de verdade, duas horas depois: o que ele reclama é o que
 * nenhuma linha viva usa. Devolve as chaves reclamadas.
 */
async function retirable(f: Fixture, at: Date) {
  const claimAt = new Date(at.getTime() + 7_200_000),
    repository = new DrizzleCanonicalCreationRetirementRepository(f.conn.db, () => claimAt)
  const claimed: string[] = []
  for (let round = 0; round < 20; round += 1) {
    const job = await repository.claim(claimAt, new Date(claimAt.getTime() - 600_000))
    if (!job) break
    claimed.push(job.objectKey)
  }
  return new Set(claimed)
}

test.skipIf(!enabled)(
  'frozen: a carga, a cópia e as missões leem o V1; a restauração recebe a pausa sem gravar',
  async () => {
    const f = await nativePensa('pensa_native_frozen_game_test')
    try {
      await f.accept()
      await f.savedGame(1)
      const target = await checkpoint(f, '1')
      const ref = await f.savedGame(2)
      await checkpoint(f, '2')
      // Uma restauração preparada antes da pausa (o V1 reservou a revisão 3).
      const waiting = await prepareRestore(f, target.id, '2')
      expect((await v1Game(f))?.lastReservedRevision).toBe(3)
      await freeze(f)
      // A confirmação da restauração em espera: a pausa, e a transação inteira volta.
      expect(await rejected(protect(f, { type: 'restore_commit', id: waiting.id }))).toBeInstanceOf(
        CreationSourceMigratingError,
      )
      const game = await v1Game(f)
      expect(game?.revision).toBe(2)
      expect(game?.lastReservedRevision).toBe(3)
      const [operation] = await f.conn.db
        .select()
        .from(pensaOperations)
        .where(eq(pensaOperations.id, waiting.id))
      expect(operation?.status).toBe('waiting')
      // O abort não grava no V1: passa na pausa.
      await protect(f, { type: 'abort', id: waiting.id })
      const [cancelled] = await f.conn.db
        .select()
        .from(pensaOperations)
        .where(eq(pensaOperations.id, waiting.id))
      expect(cancelled?.status).toBe('cancelled')
      // As leituras seguem no V1: a carga, a missão e a cópia.
      const loaded = await f.projects.get(f.actor, f.projectId, f.capabilities)
      expect(loaded.gameCreation?.saveRevision).toBe('2')
      await f.complete(f.featureId, ref)
      const copy = await checkpoint(f, '2')
      expect(copy.files[0]?.source ?? null).toBe((await v1Game(f))?.storageRef ?? null)
      // Uma restauração nova: a pausa, nada gravado.
      const refusedId = randomUUID()
      expect(
        await rejected(
          protect(f, {
            type: 'restore_prepare',
            id: refusedId,
            checkpointId: target.id,
            baseRevisionId: await baseRevisionId(f),
            saveRevision: '2',
          }),
        ),
      ).toBeInstanceOf(CreationSourceMigratingError)
      expect(
        await f.conn.db.select().from(pensaOperations).where(eq(pensaOperations.id, refusedId)),
      ).toHaveLength(0)
      expect((await v1Game(f))?.lastReservedRevision).toBe(3)
      expect(await canonicalGame(f)).toBeUndefined()
    } finally {
      await f.conn.close()
    }
  },
  120_000,
)

test.skipIf(!enabled)(
  'canonical: carga, missões e cópia no canônico; restaura cópias de antes e de depois da ativação com as invariantes nativas',
  async () => {
    const f = await nativePensa('pensa_native_canonical_game_test')
    try {
      const identity = identityOf(f)
      await f.accept()
      // legacy: o jogo no V1 com uma parte, a cópia de antes da ativação e uma restauração
      // preparada no V1 (os destinos do V1, a reserva 2).
      await f.savedGame(1)
      await setV1Game(f, [{ hash: H1, bytes: 4, rev: 1 }], fpA)
      const before = await checkpoint(f, '1')
      expect(before.files.map((file) => file.source)).toEqual([
        `creations/${f.actor.profileId}/studio/${item(f)}/1.json.gz`,
        `creations/${f.actor.profileId}/studio/${item(f)}/parts/${H1}.1.gz`,
      ])
      const crossed = await prepareRestore(f, before.id, '1')
      expect(crossed.files[0]?.destination).toBe(
        `creations/${f.actor.profileId}/studio/${item(f)}/2.json.gz`,
      )
      await importV1Game(f)
      const v1Before = await v1Game(f)
      await withCreationSourceMode(f.conn, 'canonical', async () => {
        // A restauração preparada do outro lado da ativação falha como "o projeto mudou".
        expect(
          await rejected(protect(f, { type: 'restore_commit', id: crossed.id })),
        ).toMatchObject({ code: 'REVISION_CONFLICT' })
        const [crossedOperation] = await f.conn.db
          .select()
          .from(pensaOperations)
          .where(eq(pensaOperations.id, crossed.id))
        expect(crossedOperation?.status).toBe('failed')
        // O Estúdio guarda a revisão 3 no canônico; o V1 fica parado.
        await canonicalSave(f, 3, [{ hash: H2, bytes: 6, rev: 3 }], fpB)
        const loaded = await f.projects.get(f.actor, f.projectId, f.capabilities)
        expect(loaded.gameCreation).toMatchObject({ saveRevision: '3', contentFingerprint: fpB })
        expect(loaded.team.codeLocked).toBe(true)
        // As missões conferem o canônico: a revisão do V1 está velha.
        expect(await rejected(f.complete(f.featureId, gameRef(f, 1, fpA)))).toMatchObject({
          code: 'CREATION_CHANGED',
        })
        await f.complete(f.featureId, gameRef(f, 3, fpB))
        // A cópia lê o canônico.
        const after = await checkpoint(f, '3')
        expect(after.files.map((file) => file.source)).toEqual([
          canonicalPensaGameKey(identity, item(f), 3),
          canonicalPensaPartKey(identity, item(f), { hash: H2, rev: 3 }),
        ])

        // A cópia de ANTES da ativação: a origem é a pasta do Pensa (intocada), o destino é o
        // endereço canônico da revisão reservada (4).
        const first = await prepareRestore(f, before.id, '3')
        expect(first.files).toEqual([
          {
            source: before.files[0]!.destination,
            destination: canonicalPensaGameKey(identity, item(f), 4),
          },
          {
            source: before.files[1]!.destination,
            destination: canonicalPensaPartKey(identity, item(f), { hash: H1, rev: 4 }),
          },
        ])
        // O relógio do Pensa não andou desde a última mudança do projeto: a reserva registra os
        // objetos novos para a retirada canônica depois do prazo do envio e da graça (30 min).
        const reservedAt = (await f.repo.get(f.actor, f.projectId)).project.updatedAt.getTime()
        expect(await canonicalGame(f)).toMatchObject({ revision: 3, lastReservedRevision: 4 })
        const newKeys = first.files.map((file) => file.destination)
        const registeredNew = await registered(f, newKeys)
        expect([...registeredNew.keys()].sort()).toEqual([...newKeys].sort())
        for (const notBefore of registeredNew.values())
          expect(notBefore).toBe(reservedAt + 1_800_000)
        f.advance(1000)
        await protect(f, { type: 'restore_commit', id: first.id })
        const restored = await canonicalGame(f)
        expect(restored).toMatchObject({
          revision: 4,
          lastReservedRevision: 4,
          storageRef: canonicalPensaGameKey(identity, item(f), 4),
          contentFingerprint: fpA,
          parts: [{ hash: H1, bytes: 4, rev: 4 }],
          pendingRevision: null,
          deletedAt: null,
        })
        // A revisão substituída (3) vai para a retirada, depois da graça (20 min); a nova fica.
        const replaced = [
          canonicalPensaGameKey(identity, item(f), 3),
          canonicalPensaPartKey(identity, item(f), { hash: H2, rev: 3 }),
        ]
        const registeredReplaced = await registered(f, replaced)
        expect([...registeredReplaced.keys()].sort()).toEqual([...replaced].sort())
        for (const notBefore of registeredReplaced.values())
          expect(notBefore).toBe(reservedAt + 1000 + 1_200_000)
        // O V1 e a cópia de antes da ativação nunca mudam.
        expect(await v1Game(f)).toEqual(v1Before)
        const [kept] = await f.conn.db
          .select()
          .from(pensaCheckpoints)
          .where(eq(pensaCheckpoints.id, before.id))
        expect(kept?.status).toBe('ready')
        expect(kept?.manifest).toMatchObject({ files: before.files })
        const reloaded = await f.projects.get(f.actor, f.projectId, f.capabilities)
        expect(reloaded.gameCreation?.saveRevision).toBe('4')
        expect(reloaded.restoredSaveRevision).toBe('4')

        // A cópia de DEPOIS da ativação (a revisão 3): protege a 4 e restaura para a 5.
        await checkpoint(f, '4')
        const second = await prepareRestore(f, after.id, '4')
        expect(second.files).toEqual([
          {
            source: after.files[0]!.destination,
            destination: canonicalPensaGameKey(identity, item(f), 5),
          },
          {
            source: after.files[1]!.destination,
            destination: canonicalPensaPartKey(identity, item(f), { hash: H2, rev: 5 }),
          },
        ])
        await protect(f, { type: 'restore_commit', id: second.id })
        expect(await canonicalGame(f)).toMatchObject({
          revision: 5,
          lastReservedRevision: 5,
          contentFingerprint: fpB,
          parts: [{ hash: H2, bytes: 6, rev: 5 }],
        })
        // O trabalhador canônico de verdade: retira as revisões 3 e 4, nunca a 5 (viva).
        const live = [
          canonicalPensaGameKey(identity, item(f), 5),
          canonicalPensaPartKey(identity, item(f), { hash: H2, rev: 5 }),
        ]
        const claimed = await retirable(
          f,
          (await f.repo.get(f.actor, f.projectId)).project.updatedAt,
        )
        for (const key of [...replaced, ...newKeys]) expect(claimed.has(key)).toBe(true)
        for (const key of live) expect(claimed.has(key)).toBe(false)
        expect(await v1Game(f)).toEqual(v1Before)
      })
    } finally {
      await f.conn.close()
    }
  },
  180_000,
)

test.skipIf(!enabled)(
  'canonical: o jogo guardado pela primeira vez depois da ativação, com o contexto da equipe',
  async () => {
    // A equipe na própria pré-visualização (a conta é o perfil): o contexto não depende da Jornada.
    const f = await nativePensa('pensa_native_canonical_first_save_test', false, true)
    try {
      const identity = identityOf(f)
      await f.accept()
      await insertCreationSubjectGenerationFixture(f.conn.db, {
        identity,
        authCreatedAtUTC6: '2026-10-01T00:00:00.000000Z',
        acceptedAt: new Date('2026-10-01T00:00:00.000Z'),
      })
      await withCreationSourceMode(f.conn, 'canonical', async () => {
        const at = new Date('2026-10-16T12:00:00.000Z')
        const row = {
          subjectKind: 'learner_profile' as const,
          userId: f.actor.profileId,
          accountId: f.actor.accountId,
          audience: 'kids' as const,
          itemUpdatedAt: at,
          formatVersion: 1,
          bytes: 10,
          createdAt: at,
          syncedAt: at,
        }
        await f.conn.db.insert(learningCreations).values([
          {
            ...row,
            id: randomUUID(),
            tool: 'studio',
            itemId: item(f),
            name: 'Jogo dos pares',
            kind: 'pro',
            revision: 1,
            lastReservedRevision: 1,
            storageRef: canonicalPensaGameKey(identity, item(f), 1),
            parts: [{ hash: H3, bytes: 4, rev: 1 }],
            contentFingerprint: fpC,
          },
          {
            ...row,
            id: randomUUID(),
            tool: 'molda',
            itemId: 'modelo-canonico',
            name: 'Modelo',
            kind: 'model',
            revision: 2,
            lastReservedRevision: 2,
            storageRef: `subject-creations/v1/learner_profile/creations/${f.actor.profileId}/molda/modelo-canonico/2.json.gz`,
          },
        ])
        expect(await v1Game(f)).toBeUndefined()
        const loaded = await f.projects.get(f.actor, f.projectId, f.capabilities)
        expect(loaded.gameCreation).toMatchObject({ saveRevision: '1', contentFingerprint: fpC })
        // O contexto da IA e as listas de arte vêm do canônico.
        const context = await f.team.context(f.actor, f.projectId)
        expect(context.code.creations.molda.map((p) => p.itemId)).toEqual(['modelo-canonico'])
        expect(context.code.creations.pinta).toEqual([])
        expect(context.gameTicket?.storageKey).toBe(canonicalPensaGameKey(identity, item(f), 1))
        expect(context.gameTicket?.parts.map((p) => p.storageKey)).toEqual([
          canonicalPensaPartKey(identity, item(f), { hash: H3, rev: 1 }),
        ])
        expect(context.base.studioAuthoring).toBe('code')
        await f.complete(f.featureId, gameRef(f, 1, fpC))
        const first = await checkpoint(f, '1')
        expect(first.files[0]?.source).toBe(canonicalPensaGameKey(identity, item(f), 1))
        await canonicalSave(f, 2, [], fpB)
        await checkpoint(f, '2')
        const restore = await prepareRestore(f, first.id, '2')
        expect(restore.files.map((file) => file.destination)).toEqual([
          canonicalPensaGameKey(identity, item(f), 3),
          canonicalPensaPartKey(identity, item(f), { hash: H3, rev: 3 }),
        ])
        await protect(f, { type: 'restore_commit', id: restore.id })
        expect(await canonicalGame(f)).toMatchObject({
          revision: 3,
          lastReservedRevision: 3,
          contentFingerprint: fpC,
          parts: [{ hash: H3, bytes: 4, rev: 3 }],
        })
        expect(await v1Game(f)).toBeUndefined()
      })
    } finally {
      await f.conn.close()
    }
  },
  180_000,
)

/** O erro (ou a causa dele) é um deadlock do PostgreSQL. */
function deadlocked(error: unknown): boolean {
  for (let current = error, depth = 0; current && depth < 5; depth += 1) {
    if (typeof current !== 'object') return false
    const code = 'code' in current ? current.code : undefined,
      message = 'message' in current ? String(current.message) : ''
    if (code === '40P01' || /deadlock/i.test(message)) return true
    current = 'cause' in current ? current.cause : undefined
  }
  return false
}

/** Espera até haver `count` sessões esperando trava (ou o passo terminar). */
async function lockWaiters(f: Fixture, count: number, settled: () => boolean) {
  const deadline = Date.now() + 10_000
  while (Date.now() < deadline && !settled()) {
    const [row] = await f.conn.sql<{ n: number }[]>`select count(*)::int as n
      from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`
    if ((row?.n ?? 0) >= count) return
    await Bun.sleep(25)
  }
}

for (const eraser of ['learner_removal', 'account_purge'] as const)
  for (const restoreFirst of [true, false])
    test.skipIf(!enabled)(
      `canonical: a restauração disputando com ${eraser === 'learner_removal' ? 'a exclusão da criança' : 'a purga da conta'} (${restoreFirst ? 'a restauração primeiro' : 'o apagamento primeiro'}) não trava`,
      async () => {
        const f = await nativePensa(
          `pensa_native_canonical_race_${eraser}_${restoreFirst ? 'restore' : 'erase'}_test`,
        )
        try {
          await f.accept()
          await f.savedGame(1)
          await setV1Game(f, [{ hash: H1, bytes: 4, rev: 1 }], fpA)
          const target = await checkpoint(f, '1')
          await importV1Game(f)
          await withCreationSourceMode(f.conn, 'canonical', async () => {
            await canonicalSave(f, 2, [{ hash: H2, bytes: 6, rev: 2 }], fpB)
            await checkpoint(f, '2')
            const restore = await prepareRestore(f, target.id, '2')
            const erase = () =>
              eraser === 'learner_removal'
                ? new DrizzleLearnerRemovalPeerRepository(f.conn.db).purge(
                    {
                      purpose: 'learner_removal_peer_v1',
                      namespace: 'members',
                      operationId: randomUUID(),
                      target: { kind: 'learner_profile', profileId: f.actor.profileId },
                      expectedPurposeHash: 'a'.repeat(64),
                    },
                    {
                      validUntil: Date.now() + 60_000,
                      assertCurrent: () => Date.now(),
                      requestedBy: f.actor.accountId,
                    },
                  )
                : new DrizzleUserDataPurgeRepository(f.conn.db).purgeForUser({
                    userIds: [f.actor.profileId],
                    accountId: f.actor.accountId,
                    cleanup: {
                      id: randomUUID(),
                      prefixes: [`creations/${f.actor.profileId}/`],
                      notBefore: new Date(),
                      createdAt: new Date(),
                    },
                  })
            const commit = () => protect(f, { type: 'restore_commit', id: restore.id })
            // Uma terceira sessão segura a cota do perfil: o primeiro passo para nela com as
            // travas de antes tomadas, e o segundo chega enquanto isso.
            let release: () => void = () => {}
            const released = new Promise<void>((resolve) => {
              release = resolve
            })
            let holding: () => void = () => {}
            const held = new Promise<void>((resolve) => {
              holding = resolve
            })
            const blocker = f.conn.sql.begin(async (tx) => {
              await tx`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${f.actor.profileId}`},0))`
              holding()
              await released
            })
            await held
            const settled = { first: false, second: false }
            const track = (promise: Promise<unknown>, key: 'first' | 'second') =>
              promise.then(
                () => {
                  settled[key] = true
                  return { ok: true as const }
                },
                (error: unknown) => {
                  settled[key] = true
                  return { ok: false as const, error }
                },
              )
            const first = track(restoreFirst ? commit() : erase(), 'first')
            await lockWaiters(f, 1, () => settled.first)
            const second = track(restoreFirst ? erase() : commit(), 'second')
            await lockWaiters(f, settled.first ? 1 : 2, () => settled.second)
            release()
            await blocker
            const [one, two] = await Promise.all([first, second])
            const restored = restoreFirst ? one : two,
              erased = restoreFirst ? two : one
            // Sem deadlock, e o apagamento sempre termina.
            for (const outcome of [restored, erased])
              if (!outcome.ok) expect(deadlocked(outcome.error)).toBe(false)
            expect(erased.ok).toBe(true)
            // Ou a restauração confirmou antes (e foi apagada junto), ou a cerca a recusou.
            if (!restored.ok)
              expect(['PROJECT_GONE', 'CREATION_NOT_SAVED', 'LEARNER_PROFILE_REMOVED']).toContain(
                String((restored.error as { code?: unknown }).code),
              )
            expect(await canonicalGame(f)).toBeUndefined()
            expect(await v1Game(f)).toBeUndefined()
            expect(
              await f.conn.db.select().from(pensaProjects).where(eq(pensaProjects.id, f.projectId)),
            ).toHaveLength(0)
            if (eraser === 'account_purge')
              expect(
                await f.conn.db
                  .select()
                  .from(accountDeletionFences)
                  .where(eq(accountDeletionFences.accountId, f.actor.accountId)),
              ).toHaveLength(1)
          })
        } finally {
          await f.conn.close()
        }
      },
      180_000,
    )
