import { randomUUID } from 'node:crypto'
import { PARENT_SUPPORT_VIEWS_MAX, type ParentSupportViews } from '@sistemazero/core/consents'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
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

/** Uma entrada da equipe na área da criança, como fica gravada (Mesa da família, lote 6). */
export interface SupportChildViewEntry {
  id: string
  profileId: string
  accountUserId: string
  staffUserId: string
  /** Primeiro nome do operador no momento da entrada; `null` quando não há. */
  staffName: string | null
  enteredAt: Date
  expiresAt: Date
}

/** O registro durável das entradas e a leitura da família (guarda `manage_consents`). */
export interface SupportChildViewLog {
  record(entry: SupportChildViewEntry): Promise<void>
  recentForParent(
    actor: VerifiedActor,
    profileId: string,
    limit: number,
  ): Promise<ParentSupportViews>
}

/** O nome que a família vê: o primeiro nome do operador, aparado, até 100 caracteres. */
export function supportStaffName(firstName: string | null | undefined): string | null {
  const name = firstName?.normalize('NFC').trim().replace(/\s+/gu, ' ').slice(0, 100).trim()
  return name ? name : null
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
      /** Lote 6: cada entrada é gravada antes da sessão sair (falha fechada). */
      log: SupportChildViewLog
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
    // A família vê cada entrada (Ajuda do Família). Gravar ANTES de emitir: sem o registro, a
    // equipe não entra. Uma emissão que falhe depois deixa a tentativa registrada, nunca o contrário.
    await this.deps.log.record({
      id: randomUUID(),
      profileId: profile.id,
      accountUserId: account.id,
      staffUserId: actor.id,
      staffName: supportStaffName(actor.firstName),
      enteredAt: now,
      expiresAt: familyExpiresAt,
    })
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

  /**
   * As últimas entradas da equipe na área da criança, para a família (Mesa da família, lote 6). A
   * guarda `manage_consents` e a sessão própria do responsável são conferidas pelo registro.
   */
  recentForParent(actor: VerifiedActor, profileId: string): Promise<ParentSupportViews> {
    return this.deps.log.recentForParent(actor, profileId, PARENT_SUPPORT_VIEWS_MAX)
  }
}
