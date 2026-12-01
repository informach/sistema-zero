import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  privateParentResponse as response,
} from './parent-document-session'
import { replaceSessionLogin } from './session-login'

const Input = z.strictObject({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(200),
})
const Registration = z.object({
  user: z.object({ id: IdentityUuidSchema, email: z.email() }),
  tokens: z.object({
    accessToken: z.string().min(1).max(32768),
    refreshToken: z.string().min(1).max(4096),
    tokenType: z.literal('Bearer'),
    expiresIn: z.number().int().positive(),
    refreshExpiresIn: z.number().int().positive(),
  }),
})

/** Creating an ordinary account never accepts an invitation or grants a subscription. */
export function createGuardianSignupRoute(deps: {
  session: Pick<
    SessionModule,
    'audience' | 'getSession' | 'getRefreshToken' | 'setSessionCookies' | 'verifyAccessToken'
  >
  gateway: Pick<GatewayModule, 'logoutRequest'>
  publicPost: (path: string, body: unknown) => Promise<GatewayResponse>
  logger: Logger
}) {
  return {
    POST: async (request: Request) => {
      const unavailable = () =>
        error(
          'SERVICE_UNAVAILABLE',
          'Não conseguimos criar a conta agora. Se já tiver uma conta, entre com ela.',
          503,
        )
      if (deps.session.audience !== 'kids') return error('NOT_FOUND', 'Página não encontrada.', 404)
      if (
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host:
            request.headers.get('x-forwarded-host') ??
            request.headers.get('host') ??
            new URL(request.url).host,
        })
      )
        return error('FORBIDDEN', 'Abra esta página no Sistema Zero para continuar.', 403)
      let issued: z.infer<typeof Registration>['tokens'] | null = null,
        delivered = false,
        retired = false,
        accountCreated = false
      // Track actual retirement acknowledgements, including compensation performed
      // by the shared replacement helper. No abort signal is inherited by cleanup.
      const retire = async (refreshToken: string) => {
        const ok = await deps.gateway.logoutRequest(refreshToken)
        if (ok && refreshToken === issued?.refreshToken) retired = true
        return ok
      }
      try {
        const current = await deps.session.getSession()
        if (current?.act)
          return error('FORBIDDEN', 'Use sua própria conta, fora da sessão de suporte.', 403)
        const parsed = Input.safeParse(await readJsonBodyWithLimit(request, 8192, request.signal))
        if (!parsed.success) return error('VALIDATION_ERROR', 'Confira nome, email e senha.', 400)
        const registered = await deps.publicPost('/auth/register', {
          ...parsed.data,
          platform: 'kids',
          source: 'guardian-invitation',
        })
        if (registered.status === 201) {
          const emission = Registration.pick({ tokens: true }).safeParse(registered.body)
          if (emission.success) issued = emission.data.tokens
        }
        request.signal.throwIfAborted()
        if (registered.status === 409)
          return error(
            'EMAIL_ALREADY_IN_USE',
            'Já existe uma conta com este email. Entre com ela para aceitar o convite.',
            409,
          )
        if (registered.status === 400) {
          const validation = z
              .object({
                error: z.object({
                  code: z.literal('VALIDATION_ERROR'),
                  message: z.string().max(200),
                }),
              })
              .safeParse(registered.body),
            minimum = validation.success
              ? /^A senha deve ter ao menos ([1-9][0-9]{0,2}) caracteres$/.exec(
                  validation.data.error.message,
                )
              : null,
            length = minimum ? Number(minimum[1]) : null
          return error(
            'VALIDATION_ERROR',
            length !== null && length <= 200
              ? `A senha deve ter ao menos ${length} caracteres`
              : 'Confira os dados. A senha deve cumprir a política de segurança do Sistema Zero.',
            400,
          )
        }
        if (registered.status === 429)
          return error('TOO_MANY_REQUESTS', 'Aguarde um pouco antes de tentar novamente.', 429)
        if (registered.status !== 201) return unavailable()
        const created = Registration.safeParse(registered.body)
        if (!created.success) return unavailable()
        accountCreated = created.data.user.email === parsed.data.email
        const { user, tokens } = created.data,
          verdict = await deps.session.verifyAccessToken(tokens.accessToken)
        if (
          !verdict.ok ||
          user.email !== parsed.data.email ||
          verdict.user.id !== user.id ||
          verdict.user.email !== parsed.data.email ||
          verdict.user.status !== 'active' ||
          verdict.user.kids?.kind !== 'parent' ||
          verdict.user.act ||
          verdict.user.activeProfile
        ) {
          return error(
            'ACCOUNT_CREATED',
            'Sua conta foi criada. Entre com ela para continuar o convite.',
            503,
          )
        }
        const failed = await replaceSessionLogin(deps.session, { logoutRequest: retire }, tokens)
        if (failed)
          return error(
            'ACCOUNT_CREATED',
            'Sua conta foi criada. Entre novamente para continuar.',
            503,
          )
        request.signal.throwIfAborted()
        delivered = true
        return response({ next: '/pais/responsaveis/convite' }, 201)
      } catch (cause) {
        request.signal.throwIfAborted()
        if (cause instanceof RequestBodyTooLargeError)
          return error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o limite permitido.', 413)
        if (cause instanceof InvalidJsonBodyError)
          return error('VALIDATION_ERROR', 'Confira as informações antes de continuar.', 400)
        deps.logger.error('family.guardian_signup.unavailable', {
          error: cause instanceof Error ? cause.name : 'unknown',
        })
        return accountCreated
          ? error(
              'ACCOUNT_CREATED',
              'Sua conta foi criada. Entre com ela para continuar o convite.',
              503,
            )
          : unavailable()
      } finally {
        if (issued && !delivered && !retired) {
          try {
            if (!(await retire(issued.refreshToken)))
              deps.logger.error('family.guardian_signup.session_retirement_failed', {
                reason: 'upstream_refused',
              })
          } catch (cause) {
            deps.logger.error('family.guardian_signup.session_retirement_failed', {
              error: cause instanceof Error ? cause.name : 'unknown',
            })
          }
        }
      }
    },
  }
}
