import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type FamilyProfileSources,
  FamilyProfileSourcesSchema,
  type FamilyProfileSourceView,
} from '@sistemazero/core/profile-admission'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'

export interface FamilyProfileSourcesReader {
  list(familyId: string, now: Date, deadline: () => void): Promise<FamilyProfileSourceView[]>
}

/**
 * Área dos responsáveis: fontes da família para a criação de perfil por fonte. Só com a gestão
 * familiar atual atestada pelo Auth (D2), conferida também depois da leitura SQL; nunca pelo
 * login antigo, pelo pagador histórico nem por uma guarda de perfil.
 */
export class FamilyProfileSourcesService {
  constructor(
    private readonly authority: FamilyAuthority | undefined,
    private readonly reader: FamilyProfileSourcesReader,
    private readonly clock: () => Date,
  ) {}

  async list(actorInput: ParentProfileActor, familyInput: string): Promise<FamilyProfileSources> {
    const actor = ParentProfileActorSchema.parse(actorInput),
      familyId = IdentityUuidSchema.parse(familyInput)
    if (!this.authority) throw new ParentAuthorityUnavailableError()
    let decision: Awaited<ReturnType<FamilyAuthority['authorize']>>
    try {
      decision = await this.authority.authorize({ actor, familyId, permission: 'manage_family' })
    } catch (cause) {
      throw new ParentAuthorityUnavailableError(cause)
    }
    if (
      decision.actor.userId !== actor.userId ||
      decision.actor.sessionId !== actor.sessionId ||
      decision.familyId !== familyId ||
      decision.permission !== 'manage_family'
    )
      throw new ParentAuthorityUnavailableError()
    if (!decision.allowed) throw new AccessDeniedError('Esta conta não gerencia esta família.')
    const validUntil = Date.parse(decision.validUntil)
    const assertWindow = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at >= validUntil) throw new ParentAuthorityUnavailableError()
    }
    assertWindow()
    const sources = await this.reader.list(familyId, this.clock(), assertWindow)
    return FamilyProfileSourcesSchema.parse({ familyId, sources })
  }
}
