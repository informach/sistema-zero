/**
 * Virada, lote V8, no PostgreSQL real (todas as migrations): selar o V1 e tirar as travas da
 * transição, só com a fonte em `canonical`. Cada prova tem o banco próprio: depois de uma escrita
 * nativa a fonte não sai mais de `canonical` (só para frente).
 *
 * - O V1 selado: em `legacy` e na pausa, as respostas de sempre (inclusive as que não gravam, como a
 *   base vencida e a cota); em `canonical`, toda escrita V1 recusa com o 409 de reabrir que diz a
 *   fonte, antes de responder qualquer outra coisa, e nada muda no V1. A leitura V1 segue.
 * - A trava do perfil de origem da escola: a recusa tipada fica em `legacy`; em `canonical` esse
 *   perfil recebe o mesmo 409 de todo perfil e a leitura V1 dele segue.
 * - O perfil criado pela família no tablet: em `legacy` o C1 recusa
 *   (`CREATION_HISTORY_UNAVAILABLE`); em `canonical` a admissão do crachá diz `canonical`, a régua
 *   do gravador passa e o tablet abre os editores da aula.
 * - A compactação das lápides canônicas: só em `canonical`, depois da folga da ativação, com a
 *   retenção do V1; a lápide V1 fica (a compactação V1 para quieta); a fila de retirada canônica
 *   segue com os objetos da obra apagada.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
  InstitutionalLearnerStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { CompactCreationTombstonesService } from '../../src/application/creations/creations.service'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from '../../src/application/creations/native-free-creations.service'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import {
  CreationReopenRequiredError,
  SchoolOriginCreationsClosedError,
} from '../../src/domain/creations/creation.errors'
import { CreationHistoryUnavailableError } from '../../src/domain/creations/creation-history'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { SchoolLearningContext } from '../../src/domain/learning/school-learning-context'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import type { CreationUploadInput } from '../../src/domain/ports/creations-repository.port'
import { schoolTabletLessonDrafts } from '../../src/domain/school-access/school-lesson'
import { DrizzleCanonicalCreationTombstonesRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-tombstones.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceModeReader } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { assertLegacyCreationProfileOrigin } from '../../src/infrastructure/persistence/drizzle/legacy-creation-profile-origin'
import { assertLessonCreationSource } from '../../src/infrastructure/persistence/drizzle/lesson-creation-sql-context'
import { lockLegacyPinta } from '../../src/infrastructure/persistence/drizzle/pinta-causal-sql-runtime'
import { canonicalLearnerProfiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { enterCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertFreeToolLicenseFixture } from '../support/free-tool-license-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../support/numbered-creation-intent-fixture'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-04-01T12:00:00.000Z'),
  clock = () => new Date(base)
const DAY = 86_400_000
const LIMITS = { maxItemBytes: 1000, maxTotalBytes: 5000, maxItemsPerTool: 20 }
const V1_TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
] as const

/** O erro de uma promessa, ou `null` (nunca `expect(promise).rejects` com o postgres.js). */
async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}

/** A mesma prova administrativa sintética da bateria do lote V1 (a pausa só sai por ela). */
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
    startedAt: base,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
    }),
  }
}
async function freeze(db: Database) {
  const accepted = await new DrizzleCreationSourceRepository(db, clock).freeze(authority(), {
    id: randomUUID(),
    action: 'freeze',
    expectedVersion: 0,
  })
  expect(accepted.state).toBe('recorded')
}
async function v1Rows(db: Database, userId: string) {
  const counts: Record<string, number> = {}
  for (const table of V1_TABLES) {
    const [row] = await db.execute<{ count: number }>(
      sql`select count(*)::int as count from ${sql.raw(`members.${table}`)} where user_id=${userId}::uuid and audience='kids'`,
    )
    counts[table] = row?.count ?? 0
  }
  return counts
}
const upload = (
  userId: string,
  accountId: string,
  itemId: string,
  baseRevision = 0,
): CreationUploadInput => ({
  userId,
  accountId,
  tool: 'molda',
  itemId,
  name: 'Casa',
  kind: 'model',
  itemUpdatedAt: clock(),
  now: clock(),
  bytes: 10,
  baseRevision,
  thumb: null,
  formatVersion: 1,
  limits: LIMITS,
})

