import {
  CreateSponsoredGuestSchema,
  GUEST_SELF_PATH,
  GUEST_SESSION_EXCHANGE_PATH,
  GUEST_SESSION_PROOF_PATH,
  GUEST_SESSION_VALIDATE_PATH,
  GuestSessionProofRequestSchema,
  SPONSORED_GUESTS_PATH,
  SponsoredGuestExchangeSchema,
} from '@sistemazero/core/family-identity/sponsored-play'
import { ForbiddenError, TooManyRequestsError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { InMemoryRateLimiter } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { SponsoredPlayService } from '../../../application/sponsored-play/sponsored-play.service'
import { GuestSessionInvalidError } from '../../../domain/sponsored-play/errors'
import { type AuthContext, extractBearer, resolveClientIp } from '../auth'
import { requireInternalFactSource } from '../internal-auth'
import { resolveParentGatewaySession } from './parent-session'

const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
/** Tentativas da troca do código por IP (além do limite da borda): o código tem 256 bits. */
const EXCHANGE_ATTEMPTS_PER_WINDOW = 10
const EXCHANGE_WINDOW_MS = 10 * 60_000

/**
 * Convidados gratuitos do Multiplayer (Etapa 5.4, purpose `sponsored-play`).
 * - Responsável: listar, criar, apagar e gerar o código, só a conta adulta na própria sessão
 *   regular (a mesma conferência da área dos pais; perfil, suporte, Kids e computador não).
 * - Convidado: a troca pública do código (limitada por IP aqui e na borda), a validação que a
 *   borda faz a cada pedido e o próprio perfil.
 * - Members: a prova da sessão guardada num lugar da sala (token interno).
 */
export function sponsoredPlayRoutes(deps: {
  service: SponsoredPlayService
  guardians: GuardianService
  internalToken: string | undefined
  trustProxy: boolean
  trustedProxyHops: number
  exchangeLimiter?: InMemoryRateLimiter
}) {
  const limiter =
    deps.exchangeLimiter ??
    new InMemoryRateLimiter(EXCHANGE_ATTEMPTS_PER_WINDOW, EXCHANGE_WINDOW_MS)
  const sponsor = async (headers: Record<string, string | undefined>) => {
    const { actor } = await resolveParentGatewaySession(headers, {
      service: deps.guardians,
      internalToken: deps.internalToken,
    })
    if (actor.kind !== 'adult' || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a sua sessão de responsável.')
    return actor.actorId
  }
  const guestSelf = async (authorization: string | undefined) => {
    const self = await deps.service.validate(extractBearer(authorization))
    if (!self) throw new GuestSessionInvalidError()
    return self
  }
  return new Elysia({ name: 'sponsored-play' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(SPONSORED_GUESTS_PATH, async ({ headers }) => deps.service.list(await sponsor(headers)))
    .post(
      SPONSORED_GUESTS_PATH,
      async ({ headers, body, set }) => {
        const guest = await deps.service.create(await sponsor(headers), body)
        set.status = 201
        return guest
      },
      { body: CreateSponsoredGuestSchema },
    )
    .delete(
      `${SPONSORED_GUESTS_PATH}/:guestId`,
      async ({ headers, params }) => deps.service.remove(await sponsor(headers), params.guestId),
      { params: t.Object({ guestId: id }) },
    )
    .post(
      `${SPONSORED_GUESTS_PATH}/:guestId/code`,
      async ({ headers, params, set }) => {
        const issued = await deps.service.issueCode(await sponsor(headers), params.guestId)
        set.status = 201
        return issued
      },
      { params: t.Object({ guestId: id }) },
    )
    .post(
      GUEST_SESSION_EXCHANGE_PATH,
      async (ctx) => {
        const ip = resolveClientIp(ctx as AuthContext, deps.trustProxy, deps.trustedProxyHops)
        const verdict = limiter.check(`guest-code:${ip || 'unknown'}`)
        if (!verdict.allowed) throw new TooManyRequestsError(verdict.retryAfterSeconds ?? 60)
        return deps.service.exchange(ctx.body.code)
      },
      { body: SponsoredGuestExchangeSchema },
    )
    .post(GUEST_SESSION_VALIDATE_PATH, async ({ headers }) => {
      const self = await guestSelf(headers.authorization)
      return { valid: true, guestId: self.guest.id }
    })
    .get(GUEST_SELF_PATH, async ({ headers }) => guestSelf(headers.authorization))
    .post(GUEST_SESSION_PROOF_PATH, ({ body }) => deps.service.proveSession(body), {
      // A conferência da origem vem antes da leitura do corpo (como o `subject-standing`).
      transform: ({ headers }) => requireInternalFactSource(headers, deps.internalToken),
      body: GuestSessionProofRequestSchema,
    })
}
