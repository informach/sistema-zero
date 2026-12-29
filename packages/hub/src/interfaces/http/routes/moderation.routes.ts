import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import {
  AdminShowcasePlaysQuerySchema,
  AdminShowcasePlaysSchema,
} from '@sistemazero/core/multiplayer/admin-rooms'
import { Elysia } from 'elysia'
import { z } from 'zod'
import { requireHubGeneralActor } from '../../../application/access/general-actor'
import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import type { GeneralModerationService } from '../../../application/moderation/general-moderation.service'
import type { ShowcasePlayStatesReader } from '../../../domain/ports/showcase-play-states.port'
import { ValidationError } from '../../../domain/shared/errors'
import { assertInternalCaller, requireAdmin, resolveActor, resolveStaffFirstName } from '../auth'
import { AppealsQuery, IdParams, PendingQuery, ReportsQuery, SpaceIdQuery } from '../dtos'

const clampLimit = (value: number | undefined) =>
  value === undefined ? 20 : Math.min(100, Math.max(1, value))
/**
 * Motivo OPCIONAL da moderação (esconder/recusar um jogo do Mural) → vira o recado ao
 * aluno. Lido do corpo SEM schema (as rotas hoje são POST sem corpo — um schema
 * obrigatório quebraria os chamadores existentes); trim + teto de 1000 (espelha o
 * members). Corpo ausente/sem `reason` = moderação silenciosa (comportamento antigo).
 */
export function reasonFromBody(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined
  const raw = (body as { reason?: unknown }).reason
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return trimmed ? trimmed.slice(0, 1000) : undefined
}

