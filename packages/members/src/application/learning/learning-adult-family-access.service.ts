import { OwnRegularSessionScopeSchema } from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import type { FamilyAdultLicenseSelection } from '../../domain/access-rights/family-adult-license'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { FamilyAdultLicenseReader } from '../../domain/ports/family-adult-license-reader.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import type { LearningExecutionActor } from './learning-lesson-authorization'

/** Financial fallback only; the caller must first establish the current physical learner. */
export class LearningAdultFamilyAccessService {
  constructor(
    private readonly deps: {
      regular: OwnRegularSessionAuthority
      licenses: FamilyAdultLicenseReader
    },
  ) {}

  async read(
    actor: LearningExecutionActor,
    context: AccountSessionLearningStorageContext,
    selection: Omit<FamilyAdultLicenseSelection, 'accountId'>,
    original: { assertCurrent(): number },
  ) {
    const started = original.assertCurrent()
    if (context.kind === 'learner_profile') return null
    const accountId =
        context.kind === 'adult_account' ? context.accountId : context.scope.session.accountId,
      subjectId =
        context.kind === 'adult_account' ? context.accountId : context.scope.identity.profileId,
      sessionId = actor.regularSessionId,
      originalEnd = context.executionWindow?.validUntil
    if (
      !sessionId ||
      !originalEnd ||
      actor.accountId !== accountId ||
      actor.userId !== subjectId ||
      (context.kind === 'owned_learner_profile' &&
        context.scope.request.actor.sessionId !== sessionId)
    )
      throw new LearningIdentityUnavailableError()
    const request = {
        purpose: 'own_regular_session' as const,
        includeFamilyMembership: true as const,
        actor: { userId: accountId, sessionId },
      },
      embedded = context.kind === 'owned_learner_profile' ? context.scope.session : null,
      parsed = OwnRegularSessionScopeSchema.safeParse(
        embedded?.familyMembership ? embedded : await this.deps.regular.read(request),
      )
    if (!parsed.success) throw new LearningIdentityUnavailableError()
    const proof = parsed.data
    const now = original.assertCurrent()
    if (
      proof.state !== 'resolved' ||
      canonicalJson(proof.request) !== canonicalJson(request) ||
      proof.accountId !== accountId ||
      !proof.familyMembership ||
      Date.parse(proof.checkedAt) > now ||
      (embedded !== null && proof.userVersion !== embedded.userVersion)
    )
      throw new LearningIdentityUnavailableError()
    const end = Math.min(started + 2000, Date.parse(originalEnd), Date.parse(proof.validUntil)),
      at = () => {
        const current = original.assertCurrent()
        if (current < Date.parse(proof.checkedAt) || current >= end)
          throw new LearningIdentityUnavailableError()
        return current
      }
    at()
    const coverage = await this.deps.licenses.read(
      { ...selection, accountId },
      {
        facts: proof.familyMembership,
        window: { checkedAt: proof.checkedAt, validUntil: new Date(end).toISOString() },
      },
      at,
    )
    at()
    if (coverage.state === 'unavailable') throw new LearningIdentityUnavailableError()
    return coverage.state === 'covered'
      ? { period: coverage.period, validUntil: coverage.validUntil }
      : null
  }
}
