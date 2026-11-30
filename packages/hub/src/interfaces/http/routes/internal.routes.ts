import { PayloadTooLargeError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ShowcaseService } from '../../../application/showcase/showcase.service'
import type { StudioPublicationProofRepository } from '../../../domain/ports/studio-reservation-repository.port'
import { ValidationError } from '../../../domain/shared/errors'
import {
  ActivityByAuthorsBody,
  AdultCommunityAccessBody,
  PlayCheckBody,
  ShowcaseByAuthorBody,
  ShowcaseByAuthorsBody,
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

/** Janela máxima da consulta (report é semanal; um range gigante seria abuso). */
const MAX_WINDOW_MS = 45 * 86_400_000

function parseIsoDate(raw: string, field: string): Date {
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) throw new ValidationError(`${field} inválido (ISO-8601)`)
  return d
}

/**
 * Rotas S2S DIRETAS members→hub, autenticadas por HMAC sobre o corpo BRUTO
 * (`GATEWAY_HMAC_SECRET`, mesmo canônico dos webhooks — o members já assina com
 * ele). ⚠️ `showcase-by-authors` NUNCA é exposta no gateway: devolve os playIds
 * dos filhos de uma conta — na borda vazaria jogos entre famílias. O members é
 * quem garante que os `authorIds` pedidos são os perfis da conta do report.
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
      '/showcase-by-authors',
      async ({ body }) => {
        const from = parseIsoDate(body.from, 'from')
        const to = parseIsoDate(body.to, 'to')
        if (to.getTime() <= from.getTime() || to.getTime() - from.getTime() > MAX_WINDOW_MS) {
          throw new ValidationError('janela inválida')
        }
        const items = await deps.showcase.showcaseByAuthors(body.authorIds, from, to)
        return {
          items: items.map((i) => ({
            authorId: i.authorId,
            title: i.title,
            playId: i.playId,
            createdAt: i.createdAt.toISOString(),
          })),
        }
      },
      { body: ShowcaseByAuthorsBody },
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
    .post(
      // "Uso por ferramenta" do admin (members→hub S2S): participação agregada por
      // autor (perfil) no Clube (tópicos/comentários APROVADOS — mesma régua do XP;
      // comentário em post de VITRINE não conta como Clube) e no Mural (vitrines
      // visíveis + plays). Como as irmãs, NUNCA vai ao gateway: agrega atividade de
      // QUALQUER perfil — o members é quem restringe aos perfis da conta consultada.
      // TODO authorId pedido volta no array (sem atividade → zeros/nulls).
      '/activity-by-authors',
      async ({ body }) => {
        const items = await deps.showcase.activityByAuthors(body.authorIds)
        return {
          items: items.map((i) => ({
            authorId: i.authorId,
            clubThreads: i.clubThreads,
            clubComments: i.clubComments,
            lastClubActivityAt: i.lastClubActivityAt ? i.lastClubActivityAt.toISOString() : null,
            showcasePublished: i.showcasePublished,
            showcasePlays: i.showcasePlays,
            lastShowcaseAt: i.lastShowcaseAt ? i.lastShowcaseAt.toISOString() : null,
          })),
        }
      },
      { body: ActivityByAuthorsBody },
    )
}
