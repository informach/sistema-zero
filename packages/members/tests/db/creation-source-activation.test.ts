/**
 * Virada, lote V7a: a ativação de verdade num banco descartável, com as migrations reais (0307 e
 * 0308 incluídas) e o código da virada inteiro: qualify (V3), pré-cópia, freeze, captura,
 * classificação, importação (V4), selo com os pulados e ativação. Depois, em `canonical`, os
 * leitores servem com os ids da importação e o V1 pede para reabrir; a desativação volta à pausa
 * sem escrita nativa (e a volta ao legado apaga o importado) e recusa depois de uma escrita
 * nativa; a chave mudada depois de uma volta ao legado ganha a renovação do vínculo.
 */
import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PINTA_INVENTORY_READER_VERSION } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type postgres from 'postgres'
import { inspectCreationHistoryAuthority } from '../../src/application/creations/creation-history-authority'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
} from '../../src/domain/creations/creation.errors'
import { CreationSourceDeactivationRefusedError } from '../../src/domain/creations/creation-history-import'
import {
  CreationCutActiveUnresolvedError,
  CreationCutConflictError,
  CreationSourceActivationRefusedError,
} from '../../src/domain/creations/creation-source-cut'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { DrizzleWorkOwnership } from '../../src/infrastructure/persistence/drizzle/access-work-ownership.repository'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceModeReader } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import {
  assertCanonicalCreationSource,
  subjectCreationReadSelection,
} from '../../src/infrastructure/persistence/drizzle/creation-source-gate'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import { eraseCanonicalSubjectCreationsOn } from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { DrizzleSupportPintaCausalReader } from '../../src/infrastructure/persistence/drizzle/support-pinta-causal.reader'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import {
  drainCreationPrecopies,
  dumpV1,
  type FakeUgcStorage,
  fakeUgcStorage,
  seedV1Creation,
  seedV1Floor,
} from '../support/creation-history-import-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

const birth = '2026-11-01T12:00:00.123456Z'
const adultBirth = '2025-02-01T10:00:00.654321Z'
const limits = { maxItemBytes: 100000, maxTotalBytes: 1000000, maxItemsPerTool: 50 }
/** A folga da drenagem é de 20 min desde o freeze; o relógio da prova pula por cima dela. */
const AFTER_DRAIN_MS = 21 * 60_000

