import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { SCHOOL_PLAY_SESSION_PATH } from '@sistemazero/core/multiplayer/school-rooms'
import { Elysia, t } from 'elysia'
import type { SchoolAccessService } from '../../../application/school-access/school-access.service'
import type { AccessTokenClaims, TokenIssuer } from '../../../domain/ports/token-issuer.port'
import { SchoolSessionInvalidError } from '../../../domain/school-access/errors'
import { extractBearer, resolveClientIp } from '../auth'
import { requireInternalToken } from '../internal-auth'

const id = t.String({ format: 'uuid' })
const day = t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
const deviceToken = t.String({ minLength: 43, maxLength: 43, pattern: '^[A-Za-z0-9_-]{43}$' })
const badgeBody = t.Object({
  deviceToken,
  code: t.Optional(t.String({ minLength: 1, maxLength: 20 })),
  qr: t.Optional(t.String({ minLength: 1, maxLength: 80 })),
})
const accessItem = { registrationId: id, className: t.String({ minLength: 1, maxLength: 80 }) }

type Headers = Record<string, string | undefined>

/**
 * As rotas internas do acesso da escola: só o consumidor HMAC `institutions` pela borda. Exige o
 * token interno configurado (também no dev: nunca fica aberta), o `x-consumer-id` que a borda
 * re-injeta depois de conferir o HMAC e nenhuma identidade de pessoa.
 */
function requireSchoolInternal(headers: Headers, expected: string | undefined) {
  if (!expected?.trim()) throw new UnauthorizedError('Rota interna não configurada.')
  requireInternalToken(headers, expected)
  if (headers['x-consumer-id'] !== 'institutions')
    throw new ForbiddenError('Consumidor interno não autorizado.')
  if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
    throw new UnauthorizedError('Origem interna inválida.')
}

/**
 * E5 (Sistema Zero Escola): o aluno da escola, o bilhete, o tablet e o crachá.
 * - `/auth/internal/school/*`: o serviço das escolas (HMAC do `institutions`).
 * - `/auth/school/device*`, `/badge`, `/enter`, `/session/*`: o tablet da escola, pelo token do
 *   aparelho (o BFF do Kids guarda) e, para renovar, o Bearer da sessão do crachá.
 * - `/auth/school/tickets/*`: o responsável no Família (Bearer da sessão regular própria).
 * Na borda, todas passam com o Bearer original (`passthrough`) ou pelo HMAC; quem confere é o Auth.
 */
