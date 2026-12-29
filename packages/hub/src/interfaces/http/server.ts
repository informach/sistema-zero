import { swagger } from '@elysiajs/swagger'
import {
  type AccountDeletionFence,
  assertAccountMutationAllowed,
  PayloadTooLargeError,
} from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { Env } from '../../infrastructure/config/env'
import { assertSupportReadOnly } from './auth'
import { buildErrorResponse } from './error-handler'
import { isOversizeBody, markOversizeBody, setRawBody } from './raw-body'
import { accountDeletionRoutes } from './routes/account-deletion.routes'
import { type AdminRoutesDeps, adminRoutes } from './routes/admin.routes'
import { adultRemovalPeerRoutes } from './routes/adult-removal-peer.routes'
import { type AttachmentsRoutesDeps, attachmentsRoutes } from './routes/attachments.routes'
import { communityAgreementsRoutes } from './routes/community-agreements.routes'
import { familyShowcaseRoutes } from './routes/family-showcase.routes'
import { generalModerationDeliveryRoutes } from './routes/general-moderation-delivery.routes'
import { healthRoutes, type ReadinessProbe } from './routes/health.routes'
import { type InstitutionRoutesDeps, institutionRoutes } from './routes/institution.routes'
import { type InternalRoutesDeps, internalRoutes } from './routes/internal.routes'
import { learnerRemovalPeerRoutes } from './routes/learner-removal-peer.routes'
import { type ModerationRoutesDeps, moderationRoutes } from './routes/moderation.routes'
import { profileMergeRoutes } from './routes/profile-merge.routes'
import { type ReactionsRoutesDeps, reactionsRoutes } from './routes/reactions.routes'
import { type ReportRoutesDeps, reportRoutes } from './routes/report.routes'
import { type SchoolWallRoutesDeps, schoolWallRoutes } from './routes/school-wall.routes'
import { type ShowcaseRoutesDeps, showcaseRoutes } from './routes/showcase.routes'
import { type SpacesRoutesDeps, spacesRoutes } from './routes/spaces.routes'
import { subjectReportRoutes } from './routes/subject-report.routes'
import { type ThreadsRoutesDeps, threadsRoutes } from './routes/threads.routes'
import { weeklyParentReportGamesRoutes } from './routes/weekly-parent-report-games.routes'

export interface HttpDeps {
  env: Env
  logger: Logger
  accountDeletionFence: AccountDeletionFence
  /** P1-02/A6: par Hub da remoção adulta V2 (só com o Auth configurado). */
  adultRemovalPeer?: Parameters<typeof adultRemovalPeerRoutes>[0]
  /** Exclusão do perfil da criança: o par (com o Auth configurado) e a fila dos anexos. */
  learnerRemoval?: Parameters<typeof learnerRemovalPeerRoutes>[0]
  /** Lote M do Sistema Zero Escola: o par Hub da junção do perfil da escola no da família. */
  profileMergePeer?: Parameters<typeof profileMergeRoutes>[0]
  /** Probe de readiness (`/readyz`): banco alcançável. */
  communityAgreements: Parameters<typeof communityAgreementsRoutes>[0]
  readiness: ReadinessProbe
  spaces: SpacesRoutesDeps
  threads: ThreadsRoutesDeps
  attachments: AttachmentsRoutesDeps
  reactions: ReactionsRoutesDeps
  report: ReportRoutesDeps
  showcase: ShowcaseRoutesDeps
  /** Mural "Da minha família" (proposta Família): `GET /hub/showcase/family`. */
  familyShowcase: Parameters<typeof familyShowcaseRoutes>[0]
  admin: AdminRoutesDeps
  moderation: ModerationRoutesDeps
  /** S2S direto members→hub (HMAC) — report dos pais. */
  internal: InternalRoutesDeps
  subjectReport?: Parameters<typeof subjectReportRoutes>[0]
  weeklyParentReportGames?: Parameters<typeof weeklyParentReportGamesRoutes>[0]
  moderationDelivery?: Parameters<typeof generalModerationDeliveryRoutes>[0]
  /** O mural de cada instituição (lote 17): a sincronização e a moderação da instituição. */
  institution: InstitutionRoutesDeps
  /** C4: o mural da escola, só do serviço das escolas (`/hub/internal/school-wall/*`). */
  schoolWall?: SchoolWallRoutesDeps
}

