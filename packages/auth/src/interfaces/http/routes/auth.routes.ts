import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { GetMeService } from '../../../application/get-me/get-me.service'
import type { GetOwnProfileService } from '../../../application/get-me/get-own-profile.service'
import type { LoginService } from '../../../application/login/login.service'
import type { LogoutService } from '../../../application/logout/logout.service'
import type { ChangeMyPasswordService } from '../../../application/me/change-password.service'
import type { UpdateProfileService } from '../../../application/me/update-profile.service'
import type { RequestOtpService } from '../../../application/otp/request-otp.service'
import type { ResetPasswordWithOtpService } from '../../../application/otp/reset-password-otp.service'
import type { VerifyOtpService } from '../../../application/otp/verify-otp.service'
import type { ForgotPasswordService } from '../../../application/password-reset/forgot-password.service'
import type { ResetPasswordService } from '../../../application/password-reset/reset-password.service'
import type { RefreshService } from '../../../application/refresh/refresh.service'
import type { RegisterService } from '../../../application/register/register.service'
import type { AccessTokenClaims, TokenIssuer } from '../../../domain/ports/token-issuer.port'
import { KidsContextForbiddenError } from '../../../domain/study-access/errors'
import { type AuthContext, extractBearer, resolveClientIp } from '../auth'
import {
  ChangeMyPasswordBody,
  ForgotPasswordBody,
  LoginBody,
  LogoutBody,
  RefreshBody,
  RegisterBody,
  RequestOtpBody,
  ResetPasswordBody,
  ResetPasswordOtpBody,
  UpdateMeBody,
  VerifyOtpBody,
} from '../dtos'

export interface AuthRoutesDeps {
  trustProxy: boolean
  trustedProxyHops: number
  tokenIssuer: TokenIssuer
  register: RegisterService
  login: LoginService
  refresh: RefreshService
  logout: LogoutService
  getMe: GetMeService
  getOwnProfile: GetOwnProfileService
  forgotPassword: ForgotPasswordService
  resetPassword: ResetPasswordService
  requestOtp: RequestOtpService
  verifyOtp: VerifyOtpService
  resetPasswordWithOtp: ResetPasswordWithOtpService
  updateProfile: UpdateProfileService
  changeMyPassword: ChangeMyPasswordService
}

/**
 * Rotas de identidade. Cadastro/login/refresh/logout e JWKS são públicos; `/me`
 * exige um access token válido (Bearer). O IP/User-Agent são capturados para
 * auditoria dos refresh tokens.
 */