export function schoolAccessRoutes(deps: {
  service: SchoolAccessService
  tokenIssuer: TokenIssuer
  internalToken: string | undefined
  trustProxy: boolean
  trustedProxyHops: number
}) {
  const internal = (headers: Headers) => requireSchoolInternal(headers, deps.internalToken)
  async function claimsOf(authorization: string | undefined): Promise<AccessTokenClaims> {
    const token = extractBearer(authorization)
    const claims = token ? await deps.tokenIssuer.verifyAccessToken(token) : null
    if (!claims) throw new UnauthorizedError('Entre novamente para continuar.')
    return claims
  }
  return (
    new Elysia({ name: 'school-access' })
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      // ── O serviço das escolas ─────────────────────────────────────────────────────────────
      .post(
        '/auth/internal/school/profiles',
        async ({ body, headers, set }) => {
          internal(headers)
          const receipt = await deps.service.ensureLearnerProfile(body)
          set.status = receipt.created ? 201 : 200
          return receipt
        },
        {
          body: t.Object({
            requestId: id,
            institutionId: id,
            registrationId: id,
            fullName: t.String({ minLength: 1, maxLength: 200 }),
            birthDate: day,
          }),
        },
      )
      .post(
        '/auth/internal/school/profiles/resolve',
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.resolve(body)
        },
        {
          body: t.Union([
            t.Object({
              institutionId: id,
              registrationIds: t.Array(id, { minItems: 1, maxItems: 200 }),
            }),
            t.Object({ profileId: id, institutionId: t.Optional(id) }),
          ]),
        },
      )
      .post(
        '/auth/internal/school/tickets',
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.issueTickets(body)
        },
        {
          body: t.Object({
            institutionId: id,
            institutionName: t.String({ minLength: 1, maxLength: 200 }),
            issuedBy: id,
            items: t.Array(
              t.Object({
                ...accessItem,
                fullName: t.String({ minLength: 1, maxLength: 200 }),
                birthDate: day,
              }),
              { minItems: 1, maxItems: 40 },
            ),
          }),
        },
      )
      .post(
        '/auth/internal/school/badges',
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.issueBadges(body)
        },
        {
          body: t.Object({
            institutionId: id,
            institutionName: t.String({ minLength: 1, maxLength: 200 }),
            issuedBy: id,
            validThrough: day,
            items: t.Array(
              t.Object({ ...accessItem, fullName: t.String({ minLength: 1, maxLength: 200 }) }),
              { minItems: 1, maxItems: 40 },
            ),
          }),
        },
      )
      .post(
        '/auth/internal/school/learners/revoke',
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.revokeLearner(body)
        },
        { body: t.Object({ institutionId: id, registrationId: id }) },
      )
      .post(
        '/auth/internal/school/device-codes',
        async ({ body, headers, set }) => {
          internal(headers)
          set.status = 201
          return deps.service.createDeviceCode({ ...body, location: body.location ?? null })
        },
        {
          body: t.Object({
            institutionId: id,
            institutionName: t.String({ minLength: 1, maxLength: 200 }),
            createdBy: id,
            label: t.String({ minLength: 1, maxLength: 80 }),
            location: t.Optional(t.Union([t.String({ maxLength: 120 }), t.Null()])),
          }),
        },
      )
      .post(
        '/auth/internal/school/devices/list',
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.listDevices(body.institutionId)
        },
        { body: t.Object({ institutionId: id }) },
      )
      // Multiplayer na escola: a sessão do crachá ainda aberta e o tempo do tablet (só o serviço
      // das escolas, que responde ao serviço de salas). O corpo é conferido pelo contrato do Core.
      .post(
        SCHOOL_PLAY_SESSION_PATH,
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.schoolPlaySession(body)
        },
        { body: t.Object({ institutionId: id, profileId: id, sessionId: id }) },
      )
      .post(
        '/auth/internal/school/devices/revoke',
        async ({ body, headers }) => {
          internal(headers)
          return deps.service.revokeDevice(body)
        },
        { body: t.Object({ institutionId: id, deviceId: id, revokedBy: id }) },
      )
      // ── O tablet da escola ────────────────────────────────────────────────────────────────
      .post(
        '/auth/school/device/register',
        async ({ body, request, server, headers, set }) => {
          set.status = 201
          return deps.service.registerDevice({
            code: body.code,
            ip: resolveClientIp(
              { request, server, headers },
              deps.trustProxy,
              deps.trustedProxyHops,
            ),
          })
        },
        { body: t.Object({ code: t.String({ minLength: 1, maxLength: 20 }) }) },
      )
      .post('/auth/school/device', ({ body }) => deps.service.recognizeDevice(body.deviceToken), {
        body: t.Object({ deviceToken }),
      })
      .post(
        '/auth/school/device/disconnect',
        ({ body }) => deps.service.disconnectDevice(body.deviceToken),
        { body: t.Object({ deviceToken }) },
      )
      .post('/auth/school/badge', ({ body }) => deps.service.previewBadge(body), {
        body: badgeBody,
      })
      .post('/auth/school/enter', ({ body }) => deps.service.enter(body), { body: badgeBody })
      .post(
        '/auth/school/session/renew',
        async ({ body, headers }) => {
          const claims = await claimsOf(headers.authorization).catch((error: unknown) => {
            if (error instanceof UnauthorizedError) throw new SchoolSessionInvalidError()
            throw error
          })
          return deps.service.renew(claims, body.deviceToken)
        },
        { body: t.Object({ deviceToken }) },
      )
      .post('/auth/school/session/exit', ({ body }) => deps.service.exit(body.deviceToken), {
        body: t.Object({ deviceToken }),
      })
      // ── O responsável no Família ──────────────────────────────────────────────────────────
      .post(
        '/auth/school/tickets/check',
        async ({ body, headers }) =>
          deps.service.checkTicket(await claimsOf(headers.authorization), body),
        {
          body: t.Object({
            code: t.String({ minLength: 1, maxLength: 20 }),
            birthDate: t.String({ minLength: 1, maxLength: 20 }),
          }),
        },
      )
      .post(
        '/auth/school/tickets/redeem',
        async ({ body, headers }) =>
          deps.service.redeemTicket(await claimsOf(headers.authorization), body),
        {
          body: t.Object({
            code: t.String({ minLength: 1, maxLength: 20 }),
            birthDate: t.String({ minLength: 1, maxLength: 20 }),
            mode: t.Union([t.Literal('link_existing'), t.Literal('take_provisional')]),
            profileId: t.Optional(id),
          }),
        },
      )
  )
}
