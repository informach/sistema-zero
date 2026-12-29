import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import { ValidationError } from '../../domain/shared/errors'
import type { GetGuardianDashboardService } from '../guardians/get-guardian-dashboard.service'

const profiles = z
  .array(IdentityUuidSchema)
  .min(1)
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length)

/** Compatibilidade de URL; a fonte é o relatório parental atual, nunca a conta financeira. */
export class GetGuardianChildrenStatsService {
  constructor(private readonly dashboard: Pick<GetGuardianDashboardService, 'prepare'>) {}

  async execute(inputActor: ParentProfileActor, inputProfileIds: readonly string[]) {
    const actor = ParentProfileActorSchema.parse(inputActor)
    const parsed = profiles.safeParse(inputProfileIds)
    if (!parsed.success)
      throw new ValidationError('Informe os perfis do acompanhamento sem repetição.')
    const prepared = await Promise.all(
      parsed.data.map((profileId) => this.dashboard.prepare(actor, profileId)),
    )
    const pendingProfileIds: string[] = []
    const children = prepared.flatMap((entry, index) => {
      entry.assertCurrent()
      if (entry.pending) {
        if (entry.profileId !== parsed.data[index]) throw new ParentAuthorityUnavailableError()
        pendingProfileIds.push(entry.profileId)
        return []
      }
      const value = ParentDashboardSchema.safeParse(entry.value)
      if (!value.success || value.data.profileId !== parsed.data[index])
        throw new ParentAuthorityUnavailableError()
      return value.data
    })
    for (const entry of prepared) entry.assertCurrent()
    if (!children.length && prepared[0]?.pending) throw prepared[0].pending
    return pendingProfileIds.length ? { children, pendingProfileIds } : { children }
  }
}
