import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import type { MessagingClient } from '../../domain/ports/messaging-client.port'
import {
  type OtpCodeRepository,
  type OtpPurpose,
  PUBLIC_OTP_PURPOSES,
  type PublicOtpPurpose,
} from '../../domain/ports/otp-code-repository.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import type { UserAggregate } from '../../domain/user/user.aggregate'
import { Email } from '../../domain/value-objects/email'
import { generateOtpCode } from './otp-code'

export interface RequestOtpOptions {
  ttlMinutes: number
  /** Mínimo de segundos entre emissões por (usuário, finalidade). 0 desliga. */
  cooldownSeconds: number
}

/**
 * Emite um código OTP (6 dígitos) por e-mail. SEMPRE conclui em sucesso
 * (anti-enumeração — a rota responde 200 exista a conta ou não). Conta
 * inexistente/inativa → no-op silencioso. Um código ativo por (usuário, finalidade):
 * emitir um novo consome os pendentes — por isso o COOLDOWN por conta (o rate
 * limit do gateway é por IP; IPs distribuídos poderiam bombardear o inbox de uma
 * vítima E invalidar o código legítimo a cada pedido). Envio best-effort (falha
 * só loga; o usuário pode re-pedir). O código CRU só trafega para o messaging —
 * nunca é persistido (nem em forma derivável: a idempotencyKey vem do uuid do
 * registro, NUNCA do código — sha256 de 6 dígitos é reversível por força bruta).
 */
export class RequestOtpService {
  constructor(
    private readonly users: UserRepository,
    private readonly otpCodes: OtpCodeRepository,
    private readonly messaging: MessagingClient,
    private readonly opts: RequestOtpOptions,
    private readonly logger: Logger,
  ) {}

  /**
   * Pedido PÚBLICO por e-mail (`POST /auth/otp/request`). ⚠️ Só as finalidades públicas: o
   * código `step_up` confirma a identidade numa sessão já aberta e NUNCA sai para um e-mail
   * informado por quem chama (só por `issueForUser`, pela rota autenticada do dono da sessão).
   */
  async execute(command: {
    email: string
    purpose: PublicOtpPurpose
    platform?: 'main' | 'kids'
  }): Promise<void> {
    if (!(PUBLIC_OTP_PURPOSES as readonly string[]).includes(command.purpose)) return
    let email: Email
    try {
      email = Email.create(command.email)
    } catch {
      return // e-mail malformado → silencia (mesma resposta de sucesso, anti-enumeração)
    }
    const user = await this.users.findByEmail(email.value)
    if (!user) return
    await this.issueForUser(user, command.purpose)
  }

  /**
   * Emite o código para a conta JÁ identificada e o envia ao e-mail DELA (nunca a um endereço
   * vindo de fora). Mesmas regras de sempre: só hash, um código ativo por finalidade,
   * cooldown por conta e envio best-effort. `false` = nada emitido (conta inativa, equipe sem
   * senha ou cooldown).
   */
  async issueForUser(user: UserAggregate, purpose: OtpPurpose): Promise<boolean> {
    if (!user.isActive()) return false
    // A senha é OPCIONAL para o cliente (decisão da dona, 15/11/2026): o código enviado ao
    // e-mail entra em qualquer produto, com ou sem senha definida. No Kids a criança tem o
    // próprio acesso (o aparelho autorizado), então a senha deixou de separar pai e filho.
    // A EQUIPE precisa de senha para operar (`StaffOperationsService`): sem ela, nenhum
    // código de login ou de confirmação sai (o verify recusaria com `PASSWORD_NOT_SET`).
    if (purpose !== 'password_reset' && user.role !== 'customer' && !user.isPasswordSet())
      return false

    const now = new Date()
    const code = generateOtpCode()
    const recordId = randomUUID()
    const expiresAt = new Date(now.getTime() + this.opts.ttlMinutes * 60_000)
    const issued = await this.otpCodes.createReplacingActive(
      {
        id: recordId,
        userId: user.id,
        purpose,
        codeHash: sha256Hex(code),
        expiresAt,
      },
      now,
      this.opts.cooldownSeconds,
    )
    // Cooldown por conta: pedido dentro da janela → no-op silencioso (mesma
    // resposta 200; não consome o código vigente nem envia outro e-mail).
    if (!issued) return false

    try {
      await this.messaging.sendEmail({
        templateKey: 'otp',
        recipient: { name: user.firstName, email: user.email },
        variables: { nome: user.firstName, codigo: code },
        // Idempotência pelo uuid do REGISTRO (re-tentativas do mesmo envio não
        // duplicam). NUNCA derive do código: sha256 de um espaço de 10^6 é
        // enumerável offline — a chave persistida no messaging viraria o código.
        idempotencyKey: `otp-${recordId}`,
      })
    } catch (error) {
      this.logger.error('otp.email_failed', {
        userId: user.id,
        purpose,
        message: error instanceof Error ? error.message : String(error),
      })
    }
    return true
  }
}
