/**
 * Virada, lote V5, no PostgreSQL real (as migrations reais, banco descartável): os transportes
 * canônicos de todo sujeito ficam escuros antes da V7.
 *
 * - `legacy`: toda rota nova recusa (409 `CREATION_REOPEN_REQUIRED`) e o V1 serve como antes.
 * - `frozen` (a pausa do corte da V4): a pausa (503 `CREATION_SOURCE_MIGRATING`).
 * - `canonical` (a ativação de verdade deste corte, lote V7a): a criança da família e o adulto leem,
 *   listam, baixam, gravam e apagam pelo caminho canônico, sobre as linhas importadas pela V4 (o
 *   mesmo `id` e o mesmo `item_id`). A posse e a lista da casa da oficina leem o canônico.
 *
 * O Auth é dublê rotulado (a ancoragem e a classificação da V4, e as fontes atuais do NativeFree).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, PINTA_INVENTORY_READER_VERSION } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { NumberedCreationProofSchema } from '@sistemazero/core/creations/numbered-intent'
import {
  AccountSessionLearningStorageContextSchema,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { CanonicalLessonCreationAccess } from '../../src/application/creations/canonical-lesson-creation-access'
import { CanonicalLessonCreationsService } from '../../src/application/creations/canonical-lesson-creations.service'
import { CanonicalPintaCausalService } from '../../src/application/creations/canonical-pinta-causal.service'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { LessonCreationAccessService } from '../../src/application/creations/lesson-creation-access.service'
import { NativeFreeCreationsService } from '../../src/application/creations/native-free-creations.service'
import { NativeLessonCreationsService } from '../../src/application/creations/native-lesson-creations.service'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
} from '../../src/domain/creations/creation.errors'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { DrizzleLiveHomeCreationIndex } from '../../src/infrastructure/live/live-home-projects'
import { DrizzleWorkOwnership } from '../../src/infrastructure/persistence/drizzle/access-work-ownership.repository'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import {
  DrizzleCreationSourceGateReader,
  subjectCreationReadSelection,
} from '../../src/infrastructure/persistence/drizzle/creation-source-gate'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import {
  DrizzleCreationsRepository,
  readCreationRecord,
} from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { DrizzleLearningLessonCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-lesson-creations.repository'
import { DrizzleLearningPintaCausalRepository } from '../../src/infrastructure/persistence/drizzle/learning-pinta-causal.repository'
import { assertLearningSubmissionSource } from '../../src/infrastructure/persistence/drizzle/learning-submission-source'
import { entitlements } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolOriginAdmissionReader } from '../../src/infrastructure/persistence/drizzle/school-origin-admission.reader'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import {
  drainCreationPrecopies,
  dumpV1,
  fakeUgcStorage,
  seedV1Creation,
} from '../support/creation-history-import-fixture'
import {
  enterCanonicalCreationSource,
  leaveCanonicalCreationSource,
} from '../support/creation-source-mode-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** A geração que a fonte sintética do NativeFree atesta (`freeToolActorFixture`). */
const birth = '2020-01-01T00:00:00.123456Z'
const base = Date.parse('2027-04-01T12:00:00.000Z')
const fixed = () => new Date(base)
const real = () => new Date()
const limits = { maxItemBytes: 100000, maxTotalBytes: 1000000, maxItemsPerTool: 50 }
const part = (n: number) => n.toString(16).padStart(64, '0')

