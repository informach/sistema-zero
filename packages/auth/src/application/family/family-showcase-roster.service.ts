import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import {
  FAMILY_SHOWCASE_ROSTER_ADULTS_MAX,
  FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX,
  FAMILY_SHOWCASE_ROSTER_FAMILIES_MAX,
  type FamilyShowcaseRoster,
  FamilyShowcaseRosterRequestSchema,
  FamilyShowcaseRosterSchema,
} from '@sistemazero/core/family-membership'
import { FamilyMembershipNotFoundError } from '../../domain/family/family-membership'
import type { GuardianService } from '../guardians/guardian.service'
import type { ParentLearnerDirectoryService } from '../guardians/parent-learner-directory.service'
import type { FamilyMembershipService } from './family-membership.service'

/**
 * Quem é da família AGORA para o Mural "Da minha família" (proposta Família). Chamado só pelo
 * Hub (S2S): o ator vem da sessão que o Gateway atestou e é revalidado aqui. Adultos = o viewer e
 * os adultos atuais das famílias dele; crianças = o diretório de responsável DELE (guarda vigente
 * ou perfil antigo da própria conta). Nunca as crianças que só o outro adulto acompanha.
 */
export class FamilyShowcaseRosterService {
  constructor(
    private readonly guardians: Pick<GuardianService, 'resolveParentSession' | 'listFamilies'>,
    private readonly directory: Pick<ParentLearnerDirectoryService, 'list'>,
    private readonly membership: Pick<FamilyMembershipService, 'readMembership'>,
  ) {}

  async execute(input: unknown): Promise<FamilyShowcaseRoster> {
    const request = FamilyShowcaseRosterRequestSchema.parse(input)
    const { actor } = await this.guardians.resolveParentSession(
      request.actor.userId,
      request.actor.sessionId,
    )
    const [children, adults] = await Promise.all([this.children(actor), this.adults(actor)])
    return FamilyShowcaseRosterSchema.parse({ viewerId: actor.actorId, adults, children })
  }

  private async children(actor: VerifiedActor): Promise<string[]> {
    const ids: string[] = []
    let after: string | null = null
    do {
      const page = await this.directory.list(actor, { limit: 100, after })
      ids.push(...page.profiles.map(parentDirectoryProfileId))
      after = page.nextCursor
    } while (after !== null && ids.length < FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX)
    return ids.slice(0, FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX)
  }

  private async adults(actor: VerifiedActor): Promise<string[]> {
    const ids = new Set<string>([actor.actorId])
    const { families } = await this.guardians.listFamilies(actor, {
      limit: FAMILY_SHOWCASE_ROSTER_FAMILIES_MAX,
      after: null,
    })
    for (const family of families) {
      if (family.state === 'closed') continue
      try {
        const view = await this.membership.readMembership(actor, family.id)
        for (const adult of view.adults) ids.add(adult.userId)
      } catch (error) {
        // A família da lista em que o viewer já não é adulto atual não entra (sem vazar nada).
        if (error instanceof FamilyMembershipNotFoundError) continue
        throw error
      }
    }
    return [...ids].slice(0, FAMILY_SHOWCASE_ROSTER_ADULTS_MAX)
  }
}
