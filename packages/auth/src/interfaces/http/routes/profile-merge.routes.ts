import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  ConfirmProfileMergeStaffCaseSchema,
  PrepareProfileMergeStaffCaseSchema,
  ProfileMergeConsentCommandSchema,
  ProfileMergePurposeRequestSchema,
  ProfileMergeStaffCaseViewSchema,
  StartProfileMergeCommandSchema,
} from '@sistemazero/core/profile-merge'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { ProfileMergeService } from '../../../application/profile-merge/profile-merge.service'
import { requireInternalFactSource } from '../internal-auth'
import { resolveParentGatewaySession } from './parent-session'

type Merges = Pick<
  ProfileMergeService,
  | 'start'
  | 'read'
  | 'candidates'
  | 'consent'
  | 'prepareStaffRevert'
  | 'readStaffRevert'
  | 'requestRevert'
  | 'purpose'
>

/**
 * Lote M (Sistema Zero Escola): a junção do perfil da escola no da família, pela área dos
 * responsáveis (Família). Começar e consentir pedem a sessão do responsável (o consentimento com
 * login recente, conferido no SQL); ler é só de quem começou. A coorte do bilhete começa pelo
 * próprio resgate (`/auth/school/tickets/redeem`).
 */
export function profileMergeRoutes(deps: {
  service: GuardianService
  merges: Merges
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  const parent = async (headers: Record<string, string | undefined>) => {
    const { actor } = await resolveParentGatewaySession(headers, deps)
    return { actorId: actor.actorId.toLowerCase(), sessionId: actor.sessionId.toLowerCase() }
  }
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/auth/parents/profiles/:id/merge-candidates',
      async ({ headers, params }) => ({
        candidates: await deps.merges.candidates(await parent(headers), params.id.toLowerCase()),
      }),
      { params: t.Object({ id }) },
    )
    .post(
      '/auth/parents/profile-merges',
      async ({ headers, body }) => {
        const command = StartProfileMergeCommandSchema.parse(body)
        return {
          merge: await deps.merges.start(await parent(headers), {
            sourceProfileId: command.sourceProfileId,
            targetProfileId: command.targetProfileId,
          }),
        }
      },
      { body: StartProfileMergeCommandSchema },
    )
    .get(
      '/auth/parents/profile-merges/:runId',
      async ({ headers, params }) => ({
        merge: await deps.merges.read(await parent(headers), params.runId.toLowerCase()),
      }),
      { params: t.Object({ runId: id }) },
    )
    .post(
      '/auth/parents/profile-merges/:runId/consent',
      async ({ headers, params, body }) => ({
        merge: await deps.merges.consent(
          await parent(headers),
          params.runId.toLowerCase(),
          ProfileMergeConsentCommandSchema.parse(body),
        ),
      }),
      { params: t.Object({ runId: id }), body: ProfileMergeConsentCommandSchema },
    )
}

/** Sessão própria; o SQL relê papel, impedimento e conferência antes de qualquer efeito. */
export function profileMergeAdminRoutes(deps: {
  service: GuardianService
  merges: Merges
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  const own = async (headers: Record<string, string | undefined>) => {
    const { actor } = await resolveParentGatewaySession(headers, deps)
    return actor
  }
  const response = { 200: z.strictObject({ case: ProfileMergeStaffCaseViewSchema }) }
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/auth/admin/profile-merges/:runId/revert-cases',
      async ({ headers, params, body }) => ({
        case: await deps.merges.prepareStaffRevert(
          await own(headers),
          params.runId.toLowerCase(),
          body,
        ),
      }),
      { params: t.Object({ runId: id }), body: PrepareProfileMergeStaffCaseSchema, response },
    )
    .get(
      '/auth/admin/profile-merges/:runId/revert-cases/:caseId',
      async ({ headers, params }) => ({
        case: await deps.merges.readStaffRevert(
          await own(headers),
          params.runId.toLowerCase(),
          params.caseId.toLowerCase(),
        ),
      }),
      { params: t.Object({ runId: id, caseId: id }), response },
    )
    .post(
      '/auth/admin/profile-merges/:runId/revert',
      async ({ headers, params, body }) => ({
        case: await deps.merges.requestRevert(await own(headers), params.runId.toLowerCase(), body),
      }),
      { params: t.Object({ runId: id }), body: ConfirmProfileMergeStaffCaseSchema, response },
    )
}

/** O propósito relido pelos pares antes de prever, aplicar ou desfazer (S2S, token interno). */
export function profileMergePurposeRoutes(deps: {
  merges: Pick<Merges, 'purpose'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/profile-merge-purpose', ({ body }) => deps.merges.purpose(body), {
      body: ProfileMergePurposeRequestSchema.unwrap(),
    })
}
