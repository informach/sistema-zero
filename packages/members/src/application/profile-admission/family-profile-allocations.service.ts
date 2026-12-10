import {
  FamilyAuthorityDecisionSchema,
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyProfileAllocationChoiceSchema,
  FamilyProfileAllocationQuerySchema,
  FamilyProfileAllocationReleaseSchema,
} from '@sistemazero/core/profile-admission'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'
import type {
  FamilyAllocationWindow,
  FamilyProfileAllocationsRepository,
} from '../../domain/ports/family-profile-allocations.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'

/** Escolher uma licença não muda custódia, não cria perfil e não cobra ou remove outra vaga. */
export class FamilyProfileAllocationsService {
  constructor(
    private readonly deps: {
      family: FamilyAuthority | undefined
      guardian: GuardianAuthorizationAuthority | undefined
      repository: FamilyProfileAllocationsRepository
      clock: () => Date
    },
  ) {}
  private async authorize(
    actorInput: ParentProfileActor,
    familyInput: string,
  ): Promise<FamilyAllocationWindow> {
    const actor = ParentProfileActorSchema.parse(actorInput),
      familyId = IdentityUuidSchema.parse(familyInput)
    if (!this.deps.family) throw new ParentAuthorityUnavailableError()
    const start = this.deps.clock().getTime()
    if (!Number.isFinite(start)) throw new ParentAuthorityUnavailableError()
    let proof: ReturnType<typeof FamilyAuthorityDecisionSchema.parse>
    try {
      proof = FamilyAuthorityDecisionSchema.parse(
        await this.deps.family.authorize({ actor, familyId, permission: 'manage_family' }),
      )
    } catch (error) {
      throw new ParentAuthorityUnavailableError(error)
    }
    const deadline = Math.min(start + 2000, Date.parse(proof.validUntil))
    let last = start
    const assertCurrent = () => {
      const now = this.deps.clock().getTime()
      if (
        ![start, now].every(Number.isFinite) ||
        now < last ||
        now >= deadline ||
        Date.parse(proof.checkedAt) > now ||
        proof.actor.userId !== actor.userId ||
        proof.actor.sessionId !== actor.sessionId ||
        proof.familyId !== familyId ||
        proof.permission !== 'manage_family'
      )
        throw new ParentAuthorityUnavailableError()
      last = now
      return new Date(now)
    }
    assertCurrent()
    if (!proof.allowed) throw new AccessDeniedError('Esta conta não gerencia esta família.')
    return {
      actorId: actor.userId,
      familyId,
      validUntil: new Date(deadline).toISOString(),
      assertCurrent,
    }
  }
  async allocate(actor: ParentProfileActor, familyId: string, input: unknown) {
    const command = FamilyProfileAllocationChoiceSchema.parse(input)
    const family = await this.authorize(actor, familyId)
    const guardian = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor,
      profileId: command.profileId,
      permission: 'organize_activities',
    })
    const validUntil = new Date(
      Math.min(Date.parse(family.validUntil), Date.parse(guardian.validUntil)),
    ).toISOString()
    const window: FamilyAllocationWindow = {
      ...family,
      validUntil,
      assertCurrent: () => {
        const now = family.assertCurrent()
        if (now.getTime() >= Date.parse(validUntil)) throw new ParentAuthorityUnavailableError()
        return now
      },
    }
    const result = await this.deps.repository.allocate(command, window)
    window.assertCurrent()
    return result
  }
  async release(actor: ParentProfileActor, familyId: string, input: unknown) {
    const command = FamilyProfileAllocationReleaseSchema.parse(input)
    const window = await this.authorize(actor, familyId)
    const result = await this.deps.repository.release(command, window)
    window.assertCurrent()
    return result
  }
  async list(actor: ParentProfileActor, familyId: string, input: unknown) {
    const query = FamilyProfileAllocationQuerySchema.parse(input)
    const window = await this.authorize(actor, familyId)
    const guardian = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor,
      profileId: query.profileId,
      permission: 'organize_activities',
    })
    if (this.deps.clock().getTime() >= Date.parse(guardian.validUntil))
      throw new ParentAuthorityUnavailableError()
    const result = await this.deps.repository.list(query, {
      ...window,
      validUntil: new Date(
        Math.min(Date.parse(window.validUntil), Date.parse(guardian.validUntil)),
      ).toISOString(),
      assertCurrent: () => {
        const now = window.assertCurrent()
        if (now.getTime() >= Date.parse(guardian.validUntil))
          throw new ParentAuthorityUnavailableError()
        return now
      },
    })
    window.assertCurrent()
    if (this.deps.clock().getTime() >= Date.parse(guardian.validUntil))
      throw new ParentAuthorityUnavailableError()
    return result
  }
}
