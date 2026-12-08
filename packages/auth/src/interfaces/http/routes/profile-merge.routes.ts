import { ForbiddenError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  ProfileMergeConsentCommandSchema,
  ProfileMergePurposeRequestSchema,
  StartProfileMergeCommandSchema,
} from '@sistemazero/core/profile-merge'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { ProfileMergeService } from '../../../application/profile-merge/profile-merge.service'
import { resolveGatewayActor } from '../auth'
import { requireInternalFactSource } from '../internal-auth'
import { policyAdminActor } from '../policy-admin-actor'
import { resolveParentGatewaySession } from './parent-session'

type Merges = Pick<
  ProfileMergeService,
  'start' | 'read' | 'candidates' | 'consent' | 'requestRevert' | 'purpose'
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

/** A volta de uma junção pronta: só o superadmin, pela borda (auditada). */
export function profileMergeAdminRoutes(deps: {
  merges: Merges
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/admin/profile-merges/:runId/revert',
    async ({ headers, params, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      const staffId = policyAdminActor(headers, deps.internalToken)
      if (resolveGatewayActor(headers)?.role !== 'superadmin')
        throw new ForbiddenError('Só o superadmin desfaz uma junção.')
      return { merge: await deps.merges.requestRevert(staffId, params.runId.toLowerCase()) }
    },
    { params: t.Object({ runId: t.String({ pattern: IDENTITY_UUID_PATTERN }) }) },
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
