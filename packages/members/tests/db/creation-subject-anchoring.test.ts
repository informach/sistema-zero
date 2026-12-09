/**
 * Virada, lote V3, no Postgres real com todas as migrations do Members. O Auth é o sintético
 * declarado (`creationAnchoringAuthFake`, com a forma real das duas fontes); o SQL, a revisão da
 * Jornada e os leitores vivos (gamificação, persona, rascunho da aula do adulto, relatório dos
 * pais e a purga da conta) são os de verdade.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorization,
  type ParentReportAuthorizationRequest,
} from '@sistemazero/core/parent-report-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import { CurrentOwnedLessonService } from '../../src/application/creations/current-owned-lesson.service'
import {
  type CreationAnchoringPreview,
  CreationAnchoringSubjectRefusedError,
} from '../../src/domain/creations/creation-subject-anchoring'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  JourneyHistoryReviewContext,
  JourneyReviewApplySchema,
} from '../../src/domain/gamification/journey-history-review'
import { CurrentParentReportDelivery } from '../../src/domain/guardians/parent-report-delivery-context'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import type { CreationSubjectAnchoringStore } from '../../src/domain/ports/creation-subject-anchoring.port'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { currentOwnedLessonCreationStore } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { DrizzleNativeOwnPersonaRepository } from '../../src/infrastructure/persistence/drizzle/native-own-persona.repository'
import { DrizzleParentReportFactsReader } from '../../src/infrastructure/persistence/drizzle/parent-report-facts.reader'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import { enterCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { currentOwnedLessonFixture } from '../support/current-owned-lesson-fixture'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const clock = () => new Date()
const birth = '2026-11-01T12:00:00.123456Z'
/** O nascimento da conta do adulto em `freeToolActorFixture` (o rascunho da aula). */
const draftBirth = '2020-01-01T00:00:00.123456Z'
const V1_TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
] as const
const photoPrefix = 'https://cdn.example.invalid/avatar3d/'
type Outcome = { ok: unknown } | { error: string }
async function outcome(work: Promise<unknown>): Promise<Outcome> {
  return work.then(
    (ok) => ({ ok }),
    (error: unknown) => ({
      error:
        error instanceof LearningSubjectClassificationRequiredError
          ? 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED'
          : String((error as { code?: unknown })?.code ?? (error as Error)?.name),
    }),
  )
}
async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'ancoragem das criações (lote V3), PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      journey: DrizzleKidsJourneyRepository
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      journey = new DrizzleKidsJourneyRepository(database.connection.db)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 20000)

    const db = () => database.connection.db
    const q = () => database.connection.sql
    const actor = { userId: randomUUID(), sessionId: randomUUID() }

    async function v1(user: string, account: string, audience: 'kids' | 'adult' = 'kids') {
      const at = clock().toISOString()
      await q()`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes)
      values (${randomUUID()},${audience},${user},${account},'studio',${randomUUID()},'Obra','pro',${at},${at},${at},1,${`creations/${user}/studio/x/1.json.gz`},1,20)`
    }
    async function v1Dump() {
      const parts: string[] = []
      for (const table of V1_TABLES) {
        const rows = await q().unsafe(
          `select to_jsonb(t)::text as row from members.${table} t order by 1`,
        )
        parts.push(`${table}:${rows.map((row) => String(row.row)).join('\n')}`)
      }
      return parts.join('\n--\n')
    }
    async function count(table: string, where: string, id: string) {
      const [row] = await q().unsafe(
        `select count(*)::int as n from members.${table} where ${where}=$1::uuid`,
        [id],
      )
      return Number(row?.n ?? 0)
    }
    function service(auth: ReturnType<typeof creationAnchoringAuthFake>) {
      return new CreationSubjectAnchoringService({
        identities: auth.identities,
        lifecycle: auth.lifecycle,
        reviews: new DrizzleJourneyHistoryReviewRepository(db(), clock),
        store: new DrizzleCreationSubjectAnchoringStore(db()),
        clock,
      })
    }
    async function apply(
      anchoring: CreationSubjectAnchoringService,
      preview: CreationAnchoringPreview,
      operation: string,
      lockTimeoutMs = 300,
    ) {
      const result = CreationSubjectAnchoringService.emptyResult({
        operation,
        database: preview.database,
        previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
        pauseMs: 0,
        lockTimeoutMs,
        startedAt: clock().toISOString(),
      })
      await anchoring.apply(
        actor,
        preview,
        { operation, environment: 'local', pauseMs: 0, lockTimeoutMs },
        result,
      )
      return result
    }
    const kidContext = (profileId: string, creator: string, generation = birth) =>
      LearningCreationContext.capture(
        currentLearningActorFixture({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: creator,
          authorizerAccountId: creator,
          familyId: randomUUID(),
          financialOriginAccountId: null,
          clock,
          authCreatedAtUTC6: generation,
        }),
        clock,
      )
    const adultContext = (accountId: string, generation = birth) =>
      LearningCreationContext.capture(
        currentLearningActorFixture({
          kind: 'adult_account',
          accountId,
          role: 'customer',
          clock,
          authCreatedAtUTC6: generation,
        }),
        clock,
      )
    const gamification = () =>
      new DrizzleNativeOwnGamificationRepository(db(), clock, {
        observeTools() {},
        observeRecordedCourse() {},
      })
    const persona = () => new DrizzleNativeOwnPersonaRepository(db(), clock, [photoPrefix])

    /** O que os leitores vivos devolvem para o sujeito (XP, moedas, insígnias, missões, persona). */
    // Lote FA: o público vem do próprio contexto (o adulto não tem mais a apresentação à parte).
    async function views(context: () => LearningCreationContext) {
      return {
        me: await outcome(gamification().me(context())),
        missions: await outcome(gamification().missions(context(), true)),
        avatar: await outcome(persona().avatar(context())),
        room: await outcome(persona().room(context())),
        house: await outcome(persona().house(context())),
      }
    }

    /** A gamificação que já existia, sem âncora (o Bloqueio B). */
    async function gamificationHistory(user: string, account: string, audience: 'kids' | 'adult') {
      const at = clock().toISOString()
      await q()`insert into members.gamification_profiles (id,user_id,account_id,audience,xp,coin_balance,created_at,updated_at)
      values (${randomUUID()},${user},${account},${audience},25,5,${at},${at})`
      await q()`insert into members.xp_events (id,user_id,audience,source_type,source_id,amount,created_at)
      values (${randomUUID()},${user},${audience},'lesson_complete',${randomUUID()},25,${at})`
      await q()`insert into members.coin_events (id,user_id,audience,source_type,source_id,amount,balance_after,created_at)
      values (${randomUUID()},${user},${audience},'lesson_complete',${randomUUID()},5,5,${at})`
    }

    /** O caminho da revisão da Jornada, como o operador roda hoje, para outros domínios. */
    async function journeyReview(
      auth: ReturnType<typeof creationAnchoringAuthFake>,
      subject: { kind: 'learner_profile'; profileId: string },
      domains: ('gamification' | 'curriculum' | 'persona')[],
    ) {
      const selection = { operationId: randomUUID(), subject, domains }
      const request = { actor, ids: [subject.profileId] }
      const context = () => ({
        inspection: auth.identities.inspect(request),
        lifecycle: auth.lifecycle.read({
          purpose: 'learning_event_delivery_lifecycle',
          operationId: selection.operationId,
          subjects: [subject],
        }),
      })
      const capture = async () => {
        const frames = context()
        return JourneyHistoryReviewContext.capture({
          inspection: await frames.inspection,
          lifecycle: await frames.lifecycle,
          request,
          selection,
          clock,
        })
      }
      const repository = new DrizzleJourneyHistoryReviewRepository(db(), clock)
      const preview = await repository.preview(await capture(), selection)
      return repository.apply(
        await capture(),
        JourneyReviewApplySchema.parse({
          ...selection,
          confirmPreservedHistory: true,
          expectedSnapshots: preview.expectedSnapshots,
        }),
      )
    }

    /** O curso, a aula e o bloco do Molda do rascunho da aula do adulto (como `current-owned-lesson`). */
    async function lessonDrafts() {
      const at = new Date(),
        courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID(),
        blockId = randomUUID()
      await db()
        .insert(courses)
        .values({
          id: courseId,
          slug: `v3-${courseId}`,
          title: 'Curso parental sintético',
          learner: 'parents',
          version: 1,
          audience: 'kids',
          status: 'published',
          createdAt: at,
          updatedAt: at,
        })
      await db()
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Módulo', createdAt: at, updatedAt: at })
      await db().insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: 'aula',
        title: 'Modelo',
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db()
        .insert(lessonBlocks)
        .values({
          id: blockId,
          lessonId,
          kind: 'molda',
          contentRevision: 'v1',
          content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' },
        })
      const curriculum = {
        courseId,
        courseVersion: 1,
        lessonId,
        blockId,
        blockRevision: 'v1',
        publication: {
          courseId,
          modality: 'recorded' as const,
          structureRevision: null,
          blocks: [{ id: blockId, revision: 'v1', kind: 'molda', sortOrder: 0 }],
        },
      }
      return (accountId: string) => {
        const f = currentOwnedLessonFixture({ accountId, curriculum })
        return {
          ...f,
          service: new CurrentOwnedLessonService({
            ...f,
            store: (authority) => currentOwnedLessonCreationStore(db(), authority, f.clock),
          }),
        }
      }
    }

    /** O relatório dos pais do perfil (as contas que o responsável recebe). */
    async function parentReport(profileId: string, creator: string) {
      const started = Date.now(),
        guardian = randomUUID(),
        request: ParentReportAuthorizationRequest = {
          purpose: 'weekly_parent_report_v1',
          operationId: randomUUID(),
          guardianId: guardian,
          profileIds: [profileId],
          window: {
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(started + 2000).toISOString(),
          },
        },
        result: ParentReportAuthorization['result'] = {
          state: 'authorized',
          recipient: {
            accountId: guardian,
            email: 'synthetic@example.invalid',
            name: 'Responsável',
            generationCreatedAt: birth,
          },
          children: [
            {
              identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
              generationCreatedAt: birth,
              name: 'Criança',
              authorizationVersion: 1,
              basis: 'guardian',
            },
          ],
        },
        frame: ParentReportAuthorization = {
          source: 'auth-weekly-parent-report-v1',
          request,
          result,
          validUntil: request.window.validUntil,
          snapshotHash: sha256Hex(canonicalParentReportAuthorization({ request, result })),
        }
      const input = CurrentParentReportDelivery.capture({ frame, request, started, clock })
      return outcome(
        new DrizzleParentReportFactsReader(db()).read(input, {
          observedAt: request.window.checkedAt,
        }),
      )
    }

    const purge = (accountId: string, profileId: string) =>
      new DrizzleUserDataPurgeRepository(db()).purgeForUser({
        userIds: [accountId, profileId],
        accountId,
        cleanup: {
          id: randomUUID(),
          prefixes: [`creations/${accountId}/`, `creations/${profileId}/`],
          notBefore: new Date(Date.now() + 900000),
          createdAt: clock(),
        },
      })

    test('prévia e aplicação: âncoras, recibos e origens, os pulados, a repetição e o mesmo dado antes e depois', async () => {
      const failing = randomUUID()
      const auth = creationAnchoringAuthFake({ clock, failIds: new Set([failing]) })
      const parent = randomUUID()
      const ids = {
        v2Kid: randomUUID(),
        v2Creator: randomUUID(),
        v1Kid: randomUUID(),
        v1Parent: randomUUID(),
        canonicalKid: randomUUID(),
        canonicalParent: randomUUID(),
        v1Adult: randomUUID(),
        blockedKid: randomUUID(),
        blockedAdult: randomUUID(),
        draftAdult: randomUUID(),
        reviewedKid: randomUUID(),
        fullKid: randomUUID(),
        archivedKid: randomUUID(),
        conflictKid: randomUUID(),
        fencedKid: randomUUID(),
        erasedKid: randomUUID(),
        schoolKid: randomUUID(),
        sameUuid: randomUUID(),
        controlParent: randomUUID(),
        controlKid: randomUUID(),
      }
      // V2: âncora e linha canônica sem recibo, com XP e foto do avatar (o perfil novo de hoje).
      const v2Family = randomUUID()
      await journey.initializeLearnerV2(
        learnerMaterializationV2Fixture({
          creatorAccountSnapshotId: ids.v2Creator,
          learner: {
            profileId: ids.v2Kid,
            admission: 'pending',
            custody: { kind: 'family_account', familyId: v2Family },
          },
          authProfileCreatedAtUTC6: birth,
          creation: {
            requestId: randomUUID(),
            requestHash: 'a'.repeat(64),
            authorityRef: randomUUID(),
            createdAtUTC6: birth,
          },
        }),
      )
      const v2 = () => kidContext(ids.v2Kid, ids.v2Creator)
      await new DrizzleGamificationRepository(db(), clock).awardForSubject(v2().storage, {
        userId: ids.v2Kid,
        accountId: ids.v2Creator,
        audience: 'kids',
        events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 10 }],
        now: clock(),
        today: clock().toISOString().slice(0, 10),
        privileged: false,
      })
      await persona().photo(v2(), `${photoPrefix}${ids.v2Kid}.png`)
      await v1(ids.v2Kid, ids.v2Creator)
      // Só V1 (perfil sem linha canônica e adulto), e as famílias da purga.
      await v1(ids.v1Kid, ids.v1Parent)
      await v1(ids.controlKid, ids.controlParent)
      await v1(ids.v1Adult, ids.v1Adult, 'adult')
      // Bloqueio B: gamificação antiga sem âncora.
      await v1(ids.blockedKid, parent)
      await gamificationHistory(ids.blockedKid, parent, 'kids')
      await q()`insert into members.kids_journey_earned (user_id,account_id,level,capabilities,policy_version,updated_at)
        values (${ids.blockedKid},${parent},'coder','[]'::jsonb,1,now())`
      await v1(ids.blockedAdult, ids.blockedAdult, 'adult')
      await gamificationHistory(ids.blockedAdult, ids.blockedAdult, 'adult')
      // Rascunho da aula do adulto (o V1 com âncora sem recibo, pelo caminho vivo).
      const drafts = await lessonDrafts()
      const draft = drafts(ids.draftAdult)
      const draftInput = {
        tool: 'lesson-molda' as const,
        itemId: draft.blockId,
        name: 'Projeto próprio',
        kind: 'model',
        itemUpdatedAt: draft.clock().toISOString(),
        bytes: 12,
        baseRevision: 0,
      }
      await draft.service.reserve(draft.command(draftInput))
      await draft.service.confirm(
        draft.command({ tool: draftInput.tool, itemId: draft.blockId, revision: 1 }),
      )
      const listDrafts = (accountId: string) => {
        const fresh = drafts(accountId)
        // Só o que a tela recebe (o envelope traz a sessão da fixture, nova a cada chamada).
        return outcome(
          fresh.service.list(fresh.command({ tool: draftInput.tool })).then((r) => r.result),
        )
      }
      // Revisados antes pela Jornada: gamification e curriculum (e um com persona também).
      for (const kid of [ids.reviewedKid, ids.fullKid]) {
        await v1(kid, parent)
        await gamificationHistory(kid, parent, 'kids')
        await q()`insert into members.kids_journey_earned (user_id,account_id,level,capabilities,policy_version,updated_at)
          values (${kid},${parent},'coder','[]'::jsonb,1,now())`
      }
      // Arquivado, conflito no Auth e o perfil da escola que o Members não conhece.
      await v1(ids.archivedKid, parent)
      // Linha canônica sem âncora (um caminho vivo criou a linha e nada ancorou): o relatório dos
      // pais recusa hoje.
      await v1(ids.canonicalKid, ids.canonicalParent)
      await q()`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,created_at)
        values (${ids.canonicalKid},${ids.canonicalParent},now())`
      await q()`insert into members.kids_journey_earned (user_id,account_id,level,capabilities,policy_version,updated_at)
        values (${ids.canonicalKid},${ids.canonicalParent},'coder','[]'::jsonb,1,now())`
      await v1(ids.conflictKid, parent)
      await v1(failing, parent)
      // Pulados pelo banco: cercado, apagamento registrado, escola e o UUID de conta e perfil.
      await v1(ids.fencedKid, parent)
      await q()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
      values (${ids.fencedKid},${randomUUID()},now())`
      await v1(ids.erasedKid, parent)
      await q()`insert into members.creation_subject_erasures (id,subject_kind,subject_id,creator_account_snapshot_id,prefixes,receipt,not_before,created_at,updated_at)
      values (${randomUUID()},'learner_profile',${ids.erasedKid},${parent},${JSON.stringify([`creations/${ids.erasedKid}/`])}::jsonb,'{}'::jsonb,now(),now(),now())`
      // Perfil da escola com linhas V1: o banco não deixa existir (a 0285 recusa nas duas ordens e
      // abortou a própria migration se houvesse um). O pulo da seleção é só defesa.
      const school = {
        kind: 'learner_profile' as const,
        profileId: ids.schoolKid,
        creatorAccountSnapshotId: null,
        provenance: {
          kind: 'institution' as const,
          institutionId: randomUUID(),
          registrationId: randomUUID(),
        },
      }
      const origin = institutionalProfileProvenance(school, birth)
      const schoolRefused = await failure(
        q().begin(async (tx) => {
          const at = clock().toISOString()
          await tx`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes)
            values (${randomUUID()},'kids',${ids.schoolKid},${parent},'studio','x','Obra','pro',${at},${at},${at},1,'r',1,20)`
          await tx`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,origin_institution_id,origin_registration_id,origin_auth_created_at,institution_origin_sha256,created_at)
            values (${ids.schoolKid},null,${origin.originInstitutionId},${origin.originRegistrationId},${origin.originAuthCreatedAt},${origin.institutionOriginSha256},now())`
        }),
      )
      expect(String((schoolRefused as Error)?.message)).toBe(
        'Institutional profile conflicts with legacy creation history',
      )
      await v1(ids.sameUuid, ids.sameUuid, 'adult')
      await v1(ids.sameUuid, ids.sameUuid, 'kids')
      auth.add(
        { kind: 'profile', id: ids.v2Kid, creator: ids.v2Creator, createdAt: birth },
        { kind: 'profile', id: ids.v1Kid, creator: ids.v1Parent, createdAt: birth },
        { kind: 'adult', id: ids.v1Adult, createdAt: birth },
        { kind: 'profile', id: ids.blockedKid, creator: parent, createdAt: birth },
        { kind: 'adult', id: ids.blockedAdult, createdAt: draftBirth },
        { kind: 'adult', id: ids.draftAdult, createdAt: draftBirth },
        { kind: 'profile', id: ids.reviewedKid, creator: parent, createdAt: birth },
        { kind: 'profile', id: ids.fullKid, creator: parent, createdAt: birth },
        { kind: 'profile', id: ids.canonicalKid, creator: ids.canonicalParent, createdAt: birth },
        {
          kind: 'profile',
          id: ids.archivedKid,
          creator: parent,
          createdAt: birth,
          status: 'archived',
        },
        {
          kind: 'profile',
          id: ids.conflictKid,
          creator: parent,
          createdAt: birth,
          lifecycleCreator: randomUUID(),
        },
        { kind: 'profile', id: failing, creator: parent, createdAt: birth },
        { kind: 'both', id: ids.sameUuid, createdAt: birth },
      )
      await journeyReview(auth, { kind: 'learner_profile', profileId: ids.reviewedKid }, [
        'gamification',
        'curriculum',
      ])
      await journeyReview(auth, { kind: 'learner_profile', profileId: ids.fullKid }, [
        'gamification',
        'curriculum',
        'persona',
      ])
      // O controle da purga não entra na rodada: a família igual, sem âncora, purgada antes.
      expect(await failure(purge(ids.controlParent, ids.controlKid))).toBeNull()

      const blocked = () => kidContext(ids.blockedKid, parent)
      const before = {
        v2: await views(v2),
        v2Report: await parentReport(ids.v2Kid, ids.v2Creator),
        fullReport: await parentReport(ids.fullKid, parent),
        canonicalReport: await parentReport(ids.canonicalKid, ids.canonicalParent),
        v1Kid: await views(() => kidContext(ids.v1Kid, ids.v1Parent)),
        v1Adult: await views(() => adultContext(ids.v1Adult)),
        reviewed: await views(() => kidContext(ids.reviewedKid, parent)),
        full: await views(() => kidContext(ids.fullKid, parent)),
        blockedKid: await views(blocked),
        blockedAdult: await views(() => adultContext(ids.blockedAdult, draftBirth)),
        draft: await listDrafts(ids.draftAdult),
        blockedDraft: await listDrafts(ids.blockedAdult),
      }
      const dump = await v1Dump()
      const canonicalBefore = await count('canonical_learner_profiles', 'profile_id', ids.v1Kid)

      const operation = randomUUID()
      const anchoring = service(auth)
      const preview = await anchoring.preview(actor, { operation, environment: 'local' })
      const planned = preview.batches.flat()
      const plannedIds = planned
        .map((item) =>
          item.subject.kind === 'adult_account' ? item.subject.accountId : item.subject.profileId,
        )
        .sort()
      expect(plannedIds).toEqual(
        [
          ids.v2Kid,
          ids.v1Kid,
          ids.v1Adult,
          ids.blockedKid,
          ids.blockedAdult,
          ids.draftAdult,
          ids.reviewedKid,
          ids.fullKid,
          ids.canonicalKid,
          ids.archivedKid,
        ].sort(),
      )
      const domainsOf = (id: string) =>
        planned.find((item) =>
          item.subject.kind === 'adult_account'
            ? item.subject.accountId === id
            : item.subject.profileId === id,
        )?.domains
      expect(domainsOf(ids.reviewedKid)).toEqual(['creations', 'persona'])
      expect(domainsOf(ids.fullKid)).toEqual(['creations'])
      expect(domainsOf(ids.v2Kid)).toEqual(['creations', 'gamification', 'curriculum', 'persona'])
      const reasons = (list: { subject: { kind: string }; reason: string }[]) =>
        list.map((entry) => entry.reason).sort()
      expect(reasons(preview.skipped)).toEqual(
        ['erased', 'fenced', 'same_uuid', 'same_uuid'].sort(),
      )
      expect([...preview.needsReview].sort((a, b) => a.reason.localeCompare(b.reason))).toEqual([
        {
          subject: { kind: 'learner_profile', profileId: ids.conflictKid },
          reason: 'auth_conflicting',
        },
        {
          subject: { kind: 'learner_profile', profileId: failing },
          reason: 'auth_inspection_failed',
        },
      ])
      expect(preview.stats.inspectionSplits).toBeGreaterThan(0)
      // A prévia não grava nada.
      expect(await count('creation_subject_generations', 'subject_id', ids.v1Kid)).toBe(0)

      const result = await apply(anchoring, preview, operation)
      expect(result.outcomes.map((o) => o.state)).toEqual(planned.map(() => 'applied'))
      expect(result.finishedAt).not.toBeNull()
      console.log(
        'V3 aplicação (ms)',
        JSON.stringify({
          stats: result.stats,
          outcomes: result.outcomes.map((o) => ({
            domains: o.domains.length,
            tx: o.transactionMs,
            share: o.shareHeldMs,
          })),
        }),
      )
      for (const item of planned) {
        const id =
          item.subject.kind === 'adult_account' ? item.subject.accountId : item.subject.profileId
        expect(await count('creation_subject_generations', 'subject_id', id)).toBe(1)
        const receipts = await q()`select domain from members.subject_domain_review_receipts
        where subject_id=${id} and operation_id=${item.operationId} order by domain`
        expect(receipts.map((row) => row.domain)).toEqual([...item.domains].sort())
        const origins = await q()`select domain, origin_kind from members.subject_domain_origins
        where subject_id=${id} and domain=any(${item.domains}) order by domain`
        expect(origins.map((row) => [row.domain, row.origin_kind])).toEqual(
          [...item.domains].sort().map((domain) => [domain, 'historical_review']),
        )
      }
      // Nenhuma linha V1 mudou; nenhuma linha canônica nasceu.
      expect(await v1Dump()).toBe(dump)
      expect(await count('canonical_learner_profiles', 'profile_id', ids.v1Kid)).toBe(
        canonicalBefore,
      )
      expect(canonicalBefore).toBe(0)
      // Pulados e não ancorados ficam sem âncora nova.
      for (const id of [ids.fencedKid, ids.erasedKid, ids.conflictKid, failing, ids.sameUuid])
        expect(await count('creation_subject_generations', 'subject_id', id)).toBe(0)

      // O qualify das criações passa para os ancorados.
      const qualified = async (context: LearningCreationContext) =>
        db().transaction((tx) =>
          qualifyCreationSubjectGeneration(tx, context, false, async () => {}),
        )
      expect(await qualified(v2())).toBe(true)
      expect(await qualified(kidContext(ids.v1Kid, ids.v1Parent))).toBe(true)
      expect(await qualified(kidContext(ids.archivedKid, parent))).toBe(true)
      expect(await qualified(adultContext(ids.v1Adult))).toBe(true)
      expect(await qualified(adultContext(ids.draftAdult, draftBirth))).toBe(true)

      // O mesmo dado antes e depois; o Bloqueio B passa a ver o próprio histórico (correção).
      const after = {
        v2: await views(v2),
        v2Report: await parentReport(ids.v2Kid, ids.v2Creator),
        fullReport: await parentReport(ids.fullKid, parent),
        canonicalReport: await parentReport(ids.canonicalKid, ids.canonicalParent),
        v1Kid: await views(() => kidContext(ids.v1Kid, ids.v1Parent)),
        v1Adult: await views(() => adultContext(ids.v1Adult)),
        reviewed: await views(() => kidContext(ids.reviewedKid, parent)),
        full: await views(() => kidContext(ids.fullKid, parent)),
        blockedKid: await views(blocked),
        blockedAdult: await views(() => adultContext(ids.blockedAdult, draftBirth)),
        draft: await listDrafts(ids.draftAdult),
        blockedDraft: await listDrafts(ids.blockedAdult),
      }
      console.log(
        'V3 antes e depois',
        JSON.stringify({
          blockedKid: { before: before.blockedKid, after: after.blockedKid },
          blockedAdult: { before: before.blockedAdult, after: after.blockedAdult },
          blockedDraft: { before: before.blockedDraft, after: after.blockedDraft },
          v2Report: before.v2Report,
        }),
      )
      for (const key of [
        'v2',
        'v2Report',
        'v1Kid',
        'v1Adult',
        'full',
        'fullReport',
        'draft',
      ] as const)
        expect({ key, value: after[key] }).toEqual({ key, value: before[key] })
      expect('ok' in after.v2.me && 'ok' in after.v2.avatar && 'ok' in after.v2Report).toBe(true)
      expect('ok' in after.draft && 'ok' in after.fullReport).toBe(true)
      // Linha canônica sem âncora: o relatório recusava (409, que o BFF mostra como pendente) e
      // passa a trazer as contas da criança (correção).
      expect(before.canonicalReport).toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
      expect('ok' in after.canonicalReport).toBe(true)
      // Revisado antes pela Jornada sem persona: a gamificação igual; a persona era recusada
      // (o recibo da Jornada exige a origem da persona) e passa a responder (correção).
      expect({ me: after.reviewed.me, missions: after.reviewed.missions }).toEqual({
        me: before.reviewed.me,
        missions: before.reviewed.missions,
      })
      expect(before.reviewed.avatar).toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
      expect('ok' in after.reviewed.avatar && 'ok' in after.reviewed.room).toBe(true)
      expect(before.blockedKid.me).toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
      expect(after.blockedKid.me).toMatchObject({ ok: { xp: 25, coins: { balance: 5 } } })
      expect('ok' in after.blockedKid.avatar).toBe(true)
      expect(before.blockedAdult.me).toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
      expect(after.blockedAdult.me).toMatchObject({ ok: { xp: 25 } })
      // O rascunho da aula do adulto com V1 antigo sem vínculo segue recusado (409 nos dois): a
      // posse das linhas V1 é da classificação do histórico (V4), não da âncora.
      expect(before.blockedDraft).toEqual({ error: 'CREATION_SUBJECT_GENERATION_CONFLICT' })
      expect(after.blockedDraft).toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })

      // Repetir a mesma prévia com a mesma operação devolve os aplicados como repetidos.
      const replay = await apply(anchoring, preview, operation)
      expect(replay.outcomes.map((o) => o.state)).toEqual(planned.map(() => 'replayed'))
      expect(await v1Dump()).toBe(dump)

      // A purga da conta segue como hoje: a família ancorada e a de controle apagam igual; só a
      // âncora acrescenta a pasta canônica da aula (vazia) à lista de retirada, como em todo
      // sujeito ancorado.
      expect(await failure(purge(ids.v1Parent, ids.v1Kid))).toBeNull()
      const receipt = async (id: string) => {
        const [row] = await q()`select receipt, prefixes from members.creation_subject_erasures
        where subject_kind='learner_profile' and subject_id=${id}`
        const value = row?.receipt as {
          deleted: Record<string, number>
          scheduled: { prefixes: string[] }
        }
        return {
          deleted: value.deleted,
          prefixes: value.scheduled.prefixes.map((prefix) => prefix.replaceAll(id, '@')),
        }
      }
      const reviewed = await receipt(ids.v1Kid),
        control = await receipt(ids.controlKid)
      expect(reviewed.deleted).toEqual(control.deleted)
      expect(
        reviewed.prefixes.filter((prefix) => !prefix.startsWith('subject-lesson-creations/')),
      ).toEqual(control.prefixes)
      expect(
        reviewed.prefixes.filter((prefix) => prefix.startsWith('subject-lesson-creations/')),
      ).toHaveLength(1)
      expect(await count('canonical_learner_profiles', 'profile_id', ids.v1Kid)).toBe(0)
    }, 120000)

    test('ocupado e mudou desde a prévia: nada gravado; a repetição termina e mede a espera', async () => {
      const auth = creationAnchoringAuthFake({ clock })
      const parent = randomUUID(),
        busyKid = randomUUID(),
        changedKid = randomUUID()
      await v1(busyKid, parent)
      await v1(changedKid, parent)
      auth.add(
        { kind: 'profile', id: busyKid, creator: parent, createdAt: birth },
        { kind: 'profile', id: changedKid, creator: parent, createdAt: birth },
      )
      const anchoring = service(auth),
        operation = randomUUID()
      const preview = await anchoring.preview(actor, { operation, environment: 'local' })
      const mine = preview.batches
        .flat()
        .filter(
          (item) =>
            item.subject.kind === 'learner_profile' &&
            new Set<string>([busyKid, changedKid]).has(item.subject.profileId),
        )
      expect(mine).toHaveLength(2)
      const subset = { ...preview, batches: [mine] }
      // Um salvamento em andamento segura a tabela V1: a revisão espera pouco e desiste.
      let release = () => {}
      let locked = () => {}
      const holding = new Promise<void>((resolve) => {
        release = resolve
      })
      const ready = new Promise<void>((resolve) => {
        locked = resolve
      })
      const holder = q().begin(async (tx) => {
        await tx.unsafe('lock table members.creations in row exclusive mode')
        locked()
        await holding
      })
      await ready
      const busy = await apply(anchoring, subset, operation, 150)
      release()
      await holder
      expect(busy.outcomes.map((o) => o.state)).toEqual(['busy', 'busy'])
      expect(await count('creation_subject_generations', 'subject_id', busyKid)).toBe(0)
      expect(await count('subject_domain_review_receipts', 'subject_id', changedKid)).toBe(0)
      // Uma criação nova muda o snapshot do outro sujeito.
      await v1(changedKid, parent)
      const resumed = await apply(anchoring, subset, operation)
      const stateOf = (id: string) =>
        resumed.outcomes.find(
          (o) => o.subject.kind === 'learner_profile' && o.subject.profileId === id,
        )?.state
      expect(stateOf(busyKid)).toBe('applied')
      expect(stateOf(changedKid)).toBe('changed')
      expect(await count('creation_subject_generations', 'subject_id', changedKid)).toBe(0)
      // Uma prévia nova pega o snapshot atual e termina.
      const second = randomUUID(),
        fresh = await anchoring.preview(actor, { operation: second, environment: 'local' })
      const again = fresh.batches
        .flat()
        .filter(
          (item) =>
            item.subject.kind === 'learner_profile' && item.subject.profileId === changedKid,
        )
      expect(again).toHaveLength(1)
      const done = await apply(anchoring, { ...fresh, batches: [again] }, second)
      expect(done.outcomes.map((o) => o.state)).toEqual(['applied'])
      const applied = [...resumed.outcomes, ...done.outcomes].filter((o) => o.state === 'applied')
      console.log(
        'V3 tempos (ms)',
        JSON.stringify(
          applied.map((o) => ({
            domains: o.domains.length,
            tx: o.transactionMs,
            share: o.shareHeldMs,
          })),
        ),
      )
      expect(applied.every((o) => (o.transactionMs ?? 0) > 0 && (o.shareHeldMs ?? 0) > 0)).toBe(
        true,
      )
      // A trava da conta do criador (tomada antes do trabalho da revisão) também espera pouco e
      // volta como ocupado, não como janela vencida.
      const otherParent = randomUUID(),
        accountKid = randomUUID()
      await v1(accountKid, otherParent)
      auth.add({ kind: 'profile', id: accountKid, creator: otherParent, createdAt: birth })
      const third = randomUUID(),
        accountPreview = await anchoring.preview(actor, { operation: third, environment: 'local' })
      const accountOnly = accountPreview.batches
        .flat()
        .filter(
          (item) =>
            item.subject.kind === 'learner_profile' && item.subject.profileId === accountKid,
        )
      let releaseAccount = () => {}
      let accountLocked = () => {}
      const accountHolding = new Promise<void>((resolve) => {
        releaseAccount = resolve
      })
      const accountReady = new Promise<void>((resolve) => {
        accountLocked = resolve
      })
      const accountHolder = q().begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${otherParent}`},0))`
        accountLocked()
        await accountHolding
      })
      await accountReady
      const accountBusy = await apply(
        anchoring,
        { ...accountPreview, batches: [accountOnly] },
        third,
        150,
      )
      releaseAccount()
      await accountHolder
      expect(accountBusy.outcomes.map((o) => o.state)).toEqual(['busy'])
      expect(await count('creation_subject_generations', 'subject_id', accountKid)).toBe(0)
      const accountDone = await apply(
        anchoring,
        { ...accountPreview, batches: [accountOnly] },
        third,
      )
      expect(accountDone.outcomes.map((o) => o.state)).toEqual(['applied'])
    }, 60000)

    test('limite do inventário: o sujeito fica de fora (na prévia e na aplicação) e os outros são aplicados; a espera dos gravadores', async () => {
      const auth = creationAnchoringAuthFake({ clock })
      const parent = randomUUID(),
        big = randomUUID(),
        grows = randomUUID(),
        plain = randomUUID(),
        writerKid = randomUUID()
      // `xp_events` passa de 10 mil linhas: a fonte do inventário de gamification acima do limite.
      const ledger = async (user: string, rows: number) => {
        await q()`insert into members.gamification_profiles (id,user_id,account_id,audience,xp,coin_balance,created_at,updated_at)
          values (${randomUUID()},${user},${parent},'kids',${rows},0,now(),now())`
        await q()`insert into members.xp_events (id,user_id,audience,source_type,source_id,amount,created_at)
          select gen_random_uuid(),${user}::uuid,'kids','lesson_complete',gen_random_uuid(),1,now()
          from generate_series(1,${rows}::int)`
      }
      for (const id of [big, grows, plain]) {
        await v1(id, parent)
        auth.add({ kind: 'profile', id, creator: parent, createdAt: birth })
      }
      await ledger(big, 10001)
      await ledger(grows, 9999)
      const anchoring = service(auth),
        operation = randomUUID()
      const preview = await anchoring.preview(actor, { operation, environment: 'local' })
      expect(
        preview.needsReview.filter(
          (entry) => entry.subject.kind === 'learner_profile' && entry.subject.profileId === big,
        ),
      ).toEqual([
        { subject: { kind: 'learner_profile', profileId: big }, reason: 'inventory_limit' },
      ])
      const mine = preview.batches
        .flat()
        .filter(
          (item) =>
            item.subject.kind === 'learner_profile' &&
            new Set<string>([grows, plain]).has(item.subject.profileId),
        )
      expect(mine).toHaveLength(2)
      // O outro passa do limite depois da prévia: a aplicação também o deixa de fora.
      await q()`insert into members.xp_events (id,user_id,audience,source_type,source_id,amount,created_at)
        select gen_random_uuid(),${grows}::uuid,'kids','lesson_complete',gen_random_uuid(),1,now()
        from generate_series(1,2)`
      // Um salvamento V1 a cada 5 ms, de outra criança, enquanto a rodada aplica (a espera real).
      let writing = true
      const latencies: number[] = []
      const writer = (async () => {
        while (writing) {
          const started = performance.now()
          await v1(writerKid, randomUUID())
          latencies.push(performance.now() - started)
          await Bun.sleep(5)
        }
      })()
      const result = await apply(anchoring, { ...preview, batches: [mine] }, operation)
      writing = false
      await writer
      const stateOf = (id: string) =>
        result.outcomes.find(
          (o) => o.subject.kind === 'learner_profile' && o.subject.profileId === id,
        )
      expect(stateOf(grows)).toMatchObject({ state: 'needs_review', reason: 'inventory_limit' })
      expect(stateOf(plain)?.state).toBe('applied')
      expect(result.stoppedBy).toBeNull()
      for (const id of [big, grows])
        expect(await count('creation_subject_generations', 'subject_id', id)).toBe(0)
      expect(await count('creation_subject_generations', 'subject_id', plain)).toBe(1)
      latencies.sort((a, b) => a - b)
      console.log(
        'V3 espera dos gravadores (ms)',
        JSON.stringify({
          writes: latencies.length,
          p50: Math.round(latencies[Math.floor(latencies.length / 2)] ?? 0),
          max: Math.round(latencies.at(-1) ?? 0),
          share: result.outcomes.map((o) => o.shareHeldMs),
        }),
      )
      expect(latencies.length).toBeGreaterThan(0)
    }, 120000)

    test('fonte virada (a ativação de verdade num banco próprio): o dono V1 fica pulado na prévia e a transação o recusa', async () => {
      // Lote V7a (revisão): as provas de cima deixam V1 de sujeitos ancorados sem importação (o
      // selo recusaria a virada), então esta prova roda num banco próprio, por último.
      const shared = { database, journey }
      database = await openAccessRightsDatabase()
      journey = new DrizzleKidsJourneyRepository(database.connection.db)
      try {
        const auth = creationAnchoringAuthFake({ clock })
        const parent = randomUUID(),
          kid = randomUUID()
        await v1(kid, parent)
        auth.add({ kind: 'profile', id: kid, creator: parent, createdAt: birth })
        const subject = { kind: 'learner_profile' as const, profileId: kid }
        const selection = { operationId: randomUUID(), subject, domains: ['creations' as const] }
        const request = { actor, ids: [kid] }
        const capture = async () =>
          JourneyHistoryReviewContext.captureFromChunk({
            inspection: await auth.identities.inspect(request),
            lifecycle: await auth.lifecycle.read({
              purpose: 'learning_event_delivery_lifecycle',
              operationId: selection.operationId,
              subjects: [subject],
            }),
            request,
            selection,
            clock,
            policy: { archivedProfiles: 'convert' },
          })
        const repository = new DrizzleJourneyHistoryReviewRepository(db(), clock)
        const expected = await repository.preview(await capture(), selection)
        // A fonte virada: o V1 do perfil sem âncora fica no livro do selo (pulado), aceito.
        await enterCanonicalCreationSource(database.connection)
        // Depois da virada (09/12/2026) a prévia roda, mas o dono V1 sem a origem creations fica
        // pulado: a âncora agora deixaria o V1 dele de fora do canônico.
        const canonical = await service(auth).preview(actor, {
          operation: randomUUID(),
          environment: 'local',
        })
        expect(canonical.sourceMode).toBe('canonical')
        expect(canonical.skipped).toEqual([{ subject, reason: 'canonical_v1_history' }])
        expect(canonical.batches).toEqual([])
        // O tipo do porto: a revisão entrega a transação opaca, como no serviço.
        const store: CreationSubjectAnchoringStore = new DrizzleCreationSubjectAnchoringStore(db())
        const refused = await failure(
          repository.apply(
            await capture(),
            JourneyReviewApplySchema.parse({
              ...selection,
              confirmPreservedHistory: true,
              expectedSnapshots: expected.expectedSnapshots,
            }),
            {
              learnerProfile: 'lock_if_present',
              lockTimeoutMs: 300,
              beforeTableLock: (tx, before) => store.assertSourceOn(tx, before, subject),
            },
          ),
        )
        expect(refused).toBeInstanceOf(CreationAnchoringSubjectRefusedError)
        expect((refused as CreationAnchoringSubjectRefusedError).refusal).toBe(
          'canonical_v1_history',
        )
        expect(await count('creation_subject_generations', 'subject_id', kid)).toBe(0)
        expect(await count('subject_domain_review_receipts', 'subject_id', kid)).toBe(0)
      } finally {
        const own = database
        ;({ database, journey } = shared)
        await own.close()
      }
    }, 120000)
  },
)