export function authRoutes(deps: AuthRoutesDeps) {
  const clientIp = (ctx: AuthContext): string =>
    resolveClientIp(ctx, deps.trustProxy, deps.trustedProxyHops)

  return new Elysia({ prefix: '/auth' })
    .post(
      '/register',
      async ({ body, request, server, headers, set }) => {
        // `platform` segue aceito no corpo e é ignorado: desde o corte da área dos pais do Kids
        // toda sessão adulta é regular.
        const result = await deps.register.execute({
          email: body.email,
          password: body.password,
          firstName: body.firstName,
          lastName: body.lastName,
          phone: body.phone,
          source: body.source,
          userAgent: headers['user-agent'] ?? null,
          ip: clientIp({ request, server, headers }),
        })
        set.status = 201
        return result
      },
      { body: RegisterBody },
    )
    .post(
      '/login',
      async ({ body, request, server, headers }) => {
        return deps.login.execute({
          app: body.app,
          email: body.email,
          password: body.password,
          userAgent: headers['user-agent'] ?? null,
          ip: clientIp({ request, server, headers }),
        })
      },
      { body: LoginBody },
    )
    .post(
      '/refresh',
      async ({ body, request, server, headers }) => {
        const tokens = await deps.refresh.execute({
          refreshToken: body.refreshToken,
          userAgent: headers['user-agent'] ?? null,
          ip: clientIp({ request, server, headers }),
        })
        return { tokens }
      },
      { body: RefreshBody },
    )
    .post(
      '/logout',
      async ({ body }) => {
        await deps.logout.execute({
          refreshToken: body.refreshToken,
          allSessions: body.allSessions,
        })
        return { ok: true }
      },
      { body: LogoutBody },
    )
    .post(
      '/forgot-password',
      async ({ body }) => {
        // SEMPRE 200, exista a conta ou não (anti-enumeração). O e-mail é best-effort.
        // `platform` decide a base do link (community vs kids) — kids sem env → 400.
        await deps.forgotPassword.execute({ email: body.email, platform: body.platform })
        return { ok: true }
      },
      { body: ForgotPasswordBody },
    )
    .post(
      '/reset-password',
      async ({ body }) => {
        return deps.resetPassword.execute({ token: body.token, newPassword: body.newPassword })
      },
      { body: ResetPasswordBody },
    )
    .post(
      '/otp/request',
      async ({ body }) => {
        // SEMPRE 200, exista a conta ou não (anti-enumeração). O e-mail é best-effort.
        await deps.requestOtp.execute({
          email: body.email,
          purpose: body.purpose,
          platform: body.platform,
        })
        return { ok: true }
      },
      { body: RequestOtpBody },
    )
    .post(
      '/otp/verify',
      async ({ body, request, server, headers }) => {
        // Login por código → mesmo retorno do `/auth/login` (`{ user, tokens }`).
        return deps.verifyOtp.execute({
          app: body.app,
          email: body.email,
          code: body.code,
          userAgent: headers['user-agent'] ?? null,
          ip: clientIp({ request, server, headers }),
        })
      },
      { body: VerifyOtpBody },
    )
    .post(
      '/password/reset-otp',
      async ({ body }) => {
        return deps.resetPasswordWithOtp.execute({
          email: body.email,
          code: body.code,
          newPassword: body.newPassword,
        })
      },
      { body: ResetPasswordOtpBody },
    )
    .get('/me', async ({ headers }) => {
      const token = extractBearer(headers.authorization)
      if (!token) throw new UnauthorizedError('Token de acesso ausente')
      const claims = await deps.tokenIssuer.verifyAccessToken(token)
      if (!claims) throw new UnauthorizedError('Token inválido ou expirado')
      refuseSchoolSession(claims)
      // Sessão de PERFIL (aluno do Kids ou suporte dentro de um perfil): só o próprio perfil,
      // nunca a ficha do responsável (`{ profile }` no lugar de `{ user }`).
      if (claims.pfl) {
        const profile = await deps.getOwnProfile.execute(claims)
        if (!profile) throw new UnauthorizedError('Perfil não encontrado')
        return { profile }
      }
      // Resolve o usuário fresco do banco (contrato null | usuário).
      const user = await deps.getMe.execute(claims.sub)
      if (!user) throw new UnauthorizedError('Usuário não encontrado')
      return { user }
    })
    .patch(
      '/me',
      async ({ body, headers }) => {
        const claims = await requireBearer(
          headers.authorization,
          deps.tokenIssuer,
          'account-details',
        )
        const user = await deps.updateProfile.execute({
          userId: claims.sub,
          firstName: body.firstName,
          lastName: body.lastName,
          phone: body.phone,
          avatarUrl: body.avatarUrl,
        })
        return { user }
      },
      { body: UpdateMeBody },
    )
    .post(
      '/me/password',
      async ({ body, headers }) => {
        const claims = await requireBearer(headers.authorization, deps.tokenIssuer, 'credentials')
        return deps.changeMyPassword.execute({
          userId: claims.sub,
          currentPassword: body.currentPassword,
          newPassword: body.newPassword,
        })
      },
      { body: ChangeMyPasswordBody },
    )
    .get('/.well-known/jwks.json', ({ set }) => {
      // Cacheável; a rotação de chave troca o `kid`.
      set.headers['cache-control'] = 'public, max-age=300'
      return deps.tokenIssuer.jwks()
    })
}

/**
 * A sessão do crachá da escola (E5) não tem conta: o `sub` é o perfil do aluno. O perfil-padrão
 * antigo tem o mesmo id da conta (`profiles.id = users.id`) e pode ser ligado à escola pelo
 * bilhete, então ler a conta pelo `sub` entregaria a ficha do responsável a quem tem o crachá. O
 * `GET /auth/me` é público na borda (a política do Kids não roda) e as escritas da conta não podem
 * depender só da borda, por isso a recusa mora aqui. A sessão adulta do Kids (`parent`) é da
 * própria conta e continua passando.
 */
function refuseSchoolSession(claims: AccessTokenClaims): void {
  if (claims.kids?.kind === 'school') throw new KidsContextForbiddenError()
}

/**
 * Exige um Bearer válido de SESSÃO DA CONTA e devolve as claims (self-service /me*).
 * RECUSA sessão de PERFIL (claim `pfl`): /me é da CONTA, e a criança edita o PRÓPRIO
 * perfil em `/auth/profiles/:id`, nunca a conta do responsável. Sem este guard, no
 * perfil-PADRÃO (cujo `sub` colide com o id da conta) a sessão de perfil escreveria
 * na conta — furando o portão da "área dos pais" (full review F1).
 */
type AccountMutation = 'account-details' | 'credentials'

async function requireBearer(
  header: string | undefined,
  tokenIssuer: TokenIssuer,
  mutation: AccountMutation,
) {
  const token = extractBearer(header)
  if (!token) throw new UnauthorizedError('Token de acesso ausente')
  const claims = await tokenIssuer.verifyAccessToken(token)
  if (!claims) throw new UnauthorizedError('Token inválido ou expirado')
  refuseSchoolSession(claims)
  if (claims.pfl) throw new ForbiddenError('Saia do perfil para gerenciar a conta')
  if (claims.act) {
    if (mutation === 'credentials') {
      throw new ForbiddenError('Credenciais não podem ser alteradas durante uma sessão de suporte')
    }
    // Tokens anteriores à introdução do modo não têm `act.mode` e são readonly.
    if (claims.act.mode !== 'write') {
      throw new ForbiddenError('Ative o modo de edição para alterar os dados da conta')
    }
  }
  return claims
}
