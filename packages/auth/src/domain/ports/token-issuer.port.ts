import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type {
  DesktopSessionClaim,
  KidsSessionClaim,
  SchoolSessionClaim,
  SessionApp,
} from '@sistemazero/core/security'
import type { ImpersonationMode } from '../impersonation/impersonation-mode'
import type { UserAggregate } from '../user/user.aggregate'

/**
 * Claim de ATOR (RFC 8693 `act`): presente quando a sessão é de IMPERSONAÇÃO —
 * `sub` do token = usuário-alvo; `act.sub` = admin que está navegando como ele.
 * `email`/`name` são do ATOR (exibição no banner da community e auditoria).
 */
export interface ActClaim {
  sub: string
  email?: string
  name?: string
  /** Ausente em tokens antigos; consumidores devem tratá-lo como `readonly`. */
  mode?: ImpersonationMode
}

/**
 * Claim de PERFIL (estilo Netflix): presente quando a sessão é de um perfil de
 * criança — `sub` do token = id do PERFIL (vira o `x-auth-user-id` efetivo, atribui
 * progresso/comunidade ao perfil); `accountId` = conta do responsável (vira o
 * `x-auth-account-id`, usado p/ resolver o ACESSO/entitlement). `name` é o nome do
 * perfil (a UI exibe em vez do nome da conta). Identidade/role/status do token são
 * herdados da CONTA (o perfil não tem e-mail/papel próprios).
 */
export interface ProfileClaim {
  accountId: string
  name?: string
  nickname?: string
  /**
   * Perfil PÚBLICO entre crianças (opt-in dos pais). O gateway o injeta como
   * `x-auth-profile-public` → o hub usa p/ decidir se o nome do autor vira link.
   */
  pub?: boolean
}

/** Claims de identidade carregadas no access token (lidas pelo gateway p/ resolver o usuário). */
export interface AccessTokenClaims {
  sid?: string
  /**
   * Claim `auth_time` (segundos): última autenticação real do dono na sessão REGULAR. Só
   * existe junto de `sid`; ausente = desconhecida, que nunca vale como login recente.
   */
  authTime?: number
  desktop?: DesktopSessionClaim
  kids?: KidsSessionClaim
  sub: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  phone?: string
  signupSource?: string
  /** Sessão de impersonação (admin navegando como o usuário). Ausente = sessão normal. */
  act?: ActClaim
  /** Sessão de perfil (responsável agindo como um perfil de criança). `sub` = profileId. */
  pfl?: ProfileClaim
  /**
   * Vínculos ATIVOS e no prazo com instituições (Famílias e Escolas, lote 10), do SUJEITO da
   * sessão: o perfil na sessão de perfil (aluno), senão a conta. Ausente = nenhum. No máximo 10.
   */
  inst?: InstitutionLinkClaim[]
  /**
   * Jornada única (J4b): o app em que a sessão foi aberta (`@sistemazero/core/security`,
   * `session-app.ts`). Ausente em token antigo: o gateway deduz pelo contexto.
   */
  app?: SessionApp
}

/** Contexto opcional do access token: impersonação (`act`) e/ou sessão de perfil. */
export interface IssueAccessTokenOptions {
  regularSessionId?: string
  /** Hora (segundos) da autenticação da sessão regular; exige `regularSessionId`. */
  regularAuthTime?: number
  desktop?: DesktopSessionClaim
  kids?: KidsSessionClaim
  act?: ActClaim
  /** Sessão de perfil: sobrescreve `sub` por `profileId` e adiciona a claim `pfl`. */
  profile?: {
    profileId: string
    accountId: string
    name?: string
    nickname?: string
    pub?: boolean
  }
  /** Vínculos com instituições: viram a claim `inst` só quando há algum (no máximo 10). */
  institutions?: readonly InstitutionLinkClaim[]
  /** App da sessão (J4b): `kids` só com o contexto Kids ou de perfil; nunca no desktop. */
  app?: SessionApp
}

/**
 * E5 (Sistema Zero Escola): o access token do aluno no tablet da escola. Sem conta dona e sem
 * `pfl`: o `sub` é o perfil, a claim `kids` é a `school` e o prazo é o da sessão parada (10 minutos,
 * nunca mais que o access token de sempre). Sem e-mail, nome, `inst` nem `app`.
 */
export interface SchoolAccessTokenInput {
  profileId: string
  kids: SchoolSessionClaim
  expiresInSeconds: number
}

/** Conjunto de chaves públicas (JWKS) para verificação externa (RS256). Vazio em HS256. */
export interface JsonWebKeySet {
  keys: Record<string, unknown>[]
}

/**
 * Emissão e verificação de access tokens (JWT). HS256 (segredo compartilhado) ou
 * RS256 (par de chaves; pública exposta via JWKS — o gateway nunca segura a privada).
 */
export interface TokenIssuer {
  /**
   * Assina um access token com as claims do usuário. `opts.act` = impersonação;
   * `opts.profile` = sessão de perfil (o `sub` vira o profileId e a claim `pfl`
   * carrega a conta + nome do perfil; identidade/role/status seguem do `user`).
   */
  issueAccessToken(
    user: UserAggregate,
    opts?: IssueAccessTokenOptions,
  ): Promise<{ token: string; expiresInSeconds: number }>
  /** E5: o access token da sessão do crachá da escola (ver `SchoolAccessTokenInput`). */
  issueSchoolAccessToken(
    input: SchoolAccessTokenInput,
  ): Promise<{ token: string; expiresInSeconds: number }>
  /** Verifica/decodifica um access token. Retorna as claims, ou `null` se inválido/expirado. */
  verifyAccessToken(token: string): Promise<AccessTokenClaims | null>
  /** JWKS público para verificação por terceiros (gateway). Vazio quando HS256. */
  jwks(): JsonWebKeySet
}
