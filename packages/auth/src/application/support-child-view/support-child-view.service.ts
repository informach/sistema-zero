import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import {
  SupportChildViewNotAllowedError,
  TargetNotImpersonableError,
} from '../../domain/impersonation/impersonation.errors'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import type { RefreshTokenRepository } from '../../domain/ports/refresh-token-repository.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import { UserNotActiveError } from '../../domain/user/user.errors'
import type { ImpersonationSessionValidator } from '../impersonation/impersonation-session-validator'
import { impersonationTransitionDeadline } from '../profiles/impersonation-transition'
import type { AuthTokenService, AuthTokens } from '../tokens/auth-token.service'

/** A régua da entrada (Auth): guarda + autorização vigentes, e a lista das crianças da conta. */
export interface SupportChildViewAuthority {
  allowed(input: { accountUserId: string; profileId: string; now: Date }): Promise<{ ok: boolean }>
  guardedChildren(accountUserId: string, now: Date): Promise<{ id: string; name: string }[]>
}

export interface SupportChildViewCommand {
  accountUserId: string
  impersonatorUserId: string
  refreshToken?: string | null
  userAgent?: string | null
  ip?: string | null
}

/** Cada entrada dura no máximo 30 minutos (texto aprovado pela direção em 08/12/2026). */
const MAX_VIEW_MS = 30 * 60_000

/**
 * Suporte na área da criança (08/12/2026). A sessão de suporte da conta de um responsável vê a
 * lista das crianças convertidas dela e entra, só para olhar, na criança com a autorização
 * `support_access` vigente. A sessão emitida é da criança (`kids.support` + `pfl`), com o ator do
 * suporte em modo leitura e prazo de até 30 minutos (nunca além do prazo da sessão de suporte que
 * a originou). O Auth confere tudo de novo a cada pedido e a cada renovação.
 */
export class SupportChildViewService {
  constructor(
    private readonly deps: {
      authority: SupportChildViewAuthority
      users: UserRepository
      profiles: ProfileRepository
      impersonationSessions: ImpersonationSessionValidator
      refreshTokens: RefreshTokenRepository
      authTokens: AuthTokenService
      logger: Logger
      clock?: () => Date
    },
  ) {}

  private now() {
    return this.deps.clock?.() ?? new Date()
  }

  private async session(cmd: SupportChildViewCommand) {
    const account = await this.deps.users.findById(cmd.accountUserId)
    if (!account) throw new TargetNotImpersonableError()
    if (!account.isActive()) throw new UserNotActiveError()
    const actor = await this.deps.impersonationSessions.validateActor(
      cmd.impersonatorUserId,
      account,
    )
    if (!actor) throw new UserNotActiveError('Ator da impersonação indisponível')
    return { account, actor }
  }

  /** As crianças convertidas da conta, com a autorização do suporte ligada ou não. */
  async children(cmd: SupportChildViewCommand) {
    const { account } = await this.session(cmd)
    const now = this.now()
    const children = await this.deps.authority.guardedChildren(account.id, now)
    return {
      children: await Promise.all(
        children.map(async (child) => ({
          id: child.id,
          name: child.name,
          supportAllowed: (
            await this.deps.authority.allowed({
              accountUserId: account.id,
              profileId: child.id,
              now,
            })
          ).ok,
        })),
      ),
    }
  }

  /** Entra na área da criança, só para olhar. */
  async enter(
    cmd: SupportChildViewCommand & { profileId: string },
  ): Promise<{ tokens: AuthTokens }> {
    const { account, actor } = await this.session(cmd)
    const now = this.now()
    const deadline = await impersonationTransitionDeadline(
      this.deps.refreshTokens,
      cmd.refreshToken,
      actor.id,
      account.id,
    )
    const allowed = await this.deps.authority.allowed({
      accountUserId: account.id,
      profileId: cmd.profileId,
      now,
    })
    if (!allowed.ok) throw new SupportChildViewNotAllowedError()
    const profile = await this.deps.profiles.findById(cmd.profileId)
    if (!profile) throw new SupportChildViewNotAllowedError()
    const familyExpiresAt = new Date(Math.min(deadline.getTime(), now.getTime() + MAX_VIEW_MS))
    const tokens = await this.deps.authTokens.issueForUser(account, {
      userAgent: cmd.userAgent,
      ip: cmd.ip,
      kids: { kind: 'support', sessionId: randomUUID() },
      familyExpiresAt,
      profile: {
        profileId: profile.id,
        claim: {
          accountId: account.id,
          name: profile.displayName,
          nickname: profile.publicNickname ?? undefined,
          pub: profile.publicProfileEnabled,
        },
      },
      impersonation: {
        actorId: actor.id,
        familyExpiresAt,
        act: { sub: actor.id, email: actor.email, name: actor.fullName, mode: 'readonly' },
      },
    })
    // Trilha de auditoria: quem do suporte entrou na área de qual criança, por qual conta.
    this.deps.logger.info('auth.support.child_view.entered', {
      actorId: actor.id,
      accountUserId: account.id,
      profileId: profile.id,
      expiresAt: familyExpiresAt.toISOString(),
      ip: cmd.ip ?? null,
    })
    return { tokens }
  }
}
