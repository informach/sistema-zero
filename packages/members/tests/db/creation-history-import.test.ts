/** Virada, lote V4: o motor de importação no escuro, com as migrations reais num banco descartável.
 * Auth sintético rotulado (creation-anchoring-auth-fake) e R2 falso em memória; nada de R2 real. */
import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import type { CriacoesCorteStep } from '../../scripts/lib/criacoes-corte-cli'
import {
  CreationCutStepRefusedError,
  formatCreationCutStepSummary,
  runCreationCutStep,
} from '../../scripts/lib/criacoes-corte-steps'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import { CreationSourceMigratingError } from '../../src/domain/creations/creation.errors'
import { CreationSourceUnfreezeRefusedError } from '../../src/domain/creations/creation-history-import'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { canonicalCreationSqlStore } from '../../src/infrastructure/persistence/drizzle/creation-sql-store'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import {
  DrizzleCreationsRepository,
  readCreationRecord,
} from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import {
  drainCreationPrecopies,
  dumpV1,
  fakeUgcStorage,
  seedV1Creation,
  seedV1Floor,
  seedV1StudioHead,
} from '../support/creation-history-import-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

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
      await publishKidsSeedForTest(database.connection.db)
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
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'studio',
        item: 'a-pro',
        revision: 4,
        storageRef: sealedRef,
        bytes: 300,
        parts: [{ hash: part(1), bytes: 100, rev: 2 }],
        studioReceipt: { protocol: 'fixture', nonce: ids.studioNonce, gzipSha256: 'a'.repeat(64) },
      })
      storage.put(sealedRef, { project: 'selado' })
      storage.put(adultKey(`studio/a-pro/parts/${part(1)}.2.gz`), { asset: 1 })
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
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'studio',
        item: 'a-wip',
        storageRef: wipRef,
        bytes: 20,
        lastReserved: 2,
        pendingRevision: 2,
      })
      storage.put(wipRef, { project: 'wip' })
      const adultLessonRef = adultKey(`lesson-studio/${ids.adultBlock}/1.json.gz`)
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'lesson-studio',
        item: ids.adultBlock,
        storageRef: adultLessonRef,
        bytes: 15,
      })
      storage.put(adultLessonRef, { lesson: 'adulto' })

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
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'pinta',
        item: 'k-desenho',
        kind: 'tilemap',
        storageRef: causalRef,
        bytes: 40,
        causalManifest: { version: 1, itemId: 'k-desenho', refs: [{ id: 'k-folha' }] },
      })
      storage.put(causalRef, { causal: 'documento' })
      const paletteRef = kidKey('pinta/sz-pinta-palettes/3.json.gz')
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'pinta',
        item: 'sz-pinta-palettes',
        kind: 'palette-library',
        revision: 3,
        storageRef: paletteRef,
        bytes: 25,
        paletteReceipt: { generation: ids.paletteGeneration, storageKey: paletteRef },
      })
      storage.put(paletteRef, { palettes: [] })
      await q()`insert into members.pinta_causal_units (user_id,account_id,audience,op_id,intent_hash,state,pages,intent,result,expires_at)
        values (${ids.kid},${ids.parent},'kids',${ids.committedOp},${'c'.repeat(64)},'committed',null,null,
          ${JSON.stringify({ receipt: { storageRef: causalRef }, priorDigests: {} })}::jsonb,${birth}),
        (${ids.kid},${ids.parent},'kids',${ids.reservedOp},${'d'.repeat(64)},'reserved',${JSON.stringify([{ n: 1 }])}::jsonb,
          ${JSON.stringify({ op: 'paint' })}::jsonb,null,${'2027-12-06T12:00:00Z'})`
      await q()`insert into members.pinta_causal_objects (id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
        values (${randomUUID()},${ids.kid},${ids.parent},'kids','k-desenho',${kidKey(`pinta/k-desenho/units/${randomUUID()}/1.upload.gz`)},true,${birth})`
      const moldaRef = kidKey('molda/k-molda/2.json.gz')
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-molda',
        kind: 'model',
        revision: 2,
        storageRef: moldaRef,
        bytes: 90,
        parts: [{ hash: part(2), bytes: 60, rev: 1 }],
      })
      storage.put(moldaRef, { molda: 'cena' })
      storage.put(kidKey(`molda/k-molda/parts/${part(2)}.1.gz`), { mesh: [1, 2, 3] })
      const kidLessonRef = kidKey(`lesson-pinta/${ids.block}/1.json.gz`)
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'lesson-pinta',
        item: ids.block,
        storageRef: kidLessonRef,
        bytes: 12,
      })
      storage.put(kidLessonRef, { lesson: 'pinta' })

      // Cercado, apagado e sem âncora: cada um com uma criação.
      for (const who of [ids.fenced, ids.erased, ids.loose]) {
        const ref = `creations/${who}/molda/m/1.json.gz`
        await seedV1Creation(connection, {
          audience: 'kids',
          user: who,
          account: ids.parent,
          tool: 'molda',
          item: 'm',
          storageRef: ref,
          bytes: 10,
        })
        storage.put(ref, { molda: who })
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
      const reservation = await legacy.reserveUpload({
        userId: ids.kid,
        accountId: ids.parent,
        tool: 'molda',
        itemId: 'k-depois',
        name: 'Depois da pré-cópia',
        kind: 'model',
        itemUpdatedAt: clock(),
        now: clock(),
        bytes: 11,
        baseRevision: 0,
        thumb: null,
        limits,
      })
      expect(reservation).toMatchObject({ ok: true })
      const deltaRef = kidKey('molda/k-depois/1.json.gz')
      storage.put(deltaRef, { molda: 'depois' })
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
      expect(palette?.palette_write_receipt).toEqual({
        generation: ids.paletteGeneration,
        storageKey: canonicalCreationObjectKey(kidIdentity, paletteRef),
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
      expect(units[0]?.result).toEqual({
        receipt: { storageRef: canonicalCreationObjectKey(kidIdentity, causalRef) },
        priorDigests: {},
      })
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
        bytes: 90,
        storageRef: canonicalCreationObjectKey(kidIdentity, moldaRef),
        parts: [{ hash: part(2), bytes: 60, rev: 1 }],
      })
      const [tombstone] =
        await q()`select deleted_at is not null as deleted, storage_ref from members.learning_creations where subject_id=${ids.adult} and item_id='a-velho'`
      expect(tombstone).toEqual({ deleted: true, storage_ref: null })

      // O V1 não mudou (o delta entrou antes do freeze); o status e a prova.
      expect(await dumpV1(connection)).toBe(v1WithDelta)
      expect(v1WithDelta.startsWith(v1Before.slice(0, 20))).toBe(true)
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
        await seedV1Creation(connection, {
          audience: 'adult',
          user: adult,
          account: adult,
          tool,
          item,
          storageRef: ref,
          bytes: 21,
        })
        storage.put(ref, { tool, item })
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

      // Uma queda no meio: a primeira confirmação cai depois da admissão.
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
        clock,
      })
      expect(await failure(crashing.import(actor, { run, cutId, apply: true }))).toBeInstanceOf(
        Error,
      )
      const middle = await cut.status(actor, cutId)
      expect([middle.admissions, middle.commits]).toEqual([1, 0])
      const resumed = await cut.import(actor, { run, cutId, apply: true })
      expect(resumed).toMatchObject({ committed: 2, admittedNow: 1, committedNow: 2, blocked: {} })
      expect(await dumpV1(connection)).toBe(v1Frozen)

      // Abort e volta ao legado: o V1 grava de novo e as cópias canônicas ficam no escuro.
      await cut.abort(actor, { run, cutId })
      expect(await cut.unfreeze(actor, { run })).toMatchObject({ abortedCuts: 1 })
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
            bytes: 13,
            baseRevision: revision - 1,
            thumb: null,
            limits,
          }),
        ).toMatchObject({ ok: true })
        const ref = key(`molda/${item}/${revision}.json.gz`)
        storage.put(ref, { item, revision })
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
      expect(await rows('learning_creations', 'subject_id', adult)).toHaveLength(2)

      // Nova rodada: a chave igual é adotada, a nova entra, a mudada fica bloqueada com o motivo.
      const second = randomUUID()
      await cut.freeze(actor, { run: second })
      const secondCut = (await cut.capture(actor, { run: second })).cut.id
      const classified = await cut.classify(actor, { run: second, cutId: secondCut, apply: true })
      expect(classified).toMatchObject({
        anchored: 1,
        assigned: 1,
        pending: { origin_unproven: 1 },
      })
      await cut.precopy(actor, { run: second, apply: true })
      await drainCreationPrecopies(imports, storage)
      const again = await cut.import(actor, { run: second, cutId: secondCut, apply: true })
      expect(again).toMatchObject({ committed: 2, blocked: { item_not_anchored: 1 } })
      const status = await cut.status(actor, secondCut)
      expect(status.adoptedRows).toBe(1)
      expect(status.importedRows).toEqual({ learning_creations: 1 })
      expect(await rows('learning_creations', 'subject_id', adult)).toHaveLength(3)
      const proof = await cut.proof(actor)
      expect(proof.importedRowsChanged).toBe(0)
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
        await seedV1Creation(connection, {
          audience,
          user,
          account,
          tool,
          item,
          storageRef: ref,
          bytes: 17,
        })
        storage.put(ref, { item })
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
      expect(await drainCreationPrecopies(imports, storage)).toEqual({ measured: 3, missing: 0 })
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
    }, 180000)
  },
)
