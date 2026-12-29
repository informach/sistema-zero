import { beginHubOperationAccess } from '../../domain/access/hub-operation-access'
import { HubActorIdentityDeniedError } from '../../domain/identity/hub-actor-identity'
import type { HubActorIdentitySource } from '../../domain/ports/hub-actor-identity-source.port'
import type { Actor } from './access-resolution.service'

/** Fonte atual antes de qualquer política; papel do JWT não concede bypass ao corte geral. */
export class ResolveHubGeneralActorService {
  constructor(private readonly source: HubActorIdentitySource) {}
  async resolve(input: Actor): Promise<Actor> {
    if (!input.learningActor) throw new HubActorIdentityDeniedError()
    const current = await this.source.resolve(input.learningActor),
      operation = beginHubOperationAccess(current),
      context = operation.context,
      identity = context.identity,
      userId = identity.kind === 'adult_account' ? identity.accountId : identity.profileId
    if (userId !== input.userId) throw new HubActorIdentityDeniedError()
    context.assertCurrent()
    return {
      ...input,
      currentIdentity: context,
      currentAccess: operation.access,
      userId,
      role: context.currentRole,
      status: 'active',
      privileged:
        context.kind === 'adult_account' &&
        ['admin', 'superadmin', 'staff'].includes(context.currentRole),
    }
  }
}
