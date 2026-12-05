import type {
  CreatorMasteryJourneyFacts,
  KidsCourseMilestone,
  KidsJourneyCourseFact,
  KidsJourneyEarned,
  KidsJourneyPolicy,
  KidsJourneyView,
} from '@sistemazero/core/journey'
import type { FamilyLearnerMaterializationCommand } from '@sistemazero/core/profile-admission'
import type { LearnerMaterializationV2Command } from '@sistemazero/core/profile-admission/materialization-v2'
import type { CourseLevel, CourseTrack } from '../course/course'

/** Authenticated account ownership; pedagogical rights belong to the profile. */
export interface KidsJourneyOwner {
  userId: string
  accountId: string | null
}

export interface KidsJourneyProfileState {
  journey: KidsJourneyView
  milestones: readonly KidsCourseMilestone[]
}

/** Raw tags are needed for field-by-field fallback of pre-snapshot XP events. */
export interface KidsJourneyCatalogCourse extends KidsJourneyCourseFact {
  level: CourseLevel
  track: CourseTrack
}

export interface KidsJourneyPolicyRecord {
  phase: 'initializing' | 'published'
  version: number
  policy: KidsJourneyPolicy
  updatedAt: Date
}

export interface KidsJourneyEarnedRecord extends KidsJourneyOwner {
  earned: KidsJourneyEarned
  policyVersion: number
  updatedAt: Date
}

export interface KidsJourneyProfileSnapshot extends KidsJourneyOwner {
  masteryFacts?: CreatorMasteryJourneyFacts
  /** Members earned row exists; this is not Auth admission/session authorization. */
  registered: boolean
  milestones: readonly KidsCourseMilestone[]
  earned: KidsJourneyEarned
}

/** One consistent database snapshot, with no reconciliation/write side effects. */
export interface KidsJourneySnapshot {
  policy: KidsJourneyPolicyRecord
  catalog: readonly KidsJourneyCatalogCourse[]
  profiles: ReadonlyMap<string, KidsJourneyProfileSnapshot>
}

export const KIDS_JOURNEY_PREPARATION_STATUSES = [
  'capturing',
  'preparing',
  'ready',
  'stale',
  'published',
] as const
export type KidsJourneyPreparationStatus = (typeof KIDS_JOURNEY_PREPARATION_STATUSES)[number]

/** Durable Auth UUID work bound/cursor; null means the authoritative capture has not started. */
export interface KidsJourneyAuthCapture {
  upperBound: string | null
  cursor: string | null
}

export interface KidsJourneyPreparation {
  id: string
  expectedVersion: number
  sourcePolicy: KidsJourneyPolicy
  candidatePolicy: KidsJourneyPolicy
  draftHash: string
  catalogHash: string
  cohortHash: string | null
  origin: 'seed' | 'configuration'
  captureStage: 'auth' | 'members' | 'hashing' | 'done'
  captureCursor: string | null
  authCapture: KidsJourneyAuthCapture | null
  catalog: readonly KidsJourneyCatalogCourse[]
  /** UUID keyset, bounded at creation. Never a timestamp supplied by a client. */
  cursor: string | null
  upperBound: string | null
  processed: number
  status: KidsJourneyPreparationStatus
  actorKind: 'system' | 'user'
  actorId: string | null
  reason: string
  createdAt: Date
  updatedAt: Date
}

export interface KidsJourneyRevision extends KidsJourneyPolicyRecord {
  previousVersion: number
  preparationId: string
  actorKind: 'system' | 'user'
  actorId: string | null
  reason: string
  draftHash: string
  catalogHash: string
  cohortHash: string
}

export type KidsJourneyActor = { kind: 'system' } | { kind: 'user'; id: string }

export type KidsJourneyPreparationProgress =
  | { status: 'advanced'; preparation: KidsJourneyPreparation }
  | { status: 'conflict' | 'stale' | 'unowned' | 'missing' }

export interface KidsJourneyRepository {
  /** Provision once; missing after history or corruption is never repaired silently. */
  initializeSeed(): Promise<KidsJourneyPolicyRecord>
  createSeedPreparation(): Promise<KidsJourneyPreparation | null>
  /** Fix the Auth work bound once. A concurrent/replayed start returns the already captured envelope. */
  startSeedOwnerCapture(
    id: string,
    upperBound: string | null,
  ): Promise<KidsJourneyPreparation | null>
  /** ONE Auth owner per transaction; materialization and cursor CAS commit together. */
  appendSeedOwner(input: {
    preparationId: string
    expectedCursor: string | null
    owner: KidsJourneyOwner
  }): Promise<KidsJourneyPreparation | null>
  /** Internal orchestrator calls only after Auth returned done at this exact cursor. */
  sealSeedOwners(id: string, expectedCursor: string | null): Promise<KidsJourneyPreparation | null>
  /** One bounded Members-identity/hash page; no unbounded INSERT SELECT or aggregate. */
  advanceCapture(
    id: string,
    expectedStage: KidsJourneyPreparation['captureStage'],
    expectedCursor: string | null,
  ): Promise<KidsJourneyPreparation | null>
  /** Auth-only admission/reconciliation, persists even noob/empty; no normal visibility in V0. */
  initializeProfile(owner: KidsJourneyOwner): Promise<KidsJourneyPolicyRecord | null>
  initializeLearner(
    command: FamilyLearnerMaterializationCommand,
  ): Promise<Pick<KidsJourneyPolicyRecord, 'version'> | null>
  initializeLearnerV2(
    command: LearnerMaterializationV2Command,
  ): Promise<{ policyVersion: number } | null>
  /** Internal batch identity lookup from the materialized registry; never authorizes a session. */
  listOwners(profileIds: readonly string[]): Promise<readonly KidsJourneyOwner[]>
  readSnapshot(owners: readonly KidsJourneyOwner[]): Promise<KidsJourneySnapshot>
  /** Server-internal only; CAS + account fence + immutable owner + monotonic union. */
  freezeEarned(
    owner: KidsJourneyOwner,
    expectedVersion: number,
    earned: KidsJourneyEarned,
  ): Promise<'frozen' | 'conflict' | 'deleted'>
  createPreparation(input: {
    expectedVersion: number
    candidatePolicy: KidsJourneyPolicy
    actor: KidsJourneyActor
    reason: string
  }): Promise<KidsJourneyPreparation | null>
  getPreparation(id: string): Promise<KidsJourneyPreparation | null>
  /** Freeze exactly the next bounded owner under the outgoing policy, atomically with cursor. */
  advancePreparation(
    id: string,
    expectedCursor: string | null,
  ): Promise<KidsJourneyPreparationProgress>
  /** Low-level only: consumers must stay disconnected until the T3 award hook is deployed. */
  publishPrepared(input: {
    preparationId: string
    expectedVersion: number
    draftHash: string
    catalogHash: string
    cohortHash: string
    actor: KidsJourneyActor
  }): Promise<KidsJourneyPolicyRecord | null>
  listHistory(beforeVersion?: number, limit?: number): Promise<readonly KidsJourneyRevision[]>
}
