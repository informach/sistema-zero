/** Virada, lote V4: o motor de importação no escuro, com as migrations reais num banco descartável.
 * Auth sintético rotulado (creation-anchoring-auth-fake) e R2 falso em memória; nada de R2 real. */
import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_OBJECT_RELEASE_GRACE_MS } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { canonicalHistoryIdentityRecords } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { CriacoesCorteStep } from '../../scripts/lib/criacoes-corte-cli'
import {
  CreationCutStepRefusedError,
  formatCreationCutStepSummary,
  runCreationCutStep,
} from '../../scripts/lib/criacoes-corte-steps'
import { inspectCreationHistoryAuthority } from '../../src/application/creations/creation-history-authority'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import { CreationSourceMigratingError } from '../../src/domain/creations/creation.errors'
import {
  CreationHistoryImportBlockedError,
  CreationSourceUnfreezeRefusedError,
  creationHistoryAutoAttestation,
} from '../../src/domain/creations/creation-history-import'
import {
  buildLessonCreationTicket,
  LessonCreationStoreOrigin,
  lessonCreationHash,
} from '../../src/domain/creations/lesson-creation-protocol'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { DrizzleLiveHomeCreationIndex } from '../../src/infrastructure/live/live-home-projects'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { reapCanonicalPintaUnits } from '../../src/infrastructure/persistence/drizzle/canonical-pinta-unit-retirement'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { canonicalCreationSqlStore } from '../../src/infrastructure/persistence/drizzle/creation-sql-store'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import {
  DrizzleCreationsRepository,
  readCreationRecord,
} from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { lessonCreationIntents } from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import {
  assertLessonCreationObjectsPromotable,
  retireLessonCreationReferences,
  trackLessonCreationTicket,
} from '../../src/infrastructure/persistence/drizzle/lesson-creation-objects'
import {
  canonicalLearnerProfiles,
  learningCreations,
  learningStudioSealedObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import {
  drainCreationPrecopies,
  dumpV1,
  fakeUgcStorage,
  seedV1Creation,
  seedV1Floor,
  seedV1StudioHead,
} from '../support/creation-history-import-fixture'
import { enterCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { lessonCreationProtocolFixture } from '../support/lesson-creation-protocol-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const clock = () => new Date()
const birth = '2026-11-01T12:00:00.123456Z'
const adultBirth = '2025-02-01T10:00:00.654321Z'
const limits = { maxItemBytes: 100000, maxTotalBytes: 1000000, maxItemsPerTool: 50 }
const part = (n: number) => n.toString(16).padStart(64, '0')

async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'virada, lote V4: importação do histórico no escuro (PostgreSQL real)',
  () => {
    // Um banco novo por cenário: cada um começa com a fonte em `legacy`.
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const opened: Awaited<ReturnType<typeof openAccessRightsDatabase>>[] = []
    beforeEach(async () => {
      database = await openAccessRightsDatabase()
      opened.push(database)
    }, 60000)
    afterAll(async () => {
      for (const entry of opened) await entry.close()
    }, 30000)

    const actor = { userId: randomUUID(), sessionId: randomUUID() }
    const db = () => database.connection.db
    const q = () => database.connection.sql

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
      return { preview, result }
    }

    async function rows(table: string, column: string, id: string) {
      return q().unsafe(
        `select to_jsonb(t) as row from members.${table} t where ${column}=$1::uuid order by 1::text`,
        [id],
      )
    }

    test('importação completa: contagens e bytes iguais, V1 igual, repetir não grava de novo', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const ids = {
        adult: randomUUID(),
        parent: randomUUID(),
        kid: randomUUID(),
        fenced: randomUUID(),
        erased: randomUUID(),
        loose: randomUUID(),
        block: randomUUID(),
        adultBlock: randomUUID(),
        studioNonce: randomUUID(),
        unitNonce: randomUUID(),
        headGeneration: randomUUID(),
        paletteGeneration: randomUUID(),
        committedOp: randomUUID(),
        reservedOp: randomUUID(),
      }
      const adultKey = (tail: string) => `creations/adult/${ids.adult}/${tail}`
      const kidKey = (tail: string) => `creations/${ids.kid}/${tail}`

      // Adulto A: Estúdio selado (cabeça + objeto preparado), lápide, reserva em voo, rascunho da aula.
      const sealedRef = adultKey(`studio/a-pro/seals/${ids.studioNonce}/sealed/project.gz`)
      const file1 = storage.put(sealedRef, { project: 'selado' })
      const sealedPart = storage.put(adultKey(`studio/a-pro/parts/${part(1)}.2.gz`), { asset: 1 })
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'studio',
        item: 'a-pro',
        revision: 4,
        storageRef: sealedRef,
        bytes: file1.bytes + sealedPart.bytes,
        parts: [{ hash: part(1), bytes: sealedPart.bytes, rev: 2 }],
        studioReceipt: {
          protocol: 'fixture',
          nonce: ids.studioNonce,
          gzipSha256: file1.sha256,
          manifestBytes: file1.bytes,
        },
      })
      await seedV1StudioHead(connection, {
        user: ids.adult,
        account: ids.adult,
        audience: 'adult',
        item: 'a-pro',
        generation: ids.headGeneration,
      })
      await q()`insert into members.studio_sealed_objects (id,user_id,account_id,audience,item_id,object_key,part_nonce,not_before,attempts)
        values (${randomUUID()},${ids.adult},${ids.adult},'adult','a-pro',${adultKey(`studio/a-pro/seals/${randomUUID()}/upload/project.gz`)},null,${birth},1)`
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'molda',
        item: 'a-velho',
        storageRef: null,
        bytes: 0,
        deleted: true,
      })
      const wipRef = adultKey('studio/a-wip/1.json.gz')
      const file2 = storage.put(wipRef, { project: 'wip' })
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'studio',
        item: 'a-wip',
        storageRef: wipRef,
        bytes: file2.bytes,
        lastReserved: 2,
        pendingRevision: 2,
      })
      const adultLessonRef = adultKey(`lesson-studio/${ids.adultBlock}/1.json.gz`)
      const file3 = storage.put(adultLessonRef, { lesson: 'adulto' })
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'lesson-studio',
        item: ids.adultBlock,
        storageRef: adultLessonRef,
        bytes: file3.bytes,
      })

      // Criança K: grafo causal do Pinta com paleta, unidades, objeto, Molda numerado, rascunho da aula.
      await seedV1Floor(connection, {
        user: ids.kid,
        account: ids.parent,
        audience: 'kids',
        tool: 'pinta',
        requiredVersion: 7,
        graphEpoch: 3,
        requiresCausalRead: true,
        paletteGeneration: ids.paletteGeneration,
      })
      const causalRef = kidKey(`pinta/k-desenho/units/${ids.unitNonce}/1.sealed.gz`)
      const file4 = storage.put(causalRef, { causal: 'documento' })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'pinta',
        item: 'k-desenho',
        kind: 'tilemap',
        storageRef: causalRef,
        bytes: file4.bytes,
        causalManifest: { version: 1, itemId: 'k-desenho', refs: [{ id: 'k-folha' }] },
      })
      const paletteRef = kidKey('pinta/sz-pinta-palettes/3.json.gz')
      const file5 = storage.put(paletteRef, { palettes: [] })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'pinta',
        item: 'sz-pinta-palettes',
        kind: 'palette-library',
        revision: 3,
        storageRef: paletteRef,
        bytes: file5.bytes,
        paletteReceipt: { generation: ids.paletteGeneration, storageKey: paletteRef },
      })
      await q()`insert into members.pinta_causal_units (user_id,account_id,audience,op_id,intent_hash,state,pages,intent,result,expires_at)
        values (${ids.kid},${ids.parent},'kids',${ids.committedOp},${'c'.repeat(64)},'committed',null,null,
          ${JSON.stringify({ receipt: { storageRef: causalRef }, priorDigests: {} })}::jsonb,${birth}),
        (${ids.kid},${ids.parent},'kids',${ids.reservedOp},${'d'.repeat(64)},'reserved',${JSON.stringify([{ n: 1 }])}::jsonb,
          ${JSON.stringify({ op: 'paint' })}::jsonb,null,${'2027-12-06T12:00:00Z'})`
      await q()`insert into members.pinta_causal_objects (id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
        values (${randomUUID()},${ids.kid},${ids.parent},'kids','k-desenho',${kidKey(`pinta/k-desenho/units/${randomUUID()}/1.upload.gz`)},true,${birth})`
      const moldaRef = kidKey('molda/k-molda/2.json.gz')
      const file6 = storage.put(moldaRef, { molda: 'cena' })
      const moldaPart = storage.put(kidKey(`molda/k-molda/parts/${part(2)}.1.gz`), {
        mesh: [1, 2, 3],
      })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-molda',
        kind: 'model',
        revision: 2,
        storageRef: moldaRef,
        bytes: file6.bytes + moldaPart.bytes,
        parts: [{ hash: part(2), bytes: moldaPart.bytes, rev: 1 }],
      })
      const kidLessonRef = kidKey(`lesson-pinta/${ids.block}/1.json.gz`)
      const file7 = storage.put(kidLessonRef, { lesson: 'pinta' })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'lesson-pinta',
        item: ids.block,
        storageRef: kidLessonRef,
        bytes: file7.bytes,
      })

      // Cercado, apagado e sem âncora: cada um com uma criação.
      for (const who of [ids.fenced, ids.erased, ids.loose]) {
        const ref = `creations/${who}/molda/m/1.json.gz`
        const file8 = storage.put(ref, { molda: who })
        await seedV1Creation(connection, {
          audience: 'kids',
          user: who,
          account: ids.parent,
          tool: 'molda',
          item: 'm',
          storageRef: ref,
          bytes: file8.bytes,
        })
      }
      await q()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
        values (${ids.fenced},${randomUUID()},${birth})`
      await q()`insert into members.creation_subject_erasures (id,subject_kind,subject_id,creator_account_snapshot_id,prefixes,receipt,not_before,created_at,updated_at)
        values (${randomUUID()},'learner_profile',${ids.erased},${ids.parent},${JSON.stringify([`creations/${ids.erased}/`])}::jsonb,'{}'::jsonb,${birth},${birth},${birth})`

      // V3: ancoragem real (o sem âncora não é conhecido pelo Auth sintético).
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: ids.adult, createdAt: adultBirth },
        { kind: 'profile', id: ids.kid, creator: ids.parent, createdAt: birth, status: 'archived' },
        { kind: 'profile', id: ids.fenced, creator: ids.parent, createdAt: birth },
        { kind: 'profile', id: ids.erased, creator: ids.parent, createdAt: birth },
      )
      const { imports, cut, anchoring } = services(auth)
      const anchored = await anchor(anchoring)
      expect(anchored.result.outcomes.filter((o) => o.state === 'applied')).toHaveLength(2)

      const v1Before = await dumpV1(connection)
      const run = randomUUID()

      // Pré-cópia com o legado vivo.
      const precopy = await cut.precopy(actor, { run, apply: true })
      expect(precopy.subjects).toBe(2)
      expect(precopy.skipped).toEqual({ fenced: 1, erased: 1, not_anchored: 1 })
      expect(precopy.planned).toBe(9)
      expect((await drainCreationPrecopies(imports, storage)).measured).toBe(9)

      // O legado segue vivo: uma criação nova depois da pré-cópia (o delta).
      const legacy = new DrizzleCreationsRepository(db(), 'kids')
      const deltaRef = kidKey('molda/k-depois/1.json.gz')
      const deltaFile = storage.put(deltaRef, { molda: 'depois' })
      const reservation = await legacy.reserveUpload({
        userId: ids.kid,
        accountId: ids.parent,
        tool: 'molda',
        itemId: 'k-depois',
        name: 'Depois da pré-cópia',
        kind: 'model',
        itemUpdatedAt: clock(),
        now: clock(),
        bytes: deltaFile.bytes,
        baseRevision: 0,
        thumb: null,
        limits,
      })
      expect(reservation).toMatchObject({ ok: true })
      expect(
        await legacy.commit({
          userId: ids.kid,
          tool: 'molda',
          itemId: 'k-depois',
          revision: 1,
          storageRef: deltaRef,
          now: clock(),
          limits,
        }),
      ).toMatchObject({ ok: true })
      const v1WithDelta = await dumpV1(connection)

      // Freeze: o V1 lê, e escrever recebe a pausa.
      await cut.freeze(actor, { run })
      expect(
        await failure(
          legacy.reserveUpload({
            userId: ids.kid,
            accountId: ids.parent,
            tool: 'molda',
            itemId: 'k-pausa',
            name: 'Na pausa',
            kind: 'model',
            itemUpdatedAt: clock(),
            now: clock(),
            bytes: 11,
            baseRevision: 0,
            thumb: null,
            limits,
          }),
        ),
      ).toBeInstanceOf(CreationSourceMigratingError)
      expect((await legacy.get(ids.kid, 'molda', 'k-molda'))?.revision).toBe(2)

      const captured = await cut.capture(actor, { run })
      expect(captured.cut.state).toBe('captured')
      const cutId = captured.cut.id
      const classified = await cut.classify(actor, { run, cutId, apply: true })
      expect(classified.skipped).toMatchObject({ fenced: 1, erased: 1, not_anchored: 1 })
      expect(classified.retained).toEqual({})
      console.log(
        'V4 classify',
        JSON.stringify({ ...classified, decisions: classified.decisions.length }),
      )

      // Sem os recibos do delta, a chave nova fica pendente; o resto entra.
      const first = await cut.import(actor, { run, cutId, apply: true })
      console.log('V4 import 1', JSON.stringify({ ...first, outcomes: first.outcomes.length }))
      expect(first.blocked).toEqual({ objects_pending: 1 })
      expect(first.skipped).toEqual({ fenced: 1, erased: 1, not_anchored: 1 })
      const delta = await cut.precopy(actor, { run, apply: true })
      expect(delta.planned).toBe(1)
      expect((await drainCreationPrecopies(imports, storage)).measured).toBe(1)
      const second = await cut.import(actor, { run, cutId, apply: true })
      console.log('V4 import 2', JSON.stringify({ ...second, outcomes: second.outcomes.length }))
      expect(second.blocked).toEqual({})
      expect(second.skipped).toEqual({ fenced: 1, erased: 1, not_anchored: 1 })

      // Contagens: cada linha V1 dos sujeitos importados tem a canônica, com a proveniência.
      const tables = [
        ['creations', 'learning_creations'],
        ['creation_inventory_floors', 'learning_creation_inventory_floors'],
        ['studio_sealed_heads', 'learning_studio_sealed_heads'],
        ['studio_sealed_objects', 'learning_studio_sealed_objects'],
        ['pinta_causal_units', 'learning_pinta_causal_units'],
        ['pinta_causal_objects', 'learning_pinta_causal_objects'],
      ] as const
      for (const [v1, canonical] of tables)
        for (const who of [ids.adult, ids.kid]) {
          const [left] = await q().unsafe(
            `select count(*)::int as n from members.${v1} where user_id=$1::uuid`,
            [who],
          )
          const [right] = await q().unsafe(
            `select count(*)::int as n from members.${canonical} where subject_id=$1::uuid and provenance='history_import' and import_admission_id is not null`,
            [who],
          )
          expect([canonical, who, Number(right?.n)]).toEqual([canonical, who, Number(left?.n)])
        }
      for (const who of [ids.fenced, ids.erased, ids.loose])
        expect(await rows('learning_creations', 'subject_id', who)).toHaveLength(0)

      // Bytes: cada objeto vivo tem a cópia canônica idêntica (sha256 por objeto).
      const adultIdentity = { kind: 'adult_account' as const, accountId: ids.adult }
      const kidIdentity = {
        kind: 'learner_profile' as const,
        profileId: ids.kid,
        creatorAccountSnapshotId: ids.parent,
      }
      const copies: [string, string][] = [
        [sealedRef, canonicalCreationObjectKey(adultIdentity, sealedRef)],
        [wipRef, canonicalCreationObjectKey(adultIdentity, wipRef)],
        [
          adultKey(`studio/a-pro/parts/${part(1)}.2.gz`),
          canonicalCreationObjectKey(adultIdentity, adultKey(`studio/a-pro/parts/${part(1)}.2.gz`)),
        ],
        [
          adultLessonRef,
          canonicalLessonCreationObjectKey(adultIdentity, adultBirth, adultLessonRef),
        ],
        [causalRef, canonicalCreationObjectKey(kidIdentity, causalRef)],
        [paletteRef, canonicalCreationObjectKey(kidIdentity, paletteRef)],
        [moldaRef, canonicalCreationObjectKey(kidIdentity, moldaRef)],
        [
          kidKey(`molda/k-molda/parts/${part(2)}.1.gz`),
          canonicalCreationObjectKey(kidIdentity, kidKey(`molda/k-molda/parts/${part(2)}.1.gz`)),
        ],
        [kidLessonRef, canonicalLessonCreationObjectKey(kidIdentity, birth, kidLessonRef)],
        [deltaRef, canonicalCreationObjectKey(kidIdentity, deltaRef)],
      ]
      for (const [source, target] of copies) {
        expect(storage.sha(source)).not.toBeNull()
        expect(storage.sha(target)).toBe(storage.sha(source))
      }
      const [byteSums] = await q()`select
        (select coalesce(sum(bytes),0)::int from members.creations where user_id in (${ids.adult},${ids.kid})) as v1,
        (select coalesce(sum(bytes),0)::int from members.learning_creations where subject_id in (${ids.adult},${ids.kid})) as canonical`
      expect(byteSums?.canonical).toBe(byteSums?.v1)

      // A conversão: mesma linha, chaves trocadas, reserva em voo fora, pisos e cabeças iguais.
      const [wip] =
        await q()`select to_jsonb(c) as row from members.learning_creations c where subject_id=${ids.adult} and item_id='a-wip'`
      const [wipV1] =
        await q()`select to_jsonb(t) as row from members.creations t where user_id=${ids.adult} and item_id='a-wip'`
      const wipRow = wip?.row as Record<string, unknown>,
        wipSource = wipV1?.row as Record<string, unknown>
      expect(wipRow.id).toBe(wipSource.id)
      expect(wipRow.storage_ref).toBe(canonicalCreationObjectKey(adultIdentity, wipRef))
      expect(wipRow.pending_revision).toBeNull()
      expect(wipRow.last_reserved_revision).toBe(2)
      for (const column of [
        'created_at',
        'synced_at',
        'item_updated_at',
        'content_fingerprint',
        'thumb',
        'name',
        'revision',
      ])
        expect([column, wipRow[column]]).toEqual([column, wipSource[column]])
      const [palette] =
        await q()`select palette_write_receipt from members.learning_creations where subject_id=${ids.kid} and item_id='sz-pinta-palettes'`
      // O JSON é copiado como está (a revisão tirou a reescrita: nenhuma coluna copiada guarda
      // chave do R2, e um texto da criança nunca muda).
      expect(palette?.palette_write_receipt).toEqual({
        generation: ids.paletteGeneration,
        storageKey: paletteRef,
      })
      const [floor] =
        await q()`select graph_epoch::int as epoch, requires_causal_read as causal, palette_generation::text as palette, required_version as version
        from members.learning_creation_inventory_floors where subject_id=${ids.kid} and tool='pinta'`
      expect(floor).toEqual({ epoch: 3, causal: true, palette: ids.paletteGeneration, version: 7 })
      const [graph] =
        await q()`select causal_manifest from members.learning_creations where subject_id=${ids.kid} and item_id='k-desenho'`
      expect(graph?.causal_manifest).toEqual({
        version: 1,
        itemId: 'k-desenho',
        refs: [{ id: 'k-folha' }],
      })
      const [head] =
        await q()`select generation::text as generation from members.learning_studio_sealed_heads where subject_id=${ids.adult}`
      expect(head?.generation).toBe(ids.headGeneration)
      const units =
        await q()`select op_id::text as op, state, intent, pages, result from members.learning_pinta_causal_units where subject_id=${ids.kid} order by state`
      expect(units.map((unit) => [unit.op, unit.state, unit.intent, unit.pages])).toEqual([
        [ids.committedOp, 'committed', null, null],
        [ids.reservedOp, 'expired', null, null],
      ])
      expect(units[0]?.result).toEqual({ receipt: { storageRef: causalRef }, priorDigests: {} })
      // O leitor canônico de sempre lê a linha importada (a proveniência não muda a leitura).
      const record = await readCreationRecord(
        db(),
        ids.kid,
        'molda',
        'k-molda',
        'kids',
        canonicalCreationSqlStore(kidIdentity),
      )
      expect(record).toMatchObject({
        revision: 2,
        bytes: file6.bytes + moldaPart.bytes,
        storageRef: canonicalCreationObjectKey(kidIdentity, moldaRef),
        parts: [{ hash: part(2), bytes: moldaPart.bytes, rev: 1 }],
      })
      // Os rascunhos da aula entram na fila da aula (sem bilhete, com a admissão).
      const lessonQueue =
        await q()`select subject_id::text as subject, tool, role, revision, ticket_hash, provenance,
          import_admission_id is not null as admitted, object_key, gzip_sha256, bytes
          from members.learning_lesson_creation_objects order by tool`
      expect([...lessonQueue]).toEqual([
        {
          subject: ids.kid,
          tool: 'lesson-pinta',
          role: 'main',
          revision: 1,
          ticket_hash: null,
          provenance: 'history_import',
          admitted: true,
          object_key: canonicalLessonCreationObjectKey(kidIdentity, birth, kidLessonRef),
          gzip_sha256: storage.sha(kidLessonRef),
          bytes: file7.bytes,
        },
        {
          subject: ids.adult,
          tool: 'lesson-studio',
          role: 'main',
          revision: 1,
          ticket_hash: null,
          provenance: 'history_import',
          admitted: true,
          object_key: canonicalLessonCreationObjectKey(adultIdentity, adultBirth, adultLessonRef),
          gzip_sha256: storage.sha(adultLessonRef),
          bytes: file3.bytes,
        },
      ])
      const [tombstone] =
        await q()`select deleted_at is not null as deleted, storage_ref from members.learning_creations where subject_id=${ids.adult} and item_id='a-velho'`
      expect(tombstone).toEqual({ deleted: true, storage_ref: null })

      // O V1 não mudou (o delta entrou antes do freeze); o status e a prova.
      expect(await dumpV1(connection)).toBe(v1WithDelta)
      // O delta mudou o V1 antes do freeze. O retrato ordena pelo texto da linha, que começa pelo
      // id (um UUID aleatório): comparar um prefixo dependia da sorte da ordenação.
      expect(v1WithDelta).not.toBe(v1Before)
      const status = await cut.status(actor, cutId)
      console.log('V4 status', JSON.stringify(status))
      expect(status.inFlightDropped).toBe(2)
      expect(status.adoptedRows).toBe(0)
      const proof = await cut.proof(actor)
      expect(proof).toMatchObject({
        familyAdultNativeRows: 0,
        importedRowsChanged: 0,
        zeroNativeWrites: true,
      })

      // Repetir a rodada: nada novo é gravado.
      const opsBefore =
        await q()`select count(*)::int as n from members.creation_source_cut_operations`
      const again = await cut.import(actor, { run, cutId, apply: true })
      expect(again).toMatchObject({ admittedNow: 0, committedNow: 0, committed: second.committed })
      const opsAfter =
        await q()`select count(*)::int as n from members.creation_source_cut_operations`
      expect(opsAfter[0]?.n).toBe(opsBefore[0]?.n)

      // A volta à pausa só com o corte abortado.
      expect(await failure(cut.unfreeze(actor, { run }))).toBeInstanceOf(
        CreationSourceUnfreezeRefusedError,
      )

      // Uma exclusão legítima durante a pausa (a conta adulta purgada levou a cópia) não conta
      // como linha sumida na prova: vai para `erasedDuringFreeze`.
      await q()`delete from members.learning_creations where subject_id=${ids.adult} and item_id='a-wip'`
      await q()`insert into members.account_deletion_fences (account_id,created_at) values (${ids.adult},now())`
      expect(await cut.proof(actor)).toMatchObject({
        importedRowsMissing: 0,
        erasedDuringFreeze: 1,
        zeroNativeWrites: true,
      })

      // Uma migration aditiva nas tabelas canônicas durante a pausa não muda o hash das linhas
      // (a projeção fixa da importação): a volta segue sem força.
      for (const table of [
        'learning_creations',
        'learning_studio_sealed_heads',
        'learning_creation_inventory_floors',
      ])
        await q().unsafe(
          `alter table members.${table} add column qa_depois_do_freeze text not null default 'novo'`,
        )
      expect(await cut.proof(actor)).toMatchObject({ importedRowsChanged: 0 })

      // Abort e volta: a cabeça selada, o piso com a geração da paleta, o objeto selado, as
      // unidades e as filas do Pinta saem pelas cercas da 0306; o V1 fica igual.
      await cut.abort(actor, { run, cutId })
      const back = await cut.unfreeze(actor, { run })
      expect(back).toMatchObject({ state: 'recorded', abortedCuts: 1, forced: false })
      expect(back.purged).toEqual({
        learning_lesson_creation_objects: 2,
        learning_pinta_causal_objects: 1,
        learning_studio_sealed_objects: 1,
        learning_pinta_causal_units: 2,
        learning_creations: 8,
        learning_studio_sealed_heads: 1,
        learning_creation_inventory_floors: 1,
      })
      for (const [, canonical] of tables) {
        const [left] = await q().unsafe(
          `select count(*)::int as n from members.${canonical} where provenance='history_import'`,
        )
        expect([canonical, Number(left?.n)]).toEqual([canonical, 0])
      }
      const [paletteFloor] =
        await q()`select count(*)::int as n from members.learning_creation_inventory_floors where palette_generation is not null`
      expect(paletteFloor?.n).toBe(0)
      const [queue] =
        await q()`select count(*)::int as n from members.learning_lesson_creation_objects`
      expect(queue?.n).toBe(0)
      expect(await dumpV1(connection)).toBe(v1WithDelta)
      const [control] = await q()`select mode from members.creation_source_controls`
      expect(control?.mode).toBe('legacy')
    }, 180000)

    test('retomada depois de uma queda, abort e volta ao legado, nova rodada com adoção', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const adult = randomUUID()
      const key = (tail: string) => `creations/adult/${adult}/${tail}`
      for (const [tool, item] of [
        ['studio', 'b-um'],
        ['molda', 'b-dois'],
      ] as const) {
        const ref = key(`${tool}/${item}/1.json.gz`)
        const file9 = storage.put(ref, { tool, item })
        await seedV1Creation(connection, {
          audience: 'adult',
          user: adult,
          account: adult,
          tool,
          item,
          storageRef: ref,
          bytes: file9.bytes,
        })
      }
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: adult, createdAt: adultBirth },
      )
      const { imports, cut, anchoring } = services(auth)
      await anchor(anchoring)
      const run = randomUUID()
      await cut.precopy(actor, { run, apply: true })
      await drainCreationPrecopies(imports, storage)
      await cut.freeze(actor, { run })
      const cutId = (await cut.capture(actor, { run })).cut.id
      await cut.classify(actor, { run, cutId, apply: true })
      const v1Frozen = await dumpV1(connection)

      // Uma chave ruim não para a rodada: a primeira confirmação cai, a outra entra.
      let fail = true
      const flaky: typeof imports = Object.assign(Object.create(imports), {
        commit: (...args: Parameters<typeof imports.commit>) => {
          if (fail) {
            fail = false
            throw new Error('queda simulada')
          }
          return imports.commit(...args)
        },
      })
      const crashing = new CreationSourceCutService({
        source: auth.identities,
        controls: new DrizzleCreationSourceRepository(db(), clock),
        cuts: new DrizzleCreationSourceCutRepository(db(), clock),
        classifier: new DrizzleCreationHistoryClassificationRepository(db(), clock),
        imports: flaky,
        activation: new DrizzleCreationSourceActivationRepository(db(), clock),
        clock,
      })
      const partial = await crashing.import(actor, { run, cutId, apply: true })
      expect(partial).toMatchObject({ committed: 1, failed: { error: 1 } })
      expect(partial.outcomes).toEqual([
        expect.objectContaining({ state: 'failed', reason: 'error' }),
      ])
      const middle = await cut.status(actor, cutId)
      expect([middle.admissions, middle.commits]).toEqual([2, 1])
      // A retomada pelo estado: a admitida sem commit vai direto para o commit.
      const resumed = await cut.import(actor, { run, cutId, apply: true })
      expect(resumed).toMatchObject({ committed: 2, admittedNow: 0, committedNow: 1, failed: {} })
      expect(await dumpV1(connection)).toBe(v1Frozen)

      // Abort e um corte novo no MESMO freeze: as linhas iguais são adotadas, nada é regravado.
      await cut.abort(actor, { run, cutId })
      const again = randomUUID()
      const sameFreezeCut = (await cut.capture(actor, { run: again })).cut.id
      expect(sameFreezeCut).not.toBe(cutId)
      await cut.classify(actor, { run: again, cutId: sameFreezeCut, apply: true })
      const adopted = await cut.import(actor, { run: again, cutId: sameFreezeCut, apply: true })
      expect(adopted).toMatchObject({ committed: 2, blocked: {}, failed: {} })
      expect((await cut.status(actor, sameFreezeCut)).adoptedRows).toBe(2)
      expect(await rows('learning_creations', 'subject_id', adult)).toHaveLength(2)

      // Abort e volta ao legado: o canônico volta ao estado de antes da importação.
      await cut.abort(actor, { run: again, cutId: sameFreezeCut })
      const unfrozen = await cut.unfreeze(actor, { run })
      expect(unfrozen).toMatchObject({ abortedCuts: 2, purged: { learning_creations: 2 } })
      expect(await rows('learning_creations', 'subject_id', adult)).toHaveLength(0)
      const [ledger] =
        await q()`select record->'purged' as purged, record->>'purgedHash' as hash from members.creation_source_unfreezes`
      expect(ledger?.purged).toEqual({ learning_creations: 2 })
      expect(String(ledger?.hash)).toMatch(/^[0-9a-f]{64}$/)
      // De volta ao legado, repetir não muda nada.
      expect(await failure(cut.unfreeze(actor, { run }))).toBeInstanceOf(
        CreationSourceUnfreezeRefusedError,
      )
      const [control] =
        await q()`select mode, version, operation_id from members.creation_source_controls`
      expect(control).toEqual({ mode: 'legacy', version: 0, operation_id: null })
      const legacy = new DrizzleCreationsRepository(db(), 'adult')
      for (const [item, revision] of [
        ['b-dois', 2],
        ['b-tres', 1],
      ] as const) {
        const ref = key(`molda/${item}/${revision}.json.gz`)
        const written = storage.put(ref, { item, revision })
        expect(
          await legacy.reserveUpload({
            userId: adult,
            accountId: adult,
            tool: 'molda',
            itemId: item,
            name: 'Depois da volta',
            kind: 'model',
            itemUpdatedAt: clock(),
            now: clock(),
            bytes: written.bytes,
            baseRevision: revision - 1,
            thumb: null,
            limits,
          }),
        ).toMatchObject({ ok: true })
        expect(
          await legacy.commit({
            userId: adult,
            tool: 'molda',
            itemId: item,
            revision,
            storageRef: ref,
            now: clock(),
            limits,
          }),
        ).toMatchObject({ ok: true })
      }

      // Nova rodada: a chave igual entra de novo e a nova entra. A mudada também: o vínculo revisado
      // segue imutável, e o lote V7a acrescenta a renovação dele (o hash antigo e o novo, presos a
      // esta pausa), sem decisão nova.
      const second = randomUUID()
      await cut.freeze(actor, { run: second })
      const secondCut = (await cut.capture(actor, { run: second })).cut.id
      const classified = await cut.classify(actor, { run: second, cutId: secondCut, apply: true })
      expect(classified).toMatchObject({
        anchored: 1,
        assigned: 2,
        renewed: 1,
        pending: {},
      })
      const renewals = await q()<{ n: number }[]>`
        select count(*)::int as n from members.creation_subject_binding_renewals where user_id=${adult}`
      expect(renewals[0]?.n).toBe(1)
      await cut.precopy(actor, { run: second, apply: true })
      await drainCreationPrecopies(imports, storage)
      const fresh = await cut.import(actor, { run: second, cutId: secondCut, apply: true })
      expect(fresh).toMatchObject({ committed: 3, blocked: {}, failed: {} })
      const status = await cut.status(actor, secondCut)
      expect(status.adoptedRows).toBe(0)
      expect(status.importedRows).toEqual({ learning_creations: 3 })
      expect(await rows('learning_creations', 'subject_id', adult)).toHaveLength(3)
      expect((await cut.proof(actor)).importedRowsChanged).toBe(0)
    }, 180000)

    test('o CLI de cada passo: prévia e aplicação, resumo sem ids, prévia de outro banco recusada', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const adult = randomUUID(),
        parent = randomUUID(),
        kid = randomUUID()
      for (const [audience, user, account, tool, item] of [
        ['adult', adult, adult, 'studio', 'c-pro'],
        ['kids', kid, parent, 'molda', 'c-molda'],
        ['kids', kid, parent, 'pinta', 'c-pinta'],
      ] as const) {
        const ref = `creations/${audience === 'adult' ? 'adult/' : ''}${user}/${tool}/${item}/1.json.gz`
        const file10 = storage.put(ref, { item })
        await seedV1Creation(connection, {
          audience,
          user,
          account,
          tool,
          item,
          storageRef: ref,
          bytes: file10.bytes,
        })
      }
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: adult, createdAt: adultBirth },
        { kind: 'profile', id: kid, creator: parent, createdAt: birth },
      )
      const { imports, cut, anchoring } = services(auth)
      await anchor(anchoring)
      const operation = randomUUID()
      const deps = { service: cut, imports }
      const step = async (command: CriacoesCorteStep) => {
        const preview = await runCreationCutStep(
          { command, phase: 'preview', operation, environment: 'local', actor },
          deps,
        )
        console.log(
          `CLI ${command} --previa\n${formatCreationCutStepSummary(preview, 'previa.json')}`,
        )
        const applied = await runCreationCutStep(
          { command, phase: 'apply', operation, environment: 'local', actor, preview },
          deps,
        )
        console.log(
          `CLI ${command} --aplicar\n${formatCreationCutStepSummary(applied, 'resultado.json')}`,
        )
        for (const text of [preview, applied].map((file) =>
          formatCreationCutStepSummary(file, 'f'),
        ))
          for (const id of [adult, kid, parent]) expect(text).not.toContain(id)
        return { preview, applied }
      }
      const precopy = await step('precopy')
      expect(precopy.preview.summary).toMatchObject({ planned: 3, objects: 3 })
      expect(precopy.applied.summary).toMatchObject({ planned: 3 })
      expect(await drainCreationPrecopies(imports, storage)).toEqual({
        measured: 3,
        missing: 0,
        conflicts: 0,
      })
      // A aplicação recusa a prévia de outra rodada (e de outro banco, pela impressão).
      expect(
        await failure(
          runCreationCutStep(
            {
              command: 'freeze',
              phase: 'apply',
              operation,
              environment: 'local',
              actor,
              preview: {
                ...precopy.preview,
                command: 'freeze',
                databaseFingerprint: 'f'.repeat(64),
              },
            },
            deps,
          ),
        ),
      ).toBeInstanceOf(CreationCutStepRefusedError)
      expect((await step('freeze')).applied.summary).toMatchObject({ frozen: 1 })
      expect((await step('capture')).applied.summary).toMatchObject({ items: 3 })
      expect((await step('classify')).applied.summary).toMatchObject({ assigned: 3, reconciled: 3 })
      const imported = await step('import')
      expect(imported.preview.summary).toMatchObject({ ready: 3, committed: 0 })
      expect(imported.applied.summary).toMatchObject({ committed: 3, committedNow: 3 })

      // Desistir: abort e volta. Uma linha importada que mudou recusa a volta; a prévia lista só
      // contagens e hashes, e a volta forçada com essa prévia apaga a cópia (o V1 nunca muda).
      const v1Imported = await dumpV1(connection)
      expect((await step('abort')).applied.summary).toMatchObject({ aborted: 1 })
      await q()`update members.learning_creations set name='Mudou depois' where subject_id=${kid} and item_id='c-molda'`
      const back = await runCreationCutStep(
        { command: 'unfreeze', phase: 'preview', operation, environment: 'local', actor },
        deps,
      )
      console.log(`CLI unfreeze --previa