/**
 * Monta a app Elysia: teto de corpo (anti-DoS) + captura do corpo bruto (p/ HMAC),
 * tratamento central de erros, Swagger (fora de produção) e as rotas. As rotas de
 * negócio são adicionadas pelas fatias seguintes (spaces/channels/threads/...).
 */
export function createServer(deps: HttpDeps) {
  const app = new Elysia({
    serve: { maxRequestBodySize: deps.env.MAX_REQUEST_BODY_BYTES },
  })
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      const maxBytes = deps.env.MAX_REQUEST_BODY_BYTES
      const declared = Number(request.headers.get('content-length') ?? '0')
      if (Number.isFinite(declared) && declared > maxBytes) {
        markOversizeBody(request)
        return undefined
      }
      if (contentType?.includes('application/json')) {
        const text = await request.text()
        if (Buffer.byteLength(text, 'utf8') > maxBytes) {
          markOversizeBody(request)
          return {}
        }
        // Guarda o corpo BRUTO p/ a verificação HMAC dos webhooks.
        setRawBody(request, text)
        return text.length > 0 ? JSON.parse(text) : {}
      }
      return undefined
    })
    // Corpo acima do teto (marcado no onParse) → 413 explícito em TODA rota — sem
    // isto o aluno/BFF cairia num 422 confuso com corpo vazio. Espelha o members.
    .onTransform({ as: 'global' }, ({ request }) => {
      if (isOversizeBody(request)) {
        throw new PayloadTooLargeError('Corpo da requisição excede o limite')
      }
    })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body, headers } = buildErrorResponse({ code, error, logger: deps.logger })
      set.status = status
      for (const [name, value] of Object.entries(headers ?? {})) set.headers[name] = value
      return body
    })
    // Suporte na área da criança (09/12/2026): a sessão de suporte só lê no Hub. No `onRequest`,
    // antes da leitura e da validação do corpo: a recusa vem sempre primeiro.
    .onRequest(({ request }) =>
      assertSupportReadOnly(request.method, Object.fromEntries(request.headers)),
    )
    .onBeforeHandle({ as: 'global' }, ({ request, headers }) =>
      assertAccountMutationAllowed({
        method: request.method,
        headers,
        fence: deps.accountDeletionFence,
      }),
    )

  if (deps.env.NODE_ENV !== 'production') {
    app.use(
      swagger({
        path: '/swagger',
        documentation: {
          info: {
            title: 'Sistema Zero — Hub (Comunidade) API',
            version: '0.1.0',
            description: 'Comunidade em fórum: servidores, canais, tópicos, comentários e reações.',
          },
        },
      }),
    )
  }

  return app
    .use(healthRoutes(deps.readiness))
    .use(communityAgreementsRoutes(deps.communityAgreements))
    .use(spacesRoutes(deps.spaces))
    .use(threadsRoutes(deps.threads))
    .use(attachmentsRoutes(deps.attachments))
    .use(reactionsRoutes(deps.reactions))
    .use(reportRoutes(deps.report))
    .use(showcaseRoutes(deps.showcase))
    .use(familyShowcaseRoutes(deps.familyShowcase))
    .use(
      accountDeletionRoutes({
        purgeUserData: deps.admin.purgeUserData,
        internalToken: deps.admin.internalToken,
      }),
    )
    .use(deps.adultRemovalPeer ? adultRemovalPeerRoutes(deps.adultRemovalPeer) : new Elysia())
    .use(deps.learnerRemoval ? learnerRemovalPeerRoutes(deps.learnerRemoval) : new Elysia())
    .use(deps.profileMergePeer ? profileMergeRoutes(deps.profileMergePeer) : new Elysia())
    .use(adminRoutes(deps.admin))
    .use(moderationRoutes(deps.moderation))
    .use(internalRoutes(deps.internal))
    .use(deps.subjectReport ? subjectReportRoutes(deps.subjectReport) : new Elysia())
    .use(
      deps.weeklyParentReportGames
        ? weeklyParentReportGamesRoutes(deps.weeklyParentReportGames)
        : new Elysia(),
    )
    .use(
      deps.moderationDelivery
        ? generalModerationDeliveryRoutes(deps.moderationDelivery)
        : new Elysia(),
    )
    .use(institutionRoutes(deps.institution))
    .use(deps.schoolWall ? schoolWallRoutes(deps.schoolWall) : new Elysia())
}
