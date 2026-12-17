import { AccountSessionLearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { LearnerLegacyAccessOriginV2ScopeSchema } from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { LearnerLegacyAccessOriginAuthority } from '../../domain/ports/learner-legacy-access-origin-authority.port'

/** Origem factual compartilhada pela aula, detalhe e coleção, sem readotar custódia ou renovar a janela. */
export async function resolveRecordedLearningOrigin(
  current: ReturnType<typeof captureLearningStorageWindow>,
  authority: LearnerLegacyAccessOriginAuthority,
) {
  const parsedContext = AccountSessionLearningStorageContextSchema.safeParse(current.context)
  if (!parsedContext.success || parsedContext.data.kind !== 'learner_profile')
    throw new AccessDeniedError()
  const context = parsedContext.data
  let deadline = current.deadline,
    last = current.started.getTime(),
    closed = false
  const assertCurrent = () => {
    if (closed) throw new LearningIdentityUnavailableError()
    try {
      const at = current.assertCurrent()
      if (at < last || at >= deadline) throw new LearningIdentityUnavailableError()
      last = at
      return at
    } catch (error) {
      closed = true
      throw error
    }
  }
  const parsed = LearnerLegacyAccessOriginV2ScopeSchema.safeParse(
    await authority.read({
      purpose: 'learner_legacy_access_origin_v2',
      actor: context.scope.actor,
      includeTeamAccess: true,
    }),
  )
  assertCurrent()
  if (!parsed.success) throw new LearningIdentityUnavailableError()
  const proof = parsed.data,
    expected = context.scope
  if (
    proof.request.actor.userId !== expected.actor.userId ||
    proof.request.actor.profileId !== expected.actor.profileId ||
    proof.request.actor.sessionId !== expected.actor.sessionId
  )
    throw new LearningIdentityUnavailableError()
  if (proof.state !== 'resolved') throw new AccessDeniedError()
  if (
    proof.identity.profileId !== expected.identity.profileId ||
    proof.identity.creatorAccountSnapshotId !== expected.identity.creatorAccountSnapshotId ||
    proof.authorizationVersion !== expected.authorizationVersion ||
    (proof.family?.familyId ?? null) !== expected.verifiedActor.familyId ||
    Date.parse(proof.checkedAt) > assertCurrent()
  )
    throw new LearningIdentityUnavailableError()
  deadline = Math.min(deadline, Date.parse(proof.validUntil))
  assertCurrent()
  const clipped = AccountSessionLearningStorageContextSchema.parse({
    ...context,
    executionWindow: {
      checkedAt: current.started.toISOString(),
      validUntil: new Date(deadline).toISOString(),
    },
  })
  if (clipped.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
  return {
    context: clipped,
    accountId: proof.financialOrigin.accountId,
    familyLegacy: proof.financialOrigin.kind === 'family_legacy',
    allocationRequired: proof.financialOrigin.kind === 'profile_allocation',
    teamAccess: proof.teamAccess ?? null,
    deadline,
    assertCurrent,
  }
}
