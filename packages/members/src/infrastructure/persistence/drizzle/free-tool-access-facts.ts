import { canonicalJson, creativeToolAccessRef } from '@sistemazero/core/creations'
import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import {
  creatorJourneyCourseIds,
  EMPTY_ADULT_JOURNEY_POLICY,
  projectAdultJourney,
} from '@sistemazero/core/journey'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { usageStatus } from '@sistemazero/core/usage-time'
import { AccessCheckService } from '../../../application/access-check/access-check.service'
import {
  masteryDefinitionCourseIds,
  noMasteryJourneyFacts,
} from '../../../application/creator-journey/mastery-journey-facts'
import { FreeToolAccessUnavailableError } from '../../../domain/creations/authorized-free-tool-context'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { EntitlementState } from '../../../domain/entitlement/entitlement.aggregate'
import type {
  FreeToolAccessFacts,
  FreeToolAccessReadWindow,
} from '../../../domain/ports/free-tool-access-reader.port'
import { DrizzleAdultJourneyRepository } from './adult-journey.repository'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import type { readActiveEntitlements } from './entitlement.repository'
import { readMasteryJourneyFacts } from './mastery-journey-facts'
import { readParentControls } from './parent-controls.repository'
import { readProfileLicenseEvidenceOn } from './profile-license-evidence'
import { readUsageSecondsOn } from './usage-time.repository'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Mesma projeção V1 para consulta readonly e revalidação na transação da reserva. */
export async function readFreeToolAccessFactsOn(
  tx: Tx,
  context: LearningCreationContext,
  selection: FreeToolSelection,
  window: FreeToolAccessReadWindow,
  budget: () => Promise<void>,
  readEntitlements: (
    tx: Tx,
    userId: string,
    now: Date,
  ) => ReturnType<typeof readActiveEntitlements>,
): Promise<FreeToolAccessFacts> {
  const payer = context.financialOrigin.accountId,
    tool = selection.resource.tool,
    ref = creativeToolAccessRef(
      tool === 'studio' ? 'estudio-completo' : tool,
      selection.catalogAudience,
    )
  let observed: EntitlementState[] = []
  const access =
    payer === null
      ? null
      : await new AccessCheckService(
          {
            listActiveByUser: async (id, at) => {
              if (id !== payer) throw new FreeToolAccessUnavailableError()
              await budget()
              const active = await readEntitlements(tx, id, at)
              observed = active.map((entry) => entry.toSnapshot())
              window.assertCurrent()
              return active
            },
          },
          () => new Date(window.assertCurrent()),
        ).executeQualified(payer, [ref])
  window.assertCurrent()
  let licenseOwned =
    access !== null &&
    (access.access.grants.includes(ref) || access.access.communities.includes(ref))
  let nextChangeAt = access?.nextChangeAt?.toISOString() ?? null
  let grantIds: readonly string[] = []
  const byProfile =
    context.identity.kind === 'learner_profile' &&
    'allocationRequired' in context.financialOrigin &&
    context.financialOrigin.allocationRequired === true
  if (byProfile && context.identity.kind === 'learner_profile') {
    const coverage = await readProfileLicenseEvidenceOn(
      tx,
      { profileId: context.identity.profileId, resource: selection.resource, action: 'start' },
      () => window.assertCurrent(),
      budget,
      selection.operation === 'reserve',
    )
    if (coverage.state === 'unavailable') throw new FreeToolAccessUnavailableError()
    licenseOwned = coverage.state === 'covered'
    if (coverage.state === 'covered') {
      grantIds = coverage.sourceGrantIds
      nextChangeAt =
        coverage.validUntil === null ? null : new Date(coverage.validUntil).toISOString()
    }
  }
  let dailyLimitReached = false
  if (context.identity.kind === 'learner_profile') {
    await budget()
    const controls =
      (await readParentControls(tx, context.identity.profileId)) ?? DEFAULT_PARENT_CONTROLS
    await budget()
    const seconds = await readUsageSecondsOn(
      tx,
      context.identity.profileId,
      saoPauloDayKey(new Date(window.assertCurrent())),
    )
    dailyLimitReached = usageStatus(seconds, controls, true).blocked
  }
  const journeyAllowed =
    context.identity.kind !== 'adult_account' || !licenseOwned
      ? true
      : (await adultCapabilities(tx, context.identity.accountId, budget)).includes(tool)
  window.assertCurrent()
  return {
    mode: 'editor',
    licenseOwned,
    journeyAllowed,
    dailyLimitReached,
    nextChangeAt,
    familyTier:
      access?.access.familyTier === undefined
        ? null
        : {
            familyTier: access.access.familyTier,
            fullPlan: access.access.fullPlan ?? false,
          },
    observationHash: sha256Hex(
      canonicalJson({
        source: byProfile ? 'free-tool-profile-allocation-v1' : 'free-tool-v1-observation',
        ...(byProfile ? { grantIds } : {}),
        frameHash: context.sourceFrameSha256,
        selection,
        payer,
        access: access?.access ?? null,
        licenses: observed.map((entry) => ({
          id: entry.id,
          version: entry.version,
          userId: entry.userId,
          accessType: entry.accessType,
          courseRef: entry.courseRef,
          expiresAt: entry.expiresAt?.toISOString() ?? null,
        })),
        journeyAllowed,
        dailyLimitReached,
      }),
    ),
  }
}

async function adultCapabilities(tx: Tx, userId: string, budget: () => Promise<void>) {
  const repository = new DrizzleAdultJourneyRepository(tx)
  await budget()
  const record = (await repository.getPolicy()) ?? {
    version: 0,
    policy: EMPTY_ADULT_JOURNEY_POLICY,
  }
  await budget()
  const milestones = await repository.listMilestones(userId)
  await budget()
  const frozen = await repository.listGranted(userId)
  await budget()
  const reached = await repository.getReached(userId)
  await budget()
  const retainedCourseIds = await repository.listCourseGrants(userId)
  const mastery = record.policy.curriculum
    ? (
        await readMasteryJourneyFacts(
          tx,
          [{ userId, accountId: userId, audience: 'adult' }],
          budget,
        )
      ).get(userId)
    : await noMasteryJourneyFacts({ userId, accountId: userId, audience: 'adult' })
  if (!mastery) throw new FreeToolAccessUnavailableError()
  await budget()
  const catalog = record.policy.curriculum
    ? await new DrizzleCourseRepository(tx).findCoursesByIds([
        ...new Set([
          ...creatorJourneyCourseIds(record.policy.curriculum),
          ...masteryDefinitionCourseIds(mastery),
        ]),
      ])
    : undefined
  return projectAdultJourney(record.policy, record.version, milestones, frozen, reached, {
    catalog,
    ...mastery,
    retainedCourseIds,
  }).capabilities
}
