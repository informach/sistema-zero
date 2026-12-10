import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { z } from 'zod'
import type { FreeToolAccessService } from '../../../application/creations/free-tool-access.service'
import type { NativeFreeCreationsService } from '../../../application/creations/native-free-creations.service'
import { canonicalCreationSourceRefusal } from '../../../domain/creations/canonical-creation-source'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { CreationSourceModeReader } from '../../../domain/ports/creation-source-mode.port'
import { withPrivateLearningStorage } from '../../../infrastructure/persistence/drizzle/private-learning-storage'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'
import * as D from '../dtos/native-free-creations'

export type NativeFreeCreationsRoutesDeps = {
  internalToken: string | undefined
  /**
   * Virada, lote V5: o transporte canônico das ferramentas livres fica escuro antes da V7. Toda rota
   * recusa, depois das guardas da origem e antes de qualquer trabalho, se a fonte global não está em
   * `canonical` (`legacy`: 409 `CREATION_REOPEN_REQUIRED`; `frozen`: 503
   * `CREATION_SOURCE_MIGRATING`), para todo sujeito: as ferramentas livres do perfil da escola estão
   * fechadas hoje e continuam fechadas. Os gravadores conferem de novo sob a trava.
   */
  source: CreationSourceModeReader
  access: Pick<FreeToolAccessService, 'inspect'>
  creations: Pick<
    NativeFreeCreationsService,
    | 'list'
    | 'usage'
    | 'reserve'
    | 'confirm'
    | 'download'
    | 'remove'
    | 'numberedIntent'
    | 'paletteHead'
    | 'paletteTicket'
    | 'studioHead'
    | 'studioTicket'
  >
}
type Kind = 'learner' | 'adult'

function decode<T extends { actor: LearningDeliveryActor }>(
  schema: z.ZodType<T>,
  body: unknown,
  kind: Kind,
): T {
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new ValidationError('Comando privado de criação inválido.')
  if (parsed.data.actor.kind !== (kind === 'learner' ? 'learner_profile' : 'adult_account'))
    throw new ValidationError('O ator não corresponde ao caminho da criação.')
  return parsed.data
}

/**
 * Virada, lote V5: o transporte privado das ferramentas livres no armazenamento canônico, montado
 * no composition root e escuro antes da V7 (ver `source`).
 */
export function nativeFreeCreationsRoutes(deps: NativeFreeCreationsRoutesDeps) {
  function subjectRoutes(kind: Kind) {
    const service = deps.creations
    // This private HTTP boundary has no Treaty consumer. Register on the controller
    // without exporting the cross product of twelve deep protocol result types.
    const controller = new Elysia({ prefix: `/members/internal/free-creations/${kind}` })
    controller
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers, request }) => {
        if (!deps.internalToken?.trim()) throw new LearningIdentityUnavailableError()
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
        assertMemberShellConsumer(headers['x-consumer-id'])
        if (
          'authorization' in headers ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Use somente o comando privado do member-shell.')
        if (new URL(request.url).search)
          throw new ValidationError('Use somente o corpo do comando privado.')
      })
      .onBeforeHandle(async () => {
        const refusal = canonicalCreationSourceRefusal(await deps.source.mode())
        if (refusal) throw refusal
      })
      .onError(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .post('/inspect', ({ body }) => {
        const c = decode(D.NativeFreeInspectBodySchema, body, kind)
        return withPrivateLearningStorage(() =>
          deps.access.inspect({
            purpose: 'free_tool_access_v1',
            actor: c.actor,
            selection: c.input,
          }),
        )
      })
      .post('/list', ({ body }) => {
        const c = decode(D.NativeFreeListBodySchema, body, kind)
        return withPrivateLearningStorage(async () => {
          const view = await service.list(c.actor, c.input)
          return {
            ...view,
            result: { ...view.result, items: view.result.items.map(D.nativeFreeCreationListItem) },
          }
        })
      })
      .post('/usage', ({ body }) => {
        const c = decode(D.NativeFreeUsageBodySchema, body, kind)
        return withPrivateLearningStorage(() => service.usage(c.actor, c.input))
      })
      .post('/reserve', ({ body }) => {
        const c = decode(D.NativeFreeReserveBodySchema, body, kind)
        return withPrivateLearningStorage(() =>
          service.reserve(c.actor, { ...c.input, itemUpdatedAt: new Date(c.input.itemUpdatedAt) }),
        )
      })
      .post('/confirm', ({ body }) => {
        const c = decode(D.NativeFreeConfirmBodySchema, body, kind)
        return withPrivateLearningStorage(async () => {
          const view = await service.confirm(c.actor, c.input)
          return {
            ...view,
            result: {
              ...view.result,
              item: D.nativeFreeCreationSummary(view.result.item),
              ...(view.result.studioSeal
                ? {
                    studioSeal: {
                      ...view.result.studioSeal,
                      item: D.nativeFreeCreationSummary(view.result.studioSeal.item),
                    },
                  }
                : {}),
            },
          }
        })
      })
      .post('/download', ({ body }) => {
        const c = decode(D.NativeFreeDownloadBodySchema, body, kind)
        return withPrivateLearningStorage(async () => {
          const view = await service.download(c.actor, c.input)
          return {
            ...view,
            result: { ...view.result, summary: D.nativeFreeCreationSummary(view.result.summary) },
          }
        })
      })
      .post('/remove', ({ body }) => {
        const c = decode(D.NativeFreeRemoveBodySchema, body, kind)
        return withPrivateLearningStorage(() => service.remove(c.actor, c.input))
      })
      .post('/numbered-intent', ({ body }) => {
        const c = decode(D.NativeFreeNumberedIntentBodySchema, body, kind)
        return withPrivateLearningStorage(() => service.numberedIntent(c.actor, c.input))
      })
      .post('/palette-head', ({ body }) => {
        const c = decode(D.NativeFreePaletteHeadBodySchema, body, kind)
        return withPrivateLearningStorage(async () => {
          const view = await service.paletteHead(c.actor, c.input)
          return {
            ...view,
            result: {
              ...view.result,
              download: view.result.download
                ? {
                    ...view.result.download,
                    summary: D.nativeFreeCreationSummary(view.result.download.summary),
                  }
                : null,
            },
          }
        })
      })
      .post('/palette-ticket', ({ body }) => {
        const c = decode(D.NativeFreePaletteTicketBodySchema, body, kind)
        return withPrivateLearningStorage(async () => {
          const view = await service.paletteTicket(c.actor, c.input)
          return {
            ...view,
            result: view.result.committed
              ? { ...view.result, item: D.nativeFreeCreationSummary(view.result.item) }
              : view.result,
          }
        })
      })
      .post('/studio-head', ({ body }) => {
        const c = decode(D.NativeFreeStudioHeadBodySchema, body, kind)
        return withPrivateLearningStorage(() => service.studioHead(c.actor, c.input))
      })
      .post('/studio-ticket', ({ body }) => {
        const c = decode(D.NativeFreeStudioTicketBodySchema, body, kind)
        return withPrivateLearningStorage(async () => {
          const view = await service.studioTicket(c.actor, c.input)
          return {
            ...view,
            result: view.result.committed
              ? { ...view.result, item: D.nativeFreeCreationSummary(view.result.item) }
              : view.result,
          }
        })
      })
    return controller
  }
  return new Elysia().use(subjectRoutes('learner')).use(subjectRoutes('adult'))
}
