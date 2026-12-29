import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ClassifyLessonHistory,
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityRecord,
  type LessonHistoryPlan,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq } from 'drizzle-orm'
import {
  HistoryClassificationConflictError,
  HistoryClassificationReviewRequiredError,
} from '../../src/domain/conversations/conversation-history-classification'
import { HistoryIdentitySourceUnavailableError } from '../../src/domain/conversations/history-identity-source'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import { CanonicalAccountRemovalRequiredError } from '../../src/domain/learning/learner-profile.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { LessonHistoryLearnerGateRequiredError } from '../../src/domain/learning-history/lesson-history'
import { assertLegacyPurgeHasNoCanonicalLearners } from '../../src/infrastructure/persistence/drizzle/canonical-learner-profile'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { assertLearningFactProvenance } from '../../src/infrastructure/persistence/drizzle/learning-fact-provenance'
import {
  DrizzleLessonHistoryClassificationRepository,
  lessonHistoryDecisionView,
} from '../../src/infrastructure/persistence/drizzle/learning-history-classification.repository'
import { DrizzleLessonHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/learning-history-plan.repository'
import {
  DrizzleLessonHistoryPreviewReader,
  lessonHistoryIdentityHash,
} from '../../src/infrastructure/persistence/drizzle/learning-history-preview.reader'
import { readLearningLessonSubjects } from '../../src/infrastructure/persistence/drizzle/learning-lesson-subject'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  kidsJourneyEarned,
  learningHistoryDecisions,
  learningHistoryHeads,
  learningLessonSubjects,
  lessonEvidence,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleVideoPositionRepository } from '../../src/infrastructure/persistence/drizzle/video-position.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2026-12-02T12:00:00Z'),
  clock = () => new Date(base)
let opened: Awaited<ReturnType<typeof openAccessRightsDatabase>> | null = null
function current(): DbConnection {
  if (!opened) throw new Error('Banco ausente.')
  return opened.connection
}
/** Never `expect(promise).rejects` over a Drizzle transaction (CLAUDE.md of Members). */
const rejectionOf = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (cause: unknown) => cause,
  )

let range = 0
/** Each test owns a UUID range, so captures with `after` never see another test's subjects. */
function subjectRange() {
  const prefix = (++range).toString(16).padStart(8, '0')
  return {
    after: `${prefix}-0000-0000-0000-000000000000`,
    id: (n: number) => `${prefix}-0000-4000-8000-${n.toString(16).padStart(12, '0')}`,
  }
}

function proof(
  validUntil = base + 2000,
  role: 'admin' | 'superadmin' = 'admin',
): ResolvedStaffConversationAuthorization {
  return {
    state: 'resolved',
    request: { actor: { userId: randomUUID(), sessionId: randomUUID() }, action: 'manage' },
    role,
    userVersion: 3,
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(validUntil).toISOString(),
  }
}
const at = '2026-11-01T00:00:00.000001Z'
function learnerRecord(
  id: string,
  creator: string,
  options: { status?: 'active' | 'archived'; creationCreator?: string } = {},
): HistoryIdentityRecord {
  return {
    id,
    account: null,
    profile: {
      id,
      recordCreatorAccountId: creator,
      createdAt: at,
      status: options.status ?? 'active',
      detailsVersion: 1,
    },
    creation: {
      profileId: id,
      creatorAccountId: options.creationCreator ?? creator,
      requestId: randomUUID(),
      createdAt: at,
    },
  }
}
function adultRecord(
  id: string,
  options: { status?: 'active' | 'suspended'; removalMarked?: boolean } = {},
): HistoryIdentityRecord {
  return {
    id,
    account: {
      id,
      createdAt: at,
      status: options.status ?? 'active',
      version: 0,
      removalMarked: options.removalMarked ?? false,
    },
    profile: null,
    creation: null,
  }
}
function sameRecord(id: string): HistoryIdentityRecord {
  const adult = adultRecord(id),
    learner = learnerRecord(id, id)
  return { id, account: adult.account, profile: learner.profile, creation: learner.creation }
}
function inspectionFor(
  operator: ResolvedStaffConversationAuthorization,
  records: HistoryIdentityRecord[],
): HistoryIdentityInspection {
  return {
    request: { actor: operator.request.actor, ids: records.map((row) => row.id) },
    operator,
    records,
    snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
  }
}

