import {
  LearnerRemovalPurposeRequestSchema,
  RequestLearnerRemovalSchema,
} from '@sistemazero/core/account-removal/learner'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { DrizzleLearnerRemovalRepository } from '../../../infrastructure/persistence/drizzle/learner-removal.repository'
import { requireInternalFactSource } from '../internal-auth'
import { resolveParentGatewaySession } from './parent-session'

type Removal = Pick<DrizzleLearnerRemovalRepository, 'request' | 'cancel' | 'read' | 'listMine'>

/**
 * Exclusão definitiva do perfil da criança, pela área dos responsáveis (Família). Pedir e cancelar
 * exigem o responsável principal com login recente; ler vale para quem tem a guarda.
 */
export function learnerRemovalRoutes(deps: {
  service: GuardianService
  removal: Removal
  internalToken: string | undefined
}) {
  const params = t.Object({ id: t.String({ pattern: IDENTITY_UUID_PATTERN }) })
  const cancelParams = t.Object({
    id: t.String({ pattern: IDENTITY_UUID_PATTERN }),
    operationId: t.String({ pattern: IDENTITY_UUID_PATTERN }),
  })
  return new Elysia()
    .get('/auth/parents/removals', async ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      const { actor } = await resolveParentGatewaySession(headers, deps)
      return { removals: await deps.removal.listMine(actor) }
    })
    .get(
      '/auth/parents/profiles/:id/removal',
      async ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return { removal: await deps.removal.read(actor, params.id) }
      },
      { params },
    )
    .post(
      '/auth/parents/profiles/:id/removal',
      async ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        const command = RequestLearnerRemovalSchema.parse(body)
        return { removal: await deps.removal.request(actor, params.id, command.operationId) }
      },
      { params, body: RequestLearnerRemovalSchema },
    )
    .post(
      '/auth/parents/profiles/:id/removal/:operationId/cancel',
      async ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return { removal: await deps.removal.cancel(actor, params.id, params.operationId) }
      },
      { params: cancelParams },
    )
}

/** O propósito relido pelos serviços pares antes de apagar (S2S, token interno). */
export function learnerRemovalPurposeRoutes(deps: {
  removal: Pick<DrizzleLearnerRemovalRepository, 'purpose'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/learner-removal-purpose', ({ body }) => deps.removal.purpose(body), {
      body: LearnerRemovalPurposeRequestSchema.unwrap(),
    })
}

/** Só as consultas. Desligar o recurso nunca monta os caminhos de escrita. */
export function disabledLearnerRemovalRoutes(deps: {
  service: GuardianService
  internalToken: string | undefined
}) {
  const disabled = async (headers: Record<string, string | undefined>) => {
    await resolveParentGatewaySession(headers, deps)
    return Response.json(
      {
        error: {
          code: 'LEARNER_REMOVAL_DISABLED',
          message: 'A exclusão de perfis está desativada.',
        },
      },
      { status: 404, headers: { 'cache-control': 'private, no-store' } },
    )
  }
  return new Elysia()
    .get('/auth/parents/removals', ({ headers }) => disabled(headers))
    .get('/auth/parents/profiles/:id/removal', ({ headers }) => disabled(headers), {
      params: t.Object({ id: t.String({ pattern: IDENTITY_UUID_PATTERN }) }),
    })
}
