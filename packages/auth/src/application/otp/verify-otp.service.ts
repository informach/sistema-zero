import type { RegularSessionApp } from '@sistemazero/core/security'
import { InvalidOtpError } from '../../domain/otp/otp.errors'
import type { OtpCodeRepository } from '../../domain/ports/otp-code-repository.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import { newParentKidsSession } from '../../domain/study-access/policy'
import { PasswordNotSetError, UserNotActiveError } from '../../domain/user/user.errors'
import { toUserView, type UserView } from '../mappers/user-view'
import type { AuthTokenService, AuthTokens } from '../tokens/auth-token.service'
import { codeMatchesHash } from './otp-code'

export interface VerifyOtpOptions {
  /** Tetos de palpites errados antes de o código travar (consumido). */
  maxAttempts: number
}

export interface VerifyOtpCommand {
  platform?: 'main' | 'kids'
  /**
   * Jornada única (J4b): o app da sessão regular, informado pelo BFF do app (nunca pelo
   * navegador). `escola` exige vínculo de equipe ativo. Ignorado quando `platform` é `kids`.
   */
  app?: RegularSessionApp
  email: string
  code: string
  userAgent?: string | null
  ip?: string | null
}

/**
 * Login por OTP (passwordless): valida o código `sign_in` e emite tokens — mesmo
 * retorno do login por senha (`{ user, tokens }`). Erro GENÉRICO em qualquer falha
 * (anti-enumeração); o código é consumido no sucesso e TRAVA após `maxAttempts`
 * palpites errados (mitiga adivinhação online do código de 6 dígitos).
 */
export class VerifyOtpService {
  constructor(
    private readonly users: UserRepository,
    private readonly otpCodes: OtpCodeRepository,
    private readonly tokens: AuthTokenService,
    private readonly opts: VerifyOtpOptions,
  ) {}

  async execute(command: VerifyOtpCommand): Promise<{ user: UserView; tokens: AuthTokens }> {
    const email = command.email.trim().toLowerCase()
    const user = await this.users.findByEmail(email)
    if (!user) throw new InvalidOtpError()

    const now = new Date()
    const record = await this.otpCodes.findActive(user.id, 'sign_in', now)
    if (!record) throw new InvalidOtpError()

    if (!codeMatchesHash(command.code, record.codeHash)) {
      const attempts = await this.otpCodes.incrementAttempts(record.id)
      if (attempts >= this.opts.maxAttempts) await this.otpCodes.consume(record.id, now)
      throw new InvalidOtpError()
    }

    // Código correto, mas conta inativa → não consome (não pode logar mesmo).
    if (!user.isActive()) throw new UserNotActiveError('Conta inativa')

    // A senha é opcional para o CLIENTE (15/11/2026, ver `RequestOtpService`). A equipe
    // precisa dela para operar: sem senha, o código não abre uma sessão inútil.
    if (user.role !== 'customer' && !user.isPasswordSet()) throw new PasswordNotSetError()

    // Jornada única (J4b): o login pelo Escola confere o vínculo antes de gastar o código.
    if (command.platform !== 'kids' && command.app === 'escola')
      await this.tokens.assertSchoolStaff(user)
    const consumed = await this.otpCodes.consume(record.id, now)
    if (!consumed) throw new InvalidOtpError()
    const tokens = await this.tokens.issueForUser(user, {
      // Kids: sessão ADULTA com prazo absoluto de 12 h (sem deslizar no refresh). Nos outros
      // produtos o código conferido agora é a autenticação da sessão regular (`auth_time`).
      ...(command.platform === 'kids'
        ? newParentKidsSession()
        : { authenticatedAt: now, app: command.app }),
      userAgent: command.userAgent,
      ip: command.ip,
    })
    // A primeira entrada ativa a conta (a senha é opcional desde 15/11/2026).
    if (!user.firstSignInAt) await this.users.markFirstSignIn(user.id, now)
    return { user: toUserView(user), tokens }
  }
}