async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'virada, lote V7a: a ativação de verdade (PostgreSQL real)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const opened: Awaited<ReturnType<typeof openAccessRightsDatabase>>[] = []
    // Um relógio só para o Auth sintético, o serviço e os repositórios: a drenagem se prova
    // pulando o relógio inteiro, nunca desligando a régua.
    let shift = 0
    const clock = () => new Date(Date.now() + shift)
    beforeEach(async () => {
      shift = 0
      database = await openAccessRightsDatabase()
      opened.push(database)
      await publishKidsSeedForTest(database.connection.db)
    }, 60000)
    afterAll(async () => {
      for (const entry of opened) await entry.close()
    }, 30000)
    const db = () => database.connection.db
    const q = () => database.connection.sql
    const actor = { userId: randomUUID(), sessionId: randomUUID() }

    function services(auth: ReturnType<typeof creationAnchoringAuthFake>) {
      const imports = new DrizzleCreationHistoryImportRepository(db(), clock)
      const activation = new DrizzleCreationSourceActivationRepository(db(), clock)
      const cut = new CreationSourceCutService({
        source: auth.identities,
        controls: new DrizzleCreationSourceRepository(db(), clock),
        cuts: new DrizzleCreationSourceCutRepository(db(), clock),
        classifier: new DrizzleCreationHistoryClassificationRepository(db(), clock),
        imports,
        activation,
        clock,
      })
      const anchoring = new CreationSubjectAnchoringService({
        identities: auth.identities,
        lifecycle: auth.lifecycle,
        reviews: new DrizzleJourneyHistoryReviewRepository(db(), clock),
        store: new DrizzleCreationSubjectAnchoringStore(db()),
        clock,
      })
      return { imports, activation, cut, anchoring }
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

    async function control() {
      const [row] = await q()<{ mode: string; version: number; operationId: string | null }[]>`
        select mode, version, operation_id::text as "operationId"
        from members.creation_source_controls where id='creations'`
      return row
    }

    /** Uma família (a criança K com o grafo do Pinta e um Molda), um adulto A e um perfil sem âncora L. */
    async function seed(storage: FakeUgcStorage) {
      const connection = database.connection
      const ids = {
        adult: randomUUID(),
        parent: randomUUID(),
        kid: randomUUID(),
        loose: randomUUID(),
        unitNonce: randomUUID(),
      }
      const kidKey = (tail: string) => `creations/${ids.kid}/${tail}`
      const adultKey = (tail: string) => `creations/adult/${ids.adult}/${tail}`
      await seedV1Floor(connection, {
        user: ids.kid,
        account: ids.parent,
        audience: 'kids',
        tool: 'pinta',
        requiredVersion: 1,
        graphEpoch: 3,
        requiresCausalRead: true,
        paletteGeneration: null,
      })
      const causalRef = kidKey(`pinta/k-desenho/units/${ids.unitNonce}/1.sealed.gz`)
      const causal = storage.put(causalRef, { causal: 'documento' })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'pinta',
        item: 'k-desenho',
        kind: 'tilemap',
        storageRef: causalRef,
        bytes: causal.bytes,
        causalManifest: { version: 1, itemId: 'k-desenho', refs: [] },
      })
      const moldaRef = kidKey('molda/k-molda/1.json.gz')
      const molda = storage.put(moldaRef, { molda: 'cena' })
      const kidMolda = await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-molda',
        kind: 'model',
        storageRef: moldaRef,
        bytes: molda.bytes,
      })
      const adultRef = adultKey('molda/a-molda/1.json.gz')
      const adultFile = storage.put(adultRef, { molda: 'adulto' })
      const adultMolda = await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'molda',
        item: 'a-molda',
        kind: 'model',
        storageRef: adultRef,
        bytes: adultFile.bytes,
      })
      const looseRef = `creations/${ids.loose}/molda/m/1.json.gz`
      const looseFile = storage.put(looseRef, { molda: 'sem âncora' })
      const looseMolda = await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.loose,
        account: ids.parent,
        tool: 'molda',
        item: 'm',
        kind: 'model',
        storageRef: looseRef,
        bytes: looseFile.bytes,
      })
      const auth = creationAnchoringAuthFake({ clock })
      // O perfil sem âncora (L) não é conhecido pelo Auth sintético: o lote V3 não o ancora.
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: ids.adult, createdAt: adultBirth },
        { kind: 'profile', id: ids.kid, creator: ids.parent, createdAt: birth },
      )
      return { ids, auth, kidMolda, adultMolda, looseMolda }
    }

    /** qualify, pré-cópia, freeze, captura, classificação, importação, selo e ativação. */
    async function activatedSequence() {
      const storage = fakeUgcStorage()
      const seeded = await seed(storage)
      const s = services(seeded.auth)
      const anchored = await anchor(s.anchoring)
      expect(anchored.outcomes.filter((o) => o.state === 'applied')).toHaveLength(2)
      const v1Before = await dumpV1(database.connection)
      const run = randomUUID()
      await s.cut.precopy(actor, { run, apply: true })
      expect((await drainCreationPrecopies(s.imports, storage)).measured).toBeGreaterThan(0)
      await s.cut.freeze(actor, { run })
      const frozen = await control()
      const captured = await s.cut.capture(actor, { run })
      const cutId = captured.cut.id

      // Antes da classificação, as chaves da família e do adulto estão pendentes: o selo recusa.
      const early = await s.cut.seal(actor, { run, cutId, apply: false })
      expect(early.activeUnresolved).toBeGreaterThan(0)
      expect(await failure(s.cut.seal(actor, { run, cutId, apply: true }))).toBeInstanceOf(
        CreationCutActiveUnresolvedError,
      )

      await s.cut.classify(actor, { run, cutId, apply: true })
      const imported = await s.cut.import(actor, { run, cutId, apply: true })
      expect(imported.blocked).toEqual({})
      expect(imported.failed).toEqual({})
      expect(imported.skipped).toEqual({ not_anchored: 1 })

      // O selo: o perfil sem âncora fica no livro do selo, com o motivo; nada some calado.
      const sealed = await s.cut.seal(actor, { run, cutId, apply: true })
      expect(sealed).toMatchObject({
        sealed: 1,
        activeUnresolved: 0,
        skippedItems: 1,
        skippedUnresolved: 1,
        reasons: { not_anchored: 1 },
      })
      const skipRows = await q()<{ subject: string; reason: string; classification: string }[]>`
        select subject_id::text as subject, reason, classification from members.creation_source_cut_skips
        where cut_id=${cutId}`
      expect([...skipRows]).toEqual([
        { subject: seeded.ids.loose, reason: 'not_anchored', classification: 'needs_resolution' },
      ])

      // A drenagem: antes de 20 min desde o freeze, a ativação recusa e nada muda.
      const early2 = await s.cut.activate(actor, { run, cutId, apply: false })
      expect(early2.preview.blockers).toEqual({ drain_pending: 1, active_skipped_subjects: 1 })
      expect(early2.preview.activeSkipped).toMatchObject({
        subjects: 1,
        reasons: { not_anchored: 1 },
        list: [{ subjectKind: 'learner_profile', subjectId: seeded.ids.loose }],
      })
      expect(await failure(s.cut.activate(actor, { run, cutId, apply: true }))).toBeInstanceOf(
        CreationSourceActivationRefusedError,
      )
      expect(await control()).toEqual(frozen)

      shift = AFTER_DRAIN_MS
      // O perfil sem âncora tem histórico V1 e não está cercado: sem a aceitação expressa, recusa.
      expect(await failure(s.cut.activate(actor, { run, cutId, apply: true }))).toBeInstanceOf(
        CreationSourceActivationRefusedError,
      )
      // Uma raiz que não é a da prévia é conflito, nunca aceitação.
      expect(
        await failure(
          s.cut.activate(actor, { run, cutId, apply: true, acceptedSkipsRoot: 'a'.repeat(64) }),
        ),
      ).not.toBeNull()
      expect(await control()).toEqual(frozen)
      const preview = await s.cut.activate(actor, { run, cutId, apply: false })
      expect(preview.preview.blockers).toEqual({ active_skipped_subjects: 1 })
      const activated = await s.cut.activate(actor, {
        run,
        cutId,
        apply: true,
        acceptedSkipsRoot: preview.preview.activeSkipped.root,
      })
      expect(activated.state).toBe('recorded')
      const [accepted] = await q()<{ subjects: number; root: string }[]>`
        select (record#>>'{proof,acceptedSkips,subjects}')::int as subjects,
          record#>>'{proof,acceptedSkips,root}' as root
        from members.creation_source_operations where mode='canonical'`
      expect(accepted).toEqual({ subjects: 1, root: preview.preview.activeSkipped.root })
      return { ...seeded, ...s, storage, run, cutId, frozen, v1Before }
    }

    test('a sequência inteira ativa; em canonical os leitores servem com os ids da importação; a desativação sem escrita nativa volta, e a volta ao legado apaga o importado', async () => {
      const ctx = await activatedSequence()
      const state = await control()
      expect(state?.mode).toBe('canonical')
      expect(state?.version).toBe(2)
      // O leitor versionado (V2) lê a ativação: o modo, a régua e o estado da fonte.
      expect(await new DrizzleCreationSourceModeReader(db()).mode()).toBe('canonical')
      const [operation] = await q()<{ mode: string; native: number; imported: number }[]>`
        select mode, (record#>>'{proof,native,rows}')::int as native,
          (record#>>'{proof,importedRows}')::int as imported
        from members.creation_source_operations where id=${state?.operationId ?? ''}::uuid`
      expect(operation).toMatchObject({ mode: 'canonical', native: 0 })
      expect(operation?.imported).toBeGreaterThan(0)

      // O V1 pede para reabrir pelo canônico (409), sem gravar.
      const legacy = new DrizzleCreationsRepository(db(), 'kids')
      expect(
        await failure(
          legacy.reserveUpload({
            userId: ctx.ids.kid,
            accountId: ctx.ids.parent,
            tool: 'molda',
            itemId: 'k-nova',
            name: 'Nova',
            kind: 'model',
            itemUpdatedAt: clock(),
            now: clock(),
            bytes: 10,
            baseRevision: 0,
            thumb: null,
            limits,
          }),
        ),
      ).toBeInstanceOf(CreationReopenRequiredError)

      // Os leitores da V5 servem do canônico, com os mesmos ids da importação.
      const kidIdentity = {
        kind: 'learner_profile' as const,
        profileId: ctx.ids.kid,
        creatorAccountSnapshotId: ctx.ids.parent,
      }
      expect((await subjectCreationReadSelection(db(), kidIdentity)).kind).toBe('canonical')
      const ownership = new DrizzleWorkOwnership(db())
      expect(
        await ownership.owns(ctx.ids.kid, {
          kind: 'created_work',
          tool: 'molda',
          workId: ctx.kidMolda,
        }),
      ).toBe(true)
      // A posse de obra é só do Kids (o perfil); a do adulto se confere pela linha canônica
      // importada, com o mesmo id do V1.
      expect(
        (
          await subjectCreationReadSelection(db(), {
            kind: 'adult_account',
            accountId: ctx.ids.adult,
          })
        ).kind,
      ).toBe('canonical')
      const adultRows = await q()<{ id: string; provenance: string }[]>`
        select id::text as id, provenance from members.learning_creations
        where subject_kind='adult_account' and subject_id=${ctx.ids.adult} and deleted_at is null`
      expect([...adultRows]).toEqual([{ id: ctx.adultMolda, provenance: 'history_import' }])
      // O sujeito pulado (sem âncora) não foi importado: em canonical o V1 dele não aparece (o
      // portão (b) da V7b: resolver cada sujeito pulado ativo com histórico antes da virada).
      expect(
        await ownership.owns(ctx.ids.loose, {
          kind: 'created_work',
          tool: 'molda',
          workId: ctx.looseMolda,
        }),
      ).toBe(false)
      // A leitura de suporte do grafo canônico do Pinta (o leitor V2 na régua) lê o desenho importado.
      const support = new DrizzleSupportPintaCausalReader(db(), clock)
      const page = await support.page(
        {
          kind: 'learner_profile',
          actor: { userId: ctx.ids.parent, profileId: ctx.ids.kid, sessionId: randomUUID() },
          sessionExpiresAt: new Date(clock().getTime() + 3_600_000).toISOString(),
        },
        { catalogAudience: 'kids', reader: PINTA_INVENTORY_READER_VERSION },
      )
      expect(page.result.entries.map((entry) => entry.itemId)).toContain('k-desenho')
      expect(page.readReceipt.identity).toMatchObject(kidIdentity)

      // A desativação sem escrita nativa: volta à pausa do mesmo freeze, o corte volta ao selo.
      const preview = await ctx.cut.deactivate(actor, { run: ctx.run, apply: false })
      expect(preview.preview.proof).toMatchObject({
        zeroNativeWrites: true,
        nativeRows: 0,
        nativeIntents: 0,
        changedSubjects: 0,
        importedRowsChanged: 0,
        importedRowsMissing: 0,
      })
      const back = await ctx.cut.deactivate(actor, { run: ctx.run, apply: true })
      expect(back.state).toBe('recorded')
      expect(await control()).toEqual(ctx.frozen)
      const [cut] = await q()<{ state: string }[]>`
        select state from members.creation_source_cuts where id=${ctx.cutId}`
      expect(cut?.state).toBe('manifest_sealed')
      const [ledger] = await q()<{ n: number }[]>`
        select count(*)::int as n from members.creation_source_deactivations`
      expect(ledger?.n).toBe(1)
      // A linha de controle não volta a canonical por um UPDATE para a ativação desfeita.
      expect(
        await failure(q()`update members.creation_source_controls
          set mode='canonical', version=2, operation_id=${state?.operationId ?? ''} where id='creations'`),
      ).not.toBeNull()

      // abort e volta ao legado: o importado sai, o V1 fica igual byte a byte.
      await ctx.cut.abort(actor, { run: ctx.run, cutId: ctx.cutId })
      const unfrozen = await ctx.cut.unfreeze(actor, { run: ctx.run })
      expect(unfrozen.state).toBe('recorded')
      expect(await control()).toEqual({ mode: 'legacy', version: 0, operationId: null })
      const [left] = await q()<{ n: number }[]>`
        select count(*)::int as n from members.learning_creations where provenance='history_import'`
      expect(left?.n).toBe(0)
      expect(await dumpV1(database.connection)).toBe(ctx.v1Before)
    }, 120000)

    test('uma desativação que comete no meio da leitura sem trava recusa como pausa, não como conflito', async () => {
      const ctx = await activatedSequence()
      let calls = 0
      // READ COMMITTED: a linha de controle ainda diz canonical; antes do registro, a desativação
      // comete por outra conexão. A régua relê a linha de controle uma vez e recusa como pausa.
      const refusal = await db().transaction((tx) =>
        assertCanonicalCreationSource(
          tx,
          async () => {
            calls += 1
            if (calls === 2) {
              const back = await ctx.cut.deactivate(actor, { run: ctx.run, apply: true })
              expect(back.state).toBe('recorded')
            }
          },
          'snapshot',
        ).then(
          () => null,
          (error: unknown) => error,
        ),
      )
      expect(calls).toBeGreaterThanOrEqual(2)
      expect(refusal).toBeInstanceOf(CreationSourceMigratingError)
      // O leitor do modo (REPEATABLE READ) lê a pausa inteira, sem conflito.
      expect(await new DrizzleCreationSourceModeReader(db()).mode()).toBe('frozen')
    }, 120000)

    test('a leitura de suporte recusa o perfil cercado pela exclusão', async () => {
      const ctx = await activatedSequence()
      const support = new DrizzleSupportPintaCausalReader(db(), clock)
      const read = (profileId: string, userId = ctx.ids.parent) =>
        support.page(
          {
            kind: 'learner_profile',
            actor: { userId, profileId, sessionId: randomUUID() },
            sessionExpiresAt: new Date(clock().getTime() + 3_600_000).toISOString(),
          },
          { catalogAudience: 'kids', reader: PINTA_INVENTORY_READER_VERSION },
        )
      expect((await read(ctx.ids.kid)).result.entries.length).toBeGreaterThan(0)
      await q()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
        values (${ctx.ids.kid},${randomUUID()},${clock().toISOString()})`
      expect(await failure(read(ctx.ids.kid))).toBeInstanceOf(AccessDeniedError)
    }, 120000)

    /** A desativação recusa pelo serviço e pelo repositório; a fonte segue virada. */
    async function expectDeactivationRefused(ctx: Awaited<ReturnType<typeof activatedSequence>>) {
      const preview = await ctx.cut.deactivate(actor, { run: ctx.run, apply: false })
      expect(preview.preview.proof.zeroNativeWrites).toBe(false)
      expect(preview.preview.proof.changedSubjects).toBe(1)
      const refused = await failure(ctx.cut.deactivate(actor, { run: ctx.run, apply: true }))
      expect(refused).toBeInstanceOf(CreationSourceDeactivationRefusedError)
      expect(String((refused as Error).message)).toContain('só para frente')
      // O repositório recusa igual, mesmo sem a conferência do serviço.
      const { authority } = await inspectCreationHistoryAuthority(
        { source: ctx.auth.identities, clock },
        actor,
        [actor.userId],
      )
      const direct = await failure(
        ctx.activation.deactivate(authority, {
          purpose: 'creation_source_cut_v1',
          action: 'deactivate',
          id: randomUUID(),
          cutId: preview.preview.cut.id,
          expectedRevision: preview.preview.cut.revision,
          activationOperationId: preview.preview.activation.command.id,
          expectedChainHash: preview.preview.cut.chainHash,
        }),
      )
      expect(direct).toBeInstanceOf(CreationSourceDeactivationRefusedError)
      expect((await control())?.mode).toBe('canonical')
      return preview.preview.proof
    }

    test('depois de uma escrita nativa (com o criador explícito), a desativação recusa: só para frente', async () => {
      const ctx = await activatedSequence()
      // Uma escrita nativa do adulto no canônico depois da ativação, com o criador explícito.
      const key = canonicalCreationObjectKey(
        { kind: 'adult_account', accountId: ctx.ids.adult },
        `creations/adult/${ctx.ids.adult}/molda/a-nativo/1.json.gz`,
      )
      await q()`insert into members.learning_creations
        (id,subject_kind,subject_id,creator_account_snapshot_id,audience,tool,item_id,name,kind,
          item_updated_at,revision,format_version,last_reserved_revision,bytes,storage_ref,created_at,synced_at)
        values (${randomUUID()},'adult_account',${ctx.ids.adult},${ctx.ids.adult},'adult','molda','a-nativo',
          'Nativo depois da virada','model',now(),1,1,1,1,${key},now(),now())`
      const proof = await expectDeactivationRefused(ctx)
      expect(proof).toMatchObject({ nativeRows: 1, baselineRows: 0 })
    }, 120000)

    test('uma intenção nativa depois da ativação também recusa a desativação', async () => {
      const ctx = await activatedSequence()
      // A reserva numerada do adulto (sem gravar a criação): a impressão nativa conta as intenções.
      const [generation] = await q()<{ birth: string }[]>`
        select to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth
        from members.creation_subject_generations
        where subject_kind='adult_account' and subject_id=${ctx.ids.adult}`
      await q()`insert into members.numbered_creation_intents
        (subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,operation_id,tool,item_id,revision,
          request,request_hash,ticket,ticket_hash,accepted_at,expires_at)
        values ('adult_account',${ctx.ids.adult},${ctx.ids.adult},${generation?.birth ?? ''}::timestamptz,
          ${randomUUID()},'molda','a-reserva',1,'{}'::jsonb,${'a'.repeat(64)},'{}'::jsonb,${'b'.repeat(64)},
          now(),now()+interval '600 seconds')`
      const proof = await expectDeactivationRefused(ctx)
      expect(proof).toMatchObject({ nativeIntents: 1, baselineIntents: 0, nativeRows: 0 })
    }, 120000)

    test('as recusas da ativação: V1 mudado depois do selo, linha importada mudada ou sumida, arquivo não medido ou diferente, chave sem commit e linha fora do corte', async () => {
      const storage = fakeUgcStorage()
      const seeded = await seed(storage)
      const s = services(seeded.auth)
      await anchor(s.anchoring)
      const run = randomUUID()
      await s.cut.precopy(actor, { run, apply: true })
      await drainCreationPrecopies(s.imports, storage)
      await s.cut.freeze(actor, { run })
      const frozen = await control()
      const cutId = (await s.cut.capture(actor, { run })).cut.id
      await s.cut.classify(actor, { run, cutId, apply: true })
      expect((await s.cut.import(actor, { run, cutId, apply: true })).failed).toEqual({})
      await s.cut.seal(actor, { run, cutId, apply: true })
      shift = AFTER_DRAIN_MS
      const preview = async (id = cutId, r = run) =>
        (await s.cut.activate(actor, { run: r, cutId: id, apply: false })).preview
      const refused = async (id = cutId, r = run) =>
        failure(
          s.cut.activate(actor, {
            run: r,
            cutId: id,
            apply: true,
            acceptedSkipsRoot: (await preview(id, r)).activeSkipped.root,
          }),
        )
      /** Uma falsificação de banco descartável: os gatilhos da tabela desligados só nesta transação. */
      const forge = (table: string, work: (tx: postgres.TransactionSql) => Promise<unknown>) =>
        q().begin(async (tx) => {
          await tx.unsafe(`alter table members.${table} disable trigger user`)
          await work(tx)
          await tx.unsafe(`alter table members.${table} enable trigger user`)
        })
      expect((await preview()).blockers).toEqual({ active_skipped_subjects: 1 })
      expect((await preview()).objects.measured).toBeGreaterThan(0)

      // O V1 mudou depois do selo: a ativação recusa (o selo não vale mais); desfeito, a prévia volta.
      await forge(
        'creations',
        (tx) => tx`update members.creations set name=name||' (mudou)'
        where user_id=${seeded.ids.kid} and item_id='k-molda'`,
      )
      expect(await refused()).toBeInstanceOf(CreationCutConflictError)
      await forge(
        'creations',
        (tx) => tx`update members.creations set name=left(name,length(name)-8)
        where user_id=${seeded.ids.kid} and item_id='k-molda'`,
      )

      // Uma linha importada diferente do livro.
      await q()`update members.learning_creations set name='Mudou' where subject_id=${seeded.ids.adult} and item_id='a-molda'`
      expect((await preview()).blockers).toMatchObject({ imported_rows_changed: 1 })
      expect(await refused()).toBeInstanceOf(CreationSourceActivationRefusedError)
      const [original] = await q()<{ name: string }[]>`select name from members.creations
        where user_id=${seeded.ids.adult} and item_id='a-molda'`
      await q()`update members.learning_creations set name=${original?.name ?? ''}
        where subject_id=${seeded.ids.adult} and item_id='a-molda'`
      expect((await preview()).blockers).toEqual({ active_skipped_subjects: 1 })

      // Um arquivo medido diferente da origem, e um arquivo sem recibo medido.
      const [object] = await q()<{ id: string; receipt: unknown; hash: string }[]>`
        select admission_id::text||':'||target_key_hash as id, receipt, receipt_hash as hash
        from members.creation_source_import_objects where cut_id=${cutId} and state='measured' limit 1`
      if (!object) throw new Error('A importação devia ter arquivos medidos.')
      const where = (tx: postgres.TransactionSql) =>
        tx`admission_id::text||':'||target_key_hash=${object.id}`
      await forge(
        'creation_source_import_objects',
        (tx) => tx`update members.creation_source_import_objects
        set receipt=jsonb_set(receipt,'{targetBytes}',to_jsonb((receipt->>'targetBytes')::int+1)) where ${where(tx)}`,
      )
      expect((await preview()).blockers).toMatchObject({ objects_unequal: 1 })
      expect(await refused()).toBeInstanceOf(CreationSourceActivationRefusedError)
      await forge(
        'creation_source_import_objects',
        (tx) => tx`update members.creation_source_import_objects
        set state='planned', receipt=null, receipt_hash=null where ${where(tx)}`,
      )
      expect((await preview()).blockers).toMatchObject({ objects_unmeasured: 1 })
      expect(await refused()).toBeInstanceOf(CreationSourceActivationRefusedError)
      await forge(
        'creation_source_import_objects',
        (tx) => tx`update members.creation_source_import_objects
        set state='measured', receipt=${tx.json(object.receipt as postgres.JSONValue)}, receipt_hash=${object.hash}
        where ${where(tx)}`,
      )
      expect((await preview()).blockers).toEqual({ active_skipped_subjects: 1 })

      // Uma linha importada sumida sem apagamento legítimo.
      await forge(
        'learning_creations',
        (tx) => tx`delete from members.learning_creations
        where subject_id=${seeded.ids.adult} and item_id='a-molda'`,
      )
      expect((await preview()).blockers).toMatchObject({ imported_rows_missing: 1 })
      expect(await refused()).toBeInstanceOf(CreationSourceActivationRefusedError)

      // Outro corte da mesma pausa, selado sem importar: as chaves ativas sem commit e as linhas
      // importadas pelo primeiro corte, fora deste.
      await s.cut.abort(actor, { run, cutId })
      const again = randomUUID()
      const secondCut = (await s.cut.capture(actor, { run: again })).cut.id
      await s.cut.classify(actor, { run: again, cutId: secondCut, apply: true })
      await s.cut.seal(actor, { run: again, cutId: secondCut, apply: true })
      const late = await preview(secondCut, again)
      expect(late.itemsWithoutCommit).toBeGreaterThan(0)
      expect(late.blockers).toMatchObject({
        items_without_commit: late.itemsWithoutCommit,
        imported_rows_outside_cut: late.rows.outside,
      })
      expect(late.rows.outside).toBeGreaterThan(0)
      expect(await refused(secondCut, again)).toBeInstanceOf(CreationSourceActivationRefusedError)
      expect(await control()).toEqual(frozen)
    }, 180000)

    /** Um perfil da família com uma criação V1, conhecido pelo Auth sintético. */
    async function seedKid(
      storage: FakeUgcStorage,
      auth: ReturnType<typeof creationAnchoringAuthFake>,
      parent: string,
    ) {
      const id = randomUUID()
      const ref = `creations/${id}/molda/obra/1.json.gz`
      const file = storage.put(ref, { molda: id })
      await seedV1Creation(database.connection, {
        audience: 'kids',
        user: id,
        account: parent,
        tool: 'molda',
        item: 'obra',
        kind: 'model',
        storageRef: ref,
        bytes: file.bytes,
      })
      auth.add({ kind: 'profile', id, creator: parent, createdAt: birth })
      return id
    }

    /** A exclusão de verdade (a cerca e o apagamento nos dois armazenamentos), com a fonte pausada. */
    async function erase(profileId: string, parent: string) {
      await q()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
        values (${profileId},${randomUUID()},${clock().toISOString()})`
      await db().transaction((tx) =>
        eraseCanonicalSubjectCreationsOn(
          tx,
          { kind: 'learner_profile', profileId, creatorAccountSnapshotId: parent },
          async () => {},
          { now: clock() },
        ),
      )
    }

    test('um apagamento durante a pausa (entre a captura e o selo, e entre a admissão e o commit) não trava o selo nem a ativação', async () => {
      const storage = fakeUgcStorage()
      const seeded = await seed(storage)
      const early = await seedKid(storage, seeded.auth, seeded.ids.parent),
        late = await seedKid(storage, seeded.auth, seeded.ids.parent)
      const s = services(seeded.auth)
      const anchored = await anchor(s.anchoring)
      expect(anchored.outcomes.filter((o) => o.state === 'applied')).toHaveLength(4)
      const run = randomUUID()
      await s.cut.precopy(actor, { run, apply: true })
      await drainCreationPrecopies(s.imports, storage)
      await s.cut.freeze(actor, { run })
      const cutId = (await s.cut.capture(actor, { run })).cut.id
      await s.cut.classify(actor, { run, cutId, apply: true })

      // Entre a captura e o selo: a primeira criança é excluída (o V1 dela sai).
      await erase(early, seeded.ids.parent)

      // Entre a admissão e o commit: a segunda criança é admitida e então excluída.
      const { authority } = await inspectCreationHistoryAuthority(
        { source: seeded.auth.identities, clock },
        actor,
        [late],
      )
      const [lateKey] = await q()<{ key: string }[]>`
        select key_hash as key from members.creation_source_cut_items
        where cut_id=${cutId} and user_id=${late} and is_current`
      const state = await s.imports.keyState(authority, { cutId, keyHash: lateKey?.key ?? '' })
      if (state.state !== 'ready')
        throw new Error(`A chave da criança devia estar pronta: ${state.state}`)
      const view = (
        await new DrizzleCreationSourceCutRepository(db(), clock).status(authority, cutId)
      ).manifest
      await s.imports.admit(authority, {
        purpose: 'creation_source_cut_v1',
        action: 'import_admission',
        id: randomUUID(),
        expectedRevision: view.revision,
        ...state.admission,
      })
      await erase(late, seeded.ids.parent)

      const imported = await s.cut.import(actor, { run, cutId, apply: true })
      expect(imported.blocked).toEqual({})
      expect(imported.failed).toEqual({})
      expect(imported.skipped).toMatchObject({ not_anchored: 1 })

      // O selo: as duas crianças excluídas ficam no livro do selo com o motivo, não como conflito.
      const sealed = await s.cut.seal(actor, { run, cutId, apply: true })
      expect(sealed.sealed).toBe(1)
      const skips = await q()<{ subject: string; reason: string }[]>`
        select distinct subject_id::text as subject, reason from members.creation_source_cut_skips
        where cut_id=${cutId} order by 1`
      expect([...skips].filter((row) => row.subject === early || row.subject === late)).toEqual(
        [
          { subject: early, reason: 'fenced' },
          { subject: late, reason: 'fenced' },
        ].sort((a, b) => a.subject.localeCompare(b.subject)),
      )

      // A ativação: a admissão sem commit e os objetos da criança excluída ficam fora das contas.
      shift = AFTER_DRAIN_MS
      const preview = await s.cut.activate(actor, { run, cutId, apply: false })
      expect(preview.preview.admissionsWithoutCommit).toBe(0)
      expect(preview.preview.itemsWithoutCommit).toBe(0)
      expect(preview.preview.objects.planned).toBe(0)
      expect(preview.preview.blockers).toEqual({ active_skipped_subjects: 1 })
      const activated = await s.cut.activate(actor, {
        run,
        cutId,
        apply: true,
        acceptedSkipsRoot: preview.preview.activeSkipped.root,
      })
      expect(activated.state).toBe('recorded')
    }, 180000)

    test('a chave mudada depois de uma volta ao legado ganha a renovação do vínculo e entra', async () => {
      const storage = fakeUgcStorage()
      const seeded = await seed(storage)
      const s = services(seeded.auth)
      await anchor(s.anchoring)
      // O primeiro freeze: classifica (o vínculo revisado com o hash de agora) e desiste.
      const first = randomUUID()
      await s.cut.precopy(actor, { run: first, apply: true })
      await drainCreationPrecopies(s.imports, storage)
      await s.cut.freeze(actor, { run: first })
      const firstCut = (await s.cut.capture(actor, { run: first })).cut.id
      await s.cut.classify(actor, { run: first, cutId: firstCut, apply: true })
      const [binding] = await q()<{ decision: string; source: string; hash: string }[]>`
        select decision_id::text as decision, source_hash as source, binding_hash as hash
        from members.creation_subject_bindings
        where user_id=${seeded.ids.adult} and scope='item' and scope_ref='a-molda'`
      expect(binding?.source).toMatch(/^[0-9a-f]{64}$/)
      await s.cut.abort(actor, { run: first, cutId: firstCut })
      await s.cut.unfreeze(actor, { run: first })

      // Com o legado vivo, o adulto grava uma revisão nova da mesma obra (o V1 da chave muda).
      const adultRepository = new DrizzleCreationsRepository(db(), 'adult')
      const ref = `creations/adult/${seeded.ids.adult}/molda/a-molda/2.json.gz`
      const file = storage.put(ref, { molda: 'adulto 2' })
      expect(
        await adultRepository.reserveUpload({
          userId: seeded.ids.adult,
          accountId: seeded.ids.adult,
          tool: 'molda',
          itemId: 'a-molda',
          name: 'Obra',
          kind: 'model',
          itemUpdatedAt: clock(),
          now: clock(),
          bytes: file.bytes,
          baseRevision: 1,
          thumb: null,
          limits,
        }),
      ).toMatchObject({ ok: true })
      expect(
        await adultRepository.commit({
          userId: seeded.ids.adult,
          tool: 'molda',
          itemId: 'a-molda',
          revision: 2,
          storageRef: ref,
          now: clock(),
          limits,
        }),
      ).toMatchObject({ ok: true })

      // O freeze novo: a chave mudada decide de novo e o vínculo ganha a renovação.
      const second = randomUUID()
      await s.cut.precopy(actor, { run: second, apply: true })
      await drainCreationPrecopies(s.imports, storage)
      await s.cut.freeze(actor, { run: second })
      const secondCut = (await s.cut.capture(actor, { run: second })).cut.id
      const classified = await s.cut.classify(actor, { run: second, cutId: secondCut, apply: true })
      expect(classified.renewed).toBe(1)
      const renewals = await q()<{ source: string; previous: string; seq: number }[]>`
        select source_hash as source, previous_binding_hash as previous, renewal_seq as seq
        from members.creation_subject_binding_renewals
        where user_id=${seeded.ids.adult} and scope='item' and scope_ref='a-molda'`
      expect(renewals).toHaveLength(1)
      expect(renewals[0]?.seq).toBe(1)
      expect(renewals[0]?.previous).toBe(binding?.hash)
      expect(renewals[0]?.source).not.toBe(binding?.source)
      // O vínculo antigo nunca muda.
      const [unchanged] = await q()<{ decision: string; source: string; hash: string }[]>`
        select decision_id::text as decision, source_hash as source, binding_hash as hash
        from members.creation_subject_bindings
        where user_id=${seeded.ids.adult} and scope='item' and scope_ref='a-molda'`
      expect({ ...unchanged }).toEqual({ ...binding })
      // A chave renovada entra, o selo fecha e a ativação passa.
      const imported = await s.cut.import(actor, { run: second, cutId: secondCut, apply: true })
      expect(imported.blocked).toEqual({})
      expect(imported.failed).toEqual({})
      await s.cut.seal(actor, { run: second, cutId: secondCut, apply: true })
      shift = AFTER_DRAIN_MS
      const previewed = await s.cut.activate(actor, { run: second, cutId: secondCut, apply: false })
      const activated = await s.cut.activate(actor, {
        run: second,
        cutId: secondCut,
        apply: true,
        acceptedSkipsRoot: previewed.preview.activeSkipped.root,
      })
      expect(activated.state).toBe('recorded')
      const [revision] = await q()<{ revision: number }[]>`
        select revision from members.learning_creations
        where subject_id=${seeded.ids.adult} and item_id='a-molda'`
      expect(revision?.revision).toBe(2)

      // Revisão, ponto 7 (a 0308): a linha de controle só sai de canonical com a desativação na
      // mesma transação, para o legado ou para a pausa; e a renovação só sai na cascata do vínculo.
      const refused = async (work: Promise<unknown>) =>
        sqlFailureMatches(await failure(work), ['23514'])
      const [state] = await q()<{ operation: string; freeze: string }[]>`
        select s.id::text as operation, s.record#>>'{before,operationId}' as freeze
        from members.creation_source_operations s
        join members.creation_source_controls c on c.operation_id=s.id and c.id='creations'`
      expect(
        await refused(
          q()`update members.creation_source_controls set mode='legacy',version=0,operation_id=null
            where id='creations'`,
        ),
      ).toBe(true)
      expect(
        await refused(
          q()`update members.creation_source_controls set mode='frozen',version=1,
            operation_id=${state?.freeze ?? ''}::uuid where id='creations'`,
        ),
      ).toBe(true)
      expect((await control())?.operationId).toBe(state?.operation)
      expect(
        await refused(
          q()`delete from members.creation_subject_binding_renewals where user_id=${seeded.ids.adult}`,
        ),
      ).toBe(true)
      const left = await q().begin(async (tx) => {
        await tx`delete from members.creation_subject_bindings
          where user_id=${seeded.ids.adult} and scope='item' and scope_ref='a-molda'`
        const [rows] = await tx<{ n: number }[]>`select count(*)::int as n
          from members.creation_subject_binding_renewals where user_id=${seeded.ids.adult}`
        return rows?.n
      })
      expect(left).toBe(0)
    }, 180000)
  },
)
