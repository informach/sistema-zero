/**
 * Virada, lote V8, no PostgreSQL real: a limpeza dos órfãos da pré-cópia da V4, com a sequência
 * de verdade (qualify, pré-cópia, o trabalhador dos bytes, freeze, captura, classificação,
 * importação, selo e ativação).
 *
 * - Os órfãos: as primeiras revisões de um modelo e uma música, substituídas pela criança (com o
 *   legado vivo), e a obra do adulto apagada antes do freeze, cuja cópia ficou planejada (o arquivo
 *   V1 não existia). Nenhuma linha canônica aponta para eles.
 * - Em `legacy` e na pausa, a limpeza recusa como os transportes; com a fonte virada, nada dentro da
 *   folga da ativação (a desativação continua possível); depois dela, os órfãos entram nas filas
 *   do Molda e do Sonora e nada mais (as cópias importadas ficam); repetir não muda nada; a fila
 *   confere as referências, retira e grava o recibo, e o órfão retirado não volta.
 * - A pré-cópia não copia mais com a fonte virada. O V1 nunca muda.
 */
import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
} from '../../src/domain/creations/creation.errors'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { DrizzleCanonicalPrecopyOrphansRepository } from '../../src/infrastructure/persistence/drizzle/canonical-precopy-orphans.repository'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import {
  drainCreationPrecopies,
  dumpV1,
  fakeUgcStorage,
  seedV1Creation,
} from '../support/creation-history-import-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const birth = '2026-11-01T12:00:00.123456Z'
const adultBirth = '2025-02-01T10:00:00.654321Z'
const limits = { maxItemBytes: 100000, maxTotalBytes: 1000000, maxItemsPerTool: 50 }
/** A folga da drenagem é de 20 min desde o freeze; o relógio da prova pula por cima dela. */
const AFTER_DRAIN_MS = 21 * 60_000
const DAY = 86_400_000

