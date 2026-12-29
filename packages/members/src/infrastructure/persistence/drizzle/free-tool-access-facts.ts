import { canonicalJson, creativeToolAccessRef } from '@sistemazero/core/creations'
import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { usageStatus } from '@sistemazero/core/usage-time'
import { AccessCheckService } from '../../../application/access-check/access-check.service'
import { FreeToolAccessUnavailableError } from '../../../domain/creations/authorized-free-tool-context'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { EntitlementState } from '../../../domain/entitlement/entitlement.aggregate'
import type {
  FreeToolAccessFacts,
  FreeToolAccessReadWindow,
} from '../../../domain/ports/free-tool-access-reader.port'
import { adultFamilyPackageUntilOn } from './adult-family-package'
import type { Database } from './db'
import type { readActiveEntitlements } from './entitlement.repository'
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
  // A prévia de uma reserva também recebe operation=reserve, mas roda em leitura.
  phase: 'read' | 'commit',
  readEntitlements: (
    tx: Tx,
    userId: string,
    now: Date,
  ) => ReturnType<typeof readActiveEntitlements>,
): Promise<FreeToolAccessFacts> {
  const commercialExempt = context.commercialExempt
  const payer = commercialExempt ? null : context.financialOrigin.accountId,
    tool = selection.resource.tool === 'sonora' ? 'studio' : selection.resource.tool,
    ref = creativeToolAccessRef(
      tool === 'studio' ? 'estudio-completo' : tool,
      selection.catalogAudience,
    )
  let observed: EntitlementState[] = []
  const legacyProfile =
    selection.catalogAudience === 'kids' &&
    context.identity.kind === 'learner_profile' &&
    !context.requiresProfileAllocation
      ? context.identity.profileId
      : undefined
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
        ).executeQualified(payer, [ref], legacyProfile)
  window.assertCurrent()
  let licenseOwned =
    commercialExempt ||
    (access !== null &&
      (access.access.grants.includes(ref) || access.access.communities.includes(ref)))
  let nextChangeAt = access?.nextChangeAt?.toISOString() ?? null
  let grantIds: readonly string[] = []
  const byProfile = context.requiresProfileAllocation && !commercialExempt
  // Na conta familiar, uma compra alocada também cobre a ferramenta sem
  // matrícula antiga. Não estende a licença ao adulto nem a outro perfil.
  const familyId =
    !byProfile && !licenseOwned && selection.catalogAudience === 'kids'
      ? context.financialOrigin.familyId
      : null
  if ((byProfile || familyId) && context.identity.kind === 'learner_profile') {
    const coverage = await readProfileLicenseEvidenceOn(
      tx,
      {
        profileId: context.identity.profileId,
        resource: { ...selection.resource, tool },
        action: 'start',
      },
      () => window.assertCurrent(),
      budget,
      phase === 'commit',
      familyId ?? undefined,
    )
    if (coverage.state === 'unavailable') throw new FreeToolAccessUnavailableError()
    licenseOwned = coverage.state === 'covered'
    if (coverage.state === 'covered') {
      grantIds = coverage.sourceGrantIds
      nextChangeAt =
        coverage.validUntil === null ? null : new Date(coverage.validUntil).toISOString()
    }
  }
  let familyUntil: number | null = null
  if (
    !licenseOwned &&
    selection.catalogAudience === 'adult' &&
    context.identity.kind === 'adult_account' &&
    context.adultFamilyIds.length
  ) {
    await budget()
    familyUntil = await adultFamilyPackageUntilOn(
      tx,
      context.adultFamilyIds,
      new Date(window.assertCurrent()).toISOString(),
      phase === 'commit',
    )
    context.assertCurrent()
    if (familyUntil !== null && familyUntil > window.assertCurrent()) {
      licenseOwned = true
      nextChangeAt = new Date(
        Math.min(
          familyUntil,
          Date.parse(context.validUntil),
          nextChangeAt ? Date.parse(nextChangeAt) : Infinity,
        ),
      ).toISOString()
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
  // Lote FA: a ferramenta do adulto pela mesma regra do `ToolAccessService` (a faixa Realizador ∪
  // o que a Jornada adulta já tinha dado), lida na própria transação. O nome do campo fica (é o do
  // contrato e o da observação); o valor não depende mais da Jornada.
  const journeyAllowed =
    context.identity.kind !== 'adult_account' || !licenseOwned || tool === 'pensa'
      ? true
      : (
          await learnerToolCapabilitiesOn(
            tx,
            { kind: 'adult_account', accountId: context.identity.accountId },
            false,
            budget,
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
        source:
          byProfile || grantIds.length
            ? 'free-tool-profile-allocation-v1'
            : 'free-tool-v1-observation',
        ...(byProfile || grantIds.length ? { grantIds } : {}),
        frameHash: context.sourceFrameSha256,
        selection,
        payer,
        ...(familyUntil === null ? {} : { familyUntil, families: context.adultFamilyIds }),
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
