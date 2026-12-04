import { randomBytes, randomUUID } from 'node:crypto'
import {
  type InstitutionLinkClaim,
  MAX_INSTITUTION_LINK_CLAIMS,
} from '@sistemazero/core/institutions'
import { type Logger, serializeError } from '@sistemazero/core/logging'
import {
  type DesktopSessionClaim,
  type KidsSessionClaim,
  type RegularSessionApp,
  sha256Hex,
} from '@sistemazero/core/security'
import {
  type InstitutionLinkSubject,
  toInstitutionLinkClaim,
} from '../../domain/institution-links/institution-link'
import type { InstitutionLinkRepository } from '../../domain/ports/institution-link-repository.port'
import type { RefreshTokenRepository } from '../../domain/ports/refresh-token-repository.port'
import type { ActClaim, ProfileClaim, TokenIssuer } from '../../domain/ports/token-issuer.port'
import { SchoolStaffRequiredError } from '../../domain/session/session-app.errors'
import type { UserAggregate } from '../../domain/user/user.aggregate'
import { InvalidRefreshTokenError } from '../../domain/user/user.errors'

/** Access token independente; usado ao mudar capacidade sem rotacionar o refresh. */
export interface AuthAccessToken {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
}

/** Access novo acompanhado do TTL restante da sessão já existente. */
export interface AuthSessionAccessToken extends AuthAccessToken {
  refreshExpiresIn: number
}

/** Par de tokens devolvido ao cliente. O refresh é opaco (guardado só como hash). */
export interface AuthTokens {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  /** TTL do access token (segundos). */
  expiresIn: number
  /** TTL do refresh token (segundos). */
  refreshExpiresIn: number
}

export interface IssueContext {
  /** Only when reissuing an access token for an already identified regular refresh family. */
  regularSessionId?: string
  /**
   * Hora da autenticação REAL do dono da conta nesta sessão regular: "agora" no login por
   * senha/código e no cadastro; o valor da família na rotação e na confirmação (step-up).
   * Ausente = desconhecida. Ignorada fora da sessão regular (Kids, suporte, perfil).
   */
  authenticatedAt?: Date | null
  kids?: KidsSessionClaim
  /** Deadline absoluto das sessões Kids; renovar o refresh não renova a autorização. */
  familyExpiresAt?: Date
  userAgent?: string | null
  ip?: string | null
  /** Estado coeso: não é possível informar ator sem claim (ou vice-versa). */
  impersonation?: {
    actorId: string
    act: ActClaim
    /** Deadline absoluto da família, preservado durante rotações. */
    familyExpiresAt?: Date
  } | null
  /** Estado coeso: id e claim do perfil sempre viajam juntos. */
  profile?: { profileId: string; claim: ProfileClaim } | null
  /**
   * Jornada única (J4b): o app da sessão REGULAR (Família ou Escola). Ausente = Família. Ignorado
   * nas sessões Kids, de perfil (sempre `kids`) e de suporte (sempre Família).
   */
  app?: RegularSessionApp
}

export interface AuthTokenServiceOptions {
  refreshTtlDays: number
  /**
   * TTL do refresh de sessões IMPERSONADAS (curto — sessão de suporte morre
   * sozinha). A rotação recalcula pelo flag da família: nunca estica de volta
   * para `refreshTtlDays`.
   */
  impersonationRefreshTtlSeconds: number
  /**
   * Vínculos com instituições (claim `inst`, Famílias e Escolas, lote 10). Ausente: o token
   * sai sem a claim (os testes que não tratam de vínculo).
   */
  institutionLinks?: Pick<InstitutionLinkRepository, 'listInForce' | 'hasInForceSchoolStaff'>
  /** Registra a falha da leitura dos vínculos (o token sai sem a claim, o login segue). */
  logger?: Logger
}

/**
 * Orquestra a emissão de access + refresh. O access é assinado pelo `TokenIssuer`
 * (JWT) e o refresh é um valor opaco aleatório persistido apenas como sha256.
 */
export class AuthTokenService {
  constructor(
    private readonly tokenIssuer: TokenIssuer,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly opts: AuthTokenServiceOptions,
  ) {}

  /** Login/registro: emite tokens iniciando uma NOVA família de refresh. */
  async issueForUser(user: UserAggregate, ctx: IssueContext = {}): Promise<AuthTokens> {
    if (sessionAppOf(ctx) === 'escola') await this.assertSchoolStaff(user)
    return this.issue(user, ctx.kids?.sessionId ?? randomUUID(), ctx)
  }

  /** Rotação (/refresh): emite novos tokens REUSANDO a família do token anterior. */
  rotate(user: UserAggregate, familyId: string, ctx: IssueContext = {}): Promise<AuthTokens> {
    return this.issue(user, familyId, ctx)
  }
  /** The desktop uses one revocable opaque session, never a competing refresh chain. */
  async issueDesktopAccess(
    user: UserAggregate,
    desktop: DesktopSessionClaim,
  ): Promise<AuthAccessToken> {
    const issued = await this.tokenIssuer.issueAccessToken(user, { desktop })
    return { accessToken: issued.token, tokenType: 'Bearer', expiresIn: issued.expiresInSeconds }
  }

