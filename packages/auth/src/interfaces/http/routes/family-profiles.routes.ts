import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyAdmissionChangeCommandSchema,
  PrepareFamilyProfileCommandSchema,
  type ProfileCreationTerms,
} from '@sistemazero/core/profile-admission'
import { FamilyProfileCreationDirectoryQuerySchema } from '@sistemazero/core/profile-admission/families'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { FamilyProfileCreationService } from '../../../application/profiles/family-profile-creation.service'
import type { FamilyProfileRequestService } from '../../../application/profiles/family-profile-request.service'
import { familyProfileRequestRoutes } from './family-profile-request.routes'
import { resolveParentGatewaySession } from './parent-session'

/**
 * Criação de perfil pela família (fonte escolhida pelo responsável) e acompanhamento da admissão.
 * Conta, sessão, guarda e gestão familiar são resolvidas no Auth; o body só seleciona a operação.
 * Nada aqui concede licença: a fonte é conferida e reservada no Members pelo worker de admissão.
 */
export function familyProfilesRoutes(deps: {
  guardians: GuardianService
  creation: FamilyProfileCreationService
  requests?: FamilyProfileRequestService
  terms: { current(): Promise<ProfileCreationTerms> }
  internalToken: string | undefined
}) {
  const parentSession = (headers: Record<string, string | undefined>) =>
    resolveParentGatewaySession(headers, {
      service: deps.guardians,
      internalToken: deps.internalToken,
    })
  const familyParams = z.strictObject({ familyId: IdentityUuidSchema })
  const profileParams = z.strictObject({ profileId: IdentityUuidSchema })
  return new Elysia()
    .use(familyProfileRequestRoutes(deps))
    .get(
      '/auth/parents/profile-creation-families',
      async ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        return deps.creation.families(actor, query)
      },
      { query: FamilyProfileCreationDirectoryQuerySchema.unwrap() },
    )
    .get('/auth/parents/profile-creation-terms', async ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      await parentSession(headers)
      return deps.terms.current()
    })
    .post(
      '/auth/families/:familyId/profiles',
      async ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        const preparation = await deps.creation.prepare(actor, {
          ...body,
          familyId: params.familyId,
        })
        set.status = 202
        return preparation
      },
      {
        params: familyParams,
        body: PrepareFamilyProfileCommandSchema.unwrap().omit({ familyId: true }),
      },
    )
    .get(
      '/auth/profiles/:profileId/admission',
      async ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        return deps.creation.view(actor, params.profileId)
      },
      { params: profileParams },
    )
    .post(
      '/auth/profiles/:profileId/admission/changes',
      async ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        const result = await deps.creation.change(
          actor,
          FamilyAdmissionChangeCommandSchema.parse({ ...body, profileId: params.profileId }),
        )
        set.status = 202
        return result
      },
      {
        params: profileParams,
        body: z.union([
          FamilyAdmissionChangeCommandSchema.unwrap().options[0].omit({ profileId: true }),
          FamilyAdmissionChangeCommandSchema.unwrap().options[1].omit({ profileId: true }),
        ]),
      },
    )
}