async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'virada, lote V8: os órfãos da pré-cópia (PostgreSQL real)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const opened: Awaited<ReturnType<typeof openAccessRightsDatabase>>[] = []
    let shift = 0
    const clock = () => new Date(Date.now() + shift)
    beforeEach(async () => {
      shift = 0
      database = await openAccessRightsDatabase()
      opened.push(database)
    }, 60000)
    afterAll(async () => {
      for (const entry of opened) await entry.close()
    }, 30000)
    const db = () => database.connection.db
    const q = () => database.connection.sql
    const actor = { userId: randomUUID(), sessionId: randomUUID() }

    function services(auth: ReturnType<typeof creationAnchoringAuthFake>) {
      const imports = new DrizzleCreationHistoryImportRepository(db(), clock)
      const cut = new CreationSourceCutService({
        source: auth.identities,
        controls: new DrizzleCreationSourceRepository(db(), clock),
        cuts: new DrizzleCreationSourceCutRepository(db(), clock),
        classifier: new DrizzleCreationHistoryClassificationRepository(db(), clock),
        imports,
        activation: new DrizzleCreationSourceActivationRepository(db(), clock),
        clock,
      })
      const anchoring = new CreationSubjectAnchoringService({
        identities: auth.identities,
        lifecycle: auth.lifecycle,
        reviews: new DrizzleJourneyHistoryReviewRepository(db(), clock),
        store: new DrizzleCreationSubjectAnchoringStore(db()),
        clock,
      })
      return { imports, cut, anchoring }
    }

    async function anchor(anchoring: CreationSubjectAnchoringService) {
      const operation = randomUUID()
      const preview = await anchoring.preview(actor, { operation, environment: 'local' })
      const result = CreationSubjectAnchoringService.emptyResult({
        operation,
        database: preview.database,
        previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
        pauseMs: 0,
        lockTimeoutMs: 300,
        startedAt: clock().toISOString(),
      })
      await anchoring.apply(
        actor,
        preview,
        { operation, environment: 'local', pauseMs: 0, lockTimeoutMs: 300 },
        result,
      )
      return result
    }

    async function queued(objectKey: string) {
      const [row] = await q()<{ count: number }[]>`
        select count(*)::int as count from members.learning_molda_objects where object_key=${objectKey}`
      return row?.count ?? 0
    }

    test('só em canonical, depois da folga: os órfãos vão para a fila, uma vez, e o V1 nunca muda', async () => {
      const storage = fakeUgcStorage()
      const ids = { adult: randomUUID(), parent: randomUUID(), kid: randomUUID() }
      const kidRef = (revision: number) => `creations/${ids.kid}/molda/k-molda/${revision}.json.gz`
      const first = storage.put(kidRef(1), { molda: 'revisão 1' })
      await seedV1Creation(database.connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-molda',
        kind: 'model',
        storageRef: kidRef(1),
        bytes: first.bytes,
      })
      const songRef = (revision: number) => `creations/${ids.kid}/sonora/musica/${revision}.json.gz`
      await seedV1Creation(database.connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'sonora',
        item: 'musica',
        kind: 'sonora-faisca',
        storageRef: songRef(1),
        bytes: storage.put(songRef(1), { version: 1 }).bytes,
      })
      const adultRef = `creations/adult/${ids.adult}/molda/a-molda/1.json.gz`
      const adultFile = storage.put(adultRef, { molda: 'adulto' })
      await seedV1Creation(database.connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'molda',
        item: 'a-molda',
        kind: 'model',
        storageRef: adultRef,
        bytes: adultFile.bytes,
      })
      // A obra do adulto cujo arquivo V1 não existe: a pré-cópia fica planejada.
      await seedV1Creation(database.connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'molda',
        item: 'a-perdida',
        kind: 'model',
        storageRef: `creations/adult/${ids.adult}/molda/a-perdida/1.json.gz`,
        bytes: 10,
      })
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: ids.adult, createdAt: adultBirth },
        { kind: 'profile', id: ids.kid, creator: ids.parent, createdAt: birth },
      )
      const s = services(auth)
      const orphans = new DrizzleCanonicalPrecopyOrphansRepository(db())
      const retire = (activatedBefore: Date) =>
        orphans.retire({ limit: 500, activatedBefore, at: clock() })
      // legacy: recusa como os transportes, sem tocar nada.
      expect(await failure(retire(new Date(clock().getTime() + DAY)))).toBeInstanceOf(
        CreationReopenRequiredError,
      )

      expect(
        (await anchor(s.anchoring)).outcomes.filter((o) => o.state === 'applied'),
      ).toHaveLength(2)
      const run = randomUUID()
      await s.cut.precopy(actor, { run, apply: true })
      expect(await drainCreationPrecopies(s.imports, storage)).toMatchObject({
        measured: 3,
        missing: 1,
      })
      // Com o legado vivo: a criança grava a revisão 2 e o adulto apaga a obra sem arquivo.
      const kids = new DrizzleCreationsRepository(db(), 'kids'),
        grown = new DrizzleCreationsRepository(db(), 'adult')
      for (const [tool, itemId, name, kind, storageRef, contents] of [
        ['molda', 'k-molda', 'Obra', 'model', kidRef(2), { molda: 'revisão 2' }],
        ['sonora', 'musica', 'Música', 'sonora-faisca', songRef(2), { version: 2 }],
      ] as const) {
        const { bytes } = storage.put(storageRef, contents)
        expect(
          await kids.reserveUpload({
            userId: ids.kid,
            accountId: ids.parent,
            tool,
            itemId,
            name,
            kind,
            itemUpdatedAt: clock(),
            now: clock(),
            bytes,
            baseRevision: 1,
            thumb: null,
            limits,
          }),
        ).toMatchObject({ ok: true })
        expect(
          await kids.commit({
            userId: ids.kid,
            tool,
            itemId,
            revision: 2,
            storageRef,
            now: clock(),
            limits,
          }),
        ).toMatchObject({ ok: true })
      }
      expect(await grown.softDelete(ids.adult, 'molda', 'a-perdida', 1, clock())).toMatchObject({
        ok: true,
      })
      await s.cut.precopy(actor, { run, apply: true })
      await drainCreationPrecopies(s.imports, storage)
      await s.cut.freeze(actor, { run })
      const cutId = (await s.cut.capture(actor, { run })).cut.id
      await s.cut.classify(actor, { run, cutId, apply: true })
      const imported = await s.cut.import(actor, { run, cutId, apply: true })
      expect(imported.blocked).toEqual({})
      expect(imported.failed).toEqual({})
      await s.cut.seal(actor, { run, cutId, apply: true })
      // A pausa: recusa; o trabalhador dos bytes ainda vê a cópia planejada.
      expect(await failure(retire(new Date(clock().getTime() + DAY)))).toBeInstanceOf(
        CreationSourceMigratingError,
      )
      const lostTarget = canonicalCreationObjectKey(
        { kind: 'adult_account', accountId: ids.adult },
        `creations/adult/${ids.adult}/molda/a-perdida/1.json.gz`,
      )
      expect(
        (await s.imports.claimPrecopies({ after: null, limit: 100 })).map((e) => e.targetKey),
      ).toContain(lostTarget)

      shift = AFTER_DRAIN_MS
      const preview = await s.cut.activate(actor, { run, cutId, apply: false })
      expect(preview.preview.blockers).toEqual({})
      expect((await s.cut.activate(actor, { run, cutId, apply: true })).state).toBe('recorded')
      const v1 = await dumpV1(database.connection)
      const kidIdentity = {
        kind: 'learner_profile' as const,
        profileId: ids.kid,
        creatorAccountSnapshotId: ids.parent,
      }
      const oldSong = canonicalCreationObjectKey(kidIdentity, songRef(1))
      const liveSong = canonicalCreationObjectKey(kidIdentity, songRef(2))
      const oldRevision = canonicalCreationObjectKey(kidIdentity, kidRef(1)),
        liveRevision = canonicalCreationObjectKey(kidIdentity, kidRef(2)),
        adultCopy = canonicalCreationObjectKey(
          { kind: 'adult_account', accountId: ids.adult },
          adultRef,
        )
      // As cópias importadas são as da linha canônica.
      const [live] = await q()<{ ref: string | null }[]>`
        select storage_ref as ref from members.learning_creations
        where subject_id=${ids.kid} and item_id='k-molda'`
      expect(live?.ref).toBe(liveRevision)

      const [song] = await q()<{ ref: string | null }[]>`
        select storage_ref as ref from members.learning_creations
        where subject_id=${ids.kid} and tool='sonora' and item_id='musica'`
      expect(song?.ref).toBe(liveSong)

      // Dentro da folga da ativação: nada, e a desativação continua possível.
      expect(await retire(new Date(clock().getTime() - DAY))).toBe(0)
      const before = await s.cut.deactivate(actor, { run: randomUUID(), apply: false })
      expect(before.preview.proof.zeroNativeWrites).toBe(true)
      // O trabalhador dos bytes não copia mais com a fonte virada.
      expect(await s.imports.claimPrecopies({ after: null, limit: 100 })).toEqual([])

      // Depois da folga: cada órfão vai para a fila da sua ferramenta; as cópias vivas ficam fora.
      expect(await retire(new Date(clock().getTime() + DAY))).toBe(3)
      const songs = await q()<{ key: string }[]>`
        select object_key as key from members.learning_sonora_objects where subject_id=${ids.kid}`
      expect(songs.map((row) => row.key)).toEqual([oldSong])
      expect(await queued(oldRevision)).toBe(1)
      expect(await queued(lostTarget)).toBe(1)
      expect(await queued(liveRevision)).toBe(0)
      expect(await queued(adultCopy)).toBe(0)
      // Repetir não muda nada.
      expect(await retire(new Date(clock().getTime() + DAY))).toBe(0)
      // A limpeza é escrita nativa: a volta fecha.
      const after = await s.cut.deactivate(actor, { run: randomUUID(), apply: false })
      expect(after.preview.proof.zeroNativeWrites).toBe(false)

      // A fila confere as referências, retira e grava o recibo (o R2 é do member-shell).
      shift += 21 * 60_000
      const retirement = new DrizzleCanonicalCreationRetirementRepository(db(), clock)
      const retired: string[] = []
      for (let round = 0; round < 5; round += 1) {
        const at = clock()
        const job = await retirement.claim(at, new Date(at.getTime() - 600_000))
        if (!job) break
        retired.push(job.objectKey)
        await retirement.confirm(job, clock())
      }
      expect(retired.sort()).toEqual([lostTarget, oldRevision, oldSong].sort())
      const receipts = await q()<{ count: number }[]>`
        select count(*)::int as count from members.canonical_creation_retirement_receipts
        where tool='molda'`
      expect(receipts[0]?.count).toBe(2)
      // O órfão retirado não volta para a fila.
      expect(await retire(new Date(clock().getTime() + DAY))).toBe(0)
      expect(await queued(oldRevision)).toBe(0)
      // O V1 nunca muda.
      expect(await dumpV1(database.connection)).toEqual(v1)
    }, 240000)
  },
)