async function lesson(audience: 'kids' | 'adult', learner: 'child' | 'parents' = 'child') {
  const courseId = randomUUID(),
    moduleId = randomUUID(),
    lessonId = randomUUID(),
    blockId = randomUUID(),
    baselineId = `baseline-${randomUUID()}`,
    sql = current().sql
  await sql`insert into members.courses (id, slug, title, audience, learner, status, created_at, updated_at)
    values (${courseId}, ${`history-${courseId}`}, 'Curso', ${audience}, ${learner}, 'published', now(), now())`
  await sql`insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
    values (${moduleId}, ${courseId}, 'Módulo', 0, now(), now())`
  await sql`insert into members.lessons (id, module_id, course_id, slug, title, sort_order, is_published, created_at, updated_at)
    values (${lessonId}, ${moduleId}, ${courseId}, ${`lesson-${lessonId}`}, 'Aula', 0, true, now(), now())`
  await sql`insert into members.lesson_blocks (id, lesson_id, kind, content, content_revision, sort_order)
    values (${blockId}, ${lessonId}, 'coming_soon', ${JSON.stringify({ kind: 'coming_soon' })}::jsonb, ${'a'.repeat(32)}, 0)`
  await sql`insert into members.studio_lesson_baselines (id, block_id, lesson_id, course_id, configuration)
    values (${baselineId}, ${blockId}, ${lessonId}, ${courseId}, ${JSON.stringify({})}::jsonb)`
  return { courseId, lessonId, blockId, baselineId }
}

/** One row in each of the eleven sources; evidence and submission keep `account_id` NULL. */
async function allFacts(
  userId: string,
  account: string,
  target: Awaited<ReturnType<typeof lesson>>,
  nullable: string | null = null,
) {
  const sql = current().sql,
    { courseId, lessonId, blockId, baselineId } = target
  // Jornada única: fato antigo leva o tipo que a 0243 daria (público do curso); a classificação
  // da equipe o reescreve junto com o vínculo.
  const [{ factKind } = { factKind: 'adult_account' }] = await sql<{ factKind: string }[]>`
    select case when audience = 'kids' and learner = 'child' then 'learner_profile'
      else 'adult_account' end as "factKind" from members.courses where id = ${courseId}`
  await sql`insert into members.lesson_section_progress (user_id, account_id, lesson_id, section_id, revision, subject_kind)
    values (${userId}, ${account}, ${lessonId}, ${randomUUID()}, 'r1', ${factKind})`
  await sql`insert into members.lesson_evidence (id, user_id, account_id, lesson_id, kind, revision, payload, created_at, subject_kind)
    values (${randomUUID()}, ${userId}, ${nullable}, ${lessonId}, 'section_project', 'r1', ${JSON.stringify({ results: [] })}::jsonb, now(), ${factKind})`
  await sql`insert into members.lesson_navigation (user_id, account_id, lesson_id, section_id, updated_at, subject_kind)
    values (${userId}, ${account}, ${lessonId}, ${randomUUID()}, now(), ${factKind})`
  await sql`insert into members.lesson_block_progress (user_id, account_id, lesson_id, block_id, revision, updated_at, subject_kind)
    values (${userId}, ${account}, ${lessonId}, ${blockId}, 'r1', now(), ${factKind})`
  await sql`insert into members.learning_attempts (id, user_id, account_id, lesson_id, block_id, revision, answers, hints_used, result, created_at, subject_kind)
    values (${randomUUID()}, ${userId}, ${account}, ${lessonId}, ${blockId}, 'r1', ${JSON.stringify({})}::jsonb, 0, ${JSON.stringify({})}::jsonb, now(), ${factKind})`
  await sql`insert into members.lesson_completions (id, user_id, lesson_id, course_id, completed_at, subject_kind)
    values (${randomUUID()}, ${userId}, ${lessonId}, ${courseId}, now(), ${factKind})`
  await sql`insert into members.lesson_progress (id, user_id, lesson_id, course_id, updated_at, subject_kind)
    values (${randomUUID()}, ${userId}, ${lessonId}, ${courseId}, now(), ${factKind})`
  await sql`insert into members.quiz_attempts (id, user_id, lesson_id, block_id, course_id, score, passed, answers, created_at, subject_kind)
    values (${randomUUID()}, ${userId}, ${lessonId}, ${blockId}, ${courseId}, 1, true, ${JSON.stringify({})}::jsonb, now(), ${factKind})`
  await sql`insert into members.studio_submissions (id, user_id, account_id, block_id, lesson_id, course_id, project, submitted_at, subject_kind)
    values (${randomUUID()}, ${userId}, ${nullable}, ${blockId}, ${lessonId}, ${courseId}, ${JSON.stringify({})}::jsonb, now(), ${factKind})`
  await sql`insert into members.gallery_copy_attempts (generation, account_id, user_id, block_id, snapshot, created_at, expires_at, not_before, subject_kind)
    values (${randomUUID()}, ${account}, ${userId}, ${blockId}, ${JSON.stringify({})}::jsonb, now(), now() + interval '1 hour', now(), ${factKind})`
  await sql`insert into members.studio_lesson_bindings (user_id, account_id, block_id, baseline_id, subject_kind)
    values (${userId}, ${account}, ${blockId}, ${baselineId}, ${factKind})`
}

