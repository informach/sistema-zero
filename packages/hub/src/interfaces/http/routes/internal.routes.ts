import { PayloadTooLargeError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { ShowcaseService } from '../../../application/showcase/showcase.service'
import { AdultCommunityAccessBody, PlayCheckBody, ShowcaseByAuthorBody } from '../dtos'
import { getRawBody, isOversizeBody } from '../raw-body'
import { assertWebhookSignature } from '../webhook-auth'

export interface InternalRoutesDeps {
  showcase: ShowcaseService
  webhookSecret: string
  toleranceSeconds: number
}

/** Existing HMAC transport for public singular showcase, play validation and adult availability.
 * Private reports use subject-report.routes.ts with current per-subject authority; bare aggregates retired.
 */
export function internalRoutes(deps: InternalRoutesDeps) {
  const verify = ({
    request,
    headers,
  }: {
    request: Request
    headers: Record<string, string | undefined>
  }) => {
    if (isOversizeBody(request)) throw new PayloadTooLargeError()
    assertWebhookSignature({
      secret: deps.webhookSecret,
      method: request.method,
      path: new URL(request.url).pathname,
      rawBody: getRawBody(request),
      deliveryId: headers['x-delivery-id'],
      signatureHeader: headers['x-signature'],
      toleranceSeconds: deps.toleranceSeconds,
    })
  }

  return new Elysia({ prefix: '/hub/internal' })
    .onTransform(verify)
    .post(
      '/public-portfolio',
      ({ body }) => deps.showcase.publicPortfolio(body.authorId, body.cursor),
      {
        body: t.Object({
          authorId: t.String({ format: 'uuid' }),
          cursor: t.Optional(t.String({ minLength: 1, maxLength: 1024 })),
        }),
      },
    )
    .post(
      '/adult-community-access',
      async ({ body }) => ({
        audience: 'adult' as const,
        available: await deps.showcase.adultCommunityAvailable(
          body.userId,
          body.accountId,
          body.learningActor,
        ),
      }),
      { body: AdultCommunityAccessBody },
    )
    .post(
      // Perfil público kids — TODOS os jogos de vitrine de UM autor (perfil), com CAPA
      // e sem janela. Como a de cima, NUNCA é exposta no gateway (o members é o portão:
      // só monta a seção num perfil PÚBLICO). Os jogos já são públicos no /jogar.
      '/showcase-by-author',
      async ({ body }) => {
        const items = await deps.showcase.listShowcaseByAuthor(
          body.authorId,
          body.limit ?? 24,
          body.audience ?? 'kids',
        )
        return {
          ...(body.audience === 'adult' ? { audience: 'adult' as const } : {}),
          items: items.map((i) => ({
            title: i.title,
            playId: i.playId,
            coverImageUrl: i.coverImageUrl,
            createdAt: i.createdAt.toISOString(),
          })),
        }
      },
      { body: ShowcaseByAuthorBody },
    )
    .post('/family-withdraw', ({ body }) => deps.showcase.retirarPelaFamilia(body), {
      body: t.Object(
        {
          profileId: t.String({ format: 'uuid' }),
          playId: t.String({ format: 'uuid' }),
          validUntil: t.String({ format: 'date-time' }),
        },
        { additionalProperties: false },
      ),
    })
    .post(
      // Validação do REMIX (members→hub S2S): o marco `studio_remix` do members só é
      // gravado p/ um playId REAL e visível — sem isto, POST direto com uuid aleatório
      // farmaria a missão. Devolve o autor (perfil) p/ o members recusar self-remix.
      // SELECT puro (sem countHit — validar não é jogar).
      '/play-check',
      async ({ body }) => {
        const res = await deps.showcase.isPlayable(body.playId, false, body.audience ?? 'kids')
        return {
          visible: res.visible,
          authorId: res.visible ? res.authorId : null,
          // MP-26: a conta do autor (a regra de hospedagem do Members). Post antigo sem a conta
          // guardada: `null`, e o Members trata o dono como não comprovado.
          authorAccountId: res.visible ? res.authorAccountId : null,
          ...(body.audience === 'adult' ? { audience: 'adult' as const } : {}),
        }
      },
      { body: PlayCheckBody },
    )
}