describe.skipIf(!accessRightsDatabaseUrl)('lote V8: o V1 selado e as travas da transição', () => {
  test('o V1 selado: legacy e a pausa como antes; em canonical toda escrita V1 pede para reabrir antes de responder', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        kids = new DrizzleCreationsRepository(db, 'kids'),
        profile = randomUUID(),
        account = randomUUID()
      // legacy: a obra guardada e as respostas que não gravam (a base vencida e a cota).
      const saved = await kids.reserveUpload(upload(profile, account, 'guardada'))
      if (!saved.ok) throw new Error('Reserva em legacy recusada')
      await kids.commit({
        userId: profile,
        tool: 'molda',
        itemId: 'guardada',
        revision: saved.revision,
        storageRef: 'guardada-1',
        now: clock(),
        limits: LIMITS,
      })
      const stale = () => kids.reserveUpload(upload(profile, account, 'guardada', 7))
      const quota = () =>
        kids.reserveUpload({
          ...upload(profile, account, 'grande'),
          bytes: 900,
          limits: { ...LIMITS, maxTotalBytes: 100 },
        })
      expect(await stale()).toEqual({ ok: false, reason: 'stale-base', currentRevision: 1 })
      expect(await quota()).toEqual({ ok: false, reason: 'total-bytes' })

      // A pausa: as mesmas respostas que não gravam (nada muda em `frozen`).
      await freeze(db)
      expect(await stale()).toEqual({ ok: false, reason: 'stale-base', currentRevision: 1 })
      expect(await quota()).toEqual({ ok: false, reason: 'total-bytes' })

      // canonical (a ativação de verdade; o perfil semeado fica no selo como pulado).
      await enterCanonicalCreationSource(database.connection)
      const before = await v1Rows(db, profile)
      const refusals = [
        await failure(stale),
        await failure(quota),
        await failure(() => kids.reserveUpload(upload(profile, account, 'nova'))),
        await failure(() =>
          kids.commit({
            userId: profile,
            tool: 'molda',
            itemId: 'guardada',
            revision: 9,
            storageRef: 'guardada-9',
            now: clock(),
            limits: LIMITS,
          }),
        ),
        await failure(() => kids.softDelete(profile, 'molda', 'guardada', 7, clock())),
        await failure(() => kids.softDelete(profile, 'molda', 'guardada', 1, clock())),
      ]
      for (const refusal of refusals) {
        expect(refusal).toBeInstanceOf(CreationReopenRequiredError)
        expect((refusal as CreationReopenRequiredError).creationSource).toBe('canonical_subject')
        expect(refusal).not.toHaveProperty('cause')
      }
      expect(await v1Rows(db, profile)).toEqual(before)
      // As tabelas V1 ficam só de leitura: a obra segue lida como estava.
      expect(await kids.get(profile, 'molda', 'guardada')).toMatchObject({
        revision: 1,
        storageRef: 'guardada-1',
        deletedAt: null,
      })
      expect((await kids.list(profile, 'molda')).map((item) => item.itemId)).toEqual(['guardada'])
    } finally {
      await database.close()
    }
  }, 120000)

  test('o perfil de origem da escola: a recusa tipada em legacy; em canonical o 409 de todo perfil, e a leitura V1 segue', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        kids = new DrizzleCreationsRepository(db, 'kids'),
        profileId = randomUUID(),
        family = randomUUID()
      const identity = InstitutionalLearnerStorageIdentitySchema.parse({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: null,
        provenance: {
          kind: 'institution',
          institutionId: randomUUID(),
          registrationId: randomUUID(),
        },
      })
      // O registro canônico de origem institucional; o gatilho da 0285 grava o marcador.
      await db.insert(canonicalLearnerProfiles).values({
        profileId,
        creatorAccountSnapshotId: null,
        ...institutionalProfileProvenance(identity, '2026-12-05T12:00:00.123456Z'),
        createdAt: new Date(),
      })
      const pinta = () =>
        db.transaction((tx) =>
          lockLegacyPinta(tx, { userId: profileId, accountId: family, audience: 'kids' }),
        )
      expect(
        await failure(() => kids.reserveUpload(upload(profileId, family, 'jogo-de-casa'))),
      ).toBeInstanceOf(SchoolOriginCreationsClosedError)
      expect(await failure(pinta)).toBeInstanceOf(SchoolOriginCreationsClosedError)

      await enterCanonicalCreationSource(database.connection)
      const refused = await failure(() =>
        kids.reserveUpload(upload(profileId, family, 'jogo-de-casa')),
      )
      expect(refused).toBeInstanceOf(CreationReopenRequiredError)
      expect((refused as CreationReopenRequiredError).creationSource).toBe('canonical_subject')
      // A leitura V1 do grafo do Pinta (e a trava dele) segue, vazia: a recusa tipada saiu.
      expect(await failure(pinta)).toBeNull()
      expect(
        await failure(() => assertLegacyCreationProfileOrigin(db, profileId, 'kids')),
      ).toBeNull()
      expect(await v1Rows(db, profileId)).toEqual({
        creations: 0,
        creation_inventory_floors: 0,
        studio_sealed_heads: 0,
        studio_sealed_objects: 0,
        pinta_causal_units: 0,
        pinta_causal_objects: 0,
      })
    } finally {
      await database.close()
    }
  }, 120000)

  test('o perfil criado pela família no tablet: o C1 recusa em legacy e abre em canonical', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        creator = randomUUID(),
        f = schoolExecutionRequestFixture({ creatorAccountSnapshotId: creator }),
        admission = new SchoolLearningAdmissionService({
          seats: { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
          store: new DrizzleSchoolLearningAdmissionRepository(db, f.options.clock),
        }),
        identity = { creatorAccountSnapshotId: creator }
      async function lessonDraftSource() {
        const sessionId = f.options.headers['x-auth-kids-session-id']
        const school = await SchoolLearningContext.resolve(
          f.options.authority,
          {
            purpose: 'school_learning_scope_v1',
            profileId: f.profileId,
            sessionId,
            institutionId: f.institutionId,
          },
          f.options.clock,
        )
        const context = LearningCreationContext.captureSchool(school, f.options.clock)
        return failure(() =>
          db.transaction((tx) => assertLessonCreationSource(tx, async () => {}, true, context)),
        )
      }
      const mode = () => new DrizzleCreationSourceModeReader(db).mode()
      expect(
        await admission.prepare(createSchoolLearningExecutionRequest(f.options)),
      ).toMatchObject({ profileId: f.profileId, creationSource: 'legacy_bound' })
      expect(await lessonDraftSource()).toBeInstanceOf(CreationHistoryUnavailableError)
      expect(schoolTabletLessonDrafts(identity, await mode())).toBe('family_profile')

      await enterCanonicalCreationSource(database.connection)
      expect(
        await admission.prepare(createSchoolLearningExecutionRequest(f.options)),
      ).toMatchObject({ profileId: f.profileId, creationSource: 'canonical' })
      expect(await lessonDraftSource()).toBeNull()
      expect(schoolTabletLessonDrafts(identity, await mode())).toBe('available')
    } finally {
      await database.close()
    }
  }, 120000)

  test('a compactação das lápides canônicas: só em canonical, depois da folga, com a retenção do V1', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        q = database.connection.sql,
        kids = new DrizzleCreationsRepository(db, 'kids'),
        canonical = new DrizzleCanonicalCreationTombstonesRepository(db),
        v1Profile = randomUUID(),
        v1Account = randomUUID()
      // legacy: a compactação canônica recusa como os transportes; a lápide V1 de agora fica.
      expect(
        await failure(() =>
          canonical.compact({
            cutoff: new Date(base + DAY),
            limit: 500,
            activatedBefore: new Date(base + 365 * DAY),
          }),
        ),
      ).toBeInstanceOf(CreationReopenRequiredError)
      const v1 = await kids.reserveUpload(upload(v1Profile, v1Account, 'lapide-v1'))
      if (!v1.ok) throw new Error('Reserva V1 recusada')
      await kids.commit({
        userId: v1Profile,
        tool: 'molda',
        itemId: 'lapide-v1',
        revision: v1.revision,
        storageRef: 'lapide-v1-1',
        now: clock(),
        limits: LIMITS,
      })
      await kids.softDelete(v1Profile, 'molda', 'lapide-v1', v1.revision, clock())

      await enterCanonicalCreationSource(database.connection)
      // Uma obra nativa apagada (a lápide canônica) e outra viva, pelo NativeFree de verdade.
      const source = freeToolActorFixture({ clock }),
        payer = source.financialOrigin.accountId,
        owner = source.identity
      if (!payer || owner.kind !== 'learner_profile') throw new Error('Perfil e C necessários.')
      await insertFreeToolLicenseFixture(db, { payer, ref: 'molda', at: clock() })
      const reader = new DrizzleFreeToolAccessReader(db, clock),
        app = new NativeFreeCreationsService({
          access: new FreeToolAccessService({
            actors: {
              resolve: async (actor) => {
                if (canonicalJson(actor) !== canonicalJson(source.actor))
                  throw new AccessDeniedError('Sessão recusada pela fixture.')
                return source
              },
            },
            reader,
            subjects: reader,
            shadow: { observeTools: () => {} },
            clock,
          }),
          creations: new DrizzleCanonicalLearningCreationsRepository(db, clock),
        })
      async function saved(itemId: string) {
        const command = {
          tool: 'molda' as const,
          catalogAudience: 'kids' as const,
          itemId,
          name: 'Obra',
          kind: 'model',
          itemUpdatedAt: clock(),
          bytes: 20,
          thumb: null,
          formatVersion: 1,
          baseRevision: 0,
          parts: [{ hash: 'a'.repeat(64), bytes: 5 }],
          numberedIntent: numberedAcceptanceFixture([{ hash: 'a'.repeat(64) }]),
        }
        const reserved = await app.reserve(source.actor, command)
        await app.confirm(source.actor, {
          ...command,
          revision: reserved.result.revision,
          numberedProof: numberedProofFixture(reserved.result),
          uploadedParts: ['a'.repeat(64)],
        })
        return command
      }
      const gone = await saved(randomUUID()),
        alive = await saved(randomUUID())
      expect((await app.remove(source.actor, { ...gone, baseRevision: 1 })).result.deleted).toBe(
        true,
      )
      const subject = owner.profileId
      const rows = async () =>
        (
          await q<{ item: string; deleted: boolean }[]>`
          select item_id as item, deleted_at is not null as deleted from members.learning_creations
          where subject_kind='learner_profile' and subject_id=${subject} order by item_id`
        ).map((row) => ({ item: row.item, deleted: row.deleted }))
      const queued = async () => {
        const [row] = await q<{ count: number }[]>`
          select count(*)::int as count from members.learning_molda_objects
          where subject_kind='learner_profile' and subject_id=${subject} and item_id=${gone.itemId}`
        return row?.count ?? 0
      }
      const objects = await queued()
      // O apagar canônico mandou o arquivo e a parte da obra para a fila de retirada.
      expect(objects).toBeGreaterThan(0)

      // A folga: a ativação de agora é mais nova que o limite, nada sai.
      expect(
        await canonical.compact({
          cutoff: new Date(base + DAY),
          limit: 500,
          activatedBefore: new Date(Date.now() - DAY),
        }),
      ).toBe(0)
      // A retenção: a lápide apagada agora ainda não passou do limite.
      expect(
        await canonical.compact({
          cutoff: new Date(base - DAY),
          limit: 500,
          activatedBefore: new Date(base + 365 * DAY),
        }),
      ).toBe(0)
      expect(await rows()).toHaveLength(2)

      // O cron: o V1 recusa (reabrir) e a canônica roda no lugar dele, só com a lápide nativa.
      const cron = new CompactCreationTombstonesService(
        kids,
        () => new Date(base + 91 * DAY),
        canonical,
      )
      expect(await cron.execute()).toEqual({ compacted: 1 })
      expect(await rows()).toEqual([{ item: alive.itemId, deleted: false }])
      expect(await cron.execute()).toEqual({ compacted: 0 })
      // A fila de retirada canônica segue com os objetos da obra (ela confere as referências).
      expect(await queued()).toBe(objects)
      // A lápide V1 fica: a compactação V1 para quieta fora do legacy.
      expect(await kids.get(v1Profile, 'molda', 'lapide-v1')).toMatchObject({
        deletedAt: clock(),
      })
    } finally {
      await database.close()
    }
  }, 120000)
})