function command(
  plan: LessonHistoryPlan,
  subjectId: string,
  record: HistoryIdentityRecord,
  decision: ClassifyLessonHistory['decision'],
  overrides: Partial<ClassifyLessonHistory> = {},
): ClassifyLessonHistory {
  const item = plan.items.find((row) => row.subjectId === subjectId)
  if (!item) throw new Error('Sujeito fora da captura.')
  return {
    id: randomUUID(),
    planId: plan.id,
    subjectId,
    expectedPlanHash: plan.sourceHash,
    expectedSourceHash: item.sourceHash,
    expectedIdentityHash: lessonHistoryIdentityHash(record),
    replaces: null,
    reason: 'Histórico de aulas conferido nas fontes e no curso atual.',
    confirmLearnerHistory: false,
    decision,
    ...overrides,
  }
}
const learnerDecision = (lessonIds: string[]): ClassifyLessonHistory['decision'] => ({
  state: 'classified',
  basis: 'reviewed_lesson_history',
  assignments: [{ subjectKind: 'learner_profile', lessonIds }],
})
const adultDecision = (lessonIds: string[]): ClassifyLessonHistory['decision'] => ({
  state: 'classified',
  basis: 'reviewed_lesson_history',
  assignments: [{ subjectKind: 'adult_account', lessonIds }],
})

const plans = () => new DrizzleLessonHistoryPlanRepository(current().db, clock),
  previews = () => new DrizzleLessonHistoryPreviewReader(current().db, clock),
  classifier = (now: () => Date = clock) =>
    new DrizzleLessonHistoryClassificationRepository(current().db, now)

