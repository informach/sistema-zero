import { canonicalJson, creativeToolAccessRef } from '@sistemazero/core/creations'
import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { usageStatus } from '@sistemazero/core/usage-time'
import { AccessCheckService } from '../../../application/access-check/access-check.service'
import {
  type FamilyAdultSourceEvidence,
  familyAdultLicenseCoverage,
} from '../../../domain/access-rights/family-adult-license'
import { FreeToolAccessUnavailableError } from '../../../domain/creations/authorized-free-tool-context'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { EntitlementState } from '../../../domain/entitlement/entitlement.aggregate'
import type {
  FreeToolAccessFacts,
  FreeToolAccessReadWindow,
} from '../../../domain/ports/free-tool-access-reader.port'
import type { Database } from './db'
import type { readActiveEntitlements } from './entitlement.repository'
import { readFamilyAdultSourceEvidenceOn } from './family-adult-license.reader'
import { readParentControls } from './parent-controls.repository'
import { readProfileLicenseEvidenceOn } from './profile-license-evidence'
import { learnerToolCapabilitiesOn } from './tool-access.repository'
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
  lockLicenses: boolean,
): Promise<FreeToolAccessFacts> {
  const commercialExempt = context.commercialExempt
  const payer = commercialExempt ? null : context.financialOrigin.accountId,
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
    commercialExempt ||
    (access !== null &&
      (access.access.grants.includes(ref) || access.access.communities.includes(ref)))
  let nextChangeAt = access?.nextChangeAt?.toISOString() ?? null
  let grantIds: readonly string[] = []
  let adultFamilySources: readonly FamilyAdultSourceEvidence[] | undefined
  const byProfile = context.requiresProfileAllocation && !commercialExempt
  const byOwnedProfile = context.storage.kind === 'owned_learner_profile' && !commercialExempt
  let profileUnavailable = false
  if (
    (byProfile || (byOwnedProfile && !licenseOwned)) &&
    context.identity.kind === 'learner_profile'
  ) {
    const profileId = context.identity.profileId,
      readCoverage = (lock: boolean) =>
        readProfileLicenseEvidenceOn(
          tx,
          { profileId, resource: selection.resource, action: 'start' },
          () => window.assertCurrent(),
          budget,
          lock,
          context.familyDependency,
        )
    // Pick a positive funding path before taking its locks. A negative dependent path must not
    // hold source locks while the independent adult-family path acquires a different source set.
    let coverage = await readCoverage(lockLicenses && !byOwnedProfile)
    if (byOwnedProfile && lockLicenses && coverage.state === 'covered') {
      coverage = await readCoverage(true)
      if (coverage.state !== 'covered') throw new FreeToolAccessUnavailableError()
    }
    if (coverage.state === 'unavailable') {
      if (byProfile) throw new FreeToolAccessUnavailableError()
      profileUnavailable = true
    }
    licenseOwned = coverage.state === 'covered'
    if (coverage.state === 'covered') {
      grantIds = coverage.sourceGrantIds
      nextChangeAt =
        coverage.validUntil === null ? null : new Date(coverage.validUntil).toISOString()
    }
  }
  if (!licenseOwned && !byProfile && context.presentationAudience === 'adult') {
    const membership = context.familyMembership,
      accountId = context.adultSelfAccountId
    if (!membership || !accountId) throw new FreeToolAccessUnavailableError()
    adultFamilySources = await readFamilyAdultSourceEvidenceOn(
      tx,
      membership,
      selection.resource,
      () => window.assertCurrent(),
      budget,
      lockLicenses,
    )
    const coverage = familyAdultLicenseCoverage(
      { accountId, resource: selection.resource, action: 'start' },
      membership,
      adultFamilySources,
      new Date(window.assertCurrent()),
    )
    if (coverage.state === 'unavailable') throw new FreeToolAccessUnavailableError()
    licenseOwned = coverage.state === 'covered'
    if (coverage.state === 'covered') {
      grantIds = coverage.sourceGrantIds
      nextChangeAt =
        coverage.validUntil === null ? null : new Date(coverage.validUntil).toISOString()
    }
  }
  if (!licenseOwned && profileUnavailable) throw new FreeToolAccessUnavailableError()
  let dailyLimitReached = false
  if (context.identity.kind === 'learner_profile' && context.usesParentalControls) {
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
  // Lote FA: a ferramenta do adulto pela mesma regra do `ToolAccessService` (a faixa Realizador ∪
  // o que a Jornada adulta já tinha dado), lida na própria transação. O nome do campo fica (é o do
  // contrato e o da observação); o valor não depende mais da Jornada.
  const journeyAllowed =
    context.adultSelfAccountId === null || !licenseOwned || tool === 'pensa'
      ? true
      : (
          await learnerToolCapabilitiesOn(
            tx,
            context.identity,
            false,
            budget,
            context.adultSelfAccountId,
          )
        ).includes(tool)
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
        ...(byProfile || byOwnedProfile ? { grantIds, profileUnavailable } : {}),
        ...(adultFamilySources ? { adultFamilySources, grantIds } : {}),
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
