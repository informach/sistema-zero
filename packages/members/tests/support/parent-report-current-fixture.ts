/** Synthetic Auth/facts/receipt fixtures. Real Core projection/canonicalization; no SQL or email delivery. */
import { randomUUID } from 'node:crypto'
import { initialKidsJourneyPolicy, projectKidsJourney } from '@sistemazero/core/journey'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorizationRequest,
  ParentReportAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery'
import {
  canonicalParentReportCommand,
  canonicalParentReportScope,
  type ParentReportAcceptanceCommand,
  ParentReportAcceptanceReceiptSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  ParentReportAuthorizedChild,
  ParentReportAuthorizedRecipient,
} from '../../src/application/parent-report/parent-report-command'
import type { GuardianDashboardFacts } from '../../src/domain/ports/guardian-dashboard-reader.port'

export const REPORT_AT = Date.parse('2026-12-04T20:00:00.000Z')
export const REPORT_WEEK = 'w:2026-11-30'
export const REPORT_BIRTH = '2020-01-01T00:00:00.123456Z'
export function reportRecipient(accountId: string = randomUUID()): ParentReportAuthorizedRecipient {
  return {
    accountId,
    email: 'current-parent@example.invalid',
    name: 'Responsável atual',
    generationCreatedAt: REPORT_BIRTH,
  }
}
export function reportChild(profileId: string = randomUUID()) {
  return {
    identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
    generationCreatedAt: '2025-01-01T00:00:00.123457Z',
    name: 'Lia',
    authorizationVersion: 1,
    basis: 'guardian',
  } satisfies ParentReportAuthorizedChild
}
export function reportFacts(profileId: string): GuardianDashboardFacts {
  return {
    profileId,
    journey: {
      journey: projectKidsJourney({
        policy: initialKidsJourneyPolicy(),
        policyVersion: 1,
        catalog: [],
        milestones: [],
        earned: {
          level: 'noob',
          capabilities: [],
          courseAccess: { entry: [], expanded: [], reward: [] },
        },
      }),
      milestones: [],
    },
    gamification: null,
    badgesCount: 0,
    coursesInProgress: 0,
    coursesCompleted: 0,
    submissionsCount: 0,
    learningTopics: [],
    skills: { week: [], month: [], highlight: null },
    limits: { skills: false, topics: false },
    week: {
      xpEarned: 0,
      lessonsCompleted: 0,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
  }
}
export function reportAuthorization(
  request: ParentReportAuthorizationRequest,
  recipient: ParentReportAuthorizedRecipient,
  children: readonly ParentReportAuthorizedChild[],
) {
  const result = { state: 'authorized' as const, recipient, children }
  return ParentReportAuthorizationSchema.parse({
    source: 'auth-weekly-parent-report-v1',
    request,
    result,
    validUntil: request.window.validUntil,
    snapshotHash: sha256Hex(canonicalParentReportAuthorization({ request, result })),
  })
}
export function reportReceipt(command: ParentReportAcceptanceCommand, at = REPORT_AT) {
  return ParentReportAcceptanceReceiptSchema.parse({
    state: 'accepted',
    messageId: randomUUID(),
    intent: { guardian: command.guardian, weekKey: command.weekKey },
    intentKey: parentReportIntentKey(command),
    fingerprint: sha256Hex(canonicalParentReportCommand(command)),
    scopeFingerprint: sha256Hex(canonicalParentReportScope(command)),
    acceptedAt: new Date(at).toISOString(),
    admissionExpiresAt: parentReportWeekBounds(command.weekKey).to,
  })
}
