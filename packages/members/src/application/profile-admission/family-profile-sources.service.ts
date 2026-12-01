import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  FamilyAuthorityDecisionSchema,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type FamilyProfileSources,
  type FamilyProfileSourcesPage,
  type FamilyProfileSourcesQuery,
  FamilyProfileSourcesQuerySchema,
  FamilyProfileSourcesSchema,
} from '@sistemazero/core/profile-admission'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'

export interface FamilyProfileSourcesReader {
  list(
    familyId: string,
    now: Date,
    deadline: () => void,
    query: FamilyProfileSourcesQuery,
  ): Promise<FamilyProfileSourcesPage>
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

  async list(
    actorInput: ParentProfileActor,
    familyInput: string,
    queryInput: { cursor?: string | null; limit?: number } = {},
  ): Promise<FamilyProfileSources> {
    const actor = ParentProfileActorSchema.parse(actorInput),
      familyId = IdentityUuidSchema.parse(familyInput)
    if (!this.authority) throw new ParentAuthorityUnavailableError()
    const query = FamilyProfileSourcesQuerySchema.parse(queryInput)
    const startedAt = this.clock().getTime()
    if (!Number.isFinite(startedAt)) throw new ParentAuthorityUnavailableError()
    let decision: Awaited<ReturnType<FamilyAuthority['authorize']>>
    try {
      decision = FamilyAuthorityDecisionSchema.parse(
        await this.authority.authorize({ actor, familyId, permission: 'manage_family' }),
      )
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
    const checkedAt = Date.parse(decision.checkedAt)
    const validUntil = Date.parse(decision.validUntil)
    let lastAt = startedAt
    const assertWindow = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < lastAt || checkedAt > at || at >= validUntil)
        throw new ParentAuthorityUnavailableError()
      lastAt = at
    }
    assertWindow()
    if (!decision.allowed) throw new AccessDeniedError('Esta conta não gerencia esta família.')
    const page = await this.reader.list(familyId, new Date(lastAt), assertWindow, query)
    const result = FamilyProfileSourcesSchema.parse({ familyId, ...page })
    assertWindow()
    return result
  }
}
