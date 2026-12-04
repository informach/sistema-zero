import { PayloadTooLargeError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ShowcaseService } from '../../../application/showcase/showcase.service'
import type { StudioPublicationProofRepository } from '../../../domain/ports/studio-reservation-repository.port'
import {
  AdultCommunityAccessBody,
  PlayCheckBody,
  ShowcaseByAuthorBody,
  StudioPublicationProvenanceBody,
} from '../dtos'
import { getRawBody, isOversizeBody } from '../raw-body'
import { assertWebhookSignature } from '../webhook-auth'

export interface InternalRoutesDeps {
  publicationProofs?: StudioPublicationProofRepository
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
      '/studio-publication-native-provenance',
      async ({ body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        if (!deps.publicationProofs) {
          set.status = 503
          return { error: { code: 'SERVICE_UNAVAILABLE' } }
        }
        return deps.publicationProofs.readNativeProvenance(body.publicationId, body.audience)
      },
      { body: StudioPublicationProvenanceBody },
    )
    .post(
      '/studio-publication-provenance',
      async ({ body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        if (!deps.publicationProofs) {
          set.status = 503
          return { error: { code: 'SERVICE_UNAVAILABLE' } }
        }
        return deps.publicationProofs.readProvenance(body.publicationId, body.audience)
      },
      { body: StudioPublicationProvenanceBody },
    )
    .post(
      '/adult-community-access',
      async ({ body }) => ({
        audience: 'adult' as const,
        available: await deps.showcase.adultCommunityAvailable(body.userId, body.accountId),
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
          ...(body.audience === 'adult' ? { audience: 'adult' as const } : {}),
        }
      },
      { body: PlayCheckBody },
    )
}
