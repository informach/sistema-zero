import { benefitDelivery } from '@sistemazero/core/commerce/family-order'
import type { FamilyTrialAction, FamilyTrialState } from '@sistemazero/core/family-commerce'
import type { AccessSourceCommand } from './source-command'
import { stableAccessId } from './stable-id'

export type TrialAction = FamilyTrialAction | 'remind' | 'mute' | 'resume' | 'dismiss'
export type FamilyTrialService = (
  actor: { userId: string; sessionId: string },
  action: TrialAction,
) => Promise<
  FamilyTrialState & {
    prepare?: boolean
    sourceId?: string
    convertedUntil?: string
    needsSeat?: boolean
    muted?: boolean
    reminder?: boolean
  }
>

export const TRIAL_POLICY = 'family-kids-trial-v1'
export const TRIAL_MS = 7 * 86400000
export function trialSourceId(familyId: string): string {
  return stableAccessId(TRIAL_POLICY, familyId)
}

export function trialLicense(familyId: string, capacity: number, start: Date): AccessSourceCommand {
  const delivery = benefitDelivery({
    quantity: 1,
    libraryId: null,
    parentComponentId: null,
    benefits: {
      familyProfileCapacity: capacity,
      libraryProfileCapacity: 0,
      additionalProfileCapacity: 0,
      journey: true,
      freeTools: true,
      game: true,
      digitalCatalog: true,
      globalCommunity: true,
      library: null,
      includesNewLibraryPublications: false,
    },
  })
  if (delivery.kind !== 'resource_access' || capacity < 1) throw new Error('Perfil necessário.')
  const source = { kind: 'manual' as const, id: trialSourceId(familyId), version: 1 }
  const beneficiary = { kind: 'family' as const, familyId }
  return {
    source,
    beneficiary,
    operationId: stableAccessId('trial-start', familyId),
    expectedVersion: 0,
    profileCapacity: capacity,
    state: 'confirmed',
    grants: delivery.resources.map((resource, index) => ({
      id: stableAccessId('trial-grant', source.id, String(index)),
      source,
      beneficiary,
      resource,
      actions: [...delivery.actions],
      startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + TRIAL_MS).toISOString(),
      policyVersion: TRIAL_POLICY,
      status: 'active',
    })),
  }
}
