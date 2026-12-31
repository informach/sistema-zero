import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import { eq, sql } from 'drizzle-orm'
import {
  type FamilyTrialService,
  TRIAL_MS,
  trialLicense,
  trialSourceId,
} from '../../../domain/access-rights/family-trial'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { FamilyCommerceAuthorityReader } from '../../../domain/ports/family-commerce-authority.port'
import type { OwnRegularSessionAuthority } from '../../../domain/ports/own-regular-session-authority.port'
import { applyAccessSourceInTransaction } from './access-rights.repository'
import { lockAccessOperations, lockSource } from './access-source-ledger'
import { paidFamilyPackageUntilOn } from './adult-family-package'
import type { Database } from './db'
import { readActiveEntitlements } from './entitlement.repository'
import { needsPaidSeat, trialContacts, usedTrialBenefit } from './family-trial-contacts'
import { allocateProfileInSource, lockProfileAllocation } from './profile-allocation-state'
import { familyTrials } from './schema'

export function createFamilyTrial(
  db: Database,
  authority: FamilyCommerceAuthorityReader | undefined,
  regular: OwnRegularSessionAuthority,
  clock: () => Date,
): FamilyTrialService {
  return async (actor, action) => {
    const hidden = { state: 'hidden' as const }
    if (!authority) return hidden
    const start = clock()
    const [proof, scope] = await Promise.all([
      regular.read({ purpose: 'own_regular_session', actor }),
      authority.checkoutScope(actor.userId),
    ])
    if (
      proof.state !== 'resolved' ||
      proof.accountId !== actor.userId ||
      proof.request.actor.sessionId !== actor.sessionId ||
      scope.accountId !== actor.userId
    )
      throw new AccessDeniedError()
    if (!scope.family) {
      if (action === 'activate' || action === 'remind') return hidden
      return db.transaction(async (tx) => {
        if (action !== 'read') await tx.execute(sql`set local lock_timeout='1500ms'`)
        const contact = await trialContacts(tx, actor.userId, actor.sessionId, null, action)
        const now = clock()
        if (
          !isCurrentFamilyCommerceProof(scope, start, now) ||
          now.getTime() >= Date.parse(proof.validUntil) ||
          Date.parse(proof.checkedAt) > now.getTime()
        )
          throw new LearningIdentityUnavailableError()
        if (contact.used) return hidden
        await contact.preference(now)
        return {
          state: 'available' as const,
          prepare: true,
          invite: await contact.claim(now, 'invite'),
          muted: contact.muted,
        }
      })
    }
    const { familyId, profileIds, legacyAccountIds } = scope.family
    const selection = await authority.selectionScope(actor.userId, familyId, profileIds)
    if (
      !selection.allowed ||
      selection.familyId !== familyId ||
      selection.accountId !== actor.userId ||
      selection.profileIds.length !== profileIds.length ||
      !profileIds.every((id) => selection.profileIds.includes(id))
    )
      return hidden
    const current = () => {
      const at = clock()
      if (
        at < start ||
        at.getTime() >= Date.parse(proof.validUntil) ||
        Date.parse(proof.checkedAt) > at.getTime() ||
        ![scope, selection].every((item) => isCurrentFamilyCommerceProof(item, start, at))
      )
        throw new LearningIdentityUnavailableError()
      return at
    }
    current()
    return db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      if (action !== 'read')
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`trial:${familyId}`},0))`,
        )
      const contact = await trialContacts(tx, actor.userId, actor.sessionId, familyId, action)
      const [prior] = await tx
        .select()
        .from(familyTrials)
        .where(eq(familyTrials.familyId, familyId))
      if (await paidFamilyPackageUntilOn(tx, familyId, current().toISOString())) {
        // O plano pago encerra o convite. O rótulo da vaga anterior precisa continuar correto
        // enquanto o responsável decide quais perfis receberão as vagas compradas.
        if (action !== 'read' || !prior?.startedAt || !prior.endsAt || prior.endsAt <= current())
          return hidden
        const sourceId = trialSourceId(familyId)
        const needsSeat = await needsPaidSeat(tx, familyId, profileIds, sourceId, current())
        current()
        return { ...hidden, sourceId, convertedUntil: prior.endsAt.toISOString(), needsSeat }
      }
      for (const id of new Set([actor.userId, ...legacyAccountIds])) {
        if (
          (await readActiveEntitlements(tx, id, current())).some(
            (e) => e.accessType === 'all_kids_courses',
          )
        )
          return hidden
      }
      const now = current()
      await contact.preference(now)
      const muted = contact.muted
      if (prior?.endsAt) {
        if (!prior.startedAt || prior.endsAt <= now) return { state: 'expired' as const }
        const { startedAt, endsAt } = prior
        const reminder =
          action === 'remind' &&
          endsAt.getTime() - now.getTime() <= 48 * 3600000 &&
          (await contact.claim(now, 'remind', prior.shownAt, () =>
            usedTrialBenefit(tx, actor.userId, startedAt, endsAt),
          ))
        current()
        return {
          state: 'active' as const,
          startedAt: prior.startedAt.toISOString(),
          endsAt: prior.endsAt.toISOString(),
          sourceId: trialSourceId(familyId),
          ...(muted ? { muted: true } : {}),
          ...(reminder ? { reminder: true } : {}),
        }
      }
      if (contact.used) return hidden
      if (action !== 'activate') {
        const invite = await contact.claim(now, 'invite', prior?.shownAt)
        if (action === 'show' && invite)
          await tx.insert(familyTrials).values({ familyId, shownAt: now })
        current()
        return { state: 'available' as const, invite, ...(muted ? { muted: true } : {}) }
      }
      if (!prior) await tx.insert(familyTrials).values({ familyId, shownAt: now })
      await contact.activate(now)
      // A família nova precisa da primeira vaga antes de admitir a criança.
      const license = trialLicense(familyId, Math.max(1, profileIds.length), now)
      const allocations = [...profileIds].sort().map((profileId) => ({
        operationId: stableAccessId('trial-seat-op', familyId, profileId),
        allocationId: stableAccessId('trial-seat', familyId, profileId),
        profileId,
        source: license.source,
      }))
      await lockAccessOperations(tx, [
        license.operationId,
        ...allocations.map((a) => a.operationId),
      ])
      await lockSource(tx, license.source)
      for (const seat of allocations) await lockProfileAllocation(tx, seat.allocationId)
      current()
      await applyAccessSourceInTransaction(tx, license, now)
      for (const seat of allocations) await allocateProfileInSource(tx, seat, now)
      const endsAt = new Date(now.getTime() + TRIAL_MS)
      await tx
        .update(familyTrials)
        .set({ startedAt: now, endsAt })
        .where(eq(familyTrials.familyId, familyId))
      current()
      return {
        state: 'active' as const,
        sourceId: trialSourceId(familyId),
        startedAt: now.toISOString(),
        endsAt: endsAt.toISOString(),
      }
    })
  }
}
