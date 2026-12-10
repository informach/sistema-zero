/**
 * Depois da virada (09/12/2026), no PostgreSQL real com as migrations reais (banco descartável por
 * prova): o perfil convertido com histórico e sem nenhuma linha V1 (só a Jornada Kids, como os 12
 * da staging) recusava toda leitura que qualifica o sujeito (`/gamification/me`, missões, avatar,
 * quarto e casa) em `canonical`, porque o qualify do primeiro acesso conta esse histórico como sem
 * âncora e a ancoragem revisada (lote V3) só via os donos V1 e recusava `canonical`.
 *
 * - O qualify agora seleciona esse sujeito e o ancora em `canonical` (só sem linha V1, sob as travas);
 *   a gamificação e a persona respondem depois. O dono V1 sem a origem creations segue recusado.
 * - A ativação conta o sujeito ativo com histórico sem âncora e sem V1 (`unanchored_history`): ancorar
 *   antes ou aceitar a lista (só na staging). O cercado e o perfil da escola não contam.
 *
 * O Auth é o sintético das outras provas da virada; a gamificação e a persona são as de verdade.
 */
import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import { CreationSourceActivationRefusedError } from '../../src/domain/creations/creation-source-cut'
import {
  type CreationAnchoringPreview,
  CreationAnchoringSubjectRefusedError,
} from '../../src/domain/creations/creation-subject-anchoring'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  JourneyHistoryReviewContext,
  JourneyReviewApplySchema,
} from '../../src/domain/gamification/journey-history-review'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import type { CreationSubjectAnchoringStore } from '../../src/domain/ports/creation-subject-anchoring.port'
import { readCreationCutInventory } from '../../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { DrizzleNativeOwnPersonaRepository } from '../../src/infrastructure/persistence/drizzle/native-own-persona.repository'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import { enterCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const birth = '2026-11-01T12:00:00.123456Z'
const adultBirth = '2025-02-01T10:00:00.654321Z'
/** A folga da drenagem é de 20 min desde o freeze; o relógio da prova pula por cima dela. */
const AFTER_DRAIN_MS = 21 * 60_000
const photoPrefix = 'https://cdn.example.invalid/avatar3d/'
const V1_TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
] as const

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
const idOf = (subject: { kind: string; profileId?: string; accountId?: string }) =>
  subject.kind === 'adult_account' ? subject.accountId : subject.profileId