${formatCreationCutStepSummary(back, 'previa.json')}`)
      expect(back.summary).toMatchObject({
        openCuts: 0,
        abortedCuts: 1,
        purge: { learning_creations: 3 },
        changed: { learning_creations: 1 },
      })
      const report = back.report as {
        changedRows: { table: string; keySha256: string }[]
        changedHash: string
      }
      expect(report.changedRows).toEqual([
        { table: 'learning_creations', keySha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
      ])
      expect(JSON.stringify(back)).not.toContain('Mudou depois')
      expect(JSON.stringify(back)).not.toContain('c-molda')
      const refused = await failure(
        runCreationCutStep(
          {
            command: 'unfreeze',
            phase: 'apply',
            operation,
            environment: 'local',
            actor,
            preview: back,
          },
          deps,
        ),
      )
      expect(refused).toBeInstanceOf(CreationSourceUnfreezeRefusedError)
      expect(String((refused as Error).message)).toContain('learning_creations 1')
      // A volta forçada sem linha mudada na prévia não tem o que forçar.
      expect(
        await failure(
          runCreationCutStep(
            {
              command: 'unfreeze',
              phase: 'apply',
              force: true,
              operation,
              environment: 'local',
              actor,
              preview: { ...back, report: { ...report, changedHash: null } },
            },
            deps,
          ),
        ),
      ).toBeInstanceOf(CreationCutStepRefusedError)
      const forced = await runCreationCutStep(
        {
          command: 'unfreeze',
          phase: 'apply',
          force: true,
          operation,
          environment: 'local',
          actor,
          preview: back,
        },
        deps,
      )
      console.log(`CLI unfreeze --aplicar --forcar