/** O erro de uma promessa, ou `null` (nunca `expect(promise).rejects` com o postgres.js). */
async function failure(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'virada, lote V5: transportes canônicos escuros, sobre a importação da V4 (PostgreSQL real)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 30000)
    const db = () => database.connection.db
    const q = () => database.connection.sql
    const operator = { userId: randomUUID(), sessionId: randomUUID() }

    async function grant(owner: string, ref = 'molda') {
      const id = randomUUID(),
        productId = randomUUID(),
        at = new Date(base - 1000)
      await db()
        .insert(entitlements)
        .values({
          id,
          userId: owner,
          productId,
          productKind: 'content',
          accessType: 'community',
          courseRef: ref,
          sourceKind: 'manual',
          sourceId: id,
          idempotencyKey: id,
          snapshot: {
            offerId: id,
            offerSlug: 'fixture',
            productId,
            sku: ref,
            name: 'Ferramenta QA',
            kind: 'content',
            accessType: 'community',
            courseRef: ref,
            fulfillment: null,
            resolvedAt: at.toISOString(),
          },
          grantedAt: at,
          expiresAt: null,
          createdAt: at,
          updatedAt: at,
        })
    }

    /**
     * As fontes atuais do Auth (dublês) e os transportes novos, como o composition root monta. Cada
     * operação resolve uma fonte nova (a fonte vale 2 s), com a mesma sessão.
     */
    function transports(sources: (() => CurrentLearningActorContext)[]) {
      const actors = {
        resolve: async (actor: unknown) => {
          const source = sources
            .map((make) => make())
            .find((candidate) => canonicalJson(candidate.actor) === canonicalJson(actor))
          if (!source) throw new AccessDeniedError('Sessão recusada pela fixture.')
          return source
        },
      }
      const reader = new DrizzleFreeToolAccessReader(db(), fixed),
        access = new FreeToolAccessService({
          actors,
          reader,
          subjects: reader,
          shadow: { observeTools: () => {} },
          clock: fixed,
        }),
        source = new DrizzleCreationSourceGateReader(db())
      const unused = async (): Promise<never> => {
        throw new Error('A leitura do rascunho não autoriza a aula.')
      }
      return {
        free: new NativeFreeCreationsService({
          access,
          creations: new DrizzleCanonicalLearningCreationsRepository(db(), fixed),
        }),
        pinta: new CanonicalPintaCausalService({
          access,
          causal: new DrizzleLearningPintaCausalRepository(db(), fixed),
        }),
        lessons: new CanonicalLessonCreationsService({
          creations: new NativeLessonCreationsService({
            access: new CanonicalLessonCreationAccess({
              inner: new LessonCreationAccessService({
                actors,
                courses: { findBlockLessonId: unused },
                lessons: { authorizeLesson: unused },
                sections: { assertBlockReadOnly: unused },
                clock: fixed,
              }),
              admission: new DrizzleSchoolOriginAdmissionReader(db(), fixed),
              source,
            }),
            creations: new DrizzleLearningLessonCreationsRepository(db(), fixed),
          }),
        }),
      }
    }

    test('legacy recusa e o V1 serve; frozen pausa; canonical serve a família e o adulto com os ids da importação', async () => {
      const connection = database.connection
      const storage = fakeUgcStorage()
      const ids = {
        adult: randomUUID(),
        parent: randomUUID(),
        kid: randomUUID(),
        block: randomUUID(),
        adultBlock: randomUUID(),
        lesson: randomUUID(),
      }
      const kidKey = (tail: string) => `creations/${ids.kid}/${tail}`
      const adultKey = (tail: string) => `creations/adult/${ids.adult}/${tail}`

      // O V1 de sempre: a criança K (Molda com parte, Estúdio, rascunho da aula do Pinta) e o adulto A
      // (Molda e rascunho da aula do Estúdio). Os arquivos primeiro: a linha V1 guarda os fatos deles
      // (os bytes do principal e de cada parte), que a importação da V4 confere com o recibo.
      const kidMoldaRef = kidKey('molda/k-molda/2.json.gz')
      const kidMoldaFile = storage.put(kidMoldaRef, { molda: 'cena' })
      const kidMoldaPart = storage.put(kidKey(`molda/k-molda/parts/${part(2)}.1.gz`), {
        mesh: [1, 2, 3],
      })
      const kidMoldaId = await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'molda',
        item: 'k-molda',
        kind: 'model',
        revision: 2,
        storageRef: kidMoldaRef,
        bytes: kidMoldaFile.bytes + kidMoldaPart.bytes,
        parts: [{ hash: part(2), bytes: kidMoldaPart.bytes, rev: 1 }],
      })
      const kidStudioRef = kidKey('studio/k-jogo/1.json.gz')
      const kidStudioFile = storage.put(kidStudioRef, { project: 'jogo' })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'studio',
        item: 'k-jogo',
        storageRef: kidStudioRef,
        bytes: kidStudioFile.bytes,
      })
      const kidLessonRef = kidKey(`lesson-pinta/${ids.block}/1.json.gz`)
      const kidLessonFile = storage.put(kidLessonRef, { lesson: 'pinta' })
      await seedV1Creation(connection, {
        audience: 'kids',
        user: ids.kid,
        account: ids.parent,
        tool: 'lesson-pinta',
        item: ids.block,
        storageRef: kidLessonRef,
        bytes: kidLessonFile.bytes,
      })
      const adultMoldaRef = adultKey('molda/a-molda/1.json.gz')
      const adultMoldaFile = storage.put(adultMoldaRef, { molda: 'adulto' })
      const adultMoldaId = await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'molda',
        item: 'a-molda',
        kind: 'model',
        storageRef: adultMoldaRef,
        bytes: adultMoldaFile.bytes,
      })
      const adultLessonRef = adultKey(`lesson-studio/${ids.adultBlock}/1.json.gz`)
      const adultLessonFile = storage.put(adultLessonRef, { lesson: 'adulto' })
      await seedV1Creation(connection, {
        audience: 'adult',
        user: ids.adult,
        account: ids.adult,
        tool: 'lesson-studio',
        item: ids.adultBlock,
        storageRef: adultLessonRef,
        bytes: adultLessonFile.bytes,
      })
      await grant(ids.parent)
      await grant(ids.parent, 'estudio-completo')

      const kidSession = {
          sessionId: randomUUID(),
          familyId: randomUUID(),
          authorizer: randomUUID(),
        },
        adultSession = { sessionId: randomUUID(), familyId: randomUUID() }
      const kidSource = () =>
          freeToolActorFixture({
            clock: fixed,
            subjectId: ids.kid,
            creator: ids.parent,
            payer: ids.parent,
            ...kidSession,
          }),
        adultSource = () =>
          freeToolActorFixture({
            clock: fixed,
            subjectId: ids.adult,
            kind: 'adult_account',
            // A licença adulta do Molda vem da Jornada adulta; aqui a equipe (editor) basta para a
            // prova do armazenamento.
            role: 'admin',
            ...adultSession,
          })
      const kid = kidSource(),
        adult = adultSource()
      const kidIdentity: LearningStorageIdentity = {
          kind: 'learner_profile',
          profileId: ids.kid,
          creatorAccountSnapshotId: ids.parent,
        },
        adultIdentity: LearningStorageIdentity = { kind: 'adult_account', accountId: ids.adult }
      const t = transports([kidSource, adultSource])
      const kidMolda = { tool: 'molda' as const, catalogAudience: 'kids' as const }
      const adultMolda = { tool: 'molda' as const, catalogAudience: 'adult' as const }
      const lessonTarget = {
        actor: kid.actor,
        tool: 'lesson-pinta' as const,
        blockId: ids.block,
        lessonId: ids.lesson,
      }
      const adultLessonTarget = {
        actor: adult.actor,
        tool: 'lesson-studio' as const,
        blockId: ids.adultBlock,
        lessonId: ids.lesson,
      }
      const ownership = new DrizzleWorkOwnership(db())
      const home = new DrizzleLiveHomeCreationIndex(db())
      const legacy = new DrizzleCreationsRepository(db(), 'kids')

      // ── legacy: toda rota nova recusa (o V1 serve), nada é gravado no canônico.
      for (const refusal of [
        await failure(t.free.list(kid.actor, kidMolda)),
        await failure(t.free.list(adult.actor, adultMolda)),
        await failure(t.free.download(kid.actor, { ...kidMolda, itemId: 'k-molda' })),
        await failure(
          t.free.reserve(kid.actor, {
            ...kidMolda,
            itemId: 'k-nova',
            name: 'Nova',
            kind: 'model',
            itemUpdatedAt: fixed(),
            bytes: 20,
            thumb: null,
            formatVersion: 1,
            baseRevision: 0,
            parts: [],
            numberedIntent: numberedAcceptanceFixture(),
          }),
        ),
        await failure(
          t.pinta.page(kid.actor, {
            catalogAudience: 'kids',
            reader: PINTA_INVENTORY_READER_VERSION,
          }),
        ),
        await failure(t.lessons.read(lessonTarget)),
        await failure(t.lessons.read(adultLessonTarget)),
        // As escritas também: apagar, confirmar, a paleta, as cabeças do Estúdio selado e o grafo.
        await failure(
          t.free.remove(kid.actor, { ...kidMolda, itemId: 'k-molda', baseRevision: 2 }),
        ),
        await failure(
          t.free.confirm(kid.actor, {
            ...kidMolda,
            itemId: 'k-molda',
            revision: 3,
            uploadedParts: [],
            numberedProof: NumberedCreationProofSchema.parse({
              operationId: randomUUID(),
              ticketHash: 'a'.repeat(64),
              gzipSha256: '1'.repeat(64),
              jsonSha256: '3'.repeat(64),
              manifestBytes: 20,
              verifiedFormatVersion: 1,
              parts: [],
            }),
          }),
        ),
        await failure(t.free.paletteHead(kid.actor, { catalogAudience: 'kids' })),
        await failure(
          t.free.paletteTicket(kid.actor, {
            catalogAudience: 'kids',
            nonce: randomUUID(),
            revision: 1,
          }),
        ),
        await failure(t.free.studioHead(kid.actor, { catalogAudience: 'kids', itemId: 'k-jogo' })),
        await failure(
          t.free.studioTicket(kid.actor, {
            catalogAudience: 'kids',
            itemId: 'k-jogo',
            nonce: randomUUID(),
            revision: 2,
          }),
        ),
        await failure(t.pinta.commit(kid.actor, { catalogAudience: 'kids', opId: randomUUID() })),
        await failure(t.pinta.abort(kid.actor, { catalogAudience: 'kids', opId: randomUUID() })),
      ])
        expect(refusal).toBeInstanceOf(CreationReopenRequiredError)
      const [canonicalBefore] = await q()<{ count: number }[]>`
        select count(*)::int as count from members.learning_creations where subject_id in (${ids.kid},${ids.adult})`
      expect(canonicalBefore?.count).toBe(0)
      // O V1 serve como antes: lê, a posse é a do V1 e o V1 grava.
      expect((await legacy.get(ids.kid, 'molda', 'k-molda'))?.revision).toBe(2)
      expect(
        await ownership.owns(ids.kid, { kind: 'created_work', tool: 'molda', workId: kidMoldaId }),
      ).toBe(true)
      expect((await subjectCreationReadSelection(db(), kidIdentity)).kind).toBe('legacy')
      expect((await home.candidates(ids.kid, 10)).map((c) => c.itemId)).toEqual(['k-jogo'])
      // O V1 grava como antes; os bytes reservados são os do arquivo que sobe (os fatos da linha).
      const legacyRef = kidKey('molda/k-legado/1.json.gz')
      const legacyFile = storage.put(legacyRef, { molda: 'legado' })
      const v1Write = await legacy.reserveUpload({
        userId: ids.kid,
        accountId: ids.parent,
        tool: 'molda',
        itemId: 'k-legado',
        name: 'Ainda no V1',
        kind: 'model',
        itemUpdatedAt: real(),
        now: real(),
        bytes: legacyFile.bytes,
        baseRevision: 0,
        thumb: null,
        limits,
      })
      expect(v1Write).toMatchObject({ ok: true })
      expect(
        await legacy.commit({
          userId: ids.kid,
          tool: 'molda',
          itemId: 'k-legado',
          revision: 1,
          storageRef: legacyRef,
          now: real(),
          limits,
        }),
      ).toMatchObject({ ok: true })

      // ── A importação da V4 (âncora, pré-cópia, freeze, captura, classificação, importação).
      const auth = creationAnchoringAuthFake({ clock: real })
      auth.add(
        { kind: 'adult', id: operator.userId, createdAt: birth },
        { kind: 'adult', id: ids.adult, createdAt: birth },
        { kind: 'profile', id: ids.kid, creator: ids.parent, createdAt: birth },
      )
      const imports = new DrizzleCreationHistoryImportRepository(db(), real)
      const cut = new CreationSourceCutService({
        source: auth.identities,
        controls: new DrizzleCreationSourceRepository(db(), real),
        cuts: new DrizzleCreationSourceCutRepository(db(), real),
        classifier: new DrizzleCreationHistoryClassificationRepository(db(), real),
        imports,
        activation: new DrizzleCreationSourceActivationRepository(db(), real),
        clock: real,
      })
      const anchoring = new CreationSubjectAnchoringService({
        identities: auth.identities,
        lifecycle: auth.lifecycle,
        reviews: new DrizzleJourneyHistoryReviewRepository(db(), real),
        store: new DrizzleCreationSubjectAnchoringStore(db()),
        clock: real,
      })
      const operation = randomUUID()
      const preview = await anchoring.preview(operator, { operation, environment: 'local' })
      await anchoring.apply(
        operator,
        preview,
        { operation, environment: 'local', pauseMs: 0, lockTimeoutMs: 300 },
        CreationSubjectAnchoringService.emptyResult({
          operation,
          database: preview.database,
          previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
          pauseMs: 0,
          lockTimeoutMs: 300,
          startedAt: real().toISOString(),
        }),
      )
      const run = randomUUID()
      await cut.precopy(operator, { run, apply: true })
      await drainCreationPrecopies(imports, storage)
      await cut.freeze(operator, { run })

      // ── frozen: a pausa nos transportes novos (o V1 só lê).
      for (const refusal of [
        await failure(t.free.list(kid.actor, kidMolda)),
        await failure(t.lessons.read(adultLessonTarget)),
      ])
        expect(refusal).toBeInstanceOf(CreationSourceMigratingError)

      const captured = await cut.capture(operator, { run })
      const cutId = captured.cut.id
      await cut.classify(operator, { run, cutId, apply: true })
      await cut.precopy(operator, { run, apply: true })
      await drainCreationPrecopies(imports, storage)
      const imported = await cut.import(operator, { run, cutId, apply: true })
      expect(imported.blocked).toEqual({})
      const v1AfterImport = await dumpV1(connection)

      // ── canonical (lote V7a: o selo e a ativação de verdade deste corte): a família e o adulto
      // pelo caminho canônico.
      await enterCanonicalCreationSource(connection)
      const kidList = await t.free.list(kid.actor, kidMolda)
      expect(kidList.result.items.map((item) => [item.itemId, item.revision]).sort()).toEqual([
        ['k-legado', 1],
        ['k-molda', 2],
      ])
      const adultList = await t.free.list(adult.actor, adultMolda)
      expect(adultList.result.items.map((item) => [item.itemId, item.revision])).toEqual([
        ['a-molda', 1],
      ])
      // Os mesmos ids: a posse (creations.id) segue valendo no canônico.
      const [canonicalIds] = await q()<{ kid: string | null; adult: string | null }[]>`
        select (select id::text from members.learning_creations where subject_id=${ids.kid} and item_id='k-molda') as kid,
          (select id::text from members.learning_creations where subject_id=${ids.adult} and item_id='a-molda') as adult`
      expect(canonicalIds).toEqual({ kid: kidMoldaId, adult: adultMoldaId })
      expect(
        await ownership.owns(ids.kid, { kind: 'created_work', tool: 'molda', workId: kidMoldaId }),
      ).toBe(true)
      expect((await subjectCreationReadSelection(db(), kidIdentity)).kind).toBe('canonical')
      expect((await subjectCreationReadSelection(db(), adultIdentity)).kind).toBe('canonical')
      expect(
        (
          await subjectCreationReadSelection(db(), {
            kind: 'learner_profile',
            profileId: randomUUID(),
            creatorAccountSnapshotId: null,
            provenance: {
              kind: 'institution',
              institutionId: randomUUID(),
              registrationId: randomUUID(),
            },
          })
        ).kind,
        // A régua antiga para o perfil da escola (a galeria e a entrega pela rota de sempre). Lote
        // V8: é a de todo perfil, e em `canonical` ela lê o canônico.
      ).toBe('canonical')
      // Lote V6 (decisão): o "envio em dia" do perfil da escola lê os rascunhos canônicos dele.
      expect(
        (
          await subjectCreationReadSelection(
            db(),
            {
              kind: 'learner_profile',
              profileId: randomUUID(),
              creatorAccountSnapshotId: null,
              provenance: {
                kind: 'institution',
                institutionId: randomUUID(),
                registrationId: randomUUID(),
              },
            },
            undefined,
            { schoolProfile: 'canonical' },
          )
        ).kind,
      ).toBe('canonical')
      // Lote V6: a galeria e a entrega do desenho da aula leem o canônico (a mesma régua dos
      // leitores): a mesma linha da importação, com o endereço canônico, e a parte no mesmo prefixo
      // (o objeto que a cópia da galeria lê existe no armazenamento canônico).
      const canonicalMolda = await readCreationRecord(
        db(),
        ids.kid,
        'molda',
        'k-molda',
        'kids',
        await subjectCreationReadSelection(db(), kidIdentity),
      )
      expect(canonicalMolda?.id).toBe(kidMoldaId)
      expect(canonicalMolda?.revision).toBe(2)
      expect(canonicalMolda?.storageRef).toBe(canonicalCreationObjectKey(kidIdentity, kidMoldaRef))
      expect(
        storage.objects.has(
          canonicalCreationObjectKey(kidIdentity, kidKey(`molda/k-molda/parts/${part(2)}.1.gz`)),
        ),
      ).toBe(true)
      // O gêmeo canônico de `assertLearningSubmissionSource`: a galeria do Estúdio da criança
      // confere a linha canônica importada (a mesma revisão passa; outra recusa), sob a trava.
      const gallerySubmission = (revision: number) =>
        ({
          id: randomUUID(),
          lessonId: ids.lesson,
          blockId: ids.block,
          kind: 'studio',
          revision: 'a'.repeat(32),
          message: null,
          messageSpoken: false,
          contentFingerprint: null,
          project: {
            kind: 'gallery-delivery',
            version: 1,
            requestId: randomUUID(),
            tool: 'studio',
            items: [
              {
                itemId: 'k-jogo',
                name: 'Jogo',
                kind: 'classic',
                revision,
                storageKey: `creations/${ids.kid}/lesson-submissions/x/project.gz`,
                parts: [],
              },
            ],
          },
        }) as unknown as Parameters<typeof assertLearningSubmissionSource>[2]
      // O Auth atesta a MESMA sessão do ator (a régua do esquema confere sessão, perfil e janela).
      const familySessionId = randomUUID()
      const familyContext = AccountSessionLearningStorageContextSchema.parse({
        kind: 'learner_profile',
        scope: {
          state: 'resolved',
          actor: { userId: ids.parent, profileId: ids.kid, sessionId: familySessionId },
          verifiedActor: {
            kind: 'learner',
            actorId: ids.parent,
            sessionId: familySessionId,
            effectiveProfileId: ids.kid,
            familyId: randomUUID(),
            supportCaseId: null,
            authorizationVersion: 1,
          },
          identity: kidIdentity,
          authorizationVersion: 1,
          checkedAt: new Date().toISOString(),
          validUntil: new Date(Date.now() + 1500).toISOString(),
        },
      })
      const submitted = (revision: number) =>
        failure(
          db().transaction((tx) =>
            assertLearningSubmissionSource(tx, familyContext, gallerySubmission(revision)),
          ),
        )
      expect(await submitted(1)).toBeNull()
      expect(await submitted(2)).toBeInstanceOf(LearningConflictError)
      // As leituras da paleta e da cabeça do Estúdio selado chegam ao repositório (o comando estrito).
      expect(await failure(t.free.paletteHead(kid.actor, { catalogAudience: 'kids' }))).toBeNull()
      expect(
        await failure(t.free.studioHead(kid.actor, { catalogAudience: 'kids', itemId: 'k-jogo' })),
      ).toBeNull()
      const downloaded = await t.free.download(kid.actor, { ...kidMolda, itemId: 'k-molda' })
      expect(downloaded.result.storageKey).toBe(
        canonicalCreationObjectKey(kidIdentity, kidMoldaRef),
      )

      // Gravar: uma obra nova da criança e do adulto, com a intenção numerada.
      for (const [who, selection] of [
        [kid, kidMolda],
        [adult, adultMolda],
      ] as const) {
        const command = {
          ...selection,
          itemId: `nova-${randomUUID().slice(0, 8)}`,
          name: 'Nova no canônico',
          kind: 'model',
          itemUpdatedAt: fixed(),
          bytes: 20,
          thumb: null,
          formatVersion: 1,
          baseRevision: 0,
          parts: [],
          numberedIntent: numberedAcceptanceFixture(),
        }
        const reserved = await t.free.reserve(who.actor, command)
        expect(reserved.result.storageKey).toContain('subject-creations/v1/')
        const confirmed = await t.free.confirm(who.actor, {
          ...command,
          revision: reserved.result.revision,
          numberedProof: numberedProofFixture(reserved.result),
        })
        expect(confirmed.result.item.revision).toBe(1)
      }
      // Sonora: o mesmo id em dois sujeitos não mistura galerias nem objetos.
      for (const [who, catalogAudience] of [
        [kid, 'kids'],
        [adult, 'adult'],
      ] as const) {
        const selection = { tool: 'sonora' as const, catalogAudience }
        const command = {
          ...selection,
          itemId: 'teste-musica',
          name: 'Órbita',
          kind: 'sonora-realizador',
          itemUpdatedAt: fixed(),
          bytes: 20,
          thumb: null,
          formatVersion: 1,
          baseRevision: 0,
          parts: [],
          numberedIntent: numberedAcceptanceFixture(),
        }
        const reserved = await t.free.reserve(who.actor, command)
        expect(reserved.result.storageKey).toContain('/sonora/teste-musica/')
        const confirmed = await t.free.confirm(who.actor, {
          ...command,
          revision: reserved.result.revision,
          numberedProof: numberedProofFixture(reserved.result),
        })
        expect(confirmed.result.item.revision).toBe(1)
        expect(
          (await t.free.list(who.actor, selection)).result.items.map((i) =>
            'name' in i ? i.name : null,
          ),
        ).toEqual(['Órbita'])
        const item = await t.free.download(who.actor, { ...selection, itemId: command.itemId })
        expect(item.result.storageKey).toBe(reserved.result.storageKey)
        expect(item.result.storageKey).toContain(catalogAudience === 'kids' ? ids.kid : ids.adult)
      }
      // A obra nova só existe no canônico: a posse a encontra com a fonte virada.
      const [nativeKid] = await q()<{ id: string }[]>`
        select id::text as id from members.learning_creations
        where subject_id=${ids.kid} and item_id like 'nova-%'`
      if (!nativeKid) throw new Error('A obra nova da criança devia existir no canônico.')
      expect(
        await ownership.owns(ids.kid, {
          kind: 'created_work',
          tool: 'molda',
          workId: nativeKid.id,
        }),
      ).toBe(true)
      // Gravar por cima de uma obra importada: a revisão nova sobre a importada (a mesma régua da base).
      const over = {
        ...kidMolda,
        itemId: 'k-molda',
        name: 'Por cima da importada',
        kind: 'model',
        itemUpdatedAt: fixed(),
        bytes: 20,
        thumb: null,
        formatVersion: 1,
        baseRevision: 2,
        parts: [],
        numberedIntent: numberedAcceptanceFixture(),
      }
      const overReserved = await t.free.reserve(kid.actor, over)
      expect(overReserved.result.revision).toBe(3)
      const overConfirmed = await t.free.confirm(kid.actor, {
        ...over,
        revision: overReserved.result.revision,
        numberedProof: numberedProofFixture(overReserved.result),
      })
      expect(overConfirmed.result.item.revision).toBe(3)
      // Apagar: o Molda importado do adulto vira lápide no canônico.
      expect(
        (await t.free.remove(adult.actor, { ...adultMolda, itemId: 'a-molda', baseRevision: 1 }))
          .result.deleted,
      ).toBe(true)
      const afterRemove = await t.free.list(adult.actor, adultMolda)
      expect(afterRemove.result.items.find((item) => item.itemId === 'a-molda')?.deletedAt).toEqual(
        fixed(),
      )

      // Os rascunhos da aula importados, pelo transporte novo da aula.
      expect((await t.lessons.read(lessonTarget)).item?.revision).toBe(1)
      const lessonDownload = await t.lessons.download(lessonTarget)
      expect(lessonDownload.storageRef).toBe(
        canonicalLessonCreationObjectKey(kidIdentity, birth, kidLessonRef),
      )
      expect((await t.lessons.read(adultLessonTarget)).item?.revision).toBe(1)
      // Apagar o rascunho importado pelo caminho canônico: a importação da V4 registra os objetos dele
      // na fila da aula (`history_import`), então a retirada da revisão anterior acha cada um.
      expect(
        (await t.lessons.remove(adultLessonTarget, { baseRevision: 1, maxFormatVersion: 1 }))
          .result,
      ).toMatchObject({ ok: true, deleted: true })
      expect((await t.lessons.read(adultLessonTarget)).item).toBeNull()

      // A lista da casa da oficina: em canonical, a linha canônica; em legacy, só o V1.
      await q().begin(async (tx) => {
        await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
        await tx`update members.learning_creations set name='Nome canônico'
          where subject_id=${ids.kid} and item_id='k-jogo'`
      })
      expect((await home.candidates(ids.kid, 10)).find((c) => c.itemId === 'k-jogo')?.name).toBe(
        'Nome canônico',
      )
      // Apagar no canônico: a obra some da escolha e de `current()`, sem voltar pelo V1 (que ainda
      // tem a linha antiga).
      expect(
        (
          await t.free.remove(kid.actor, {
            tool: 'studio',
            catalogAudience: 'kids',
            itemId: 'k-jogo',
            baseRevision: 1,
          })
        ).result.deleted,
      ).toBe(true)
      expect((await home.candidates(ids.kid, 10)).map((c) => c.itemId)).not.toContain('k-jogo')
      expect(await home.current(ids.kid, 'k-jogo')).toBeNull()
      // Lote V7a (revisão): depois de escrita nativa a volta é só para frente. A desativação recusa
      // e a 0308 recusa tirar a linha de controle de canonical sem ela: a fonte segue virada.
      expect(await leaveCanonicalCreationSource(connection)).toBe('native_writes')
      expect((await subjectCreationReadSelection(db(), kidIdentity)).kind).toBe('canonical')
      expect(await home.current(ids.kid, 'k-jogo')).toBeNull()

      // O V1 não mudou desde a importação: os transportes canônicos nunca o tocam.
      expect(await dumpV1(connection)).toEqual(v1AfterImport)
    }, 180000)
  },
)