export function operationIdFromBody(body: unknown): string | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('operationId' in body) ||
    body.operationId === undefined
  )
    return undefined
  const parsed = IdentityUuidSchema.safeParse(body.operationId)
  if (!parsed.success) throw new ValidationError('Informe uma operação válida.')
  return parsed.data
}
const resolveReportBody = z.strictObject({
  action: z.enum(['resolve', 'dismiss']),
  operationId: IdentityUuidSchema.optional(),
})
const resolveAppealBody = z.strictObject({
  action: z.enum(['accept', 'deny']),
  note: z.string().max(1000).nullable().optional(),
  operationId: IdentityUuidSchema.optional(),
})
const restrictionBody = z.strictObject({
  subject: LearningSubjectSchema,
  spaceId: IdentityUuidSchema,
  channelId: IdentityUuidSchema.nullable().optional(),
  expiresAt: z.iso.datetime().nullable().optional(),
  reason: z.string().max(1000).nullable().optional(),
  operationId: IdentityUuidSchema.optional(),
})
const removeRestrictionBody = z.strictObject({
  subject: LearningSubjectSchema,
  spaceId: IdentityUuidSchema,
  operationId: IdentityUuidSchema.optional(),
})
export interface ModerationRoutesDeps {
  actors: ResolveHubGeneralActorService
  requireAdminEnabled: boolean
  internalToken?: string
  moderation: GeneralModerationService
  /**
   * MP-48 (28/12/2026): o estado de revisão dos posts de vitrine pelo `playId`, para a fila das
   * publicações do Multiplayer no Admin. Ausente: a rota responde 404.
   */
  showcasePlays?: ShowcasePlayStatesReader
}
/** Operador atual próprio e alvo concreto; não usa o papel do JWT como bypass. */
export function moderationRoutes(deps: ModerationRoutesDeps) {
  const m = deps.moderation,
    actor = async (headers: Record<string, string | undefined>) => {
      requireAdmin(headers, deps.requireAdminEnabled)
      return deps.actors.resolve(resolveActor(headers))
    }
  return (
    new Elysia({ prefix: '/hub/admin' })
      .onBeforeHandle(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .get(
        '/pending',
        async ({ headers, query }) =>
          m.listPending(await actor(headers), {
            spaceId: query.spaceId,
            audience: query.audience,
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          }),
        { query: PendingQuery },
      )
      // MP-48 (28/12/2026): a fila das publicações do Multiplayer lê o estado de revisão de cada post
      // pelo `playId` (o mesmo operador atual da fila de moderação; só a equipe; só ids).
      .get('/showcase-plays', async ({ headers, query, set }) => {
        const context = requireHubGeneralActor(await actor(headers))
        const parsed = AdminShowcasePlaysQuerySchema.safeParse(query)
        if (!parsed.success) throw new ValidationError('Informe de 1 a 100 jogos.')
        if (!deps.showcasePlays) {
          set.status = 404
          return { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } }
        }
        const plays = await deps.showcasePlays.read(parsed.data.playIds, context)
        return AdminShowcasePlaysSchema.parse({
          plays: plays.map((play) => ({ ...play, createdAt: play.createdAt.toISOString() })),
        })
      })
      .post(
        '/threads/:id/approve',
        async ({ headers, params, body }) =>
          m.approveThread(await actor(headers), params.id, operationIdFromBody(body)),
        { params: IdParams },
      )
      .post(
        '/threads/:id/reject',
        async ({ headers, params, body }) =>
          m.rejectThread(
            await actor(headers),
            params.id,
            reasonFromBody(body),
            resolveStaffFirstName(headers),
            operationIdFromBody(body),
          ),
        { params: IdParams },
      )
      .post(
        '/comments/:id/approve',
        async ({ headers, params, body }) =>
          m.approveComment(await actor(headers), params.id, operationIdFromBody(body)),
        { params: IdParams },
      )
      .post(
        '/comments/:id/reject',
        async ({ headers, params, body }) =>
          m.rejectComment(
            await actor(headers),
            params.id,
            reasonFromBody(body),
            operationIdFromBody(body),
          ),
        { params: IdParams },
      )
      .post(
        '/threads/:id/hide',
        async ({ headers, params, body }) =>
          m.hideThread(
            await actor(headers),
            params.id,
            reasonFromBody(body),
            resolveStaffFirstName(headers),
            operationIdFromBody(body),
          ),
        { params: IdParams },
      )
      .post(
        '/threads/:id/delete',
        async ({ headers, params, body }) =>
          m.deleteThread(
            await actor(headers),
            params.id,
            reasonFromBody(body),
            operationIdFromBody(body),
          ),
        { params: IdParams },
      )
      .post(
        '/comments/:id/hide',
        async ({ headers, params, body }) =>
          m.hideComment(
            await actor(headers),
            params.id,
            reasonFromBody(body),
            operationIdFromBody(body),
          ),
        { params: IdParams },
      )
      .post(
        '/comments/:id/delete',
        async ({ headers, params, body }) =>
          m.deleteComment(
            await actor(headers),
            params.id,
            reasonFromBody(body),
            operationIdFromBody(body),
          ),
        { params: IdParams },
      )
      .post(
        '/threads/:id/pin',
        async ({ headers, params, body }) =>
          m.setPinned(await actor(headers), params.id, true, operationIdFromBody(body)),
        { params: IdParams },
      )
      .post(
        '/threads/:id/unpin',
        async ({ headers, params, body }) =>
          m.setPinned(await actor(headers), params.id, false, operationIdFromBody(body)),
        { params: IdParams },
      )
      .post(
        '/threads/:id/lock',
        async ({ headers, params, body }) =>
          m.setLocked(await actor(headers), params.id, true, operationIdFromBody(body)),
        { params: IdParams },
      )
      .post(
        '/threads/:id/unlock',
        async ({ headers, params, body }) =>
          m.setLocked(await actor(headers), params.id, false, operationIdFromBody(body)),
        { params: IdParams },
      )
      .get(
        '/reports',
        async ({ headers, query }) =>
          m.listReports(await actor(headers), {
            spaceId: query.spaceId,
            audience: query.audience,
            status: query.status,
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          }),
        { query: ReportsQuery },
      )
      .post(
        '/reports/:id/resolve',
        async ({ headers, params, body }) =>
          m.resolveReport(await actor(headers), params.id, body.action, body.operationId),
        { params: IdParams, body: resolveReportBody },
      )
      .get(
        '/appeals',
        async ({ headers, query }) =>
          m.listAppeals(await actor(headers), {
            spaceId: query.spaceId,
            audience: query.audience,
            status: query.status,
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          }),
        { query: AppealsQuery },
      )
      .post(
        '/appeals/:id/resolve',
        async ({ headers, params, body }) =>
          m.resolveAppeal(
            await actor(headers),
            params.id,
            body.action,
            body.note,
            body.operationId,
          ),
        { params: IdParams, body: resolveAppealBody },
      )
      .post(
        '/mutes',
        async ({ headers, body }) => m.createMuteBan(await actor(headers), 'mute', body),
        { body: restrictionBody },
      )
      .post(
        '/bans',
        async ({ headers, body }) => m.createMuteBan(await actor(headers), 'ban', body),
        { body: restrictionBody },
      )
      .post(
        '/mutes/remove',
        async ({ headers, body }) => m.removeMuteBan(await actor(headers), 'mute', body),
        { body: removeRestrictionBody },
      )
      .post(
        '/bans/remove',
        async ({ headers, body }) => m.removeMuteBan(await actor(headers), 'ban', body),
        { body: removeRestrictionBody },
      )
      .get(
        '/mutes-bans',
        async ({ headers, query }) => m.listMutesBans(await actor(headers), query.spaceId),
        { query: SpaceIdQuery },
      )
  )
}