  /** Reemite somente o access token; não consome nem substitui o refresh atual. */
  async issueAccessForUser(user: UserAggregate, ctx: IssueContext = {}): Promise<AuthAccessToken> {
    const profile = ctx.profile
    const act = ctx.impersonation?.act
      ? {
          ...ctx.impersonation.act,
          mode: ctx.impersonation.act.mode === 'write' ? ('write' as const) : ('readonly' as const),
        }
      : undefined
    // O SUJEITO da sessão: o perfil na sessão de perfil (o aluno), senão a conta. ⚠️ A sessão de
    // suporte (`act`) NÃO leva os vínculos do alvo: no modo escrita, quem entrou como a gestora da
    // escola agiria com a autoridade dela, fora da entrada da equipe com motivo.
    const institutions = act
      ? undefined
      : await this.institutionClaims(
          profile ? { id: profile.profileId, kind: 'profile' } : { id: user.id, kind: 'account' },
        )
    const regularAuthTime =
      ctx.regularSessionId !== undefined && ctx.authenticatedAt
        ? Math.floor(ctx.authenticatedAt.getTime() / 1000)
        : undefined
    const issued = await this.tokenIssuer.issueAccessToken(user, {
      regularSessionId: ctx.regularSessionId,
      ...(regularAuthTime !== undefined && regularAuthTime > 0 ? { regularAuthTime } : {}),
      kids: ctx.kids,
      act,
      institutions,
      app: sessionAppOf(ctx),
      profile: profile
        ? {
            profileId: profile.profileId,
            accountId: profile.claim.accountId,
            name: profile.claim.name,
            nickname: profile.claim.nickname,
            pub: profile.claim.pub,
          }
        : undefined,
    })
    return {
      accessToken: issued.token,
      tokenType: 'Bearer',
      expiresIn: issued.expiresInSeconds,
    }
  }

  /**
   * Jornada única (J4b): o app Escola só abre e renova sessão para quem tem vínculo de equipe
   * ATIVO e no prazo com uma escola. Diferente da claim `inst`, aqui a falha da leitura propaga:
   * sem conferir o vínculo, a sessão do Escola não nasce nem renova. Sem leitor de vínculos
   * (testes que não tratam disso), ninguém é da equipe.
   */
  async hasSchoolStaffLink(user: UserAggregate): Promise<boolean> {
    const reader = this.opts.institutionLinks
    return reader ? reader.hasInForceSchoolStaff(user.id, new Date()) : false
  }

  async assertSchoolStaff(user: UserAggregate): Promise<void> {
    if (!(await this.hasSchoolStaffLink(user))) throw new SchoolStaffRequiredError()
  }

  /**
   * Os vínculos ATIVOS e no prazo do sujeito, relidos a CADA emissão (login, renovação, entrada
   * da criança, troca de perfil, troca do modo de suporte): encerrar um vínculo some na renovação
   * seguinte. ⚠️ Falha ao ler NUNCA derruba o login: o token sai sem a claim e fica o log de erro
   * (espelhado no Sentry).
   */
  private async institutionClaims(
    subject: InstitutionLinkSubject,
  ): Promise<InstitutionLinkClaim[]> {
    const reader = this.opts.institutionLinks
    if (!reader) return []
    try {
      const links = await reader.listInForce(subject, new Date(), MAX_INSTITUTION_LINK_CLAIMS)
      return links.map(toInstitutionLinkClaim)
    } catch (error) {
      this.opts.logger?.error('auth.institution_links.read_failed', {
        subjectId: subject.id,
        subjectKind: subject.kind,
        error: serializeError(error),
      })
      return []
    }
  }

  private async issue(
    user: UserAggregate,
    familyId: string,
    ctx: IssueContext,
  ): Promise<AuthTokens> {
    const regular = !ctx.kids && !ctx.impersonation && !ctx.profile
    const authenticatedAt = regular ? (ctx.authenticatedAt ?? null) : null
    const access = await this.issueAccessForUser(user, {
      ...ctx,
      regularSessionId: regular ? familyId : undefined,
      authenticatedAt,
    })
    const now = Date.now()
    const absoluteDeadline = ctx.familyExpiresAt ?? ctx.impersonation?.familyExpiresAt
    const familyExpiresAt = absoluteDeadline
      ? absoluteDeadline
      : new Date(
          now +
            (ctx.impersonation
              ? this.opts.impersonationRefreshTtlSeconds
              : this.opts.refreshTtlDays * 24 * 60 * 60) *
              1000,
        )
    const refreshExpiresIn = Math.max(1, Math.ceil((familyExpiresAt.getTime() - now) / 1000))
    const refreshToken = randomBytes(32).toString('base64url')
    const created = await this.refreshTokens.create({
      kidsContext: ctx.kids ?? null,
      id: randomUUID(),
      userId: user.id,
      familyId,
      tokenHash: sha256Hex(refreshToken),
      expiresAt: familyExpiresAt,
      userAgent: ctx.userAgent ?? null,
      ip: ctx.ip ?? null,
      impersonatorUserId: ctx.impersonation?.actorId ?? null,
      impersonationWritable: ctx.impersonation?.act.mode === 'write',
      activeProfileId: ctx.profile?.profileId ?? null,
      authenticatedAt,
      app: regular ? (ctx.app ?? 'familia') : null,
    })
    if (!created) throw new InvalidRefreshTokenError()

    return {
      ...access,
      refreshToken,
      refreshExpiresIn,
    }
  }
}

/**
 * Jornada única (J4b): o app que vai na claim. Sessão Kids e de perfil são do Kids; a de suporte
 * é do Família (o suporte não age como a equipe de uma escola, como na claim `inst`); a regular é
 * a do app que abriu a sessão.
 */
function sessionAppOf(ctx: IssueContext): 'kids' | RegularSessionApp {
  if (ctx.kids || ctx.profile) return 'kids'
  if (ctx.impersonation) return 'familia'
  return ctx.app ?? 'familia'
}