async function capture(after: string, limit: number, operator = proof()) {
  return (
    await plans().capture(operator, {
      id: randomUUID(),
      after,
      limit,
      reason: 'Captura do histórico de aulas.',
    })
  ).plan
}
async function counts(table: 'bindings' | 'decisions', subjectId: string) {
  if (table === 'bindings')
    return (
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, subjectId))
    ).length
  return (
    await current()
      .db.select()
      .from(learningHistoryDecisions)
      .where(eq(learningHistoryDecisions.subjectId, subjectId))
  ).length
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'classificação do histórico de aulas no PostgreSQL real',
  () => {
    beforeAll(async () => {
      opened = await openAccessRightsDatabase()
    }, 180_000)
    afterAll(async () => {
      await opened?.close()
    })

    test('captura limita a coorte por UUID, resume as onze fontes, exclui pares vinculados e repete pelo nonce', async () => {
      const r = subjectRange(),
        kids = await lesson('kids'),
        other = await lesson('kids'),
        [a, b, c] = [r.id(1), r.id(2), r.id(3)],
        creator = randomUUID()
      await allFacts(a, creator, kids)
      await allFacts(a, creator, other)
      await allFacts(b, creator, kids)
      await allFacts(c, creator, kids)
      await current().db.insert(learningLessonSubjects).values({
        subjectId: a,
        lessonId: other.lessonId,
        subjectKind: 'learner_profile',
        creatorAccountSnapshotId: creator,
        createdAt: clock(),
      })
      const operator = proof(),
        cmd = { id: randomUUID(), after: r.after, limit: 2, reason: 'Primeira coorte.' },
        first = await plans().capture(operator, cmd)
      expect(first.state).toBe('recorded')
      expect(first.plan.items.map((row) => row.subjectId)).toEqual([a, b])
      expect(first.plan.upperBound).toBe(b)
      const lessonA = first.plan.items[0]?.lessons
      expect(lessonA?.map((row) => row.lessonId)).toEqual([kids.lessonId])
      expect(lessonA?.[0]?.counts).toEqual({
        lessonSectionProgress: 1,
        lessonEvidence: 1,
        lessonNavigation: 1,
        lessonBlockProgress: 1,
        learningAttempts: 1,
        lessonCompletions: 1,
        lessonProgress: 1,
        quizAttempts: 1,
        studioSubmissions: 1,
        galleryCopyAttempts: 1,
        studioLessonBindings: 1,
      })
      expect(lessonA?.[0]?.nullProvenance).toEqual({ lessonEvidence: 1, studioSubmissions: 1 })
      expect(lessonA?.[0]?.provenanceAccounts).toEqual([creator])
      const replay = await plans().capture(operator, cmd)
      expect(replay.state).toBe('replayed')
      expect(replay.plan).toEqual(first.plan)
      expect(await rejectionOf(plans().capture(operator, { ...cmd, limit: 3 }))).toBeInstanceOf(
        Error,
      )
      const next = await capture(b, 5)
      expect(next.items.map((row) => row.subjectId)).toContain(c)
      expect(await plans().read(proof(), first.plan.id)).toEqual(first.plan)
    })

    test('captura e leitura exigem conta administrativa atual dentro da janela', async () => {
      const r = subjectRange(),
        staff = { ...proof(), role: 'staff' as const }
      expect(
        await rejectionOf(
          plans().capture(staff, {
            id: randomUUID(),
            after: r.after,
            limit: 1,
            reason: 'Sem papel.',
          }),
        ),
      ).toBeInstanceOf(Error)
      const expired = new DrizzleLessonHistoryPlanRepository(
        current().db,
        () => new Date(base + 5000),
      )
      expect(
        await rejectionOf(
          expired.capture(proof(), {
            id: randomUUID(),
            after: r.after,
            limit: 1,
            reason: 'Vencida.',
          }),
        ),
      ).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
    })

    test('prévia: criança canônica excluída vai para revisão; cerca adulta é conferida por pessoa', async () => {
      // Review 3075ad251: a deleted canonical learner was proposed and every apply was refused.
      const r = subjectRange(),
        kids = await lesson('kids'),
        adult = await lesson('adult'),
        creator = randomUUID(),
        deleted = r.id(1),
        openAdult = r.id(2),
        fencedAdult = r.id(3)
      await allFacts(deleted, creator, kids)
      await allFacts(openAdult, openAdult, adult)
      await allFacts(fencedAdult, fencedAdult, adult)
      await current()
        .db.insert(canonicalLearnerProfiles)
        .values({
          profileId: deleted,
          creatorAccountSnapshotId: creator,
          createdAt: new Date(base - 60_000),
          deletedAt: new Date(base - 30_000),
        })
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: fencedAdult, createdAt: new Date(base - 1000) })
      const plan = await capture(r.after, 3),
        records = new Map<string, HistoryIdentityRecord>([
          [deleted, learnerRecord(deleted, creator)],
          [openAdult, adultRecord(openAdult)],
          [fencedAdult, adultRecord(fencedAdult)],
        ]),
        preview = await previews().preview(
          inspectionFor(
            proof(),
            plan.items.map((row) => records.get(row.subjectId) as HistoryIdentityRecord),
          ),
          plan.id,
        ),
        by = (id: string) => preview.subjects.find((row) => row.subjectId === id)
      expect(by(deleted)?.identityCase).toBe('learner_conflict')
      expect(by(deleted)?.proposal).toEqual({ state: 'needs_review' })
      expect(by(openAdult)?.identityCase).toBe('adult_only')
      expect(by(fencedAdult)?.identityCase).toBe('adult_fenced')
      expect(preview.totals.familiesGated).toBe(0)
    })

    test('prévia propõe cada caso de identidade, bloqueia aula de outro espaço e proveniência divergente', async () => {
      const r = subjectRange(),
        kids = await lesson('kids'),
        adult = await lesson('adult'),
        parents = await lesson('kids', 'parents'),
        creator = randomUUID(),
        learner = r.id(1),
        adultId = r.id(2),
        same = r.id(3),
        archived = r.id(4),
        divergentCreator = r.id(5),
        conflict = r.id(6),
        foreign = r.id(7),
        removal = r.id(8)
      await allFacts(learner, creator, kids)
      await allFacts(learner, creator, adult)
      await allFacts(adultId, adultId, adult)
      await allFacts(adultId, adultId, parents)
      await allFacts(same, same, kids)
      await allFacts(same, same, adult)
      await allFacts(archived, creator, kids)
      await allFacts(divergentCreator, creator, kids)
      await allFacts(conflict, creator, kids)
      await allFacts(foreign, randomUUID(), kids)
      await allFacts(removal, removal, adult)
      await current().db.insert(kidsJourneyEarned).values({
        userId: conflict,
        accountId: randomUUID(),
        level: 'noob',
        capabilities: [],
        policyVersion: 1,
        updatedAt: clock(),
      })
      const plan = await capture(r.after, 8),
        operator = proof(),
        records = new Map<string, HistoryIdentityRecord>([
          [learner, learnerRecord(learner, creator)],
          [adultId, adultRecord(adultId)],
          [same, sameRecord(same)],
          [archived, learnerRecord(archived, creator, { status: 'archived' })],
          [
            divergentCreator,
            learnerRecord(divergentCreator, creator, { creationCreator: randomUUID() }),
          ],
          [conflict, learnerRecord(conflict, creator)],
          [foreign, learnerRecord(foreign, creator)],
          [removal, adultRecord(removal, { removalMarked: true })],
        ]),
        inspection = inspectionFor(
          operator,
          plan.items.map((row) => records.get(row.subjectId) as HistoryIdentityRecord),
        ),
        preview = await previews().preview(inspection, plan.id),
        by = (id: string) => preview.subjects.find((row) => row.subjectId === id)
      expect(by(learner)?.identityCase).toBe('learner_only')
      expect(by(learner)?.proposal).toEqual({
        state: 'classified',
        assignments: [{ subjectKind: 'learner_profile', lessonIds: [kids.lessonId] }],
      })
      expect(by(learner)?.lessons.find((row) => row.lessonId === adult.lessonId)?.blockers).toEqual(
        ['course_mismatch'],
      )
      expect(by(adultId)?.identityCase).toBe('adult_only')
      expect(by(adultId)?.proposal.state).toBe('classified')
      // Kids course for parents is not a child lesson: the adult namespace fits it.
      expect(by(adultId)?.lessons.every((row) => row.blockers.length === 0)).toBe(true)
      expect(by(same)?.identityCase).toBe('same_uuid')
      expect(by(same)?.proposal).toEqual({ state: 'needs_review' })
      expect(
        by(same)
          ?.lessons.map((row) => row.suggestedKind)
          .sort(),
      ).toEqual(['adult_account', 'learner_profile'])
      expect(by(archived)?.identityCase).toBe('inactive')
      expect(by(divergentCreator)?.identityCase).toBe('creator_divergent')
      expect(by(conflict)?.identityCase).toBe('learner_conflict')
      expect(by(foreign)?.lessons[0]?.blockers).toEqual(['divergent_provenance'])
      expect(by(foreign)?.proposal).toEqual({ state: 'needs_review' })
      expect(by(removal)?.identityCase).toBe('removal_marked')
      expect(preview.totals.familiesGated).toBe(1)
      expect(preview.totals.fills).toEqual({ lessonEvidence: 3, studioSubmissions: 3 })
      expect(by(learner)?.identityHash).toBe(
        lessonHistoryIdentityHash(records.get(learner) as HistoryIdentityRecord),
      )
      // Preview never writes.
      expect(await counts('bindings', learner)).toBe(0)
      expect(
        (
          await current()
            .db.select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, learner))
        ).length,
      ).toBe(0)
    })

    test('criança só com gate explícito; aplicação vincula as onze fontes, preenche NULL e libera o leitor nativo', async () => {
      const r = subjectRange(),
        kids = await lesson('kids'),
        creator = randomUUID(),
        learner = r.id(1)
      await allFacts(learner, creator, kids)
      const plan = await capture(r.after, 1),
        record = learnerRecord(learner, creator),
        identity = {
          kind: 'learner_profile' as const,
          profileId: learner,
          creatorAccountSnapshotId: creator,
        }
      expect(
        await rejectionOf(
          current().db.transaction((tx) =>
            readLearningLessonSubjects(tx, identity, [kids.lessonId]),
          ),
        ),
      ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
      const operator = proof(),
        gateless = command(plan, learner, record, learnerDecision([kids.lessonId]))
      expect(
        await rejectionOf(classifier().classify(inspectionFor(operator, [record]), gateless)),
      ).toBeInstanceOf(LessonHistoryLearnerGateRequiredError)
      expect(await counts('decisions', learner)).toBe(0)
      const confirmed = { ...gateless, id: randomUUID(), confirmLearnerHistory: true },
        result = await classifier().classify(inspectionFor(operator, [record]), confirmed)
      expect(result.state).toBe('recorded')
      expect(result.decision.learnerGate).toBe(true)
      expect(result.decision.creatorAccountSnapshotId).toBe(creator)
      expect(result.decision.effects).toHaveLength(1)
      const effect = result.decision.effects[0]
      expect(effect?.filled).toEqual({ lessonEvidence: 1, studioSubmissions: 1 })
      expect(effect?.beforeHash).toBe(plan.items[0]?.lessons[0]?.sourceHash as string)
      expect(effect?.afterHash).not.toBe(effect?.beforeHash)
      const evidence = await current()
        .db.select({ accountId: lessonEvidence.accountId })
        .from(lessonEvidence)
        .where(eq(lessonEvidence.userId, learner))
      expect(evidence.map((row) => row.accountId)).toEqual([creator])
      const submissions = await current()
        .db.select({ accountId: studioSubmissions.accountId })
        .from(studioSubmissions)
        .where(eq(studioSubmissions.userId, learner))
      expect(submissions.map((row) => row.accountId)).toEqual([creator])
      const [canonical] = await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, learner))
      expect(canonical?.creatorAccountSnapshotId).toBe(creator)
      // Native reader and provenance guard accept the subject now.
      const bindings = await current().db.transaction(async (tx) => {
        const rows = await readLearningLessonSubjects(tx, identity, [kids.lessonId])
        await assertLearningFactProvenance(tx, identity, [kids.lessonId])
        return rows
      })
      expect(bindings.get(kids.lessonId)?.subjectKind).toBe('learner_profile')
      const [head] = await current()
        .db.select()
        .from(learningHistoryHeads)
        .where(eq(learningHistoryHeads.subjectId, learner))
      expect(head?.decisionId).toBe(confirmed.id)
      // Legacy deletion of the family is refused once the canonical child exists.
      expect(
        await rejectionOf(
          current().db.transaction((tx) =>
            assertLegacyPurgeHasNoCanonicalLearners(tx, creator, []),
          ),
        ),
      ).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
      // Replay with the same nonce returns the stored decision; a changed field conflicts.
      const replay = await classifier().classify(inspectionFor(operator, [record]), confirmed)
      expect(replay.state).toBe('replayed')
      expect(replay.decision).toEqual(result.decision)
      expect(
        await rejectionOf(
          classifier().classify(inspectionFor(operator, [record]), {
            ...confirmed,
            reason: `${confirmed.reason} Outro motivo.`,
          }),
        ),
      ).toBeInstanceOf(HistoryClassificationConflictError)
      // A bound fact never changes owner: adult over the same lesson conflicts.
      const adultSame = sameRecord(learner)
      expect(
        await rejectionOf(
          classifier().classify(
            inspectionFor(operator, [adultSame]),
            command(plan, learner, adultSame, adultDecision([kids.lessonId]), {
              replaces: confirmed.id,
            }),
          ),
        ),
      ).toBeInstanceOf(HistoryClassificationConflictError)
    })

    test('adulto vincula só o próprio espaço; cerca adulta exige revisão e nada persiste', async () => {
      const r = subjectRange(),
        adult = await lesson('adult'),
        open = r.id(1),
        fenced = r.id(2)
      await allFacts(open, open, adult)
      await allFacts(fenced, fenced, adult)
      const plan = await capture(r.after, 2),
        operator = proof(),
        openRecord = adultRecord(open),
        fencedRecord = adultRecord(fenced)
      const result = await classifier().classify(
        inspectionFor(operator, [openRecord, fencedRecord]),
        command(plan, open, openRecord, adultDecision([adult.lessonId])),
      )
      expect(result.decision.learnerGate).toBe(false)
      expect(result.decision.creatorAccountSnapshotId).toBeNull()
      const [binding] = await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, open))
      expect(binding?.subjectKind).toBe('adult_account')
      expect(binding?.creatorAccountSnapshotId).toBe(open)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: fenced, createdAt: clock() })
      expect(
        await rejectionOf(
          classifier().classify(
            inspectionFor(operator, [openRecord, fencedRecord]),
            command(plan, fenced, fencedRecord, adultDecision([adult.lessonId])),
          ),
        ),
      ).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      expect(await counts('bindings', fenced)).toBe(0)
      expect(await counts('decisions', fenced)).toBe(0)
    })

    test('aula de curso adulto para criança e proveniência divergente exigem revisão sem efeito parcial', async () => {
      const r = subjectRange(),
        kids = await lesson('kids'),
        adult = await lesson('adult'),
        creator = randomUUID(),
        learner = r.id(1),
        foreign = r.id(2)
      await allFacts(learner, creator, kids)
      await allFacts(learner, creator, adult)
      await allFacts(foreign, randomUUID(), kids)
      const plan = await capture(r.after, 2),
        operator = proof(),
        record = learnerRecord(learner, creator),
        foreignRecord = learnerRecord(foreign, creator),
        inspection = inspectionFor(operator, [record, foreignRecord])
      expect(
        await rejectionOf(
          classifier().classify(
            inspection,
            command(plan, learner, record, learnerDecision([kids.lessonId, adult.lessonId]), {
              confirmLearnerHistory: true,
            }),
          ),
        ),
      ).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      expect(await counts('bindings', learner)).toBe(0)
      expect(
        (
          await current()
            .db.select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, learner))
        ).length,
      ).toBe(0)
      expect(
        (
          await current()
            .db.select({ accountId: lessonEvidence.accountId })
            .from(lessonEvidence)
            .where(eq(lessonEvidence.userId, learner))
        ).every((row) => row.accountId === null),
      ).toBe(true)
      expect(
        await rejectionOf(
          classifier().classify(
            inspection,
            command(plan, foreign, foreignRecord, learnerDecision([kids.lessonId]), {
              confirmLearnerHistory: true,
            }),
          ),
        ),
      ).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      expect(await counts('bindings', foreign)).toBe(0)
    })

    test('UUID igual escolhe espaço por grupo de aulas, com gate só para a parte infantil', async () => {
      const r = subjectRange(),
        kids = await lesson('kids'),
        adult = await lesson('adult'),
        same = r.id(1)
      await allFacts(same, same, kids)
      await allFacts(same, same, adult)
      const plan = await capture(r.after, 1),
        operator = proof(),
        record = sameRecord(same),
        result = await classifier().classify(
          inspectionFor(operator, [record]),
          command(
            plan,
            same,
            record,
            {
              state: 'classified',
              basis: 'reviewed_lesson_history',
              assignments: [
                { subjectKind: 'learner_profile', lessonIds: [kids.lessonId] },
                { subjectKind: 'adult_account', lessonIds: [adult.lessonId] },
              ],
            },
            { confirmLearnerHistory: true },
          ),
        )
      expect(result.decision.effects).toHaveLength(2)
      const rows = await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, same))
      expect(Object.fromEntries(rows.map((row) => [row.lessonId, row.subjectKind]))).toEqual({
        [kids.lessonId]: 'learner_profile',
        [adult.lessonId]: 'adult_account',
      })
    })

    test('CAS do head, needs_review sem efeito, fonte alterada e janela vencida desfazem tudo', async () => {
      const r = subjectRange(),
        kids = await lesson('kids'),
        creator = randomUUID(),
        learner = r.id(1)
      await allFacts(learner, creator, kids)
      const plan = await capture(r.after, 1),
        operator = proof(),
        record = learnerRecord(learner, creator),
        review = command(plan, learner, record, { state: 'needs_review' }),
        reviewed = await classifier().classify(inspectionFor(operator, [record]), review)
      expect(reviewed.decision.state).toBe('needs_review')
      expect(reviewed.decision.effects).toEqual([])
      expect(await counts('bindings', learner)).toBe(0)
      const stale = command(plan, learner, record, learnerDecision([kids.lessonId]), {
        confirmLearnerHistory: true,
      })
      expect(
        await rejectionOf(classifier().classify(inspectionFor(operator, [record]), stale)),
      ).toBeInstanceOf(HistoryClassificationConflictError)
      // Source changed after capture: one more legacy fact for the lesson.
      await current()
        .sql`insert into members.lesson_completions (id, user_id, lesson_id, course_id, completed_at, subject_kind)
        values (${randomUUID()}, ${learner}, ${kids.lessonId}, ${kids.courseId}, now(), 'learner_profile') on conflict do nothing`
      await current()
        .sql`insert into members.lesson_evidence (id, user_id, account_id, lesson_id, kind, revision, payload, created_at, subject_kind)
        values (${randomUUID()}, ${learner}, null, ${kids.lessonId}, 'section_project', 'r2', ${JSON.stringify({ results: [] })}::jsonb, now(), 'learner_profile')`
      expect(
        await rejectionOf(
          classifier().classify(inspectionFor(operator, [record]), {
            ...stale,
            id: randomUUID(),
            replaces: review.id,
          }),
        ),
      ).toBeInstanceOf(HistoryClassificationConflictError)
      expect(await counts('bindings', learner)).toBe(0)
      // Fresh capture; window expires during the transaction: everything rolls back.
      const again = await capture(r.after, 1),
        calls = { n: 0 },
        late = () => new Date(base + (++calls.n > 6 ? 5000 : 0)),
        expiring = command(again, learner, record, learnerDecision([kids.lessonId]), {
          confirmLearnerHistory: true,
          replaces: review.id,
        })
      const failure = await rejectionOf(
        classifier(late).classify(inspectionFor(operator, [record]), expiring),
      )
      expect(
        failure instanceof StaffConversationAuthorityUnavailableError ||
          failure instanceof HistoryIdentitySourceUnavailableError,
      ).toBe(true)
      expect(await counts('bindings', learner)).toBe(0)
      expect(
        (
          await current()
            .db.select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, learner))
        ).length,
      ).toBe(0)
      const ok = await classifier().classify(inspectionFor(operator, [record]), {
        ...expiring,
        id: randomUUID(),
      })
      expect(ok.decision.effects[0]?.filled).toEqual({ lessonEvidence: 2, studioSubmissions: 1 })
    })

    test.each([
      'assignment',
      'effect-hash',
      'effect-duplicate',
      'actor-version',
    ] as const)('recibo alterado em %s é recusado na leitura e no replay', async (change) => {
      const r = subjectRange(),
        learner = r.id(1),
        creator = randomUUID(),
        first = await lesson('kids'),
        second = await lesson('kids')
      await allFacts(learner, creator, first)
      await allFacts(learner, creator, second)
      const plan = await capture(r.after, 1),
        operator = proof(),
        record = learnerRecord(learner, creator),
        inspection = inspectionFor(operator, [record]),
        input = command(plan, learner, record, learnerDecision([first.lessonId, second.lessonId]), {
          confirmLearnerHistory: true,
        })
      await classifier().classify(inspection, input)
      if (change === 'assignment')
        await current()
          .sql`update members.learning_history_decisions set assignments=jsonb_set(assignments,'{0,lessonIds,0}',to_jsonb(${randomUUID()}::text)) where id=${input.id}`
      if (change === 'effect-hash')
        await current()
          .sql`update members.learning_history_decisions set effects=jsonb_set(effects,'{0,afterHash}',to_jsonb(${'f'.repeat(64)}::text)) where id=${input.id}`
      if (change === 'effect-duplicate')
        await current()
          .sql`update members.learning_history_decisions set effects=jsonb_build_array(effects->0,effects->0) where id=${input.id}`
      if (change === 'actor-version')
        await current()
          .sql`update members.learning_history_decisions set actor_version=actor_version+1 where id=${input.id}`
      const [row] = await current()
        .db.select()
        .from(learningHistoryDecisions)
        .where(eq(learningHistoryDecisions.id, input.id))
      if (!row) throw new Error('Decisão ausente')
      expect(() => lessonHistoryDecisionView(row)).toThrow(HistoryClassificationConflictError)
      expect(await rejectionOf(classifier().classify(inspection, input))).toBeInstanceOf(
        HistoryClassificationConflictError,
      )
    })

    test.each([
      false,
      true,
    ])('writer real durante binding não vira baseline (origem preenchida=%s)', async (alreadyFilled) => {
      const r = subjectRange(),
        learner = r.id(1),
        creator = randomUUID(),
        target = await lesson('kids')
      await allFacts(learner, creator, target, alreadyFilled ? creator : null)
      const plan = await capture(r.after, 1),
        operator = proof(),
        record = learnerRecord(learner, creator),
        input = command(plan, learner, record, learnerDecision([target.lessonId]), {
          confirmLearnerHistory: true,
        }),
        lock = `history-binding-test:${randomUUID()}`,
        blocker = await current().sql.reserve()
      let work: Promise<unknown> | undefined
      let held = false
      try {
        const [session] = await blocker`select pg_backend_pid() as pid`
        if (!session) throw new Error('Sessão ausente')
        await blocker`select pg_advisory_lock(hashtextextended(${lock},0))`
        held = true
        await current().sql.unsafe(
          `create function members.history_binding_test_pause() returns trigger language plpgsql as $$begin perform pg_advisory_xact_lock(hashtextextended('${lock}',0));return new;end$$`,
        )
        await current().sql.unsafe(
          `create trigger history_binding_test_pause before insert on members.learning_lesson_subjects for each row when (new.subject_id='${learner}'::uuid) execute function members.history_binding_test_pause()`,
        )
        work = rejectionOf(classifier().classify(inspectionFor(operator, [record]), input))
        const deadline = Date.now() + 1500
        let observed = false
        while (Date.now() < deadline) {
          const [waiting] = await current()
            .sql`select exists(select 1 from pg_stat_activity where datname=current_database() and ${session.pid}=any(pg_blocking_pids(pid)) and query like '%learning_lesson_subjects%') as present`
          if (waiting?.present) {
            observed = true
            break
          }
          await Bun.sleep(5)
        }
        if (!observed) throw new Error('INSERT não alcançou a barreira SQL')
        const writer = new DrizzleVideoPositionRepository(current().db)
        await writer.upsert(
          learner,
          target.lessonId,
          target.courseId,
          95,
          clock(),
          'learner_profile',
        )
        await blocker`select pg_advisory_unlock(hashtextextended(${lock},0))`
        held = false
        expect(await work).toBeInstanceOf(HistoryClassificationConflictError)
        expect(await writer.findPosition(learner, target.lessonId, 'learner_profile')).toBe(95)
        expect(await counts('bindings', learner)).toBe(0)
        expect(await counts('decisions', learner)).toBe(0)
        const [row] = await current()
          .sql`select account_id from members.lesson_evidence where user_id=${learner} and lesson_id=${target.lessonId}`
        expect(row?.account_id).toBe(alreadyFilled ? creator : null)
        expect(
          (
            await current()
              .db.select()
              .from(canonicalLearnerProfiles)
              .where(eq(canonicalLearnerProfiles.profileId, learner))
          ).length,
        ).toBe(0)
      } finally {
        if (held) await blocker`select pg_advisory_unlock(hashtextextended(${lock},0))`
        await work
        await current().sql.unsafe(
          'drop trigger if exists history_binding_test_pause on members.learning_lesson_subjects',
        )
        await current().sql.unsafe('drop function if exists members.history_binding_test_pause()')
        blocker.release()
      }
    })

    test('cobertura conta pares sem binding por fonte e as decisões vigentes', async () => {
      const before = await plans().coverage(proof()),
        r = subjectRange(),
        kids = await lesson('kids'),
        creator = randomUUID(),
        learner = r.id(1)
      await allFacts(learner, creator, kids)
      const during = await plans().coverage(proof())
      expect(during.unboundSubjects).toBe(before.unboundSubjects + 1)
      expect(during.unboundLessons).toBe(before.unboundLessons + 1)
      expect(during.bySource.galleryCopyAttempts).toBe(before.bySource.galleryCopyAttempts + 1)
      expect(during.bySource.studioLessonBindings).toBe(before.bySource.studioLessonBindings + 1)
      const plan = await capture(r.after, 1),
        record = learnerRecord(learner, creator)
      await classifier().classify(
        inspectionFor(proof(), [record]),
        command(plan, learner, record, learnerDecision([kids.lessonId]), {
          confirmLearnerHistory: true,
        }),
      )
      const after = await plans().coverage(proof())
      expect(after.unboundSubjects).toBe(before.unboundSubjects)
      expect(after.heads.classified).toBe(during.heads.classified + 1)
      expect(after.bySource.lessonEvidence).toBe(before.bySource.lessonEvidence)
    })
  },
)
