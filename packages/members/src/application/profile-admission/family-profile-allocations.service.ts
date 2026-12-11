import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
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
import type { FamilyDependencyAdmission } from './family-dependency-admission'

/** Escolher uma licença não muda custódia, não cria perfil e não cobra ou remove outra vaga. */
export class FamilyProfileAllocationsService {
  constructor(
    private readonly deps: {
      family: FamilyAuthority | undefined
      commerce: Pick<FamilyCommerceAuthorityReader, 'selectionScope'> | undefined
      repository: FamilyProfileAllocationsRepository
      clock: () => Date
      dependency?: Pick<FamilyDependencyAdmission, 'prepare'>
    },
  ) {}
  private async authorize(
    actorInput: ParentProfileActor,
    familyInput: string,
  ): Promise<
    FamilyAllocationWindow &
      Pick<AuthorityWindowClock, 'narrow'> & { authority: AuthorityWindowClock }
  > {
    const actor = ParentProfileActorSchema.parse(actorInput),
      familyId = IdentityUuidSchema.parse(familyInput)
    if (!this.deps.family) throw new ParentAuthorityUnavailableError()
    const window = createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new ParentAuthorityUnavailableError(),
    })
    let proof: ReturnType<typeof FamilyAuthorityDecisionSchema.parse>
    try {
      proof = FamilyAuthorityDecisionSchema.parse(
        await this.deps.family.authorize({ actor, familyId, permission: 'manage_family' }),
      )
    } catch (error) {
      throw new ParentAuthorityUnavailableError(error)
    }
    const now = window.current()
    if (
      Date.parse(proof.checkedAt) > now.getTime() ||
      proof.actor.userId !== actor.userId ||
      proof.actor.sessionId !== actor.sessionId ||
      proof.familyId !== familyId ||
      proof.permission !== 'manage_family'
    )
      throw new ParentAuthorityUnavailableError()
    window.narrow(proof.validUntil)
    if (!proof.allowed) throw new AccessDeniedError('Esta conta não gerencia esta família.')
    return {
      actorId: actor.userId,
      familyId,
      get validUntil() {
        return window.validUntil
      },
      assertCurrent: window.current,
      remainingMs: window.remainingMs,
      narrow: window.narrow,
      authority: window,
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
    family.narrow(selection.validUntil)
    return family
  }
  async allocate(actor: ParentProfileActor, familyId: string, input: unknown) {
    const command = FamilyProfileAllocationChoiceSchema.parse(input)
    const window = await this.authorizeProfile(actor, familyId, command.profileId)
    const dependency = await this.deps.dependency?.prepare(
      command.source,
      [command.profileId],
      window.authority,
    )
    const result = await this.deps.repository.allocate(command, window, dependency)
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