describe.skipIf(!accessRightsDatabaseUrl)(
  'depois da virada: a ancoragem de quem tem histórico e nenhuma criação V1 (PostgreSQL real)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const opened: Awaited<ReturnType<typeof openAccessRightsDatabase>>[] = []
    // Um relógio só para o Auth sintético, o serviço do corte e os repositórios: a drenagem se
    // prova pulando o relógio inteiro, nunca desligando a régua.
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

    async function v1(user: string, account: string, audience: 'kids' | 'adult' = 'kids') {
      const at = clock().toISOString()
      await q()`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes)
      values (${randomUUID()},${audience},${user},${account},'studio',${randomUUID()},'Obra','pro',${at},${at},${at},1,${`creations/${user}/studio/x/1.json.gz`},1,20)`
    }
    /** Só a Jornada Kids (o caso da staging): nenhuma criação, nenhum XP, nenhuma âncora. */
    async function kidsJourneyOnly(profile: string, account: string) {
      await q()`insert into members.kids_journey_earned (user_id,account_id,level,capabilities,policy_version,updated_at)
        values (${profile},${account},'coder','[]'::jsonb,1,now())`
    }
    /** O adulto só com a posição da Jornada adulta (o histórico adulto do guarda). */
    async function adultJourneyOnly(account: string) {
      await q()`insert into members.adult_journey_reached (user_id,position,policy_version,reached_at,updated_at)
        values (${account},1,1,now(),now())`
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
    async function control() {
      const [row] = await q()<{ mode: string; operationId: string | null }[]>`
        select mode, operation_id::text as "operationId"
        from members.creation_source_controls where id='creations'`
      return row
    }
    const unanchoredWithoutV1 = async () =>
      (await readCreationCutInventory(db())).inventory.notices.find(
        (notice) => notice.code === 'unanchored_history_without_v1',
      )?.count

    function anchoringService(auth: ReturnType<typeof creationAnchoringAuthFake>) {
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
    ) {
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

    const kidContext = (profileId: string, creator: string) =>
      LearningCreationContext.capture(
        currentLearningActorFixture({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: creator,
          authorizerAccountId: creator,
          familyId: randomUUID(),
          financialOriginAccountId: null,
          clock,
          authCreatedAtUTC6: birth,
        }),
        clock,
      )
    const adultContext = (accountId: string) =>
      LearningCreationContext.capture(
        currentLearningActorFixture({
          kind: 'adult_account',
          accountId,
          role: 'customer',
          clock,
          authCreatedAtUTC6: birth,
        }),
        clock,
      )
    const gamification = () =>
      new DrizzleNativeOwnGamificationRepository(db(), clock, {
        observeTools() {},
        observeRecordedCourse() {},
      })
    const persona = () => new DrizzleNativeOwnPersonaRepository(db(), clock, [photoPrefix])
    /** O que `/gamification/me`, `/missions/me`, `/avatar`, `/room` e `/house` devolvem. */
    async function views(context: () => LearningCreationContext) {
      return {
        me: await outcome(gamification().me(context())),
        missions: await outcome(gamification().missions(context(), true)),
        avatar: await outcome(persona().avatar(context())),
        room: await outcome(persona().room(context())),
        house: await outcome(persona().house(context())),
      }
    }

    test('em canonical: o perfil só com a Jornada Kids recusa; o qualify o ancora e a gamificação e a persona respondem; o dono V1 segue recusado', async () => {
      const ids = {
        historyKid: randomUUID(),
        historyParent: randomUUID(),
        historyAdult: randomUUID(),
        v1Kid: randomUUID(),
        v1Parent: randomUUID(),
      }
      // O dono V1 sem âncora: a importação o pula (not_anchored) e a fixture aceita a lista.
      await v1(ids.v1Kid, ids.v1Parent)
      // Os convertidos com histórico e sem nenhuma criação V1.
      await kidsJourneyOnly(ids.historyKid, ids.historyParent)
      await adultJourneyOnly(ids.historyAdult)
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'profile', id: ids.historyKid, creator: ids.historyParent, createdAt: birth },
        { kind: 'adult', id: ids.historyAdult, createdAt: birth },
        { kind: 'profile', id: ids.v1Kid, creator: ids.v1Parent, createdAt: birth },
      )
      // A virada de verdade (a ativação aceita os pulados ativos pela raiz da prévia).
      await enterCanonicalCreationSource(database.connection)
      expect((await control())?.mode).toBe('canonical')
      expect(await unanchoredWithoutV1()).toBe(2)

      // O defeito da staging: toda leitura que qualifica o sujeito recusa, em qualquer sessão.
      const kid = () => kidContext(ids.historyKid, ids.historyParent)
      const before = await views(kid)
      expect(before).toEqual({
        me: { error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' },
        missions: { error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' },
        avatar: { error: 'CREATION_SUBJECT_GENERATION_CONFLICT' },
        room: { error: 'CREATION_SUBJECT_GENERATION_CONFLICT' },
        house: { error: 'CREATION_SUBJECT_GENERATION_CONFLICT' },
      })
      const adultBefore = await outcome(gamification().me(adultContext(ids.historyAdult)))
      expect(adultBefore).toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
      const dump = await v1Dump()

      // A prévia em canonical: só quem tem histórico sem âncora e sem V1; o dono V1 fica pulado.
      const anchoring = anchoringService(auth)
      const operation = randomUUID()
      const preview = await anchoring.preview(actor, { operation, environment: 'local' })
      expect(preview.sourceMode).toBe('canonical')
      expect(preview.owners).toEqual({ learnerProfile: 1, adultAccount: 0 })
      expect(preview.historyOnly).toEqual({ learnerProfile: 1, adultAccount: 1 })
      expect(preview.skipped).toEqual([
        {
          subject: { kind: 'learner_profile', profileId: ids.v1Kid },
          reason: 'canonical_v1_history',
        },
      ])
      expect(preview.needsReview).toEqual([])
      const planned = preview.batches.flat()
      expect(planned.map((item) => idOf(item.subject)).sort()).toEqual(
        [ids.historyKid, ids.historyAdult].sort(),
      )
      for (const item of planned)
        expect(item.domains).toEqual(['creations', 'gamification', 'curriculum', 'persona'])
      // A prévia não grava nada.
      expect(await count('creation_subject_generations', 'subject_id', ids.historyKid)).toBe(0)

      const result = await apply(anchoring, preview, operation)
      expect(result.outcomes.map((o) => o.state)).toEqual(planned.map(() => 'applied'))
      expect(result.stoppedBy).toBeNull()
      for (const item of planned) {
        const id = idOf(item.subject) ?? ''
        expect(await count('creation_subject_generations', 'subject_id', id)).toBe(1)
        const receipts = await q()`select domain from members.subject_domain_review_receipts
          where subject_id=${id} and operation_id=${item.operationId} order by domain`
        expect(receipts.map((row) => row.domain)).toEqual([...item.domains].sort())
        const origins = await q()`select domain, origin_kind from members.subject_domain_origins
          where subject_id=${id} order by domain`
        expect(origins.map((row) => [row.domain, row.origin_kind])).toEqual(
          [...item.domains].sort().map((domain) => [domain, 'historical_review']),
        )
      }
      // Nenhuma linha canônica do perfil nasce (a revisão só tranca a que existe), e o V1 é o mesmo.
      expect(await count('canonical_learner_profiles', 'profile_id', ids.historyKid)).toBe(0)
      expect(await v1Dump()).toBe(dump)
      expect(await unanchoredWithoutV1()).toBe(0)

      // Depois: a gamificação, as missões e a persona respondem com o histórico do próprio sujeito.
      const after = await views(kid)
      expect('ok' in after.me && 'ok' in after.avatar && 'ok' in after.room).toBe(true)
      expect('ok' in after.house).toBe(true)
      expect(after.missions).not.toEqual({ error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
      expect(after.missions).not.toEqual({ error: 'CREATION_SUBJECT_GENERATION_CONFLICT' })
      expect('ok' in (await outcome(gamification().me(adultContext(ids.historyAdult))))).toBe(true)
      expect('ok' in (await outcome(persona().avatar(adultContext(ids.historyAdult))))).toBe(true)

      // Repetir a mesma prévia devolve os aplicados como repetidos.
      const replay = await apply(anchoring, preview, operation)
      expect(replay.outcomes.map((o) => o.state)).toEqual(planned.map(() => 'replayed'))

      // O dono V1 segue recusado em canonical, também na transação (a defesa sob as travas).
      const subject = { kind: 'learner_profile' as const, profileId: ids.v1Kid }
      const selection = { operationId: randomUUID(), subject, domains: ['creations' as const] }
      const request = { actor, ids: [ids.v1Kid] }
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
      expect((refused as CreationAnchoringSubjectRefusedError).refusal).toBe('canonical_v1_history')
      expect(await count('creation_subject_generations', 'subject_id', ids.v1Kid)).toBe(0)
      expect(await count('subject_domain_review_receipts', 'subject_id', ids.v1Kid)).toBe(0)
      expect(await count('subject_domain_origins', 'subject_id', ids.v1Kid)).toBe(0)
      expect(await v1Dump()).toBe(dump)
    }, 180000)

    test('sem o perfil de gamificação: a liga da semana e o marco de XP zero ancoram; XP com valor fica em revisão (orphan_ledger)', async () => {
      // Os 2 da staging (10/12): a criança só com a liga e a Jornada Kids; o adulto com o marco de
      // avaliar um curso (XP zero), a liga e a Jornada adulta. O perfil de gamificação só nasce com
      // XP de valor ou moeda, então os dois não o têm, e a regra antiga os mandava para a revisão.
      const ids = {
        leagueKid: randomUUID(),
        leagueParent: randomUUID(),
        zeroAdult: randomUUID(),
        valueKid: randomUUID(),
        valueParent: randomUUID(),
      }
      const league = async (user: string, account: string, audience: 'kids' | 'adult') =>
        q()`insert into members.league_membership (id,user_id,account_id,audience,week_key,tier,created_at)
          values (${randomUUID()},${user},${account},${audience},'w:2026-10-26','bronze',now())`
      const xp = async (user: string, audience: 'kids' | 'adult', source: string, amount: number) =>
        q()`insert into members.xp_events (id,user_id,audience,source_type,source_id,amount,created_at)
          values (${randomUUID()},${user},${audience},${source},${randomUUID()},${amount},now())`
      await kidsJourneyOnly(ids.leagueKid, ids.leagueParent)
      await league(ids.leagueKid, ids.leagueParent, 'kids')
      await adultJourneyOnly(ids.zeroAdult)
      await xp(ids.zeroAdult, 'adult', 'course_rated', 0)
      await league(ids.zeroAdult, ids.zeroAdult, 'adult')
      // O saldo sem dono: XP de valor sem o perfil (nenhum caminho do produto grava assim).
      await kidsJourneyOnly(ids.valueKid, ids.valueParent)
      await xp(ids.valueKid, 'kids', 'lesson_complete', 10)
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'profile', id: ids.leagueKid, creator: ids.leagueParent, createdAt: birth },
        { kind: 'adult', id: ids.zeroAdult, createdAt: birth },
        { kind: 'profile', id: ids.valueKid, creator: ids.valueParent, createdAt: birth },
      )
      await enterCanonicalCreationSource(database.connection)
      expect((await control())?.mode).toBe('canonical')

      const anchoring = anchoringService(auth)
      const operation = randomUUID()
      const preview = await anchoring.preview(actor, { operation, environment: 'local' })
      expect(preview.historyOnly).toEqual({ learnerProfile: 2, adultAccount: 1 })
      expect(preview.skipped).toEqual([])
      expect(preview.needsReview.map((entry) => [idOf(entry.subject), entry.reason])).toEqual([
        [ids.valueKid, 'orphan_ledger'],
      ])
      const planned = preview.batches.flat()
      expect(planned.map((item) => idOf(item.subject)).sort()).toEqual(
        [ids.leagueKid, ids.zeroAdult].sort(),
      )
      for (const item of planned)
        expect(item.domains).toEqual(['creations', 'gamification', 'curriculum', 'persona'])

      const result = await apply(anchoring, preview, operation)
      expect(result.outcomes.map((o) => o.state)).toEqual(planned.map(() => 'applied'))
      expect(result.stoppedBy).toBeNull()
      for (const id of [ids.leagueKid, ids.zeroAdult]) {
        expect(await count('creation_subject_generations', 'subject_id', id)).toBe(1)
        const origins = await q()`select domain, origin_kind from members.subject_domain_origins
          where subject_id=${id} order by domain`
        expect(origins.map((row) => [row.domain, row.origin_kind])).toEqual(
          ['creations', 'curriculum', 'gamification', 'persona'].map((domain) => [
            domain,
            'historical_review',
          ]),
        )
        // A ancoragem não cria o perfil de gamificação nem mexe no histórico.
        expect(await count('gamification_profiles', 'user_id', id)).toBe(0)
        expect(await count('league_membership', 'user_id', id)).toBe(1)
      }
      expect(await count('xp_events', 'user_id', ids.zeroAdult)).toBe(1)
      // Depois: a gamificação responde para os dois ancorados.
      expect(
        await outcome(gamification().me(kidContext(ids.leagueKid, ids.leagueParent))),
      ).toHaveProperty('ok')
      expect(await outcome(gamification().me(adultContext(ids.zeroAdult)))).toHaveProperty('ok')
      // O de XP com valor sem o perfil segue sem âncora, sem recibo e sem origem.
      expect(await count('creation_subject_generations', 'subject_id', ids.valueKid)).toBe(0)
      expect(await count('subject_domain_review_receipts', 'subject_id', ids.valueKid)).toBe(0)
      expect(await count('subject_domain_origins', 'subject_id', ids.valueKid)).toBe(0)
      // Uma origem revisada não esconde um saldo sem perfil que apareça depois da ancoragem.
      await xp(ids.leagueKid, 'kids', 'lesson_complete', 10)
      expect(await outcome(gamification().me(kidContext(ids.leagueKid, ids.leagueParent)))).toEqual(
        { error: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' },
      )
    }, 180000)

    test('a ativação conta o ativo com histórico sem âncora e sem V1; o cercado, o da escola e o ancorado antes não; ancorado depois, sai do inventário', async () => {
      const ids = {
        historyKid: randomUUID(),
        anchoredKid: randomUUID(),
        fencedKid: randomUUID(),
        schoolKid: randomUUID(),
        historyAdult: randomUUID(),
        parent: randomUUID(),
      }
      await kidsJourneyOnly(ids.historyKid, ids.parent)
      await kidsJourneyOnly(ids.anchoredKid, ids.parent)
      await kidsJourneyOnly(ids.fencedKid, ids.parent)
      await q()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
        values (${ids.fencedKid},${randomUUID()},now())`
      // O perfil da escola (linha canônica sem criador) com controles dos pais e sem âncora.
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
      await q()`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,origin_institution_id,origin_registration_id,origin_auth_created_at,institution_origin_sha256,created_at)
        values (${ids.schoolKid},null,${origin.originInstitutionId},${origin.originRegistrationId},${origin.originAuthCreatedAt},${origin.institutionOriginSha256},now())`
      await q()`insert into members.parent_controls (user_id, ai_chat, updated_by, updated_at)
        values (${ids.schoolKid}, false, ${ids.parent}, now())`
      await adultJourneyOnly(ids.historyAdult)
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'profile', id: ids.historyKid, creator: ids.parent, createdAt: birth },
        { kind: 'profile', id: ids.anchoredKid, creator: ids.parent, createdAt: birth },
        { kind: 'adult', id: ids.historyAdult, createdAt: birth },
      )

      // No legado, o qualify seleciona os três ativos (o cercado e o da escola ficam pulados) e a
      // prova ancora só um deles antes da pausa.
      const anchoring = anchoringService(auth)
      const operation = randomUUID()
      const legacy = await anchoring.preview(actor, { operation, environment: 'local' })
      expect(legacy.sourceMode).toBe('legacy')
      expect(legacy.historyOnly).toEqual({ learnerProfile: 4, adultAccount: 1 })
      expect(legacy.skipped.map((entry) => [idOf(entry.subject), entry.reason]).sort()).toEqual(
        [
          [ids.fencedKid, 'fenced'],
          [ids.schoolKid, 'school_origin'],
        ].sort(),
      )
      expect(
        legacy.batches
          .flat()
          .map((item) => idOf(item.subject))
          .sort(),
      ).toEqual([ids.historyKid, ids.anchoredKid, ids.historyAdult].sort())
      const mine = legacy.batches.flat().filter((item) => idOf(item.subject) === ids.anchoredKid)
      expect(mine).toHaveLength(1)
      const early = await apply(anchoring, { ...legacy, batches: [mine] }, operation)
      expect(early.outcomes.map((o) => o.state)).toEqual(['applied'])
      // O inventário: os dois ativos que faltam (sem o cercado, o da escola e o ancorado).
      expect(await unanchoredWithoutV1()).toBe(2)

      // A virada sem nenhuma linha V1: pausa, captura, selo e a prévia da ativação.
      const cut = new CreationSourceCutService({
        source: auth.identities,
        controls: new DrizzleCreationSourceRepository(db(), clock),
        cuts: new DrizzleCreationSourceCutRepository(db(), clock),
        classifier: new DrizzleCreationHistoryClassificationRepository(db(), clock),
        imports: new DrizzleCreationHistoryImportRepository(db(), clock),
        activation: new DrizzleCreationSourceActivationRepository(db(), clock),
        clock,
      })
      const run = randomUUID()
      await cut.freeze(actor, { run })
      const frozen = await control()
      const captured = await cut.capture(actor, { run })
      const cutId = captured.cut.id
      if (captured.cut.state !== 'manifest_sealed')
        await cut.seal(actor, { run, cutId, apply: true })
      shift = AFTER_DRAIN_MS
      const previewed = await cut.activate(actor, { run, cutId, apply: false })
      expect(previewed.preview.blockers).toEqual({ active_skipped_subjects: 2 })
      expect(previewed.preview.activeSkipped).toMatchObject({
        subjects: 2,
        reasons: { unanchored_history: 2 },
        // A ordem do tipo e do UUID: o adulto antes do perfil.
        list: [
          {
            subjectKind: 'adult_account',
            subjectId: ids.historyAdult,
            reason: 'unanchored_history',
          },
          {
            subjectKind: 'learner_profile',
            subjectId: ids.historyKid,
            reason: 'unanchored_history',
          },
        ],
      })
      // Sem a aceitação expressa, recusa e nada muda.
      expect(await failure(cut.activate(actor, { run, cutId, apply: true }))).toBeInstanceOf(
        CreationSourceActivationRefusedError,
      )
      expect(await control()).toEqual(frozen)
      // Na staging, a lista da prévia pode ser aceita; a prova guarda a aceitação.
      const activated = await cut.activate(actor, {
        run,
        cutId,
        apply: true,
        acceptedSkipsRoot: previewed.preview.activeSkipped.root,
      })
      expect(activated.state).toBe('recorded')
      const [accepted] = await q()<{ subjects: number; root: string }[]>`
        select (record#>>'{proof,acceptedSkips,subjects}')::int as subjects,
          record#>>'{proof,acceptedSkips,root}' as root
        from members.creation_source_operations where mode='canonical'`
      expect(accepted).toEqual({ subjects: 2, root: previewed.preview.activeSkipped.root })
      expect((await control())?.mode).toBe('canonical')

      // Em canonical, o qualify ancora os dois que ficaram; o inventário zera.
      const second = randomUUID()
      const canonical = await anchoring.preview(actor, { operation: second, environment: 'local' })
      expect(canonical.sourceMode).toBe('canonical')
      expect(
        canonical.batches
          .flat()
          .map((item) => idOf(item.subject))
          .sort(),
      ).toEqual([ids.historyKid, ids.historyAdult].sort())
      const done = await apply(anchoring, canonical, second)
      expect(done.outcomes.map((o) => o.state)).toEqual(['applied', 'applied'])
      expect(await unanchoredWithoutV1()).toBe(0)
      for (const id of [ids.fencedKid, ids.schoolKid])
        expect(await count('creation_subject_generations', 'subject_id', id)).toBe(0)
    }, 180000)
  },
)
