import { Elysia, t } from 'elysia'
import type { AccessCheckService } from '../../../application/access-check/access-check.service'
import { assertAdultCreativeAccess } from '../../../application/creator-tools/adult-creative-access'
import type { StudioBuilderService } from '../../../application/studio-pro/studio-builder.service'
import { StudioAiUnavailableError } from '../../../domain/ai-usage/studio-ai.errors'
import type { AdultToolGate } from '../../../domain/creator-tools/tool-access'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

export function studioBuilderRoutes(deps: {
  service?: StudioBuilderService
  internalToken?: string
  accessCheck: AccessCheckService
  /** Lote FA: as ferramentas do adulto (a faixa Realizador). */
  adultTools?: AdultToolGate
}) {
  return new Elysia({ prefix: '/members/internal/studio-ai' })
    .onTransform(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
    })
    .post('/builder/cleanup', async ({ set }) => {
      set.headers['Cache-Control'] = 'no-store'
      if (!deps.service) throw new StudioAiUnavailableError()
      return { deleted: await deps.service.purgeExpired() }
    })
    .post('/builder/availability', ({ set, query }) => {
      set.headers['Cache-Control'] = 'no-store'
      return {
        ...(query.audience === 'adult' ? { audience: 'adult' as const } : {}),
        available: Boolean(
          query.audience === 'adult'
            ? deps.service?.adultExecutionAvailable
            : deps.service?.executionAvailable,
        ),
      }
    })
    .post(
      '/builder/history',
      async ({ body, set }) => {
        set.headers['Cache-Control'] = 'no-store'
        if (!deps.service) throw new StudioAiUnavailableError()
        return {
          ...(body.actor.audience === 'adult' ? { audience: 'adult' as const } : {}),
          page: await deps.service.list(body.actor, body.query),
        }
      },
      {
        body: t.Object({
          actor: t.Object({
            accountId: t.String({ format: 'uuid' }),
            userId: t.String({ format: 'uuid' }),
            privileged: t.Boolean(),
            studioGrant: t.Optional(
              t.Union([t.Literal('family-admin'), t.Literal('staff-preview')]),
            ),
            audience: t.Optional(t.Union([t.Literal('adult'), t.Literal('kids')])),
          }),
          query: t.Unknown(),
        }),
      },
    )
    .post(
      '/builder',
      async ({ body, set, request }) => {
        set.headers['Cache-Control'] = 'no-store'
        if (!deps.service) throw new StudioAiUnavailableError()
        const retainingWork =
          body.command !== null &&
          typeof body.command === 'object' &&
          'operation' in body.command &&
          typeof body.command.operation === 'string' &&
          (['get', 'latest', 'cancel', 'discard', 'preview-release', 'remove-project'].includes(
            body.command.operation,
          ) ||
            (body.command.operation === 'checkpoint' &&
              'phase' in body.command &&
              body.command.phase === 'failed'))
        if (body.actor.audience === 'adult' && !retainingWork)
          await assertAdultCreativeAccess(deps, body.actor, 'studio', true, true)
        if (!body.actor.privileged && !retainingWork && body.actor.audience !== 'adult') {
          const access = await deps.accessCheck.execute(
            body.actor.accountId,
            ['estudio-completo'],
            body.actor.userId,
          )
          if (
            !access.grants.includes('estudio-completo') &&
            !access.communities.includes('estudio-completo')
          )
            throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo')
        }
        return {
          ...(body.actor.audience === 'adult' ? { audience: 'adult' as const } : {}),
          state: await deps.service.execute(body.actor, body.command, request.signal),
        }
      },
      {
        body: t.Object({
          actor: t.Object({
            accountId: t.String({ format: 'uuid' }),
            userId: t.String({ format: 'uuid' }),
            privileged: t.Boolean(),
            studioGrant: t.Optional(
              t.Union([t.Literal('family-admin'), t.Literal('staff-preview')]),
            ),
            audience: t.Optional(t.Union([t.Literal('adult'), t.Literal('kids')])),
          }),
          command: t.Unknown(),
        }),
      },
    )
}
