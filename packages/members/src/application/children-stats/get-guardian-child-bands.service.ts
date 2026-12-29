import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import {
  type ParentChildBands,
  ParentChildBandsSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import { ValidationError } from '../../domain/shared/errors'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'

const profiles = z
  .array(IdentityUuidSchema)
  .min(1)
  .max(100)
  .refine((ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length)

/**
 * Mesa da família (15/12/2026): a faixa de cada criança para a moldura do Família, sem o resumo
 * inteiro da semana. Cada perfil passa pela mesma régua do resumo (`read_progress` atual no Auth);
 * o perfil que o responsável não acompanha mais fica de fora, e a autoridade fora do ar derruba o
 * pedido (nunca devolve uma lista parcial como se fosse a família inteira).
 */
export class GetGuardianChildBandsService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      bands: { bandsOf(profileIds: readonly string[]): Promise<Map<string, AgeBand | null>> }
      clock: () => Date
    },
  ) {}

  async execute(
    inputActor: ParentProfileActor,
    inputProfileIds: readonly string[],
  ): Promise<ParentChildBands> {
    const actor = ParentProfileActorSchema.parse(inputActor)
    const parsed = profiles.safeParse(inputProfileIds)
    if (!parsed.success) throw new ValidationError('Informe os perfis sem repetição.')
    const windows = await Promise.all(
      parsed.data.map(async (profileId) => {
        try {
          const authorization = await authorizeGuardianAction(
            this.deps.authority,
            this.deps.clock,
            {
              actor,
              profileId,
              permission: 'read_progress',
            },
          )
          return captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
        } catch (error) {
          if (error instanceof ContentNotFoundError) return null
          throw error
        }
      }),
    )
    const allowed = windows.filter((window) => window !== null)
    const ids = allowed.map((window) => window.authorization.profileId)
    const bands = ids.length
      ? await this.deps.bands.bandsOf(ids)
      : new Map<string, AgeBand | null>()
    for (const window of allowed) window.assertCurrent()
    return ParentChildBandsSchema.parse({
      bands: ids.map((profileId) => ({
        profileId,
        band: bands.get(profileId.toLowerCase()) ?? null,
      })),
    })
  }
}
