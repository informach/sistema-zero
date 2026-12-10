import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import {
  FamilyAuthorityDecisionSchema,
  FamilyCommerceAuthorityResultSchema,
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyProfileAllocationChoiceSchema,
  FamilyProfileAllocationQuerySchema,
  FamilyProfileAllocationReleaseSchema,
} from '@sistemazero/core/profile-admission'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'
import type { FamilyCommerceAuthorityReader } from '../../domain/ports/family-commerce-authority.port'
import type {
  FamilyAllocationWindow,
  FamilyProfileAllocationsRepository,
} from '../../domain/ports/family-profile-allocations.port'

/** Escolher uma licença não muda custódia, não cria perfil e não cobra ou remove outra vaga. */
export class FamilyProfileAllocationsService {
  constructor(
    private readonly deps: {
      family: FamilyAuthority | undefined
      commerce: Pick<FamilyCommerceAuthorityReader, 'selectionScope'> | undefined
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
  /** Financiar usa a seleção comercial atual, sem conceder acompanhamento pedagógico. */
  private async authorizeProfile(actor: ParentProfileActor, familyId: string, profileId: string) {
    const family = await this.authorize(actor, familyId)
    if (!this.deps.commerce) throw new ParentAuthorityUnavailableError()
    const started = family.assertCurrent()
    let selection: ReturnType<typeof FamilyCommerceAuthorityResultSchema.parse>
    try {
      selection = FamilyCommerceAuthorityResultSchema.parse(
        await this.deps.commerce.selectionScope(family.actorId, family.familyId, [profileId]),
      )
    } catch (cause) {
      throw new ParentAuthorityUnavailableError(cause)
    }
    if (
      selection.op !== 'selection_scope' ||
      selection.accountId !== family.actorId ||
      selection.familyId !== family.familyId ||
      selection.profileIds.length !== 1 ||
      selection.profileIds[0] !== profileId ||
      !isCurrentFamilyCommerceProof(selection, started, family.assertCurrent())
    )
      throw new ParentAuthorityUnavailableError()
    if (!selection.allowed) throw new ContentNotFoundError('Perfil não encontrado nesta família.')
    const deadline = Math.min(Date.parse(family.validUntil), Date.parse(selection.validUntil))
    const window: FamilyAllocationWindow = {
      ...family,
      validUntil: new Date(deadline).toISOString(),
      assertCurrent: () => {
        const now = family.assertCurrent()
        if (now.getTime() >= deadline) throw new ParentAuthorityUnavailableError()
        return now
      },
    }
    window.assertCurrent()
    return window
  }
  async allocate(actor: ParentProfileActor, familyId: string, input: unknown) {
    const command = FamilyProfileAllocationChoiceSchema.parse(input)
    const window = await this.authorizeProfile(actor, familyId, command.profileId)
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
    const window = await this.authorizeProfile(actor, familyId, query.profileId)
    const result = await this.deps.repository.list(query, window)
    window.assertCurrent()
    return result
  }
}
