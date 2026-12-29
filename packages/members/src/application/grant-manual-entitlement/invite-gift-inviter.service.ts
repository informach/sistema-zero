import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { inviterFirstNameOf } from '@sistemazero/core/referrals'
import type { InviteGiftInviterRepository } from '../../domain/ports/invite-gift-inviter-repository.port'

/** O que o serviço de indicações manda junto da concessão do presente (só o necessário). */
export interface InviteGiftInviterInput {
  /** `scholarship:<resgate>`: só o presente do link de convite guarda nome. */
  sourceId?: string
  /** A conta que recebeu o presente. */
  userId: string
  inviter?: { firstName?: unknown; accountId?: unknown } | null
}

/**
 * MP-47 (29/12/2026): guarda o PRIMEIRO NOME de quem convidou junto da concessão do presente, para
 * o cartão das salas da criança dizer "pelo convite de Pedro". O nome passa pela régua do Core
 * aqui também (nunca confiar no que chegou): vazio, só espaços ou com caractere de controle não
 * é guardado, e a tela segue com "por um convite". Sem nome, nada é gravado (e nada é apagado: uma
 * reentrega antiga, sem o campo, não tira o nome que já estava).
 */
export class InviteGiftInviterService {
  constructor(
    private readonly deps: { repository: InviteGiftInviterRepository; clock: () => Date },
  ) {}

  async record(input: InviteGiftInviterInput): Promise<boolean> {
    if (!input.sourceId?.startsWith('scholarship:') || !input.inviter) return false
    const firstName = inviterFirstNameOf(input.inviter.firstName)
    if (!firstName) return false
    const account = IdentityUuidSchema.safeParse(input.inviter.accountId)
    await this.deps.repository.record(
      {
        sourceId: input.sourceId,
        userId: input.userId.toLowerCase(),
        firstName,
        inviterAccountId: account.success ? account.data.toLowerCase() : null,
      },
      this.deps.clock(),
    )
    return true
  }
}
