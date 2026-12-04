import { UnauthorizedError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { guardianSessionFromClaims } from '../../domain/guardian-session/guardian-session-carrier'
import { InvalidOtpError } from '../../domain/otp/otp.errors'
import type { OtpCodeRepository } from '../../domain/ports/otp-code-repository.port'
import type { PasswordHasher } from '../../domain/ports/password-hasher.port'
import type {
  RegularSessionActor,
  RegularSessionStepUpRepository,
} from '../../domain/ports/regular-session-step-up-repository.port'
import type { AccessTokenClaims } from '../../domain/ports/token-issuer.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import { StepUpSessionRequiredError } from '../../domain/session/session-step-up.errors'
import type { UserAggregate } from '../../domain/user/user.aggregate'
import { InvalidCredentialsError, PasswordNotSetError } from '../../domain/user/user.errors'
import { codeMatchesHash } from '../otp/otp-code'
import type { RequestOtpService } from '../otp/request-otp.service'
import type { AuthSessionAccessToken, AuthTokenService } from '../tokens/auth-token.service'

export interface SessionStepUpOptions {
  /** Teto de códigos errados antes de o código travar (o mesmo do login por código). */
  otpMaxAttempts: number
}

/** A prova: a senha da conta OU o código `step_up` enviado ao e-mail do dono. Nunca as duas. */
export type SessionStepUpProof =
  | Readonly<{ password: string; code?: undefined }>
  | Readonly<{ code: string; password?: undefined }>

/**
 * Confirmação de identidade ("step-up") da sessão REGULAR da própria conta. O adulto prova de
 * novo quem é (senha ou código do e-mail) sem sair da sessão: a família ganha
 * `authenticated_at = agora` e sai um access token novo da MESMA família, com `auth_time`.
 * O refresh token não é consumido, trocado nem invalidado (modelo: a troca de modo do
 * suporte). É o que libera, por 15 minutos, as ações que pedem login recente do responsável.
 *
 * Só a sessão regular própria: perfil, suporte, Kids (que reautentica pelo login do Kids) e
 * desktop são recusados antes de qualquer prova ser conferida.
 */
export class SessionStepUpService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly otpCodes: OtpCodeRepository,
    private readonly sessions: RegularSessionStepUpRepository,
    private readonly tokens: AuthTokenService,
    private readonly otpIssuer: Pick<RequestOtpService, 'issueForUser'>,
    private readonly opts: SessionStepUpOptions,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /**
   * Envia o código `step_up` ao e-mail do DONO da sessão (nunca a um endereço informado).
   * `sent: false` = nada emitido agora (cooldown por conta ou equipe sem senha).
   */
  async requestCode(claims: AccessTokenClaims): Promise<{ sent: boolean }> {
    const { user } = await this.currentOwner(claims)
    return { sent: await this.otpIssuer.issueForUser(user, 'step_up') }
  }

  async confirm(
    claims: AccessTokenClaims,
    proof: SessionStepUpProof,
    context: { ip?: string | null } = {},
  ): Promise<AuthSessionAccessToken> {
    const { actor, user, now } = await this.currentOwner(claims)
    if (proof.password !== undefined) await this.verifyPassword(user, proof.password, context.ip)
    else await this.verifyCode(user, proof.code, now, context.ip)

    // Trava a família e revalida a sessão na mesma transação que grava a hora.
    const confirmed = await this.sessions.confirm(actor, now)
    if (!confirmed) throw new UnauthorizedError('Entre novamente para continuar.')
    const access = await this.tokens.issueAccessForUser(user, {
      regularSessionId: actor.sessionId,
      authenticatedAt: confirmed.authenticatedAt,
      // O app da sessão regular continua o do token conferido (J4b).
      app: claims.app === 'escola' ? 'escola' : undefined,
    })
    this.logger.info('auth.session.step_up.confirmed', {
      userId: user.id,
      method: proof.password !== undefined ? 'password' : 'code',
    })
    return {
      ...access,
      refreshExpiresIn: Math.max(
        1,
        Math.ceil((confirmed.expiresAt.getTime() - now.getTime()) / 1000),
      ),
    }
  }

  /** A sessão regular própria das claims, viva no banco, com a conta ativa. */
  private async currentOwner(
    claims: AccessTokenClaims,
  ): Promise<{ actor: RegularSessionActor; user: UserAggregate; now: Date }> {
    const carrier = guardianSessionFromClaims(claims)
    if (carrier?.carrier !== 'regular') throw new StepUpSessionRequiredError()
    const actor = { userId: claims.sub, sessionId: carrier.sessionId }
    const now = this.clock()
    if (!(await this.sessions.isCurrent(actor, now)))
      throw new UnauthorizedError('Entre novamente para continuar.')
    const user = await this.users.findById(actor.userId)
    if (!user?.isActive()) throw new UnauthorizedError('Entre novamente para continuar.')
    return { actor, user, now }
  }

  private async verifyPassword(user: UserAggregate, password: string, ip?: string | null) {
    // Conta que nunca definiu senha guarda um hash que ninguém conhece: só confirma por código.
    const ok = user.isPasswordSet() && (await this.hasher.verify(password, user.passwordHash))
    if (ok) return
    // Mesma trilha do login com senha errada: userId + ip, sem PII; a resposta é genérica.
    this.logger.warn('auth.session.step_up.failed', {
      userId: user.id,
      ip: ip ?? null,
      method: 'password',
    })
    throw new InvalidCredentialsError()
  }

  private async verifyCode(user: UserAggregate, code: string, now: Date, ip?: string | null) {
    // A equipe sem senha não recebe código (ver `RequestOtpService.issueForUser`).
    if (user.role !== 'customer' && !user.isPasswordSet()) throw new PasswordNotSetError()
    const record = await this.otpCodes.findActive(user.id, 'step_up', now)
    if (record && codeMatchesHash(code, record.codeHash)) {
      // Uso único: perder a disputa do consumo é o mesmo que código já usado.
      if (await this.otpCodes.consume(record.id, now)) return
    } else if (record) {
      const attempts = await this.otpCodes.incrementAttempts(record.id)
      if (attempts >= this.opts.otpMaxAttempts) await this.otpCodes.consume(record.id, now)
    }
    this.logger.warn('auth.session.step_up.failed', {
      userId: user.id,
      ip: ip ?? null,
      method: 'code',
    })
    throw new InvalidOtpError()
  }
}