${formatCreationCutStepSummary(forced, 'r.json')}`)
      expect(forced.summary).toMatchObject({
        unfrozen: 1,
        forced: 1,
        purged: { learning_creations: 3 },
      })
      for (const who of [adult, kid])
        expect(await rows('learning_creations', 'subject_id', who)).toHaveLength(0)
      expect(await dumpV1(connection)).toBe(v1Imported)
      const [ledger] =
        await q()`select record->'forced' as forced from members.creation_source_unfreezes`
      expect(ledger?.forced).toEqual({
        changed: { learning_creations: 1 },
        changedHash: report.changedHash,
      })
      const [control] = await q()`select mode from members.creation_source_controls`
      expect(control?.mode).toBe('legacy')
    }, 180000)

    test('revisão: chave reaproveitada, pulos, portões vivos, prova, volta recusada e reconcile', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const ids = {
        parent: randomUUID(),
        kid: randomUUID(),
        conflict: randomUUID(),
        fencedCreator: randomUUID(),
        creatorKid: randomUUID(),
        lateFenced: randomUUID(),
        removedCreator: randomUUID(),
        keptKid: randomUUID(),
        nativeKid: randomUUID(),
        unit: randomUUID(),
      }
      const kidKey = (tail: string) => `creations/${ids.kid}/${tail}`
      const seed = async (user: string, account: string, tool: string, item: string) => {
        const ref = `creations/${user}/${tool}/${item}/1.json.gz`
        const file = storage.put(ref, { user, item })
        return seedV1Creation(connection, {
          audience: 'kids',
          user,
          account,
          tool,
          item,
          storageRef: ref,
          bytes: file.bytes,
        })
      }
      await seed(ids.kid, ids.parent, 'studio', 'k-jogo')
      const reusedId = await seed(ids.kid, ids.parent, 'molda', 'k-reuso')
      // Uma linha cujos bytes não batem com o arquivo (o recibo medido diverge da linha V1).
      const crookedRef = kidKey('molda/k-torto/1.json.gz')
      const crooked = storage.put(crookedRef, { torto: true })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-torto',
        storageRef: crookedRef,
        bytes: crooked.bytes + 1,
      })
      await seed(ids.lateFenced, ids.parent, 'molda', 'l-a')
      await seed(ids.kid, ids.parent, 'molda', 'k-mudo')
      await q()`insert into members.pinta_causal_units (user_id,account_id,audience,op_id,intent_hash,state,expires_at)
        values (${ids.kid},${ids.parent},'kids',${ids.unit},${'c'.repeat(64)},'committed','2025-01-01T00:00:00Z')`
      await q()`insert into members.pinta_causal_objects (id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
        values (${randomUUID()},${ids.kid},${ids.parent},'kids','k-desenho',${kidKey(`pinta/k-desenho/units/${randomUUID()}/1.upload.gz`)},false,'2025-01-01T00:00:00Z')`
      // Origem em conflito (duas contas) e um perfil cuja conta criadora é encerrada depois.
      await seed(ids.conflict, ids.parent, 'molda', 'c-a')
      await seed(ids.conflict, randomUUID(), 'molda', 'c-b')
      await seed(ids.creatorKid, ids.fencedCreator, 'molda', 'f-a')
      // A remoção adulta (V2) do criador: a criança fica com outro responsável e leva a galeria.
      // O Auth não tem mais a conta do criador; o perfil guarda o criador como retrato.
      await seed(ids.keptKid, ids.removedCreator, 'molda', 'r-a')
      await q()`insert into members.adult_removal_peer_receipts (operation_id,target_account_id,purpose_hash,request_hash,record,receipt_hash,completed_at)
        values (${randomUUID()},${ids.removedCreator},${'a'.repeat(64)},${'b'.repeat(64)},'{}'::jsonb,${'c'.repeat(64)},now())`
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'profile', id: ids.kid, creator: ids.parent, createdAt: birth },
        { kind: 'profile', id: ids.conflict, creator: ids.parent, createdAt: birth },
        { kind: 'profile', id: ids.creatorKid, creator: ids.fencedCreator, createdAt: birth },
        { kind: 'profile', id: ids.lateFenced, creator: ids.parent, createdAt: birth },
        { kind: 'profile', id: ids.keptKid, creator: ids.removedCreator, createdAt: birth },
      )
      const { imports, cut, anchoring } = services(auth)
      await anchor(anchoring)
      await q()`insert into members.account_deletion_fences (account_id,created_at) values (${ids.fencedCreator},now())`

      const run = randomUUID()
      const precopy = await cut.precopy(actor, { run, apply: true })
      expect(precopy.skipped).toMatchObject({ conflicting_origin: 1, fenced: 1 })
      // Cercado depois do plano: o trabalhador não pega nem registra a cópia dele.
      await q()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
        values (${ids.lateFenced},${randomUUID()},now())`
      const [late] =
        await q()`select source_key_hash as source, target_key_hash as target, plan_hash as plan
          from members.creation_history_precopies where subject_id=${ids.lateFenced}`
      expect(await drainCreationPrecopies(imports, storage)).toMatchObject({ measured: 5 })
      expect(
        await failure(
          imports.measurePrecopy({
            sourceKeyHash: String(late?.source),
            targetKeyHash: String(late?.target),
            planHash: String(late?.plan),
            measurement: {
              sourceGzipSha256: 'a'.repeat(64),
              targetGzipSha256: 'a'.repeat(64),
              sourceJsonSha256: 'b'.repeat(64),
              targetJsonSha256: 'b'.repeat(64),
              sourceBytes: 1,
              targetBytes: 1,
            },
          }),
        ),
      ).toBeInstanceOf(CreationHistoryImportBlockedError)
      // A pré-cópia nasce planejada: nada entra direto como medido.
      expect(
        sqlFailureMatches(
          await failure(
            q()`insert into members.creation_history_precopies (source_key_hash,target_key_hash,source_storage_key,target_storage_key,
              subject_kind,subject_id,creator_account_snapshot_id,tool,role,codec,plan_hash,closure_hash,operation_id,planned_by,planned_at,
              state,receipt,receipt_hash,measured_at)
              select source_key_hash,target_key_hash,source_storage_key,target_storage_key,subject_kind,subject_id,creator_account_snapshot_id,
                tool,role,codec,${'f'.repeat(64)},closure_hash,operation_id,planned_by,planned_at,'measured',receipt,receipt_hash,measured_at
              from members.creation_history_precopies where state='measured' limit 1`,
          ),
          ['23514'],
        ),
      ).toBe(true)

      // A chave reaproveitada: a linha some (compactação) e outra nasce com o mesmo endereço e
      // bytes novos. A pré-cópia ganha uma entrada nova; o destino antigo nunca é sobrescrito.
      const reusedRef = kidKey('molda/k-reuso/1.json.gz')
      await q()`delete from members.creations where id=${reusedId}`
      const newer = storage.put(reusedRef, { user: ids.kid, item: 'k-reuso', nova: true })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-reuso',
        storageRef: reusedRef,
        bytes: newer.bytes,
      })
      const replanned = await cut.precopy(actor, { run, apply: true })
      expect(replanned.planned).toBe(1)
      expect(await drainCreationPrecopies(imports, storage)).toMatchObject({
        measured: 0,
        conflicts: 1,
      })
      const [entries] =
        await q()`select count(*)::int as n from members.creation_history_precopies where source_storage_key=${reusedRef}`
      expect(entries?.n).toBe(2)

      await cut.freeze(actor, { run })
      const cutId = (await cut.capture(actor, { run })).cut.id
      // Uma decisão gravada fora do serviço (um reconcile que caiu no meio): o classify reconcilia
      // essa chave sem decidir de novo.
      const items = await imports.listCutItems(
        (
          await inspectCreationHistoryAuthority({ source: auth.identities, clock }, actor, [
            actor.userId,
          ])
        ).authority,
        cutId,
        null,
        200,
      )
      const game = items.find((item) => item.key.scopeRef === 'k-jogo')
      if (!game) throw new Error('chave do jogo ausente')
      const facts = (
        await inspectCreationHistoryAuthority({ source: auth.identities, clock }, actor, [ids.kid])
      ).authority
      const record = facts.inspection.records[0]
      if (!record) throw new Error('fatos ausentes')
      const subject = {
        kind: 'learner_profile' as const,
        profileId: ids.kid,
        creatorAccountSnapshotId: ids.parent,
      }
      await new DrizzleCreationHistoryClassificationRepository(db(), clock).classify(
        facts,
        {
          id: randomUUID(),
          planId: game.planId,
          key: game.key,
          expectedSourceHash: game.snapshot.sourceHash,
          expectedIdentityHash: sha256Hex(canonicalHistoryIdentityRecords([record])),
          expectedHeadId: null,
          decision: {
            kind: 'assign',
            subject,
            review: creationHistoryAutoAttestation({
              key: game.key,
              facts: record,
              decision: { kind: 'assign', subject },
            }),
          },
        },
        { archivedProfiles: 'allow' },
      )
      const classified = await cut.classify(actor, { run, cutId, apply: true })
      expect(classified.decisions.some((entry) => entry.keyHash === game.keyHash)).toBe(false)
      expect(classified.reconciled).toBe(classified.assigned + 1)
      const revision = (await cut.status(actor, cutId)).cut.revision
      const again = await cut.classify(actor, { run, cutId, apply: true })
      expect(again).toMatchObject({ reconciled: 0, assigned: 0 })
      expect((await cut.status(actor, cutId)).cut.revision).toBe(revision)

      const imported = await cut.import(actor, { run, cutId, apply: true })
      expect(imported.skipped).toMatchObject({ conflicting_origin: 2, fenced: 2 })
      // A cópia antiga nunca entra: a chave reaproveitada fica sem recibo do plano novo; o recibo
      // que diverge da linha V1 bloqueia a chave dele.
      expect(imported.blocked).toEqual({ objects_pending: 1, object_mismatch: 1 })
      const kept = await q()`select creator_account_snapshot_id::text as creator, provenance
        from members.learning_creations where subject_id=${ids.keptKid}`
      expect([...kept]).toEqual([{ creator: ids.removedCreator, provenance: 'history_import' }])
      expect(
        imported.outcomes.find((outcome) => outcome.reason === 'objects_pending')?.keyHash,
      ).toBe(items.find((item) => item.key.scopeRef === 'k-reuso')?.keyHash)

      // Portões vivos na pausa: as linhas importadas não fazem nada agir antes da ativação.
      const home = new DrizzleLiveHomeCreationIndex(db())
      expect((await home.current(ids.kid, 'k-jogo'))?.storageRef).toBe(
        kidKey('studio/k-jogo/1.json.gz'),
      )
      const retirement = new DrizzleCanonicalCreationRetirementRepository(db(), clock)
      const now = clock()
      expect(await retirement.claim(now, new Date(now.getTime() - 600_000))).toBeNull()
      // A limpeza das unidades não vence nem apaga a unidade importada (terminal e antiga).
      await reapCanonicalPintaUnits(db(), clock())
      const [units] =
        await q()`select count(*)::int as n from members.learning_pinta_causal_units where subject_id=${ids.kid}`
      expect(units?.n).toBe(1)

      // A prova conta a linha que um trabalhador apagou.
      expect((await cut.proof(actor)).zeroNativeWrites).toBe(true)
      await q()`delete from members.learning_pinta_causal_objects where subject_id=${ids.kid}`
      expect(await cut.proof(actor)).toMatchObject({
        importedRowsMissing: 1,
        erasedDuringFreeze: 0,
        zeroNativeWrites: false,
      })

      // Linhas NATIVAS gravadas na pausa seguem vivas: a retirada pega. A casa ao vivo segue a régua
      // da V5: fora de `canonical`, só a linha canônica do perfil da escola aparece; a da família (que
      // o gravador nativo só grava em `canonical`, o Bloqueio A) fica na linha canônica, para quando a
      // fonte virar. (Lote V7a, revisão: virar exige o selo e a ativação deste corte, e a prova segue
      // com a volta; a leitura em canonical é da bateria da ativação.)
      const native = {
        kind: 'learner_profile' as const,
        profileId: ids.nativeKid,
        creatorAccountSnapshotId: ids.parent,
      }
      await insertCreationSubjectGenerationFixture(db(), {
        identity: native,
        authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        acceptedAt: clock(),
      })
      await db().insert(canonicalLearnerProfiles).values({
        profileId: ids.nativeKid,
        creatorAccountSnapshotId: ids.parent,
        createdAt: clock(),
      })
      const nativeRef = canonicalCreationObjectKey(
        native,
        `creations/${ids.nativeKid}/studio/n-jogo/1.json.gz`,
      )
      await db().insert(learningCreations).values({
        id: randomUUID(),
        subjectKind: 'learner_profile',
        userId: ids.nativeKid,
        accountId: ids.parent,
        audience: 'kids',
        tool: 'studio',
        itemId: 'n-jogo',
        name: 'Nativo na pausa',
        kind: 'game',
        revision: 1,
        formatVersion: 1,
        bytes: 1,
        storageRef: nativeRef,
        itemUpdatedAt: clock(),
        createdAt: clock(),
        syncedAt: clock(),
      })
      const nativeJob = randomUUID()
      await db()
        .insert(learningStudioSealedObjects)
        .values({
          id: nativeJob,
          subjectKind: 'learner_profile',
          userId: ids.nativeKid,
          accountId: ids.parent,
          audience: 'kids',
          itemId: 'n-velho',
          objectKey: canonicalCreationObjectKey(
            native,
            `creations/${ids.nativeKid}/studio/n-velho/seals/${randomUUID()}/sealed/project.gz`,
          ),
          notBefore: new Date(clock().getTime() - 1000),
          attempts: 0,
        })
      expect(await home.current(ids.nativeKid, 'n-jogo')).toBeNull()
      expect(
        (await rows('learning_creations', 'subject_id', ids.nativeKid)).map(
          (entry) => (entry.row as { storage_ref?: string }).storage_ref,
        ),
      ).toEqual([nativeRef])
      const later = clock()
      const job = await retirement.claim(later, new Date(later.getTime() - 600_000))
      expect(job?.subject).toEqual(native)
      expect(await cut.proof(actor)).toMatchObject({ familyAdultNativeRows: 2 })

      // A volta recusa se uma linha importada mudou; desfeita a mudança, ela apaga o importado.
      await cut.abort(actor, { run, cutId })
      // O livro da volta só existe junto com a linha de controle de volta ao legado.
      const [frozen] =
        await q()`select operation_id::text as id from members.creation_source_controls`
      expect(
        sqlFailureMatches(
          await failure(
            q()`insert into members.creation_source_unfreezes (id,freeze_operation_id,freeze_mode,freeze_version,actor_id,actor_session_id,request_hash,record,record_hash,created_at)
              values (${randomUUID()},${String(frozen?.id)},'frozen',1,${actor.userId},${actor.sessionId},${'a'.repeat(64)},'{}'::jsonb,${'b'.repeat(64)},now())`,
          ),
          ['23514'],
        ),
      ).toBe(true)
      await q()`update members.learning_creations set name='Mudou' where subject_id=${ids.kid} and item_id='k-mudo'`
      const refused = await failure(cut.unfreeze(actor, { run }))
      expect(refused).toBeInstanceOf(CreationSourceUnfreezeRefusedError)
      expect(String((refused as Error).message)).toContain('learning_creations 1')
      expect(await cut.unfreezePreview(actor)).toMatchObject({
        abortedCuts: 1,
        changed: { learning_creations: 1 },
        changedHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      })
      await q()`update members.learning_creations set name='Obra' where subject_id=${ids.kid} and item_id='k-mudo'`
      expect((await cut.unfreezePreview(actor)).changedHash).toBeNull()
      const back = await cut.unfreeze(actor, { run: randomUUID() })
      expect(back.purged).toMatchObject({ learning_creations: 3, learning_pinta_causal_units: 1 })
      // As linhas nativas da pausa ficam; só a cópia importada sai.
      expect(await rows('learning_creations', 'subject_id', ids.nativeKid)).toHaveLength(1)
      expect(await rows('learning_creations', 'subject_id', ids.keptKid)).toHaveLength(0)
      for (const table of [
        'learning_creations',
        'learning_pinta_causal_units',
        'learning_creation_inventory_floors',
      ])
        expect(await rows(table, 'subject_id', ids.kid)).toHaveLength(0)
    }, 180000)

    test('rascunho da aula importado: a fila registra os objetos; trocar (reaproveitando a parte) e apagar retiram a revisão anterior', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const adult = randomUUID(),
        blockId = randomUUID(),
        hash = part(9),
        // O nascimento que o fixture do protocolo da aula dá à conta (o Auth sintético).
        generation = '2020-01-01T00:00:00.123456Z'
      const mainRef = `creations/adult/${adult}/lesson-studio/${blockId}/1.json.gz`,
        partRef = `creations/adult/${adult}/lesson-studio/${blockId}/parts/${hash}.1.gz`
      const main = storage.put(mainRef, { lesson: 'importada' }),
        asset = storage.put(partRef, { asset: 9 })
      await seedV1Creation(connection, {
        audience: 'adult',
        user: adult,
        account: adult,
        tool: 'lesson-studio',
        item: blockId,
        kind: 'project',
        storageRef: mainRef,
        bytes: main.bytes + asset.bytes,
        parts: [{ hash, bytes: asset.bytes, rev: 1 }],
      })
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: adult, createdAt: generation },
      )
      const { imports, cut, anchoring } = services(auth)
      await anchor(anchoring)
      const run = randomUUID()
      await cut.precopy(actor, { run, apply: true })
      await drainCreationPrecopies(imports, storage)
      await cut.freeze(actor, { run })
      const cutId = (await cut.capture(actor, { run })).cut.id
      await cut.classify(actor, { run, cutId, apply: true })
      expect(await cut.import(actor, { run, cutId, apply: true })).toMatchObject({ committed: 1 })
      const identity = { kind: 'adult_account' as const, accountId: adult }
      const importedMain = canonicalLessonCreationObjectKey(identity, generation, mainRef),
        importedPart = canonicalLessonCreationObjectKey(identity, generation, partRef)
      const queued = async (key: string) => {
        const [row] =
          await q()`select not_before, provenance, role, revision, ticket_hash from members.learning_lesson_creation_objects where object_key=${key}`
        return row
          ? {
              notBefore: new Date(row.not_before).getTime(),
              provenance: row.provenance,
              role: row.role,
              revision: row.revision,
              ticket: row.ticket_hash,
            }
          : null
      }
      const importedRow = await queued(importedMain),
        importedPartRow = await queued(importedPart)
      expect(importedRow).toMatchObject({ provenance: 'history_import', role: 'main', revision: 1 })
      expect(importedPartRow).toMatchObject({
        provenance: 'history_import',
        role: 'part',
        revision: 1,
        ticket: null,
      })

      // A fonte virada (lote V7a: o selo e a ativação de verdade deste corte). O teste roda as
      // mesmas funções SQL que o caminho canônico da aula chama dentro da transação dele.
      await enterCanonicalCreationSource(database.connection)

      // Trocar: a revisão 2 reaproveita a parte importada (sem subir de novo) e retira o principal.
      const reserving = lessonCreationProtocolFixture('lesson-studio', 'reserve', {
        id: adult,
        kind: 'adult_account',
        blockId,
      })
      const request = {
        ...reserving.request,
        operationId: randomUUID(),
        baseRevision: 1,
        parts: [
          { hash, gzipSha256: storage.sha(partRef) ?? '', bytes: asset.bytes, upload: false },
        ],
      }
      const ticket = buildLessonCreationTicket(
        new LessonCreationStoreOrigin(reserving.context, { request }),
        2,
        [{ hash, bytes: asset.bytes, rev: 1 }],
        [],
        reserving.clock(),
      )
      const ticketHash = lessonCreationHash(ticket)
      expect(ticket.parts).toEqual([
        expect.objectContaining({ storageKey: importedPart, upload: false }),
      ])
      const budget = async () => {}
      await db().transaction(async (tx) => {
        await tx.insert(lessonCreationIntents).values({
          subjectKind: 'adult_account',
          subjectId: adult,
          creatorAccountSnapshotId: adult,
          authCreatedAt: ticket.generationCreatedAt,
          operationId: ticket.operationId,
          tool: ticket.tool,
          blockId,
          revision: 2,
          request,
          requestHash: ticket.requestHash,
          ticket,
          ticketHash,
          acceptedAt: new Date(ticket.acceptedAt),
          expiresAt: new Date(ticket.expiresAt),
        })
        // A reserva: registra a revisão nova e confere tudo o que ela usa (a parte importada
        // também, sem intenção nativa).
        await trackLessonCreationTicket(tx, reserving.context, ticket, ticketHash, budget)
      })
      const confirming = lessonCreationProtocolFixture('lesson-studio', 'confirm_accepted', {
        id: adult,
        kind: 'adult_account',
        blockId,
      })
      await db().transaction(async (tx) => {
        await assertLessonCreationObjectsPromotable(tx, confirming.context, ticket, budget)
        // O commit: retira a revisão anterior e guarda a nova e a parte reaproveitada.
        await retireLessonCreationReferences(
          tx,
          confirming.context,
          [importedMain, importedPart],
          [ticket.storageKey, importedPart],
          confirming.clock(),
          budget,
        )
      })
      expect((await queued(importedMain))?.notBefore).toBe(
        confirming.start + CREATION_OBJECT_RELEASE_GRACE_MS,
      )
      expect((await queued(importedPart))?.notBefore).toBe(importedPartRow?.notBefore)

      // Apagar, uma hora depois: retira a revisão atual e a parte importada.
      const removing = lessonCreationProtocolFixture('lesson-studio', 'remove_own', {
        id: adult,
        kind: 'adult_account',
        blockId,
        start: confirming.start + 3_600_000,
      })
      await db().transaction(async (tx) => {
        await retireLessonCreationReferences(
          tx,
          removing.context,
          [ticket.storageKey, importedPart],
          [],
          removing.clock(),
          budget,
        )
      })
      for (const key of [ticket.storageKey, importedPart])
        expect((await queued(key))?.notBefore).toBe(
          removing.start + CREATION_OBJECT_RELEASE_GRACE_MS,
        )
      // Sem o registro, o mesmo caminho recusa (era o LEARNING_CONFLICT da V5).
      const unknown = importedMain.replace('/1.json.gz', '/7.json.gz')
      expect(
        await failure(
          db().transaction((tx) =>
            retireLessonCreationReferences(
              tx,
              removing.context,
              [unknown],
              [],
              removing.clock(),
              budget,
            ),
          ),
        ),
      ).toBeInstanceOf(LearningConflictError)
    }, 180000)

    test('lote V7a2: o jogo do Pensa do adulto fora do lugar entra pelo mapeamento: o plano lê a chave fora do lugar e a linha fica na chave canônica do adulto', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const adult = randomUUID(),
        game = `pensa-${randomUUID().replaceAll('-', '')}`,
        hash = part(5)
      // A restauração antiga do Pensa do adulto (antes do lote V6b): o principal e a parte em
      // creations/<conta>/studio/..., sem o adult/, na revisão da linha.
      const misplacedMain = `creations/${adult}/studio/${game}/2.json.gz`,
        misplacedPart = `creations/${adult}/studio/${game}/parts/${hash}.2.gz`
      const main = storage.put(misplacedMain, { jogo: 'restaurado' }),
        asset = storage.put(misplacedPart, { parte: 5 })
      await seedV1Creation(connection, {
        audience: 'adult',
        user: adult,
        account: adult,
        tool: 'studio',
        item: game,
        kind: 'game',
        revision: 2,
        storageRef: misplacedMain,
        bytes: main.bytes + asset.bytes,
        parts: [{ hash, bytes: asset.bytes, rev: 2 }],
      })
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: adult, createdAt: adultBirth },
      )
      const { imports, cut, anchoring } = services(auth)
      await anchor(anchoring)
      const run = randomUUID()
      await cut.precopy(actor, { run, apply: true })
      // O plano guarda a origem fora do lugar e o destino canônico de sempre do adulto.
      const identity = { kind: 'adult_account' as const, accountId: adult }
      const canonicalMain = canonicalCreationObjectKey(
          identity,
          `creations/adult/${adult}/studio/${game}/2.json.gz`,
        ),
        canonicalPart = canonicalCreationObjectKey(
          identity,
          `creations/adult/${adult}/studio/${game}/parts/${hash}.2.gz`,
        )
      const planned = await q()<{ source: string; target: string; role: string }[]>`
        select source_storage_key as source, target_storage_key as target, role
        from members.creation_history_precopies where subject_id=${adult} order by role`
      expect([...planned]).toEqual([
        { source: misplacedMain, target: canonicalMain, role: 'main' },
        { source: misplacedPart, target: canonicalPart, role: 'part' },
      ])
      // O trabalhador dos bytes copia da chave fora do lugar, como qualquer outro objeto.
      expect((await drainCreationPrecopies(imports, storage)).measured).toBe(2)
      await cut.freeze(actor, { run })
      const cutId = (await cut.capture(actor, { run })).cut.id
      await cut.classify(actor, { run, cutId, apply: true })
      const imported = await cut.import(actor, { run, cutId, apply: true })
      expect(imported).toMatchObject({ committed: 1, blocked: {}, failed: {} })
      const [row] = await q()<{ ref: string; provenance: string }[]>`
        select storage_ref as ref, provenance from members.learning_creations
        where subject_kind='adult_account' and subject_id=${adult} and item_id=${game}`
      expect(row).toEqual({ ref: canonicalMain, provenance: 'history_import' })
      // Os bytes estão na chave canônica, iguais aos da origem fora do lugar.
      expect(storage.sha(canonicalMain)).toBe(storage.sha(misplacedMain))
      expect(storage.sha(canonicalPart)).toBe(storage.sha(misplacedPart))
      // A admissão guarda os recibos dos dois objetos com a origem fora do lugar.
      const receipts = await q()<{ source: string }[]>`
        select source_storage_key as source from members.creation_source_import_objects
        where cut_id=${cutId} and target_id=${adult} order by role`
      expect([...receipts].map((entry) => entry.source)).toEqual([misplacedMain, misplacedPart])
    }, 180000)
  },
)
