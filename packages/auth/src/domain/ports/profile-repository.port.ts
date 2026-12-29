import type { ProfileAggregate } from '../profile/profile.aggregate'
import type { ProfileDetailsDecision, ProfileDetailsState } from '../profile/profile-details'

export interface ProfileOwner {
  profileId: string
  accountUserId: string
}

/** Resultado do create atômico sob teto: o perfil persistido ou o limite batido. */
export type CreateProfileOutcome =
  | { outcome: 'created' | 'reused'; profile: ProfileAggregate }
  | { outcome: 'limit_reached' }
  | { outcome: 'account_inactive' }
  | { outcome: 'request_conflict' }

export interface ProfileCreationRequest {
  requestId: string
  requestHash: string
}

/** Filtro da busca UNIFICADA do painel (criança OU responsável). Paginação já coerida. */
export interface SearchProfilesFilter {
  /** Busca LITERAL case-insensitive (o adapter escapa os curingas do ILIKE). */
  q?: string
  limit: number
  offset: number
}

/** Identidade mínima da CONTA responsável anexada ao perfil (nunca o agregado inteiro). */
export interface ProfileAccountSummary {
  id: string
  email: string
  firstName: string
  lastName: string
}

/**
 * Read-model PLANO da busca admin de perfis (não é o agregado): o perfil ATIVO +
 * a conta responsável do LEFT JOIN local em `auth.users`. `account: null` = conta
 * apagada (o perfil sobrevive porque nada aqui tem FK — snapshot administrativo).
 */
export interface ProfileWithAccountRow {
  id: string
  name: string
  publicNickname?: string | null
  avatarUrl: string | null
  birthDate: string | null
  accountUserId: string
  account: ProfileAccountSummary | null
}

/**
 * Persistência dos perfis (estilo Netflix) de uma conta. O `createWithinLimit`
 * carrega a regra de concorrência (advisory lock por conta) para o teto não ser
 * furado por dois creates simultâneos.
 */
export interface ProfileRepository {
  /** Legacy profile sessions never authorize explicit custody or any guardian history. */
  canUseLegacySession(owner: ProfileOwner): Promise<boolean>
  /**
   * Os irmãos da criança da guarda nova (a sessão de estudo): os outros perfis ativos e prontos da
   * mesma família ativa, só id e nome público. Vazio se a criança não for da guarda nova.
   */
  listFamilySiblings(profileId: string): Promise<{ id: string; name: string }[]>
  /** Public legacy directory excludes every explicit custody/guardian history. */
  listLegacyForSession(accountUserId: string, includePending: boolean): Promise<ProfileAggregate[]>
  /** Parent grade, including durable pending profiles; never use for session/ownership authorization. */
  listForParent(accountUserId: string): Promise<ProfileAggregate[]>
  /** Perfis ATIVOS da conta, na ordem da grade (`sortOrder`). */
  listActiveByAccount(accountUserId: string): Promise<ProfileAggregate[]>
  /** Por id (qualquer status). `null` se não existe. */
  findById(id: string): Promise<ProfileAggregate | null>
  findByCreationRequest(
    accountUserId: string,
    requestId: string,
  ): Promise<{ profile: ProfileAggregate; requestHash: string } | null>
  /** Lote por ids, inclusive arquivados (suporte administrativo e histórico). */
  listByIds(ids: string[]): Promise<ProfileAggregate[]>
  /** Lote por ids, SÓ ativos (report dos pais — saudação das crianças). Ausentes são omitidos. */
  listActiveByIds(ids: string[]): Promise<ProfileAggregate[]>
  /**
   * Busca UNIFICADA do painel: perfis ATIVOS + identidade mínima da conta
   * responsável (LEFT JOIN local em `auth.users`; conta apagada → `account: null`).
   * `q` casa LITERAL (ILIKE escapado, case-insensitive) em OR sobre nome do
   * perfil / e-mail / nome, sobrenome ou nome completo do responsável; ausente → lista todos os
   * ativos. Ordenação ESTÁVEL `name asc, id asc`; `total` usa o MESMO filtro.
   */
  searchWithAccount(
    filter: SearchProfilesFilter,
  ): Promise<{ items: ProfileWithAccountRow[]; total: number }>
  /**
   * Cria respeitando o teto ATOMICAMENTE: serializa por conta (advisory xact-lock),
   * conta os ativos e insere só se `count < maxProfiles`. Atribui o `sortOrder`
   * (max+1). Devolve o perfil persistido OU `limit_reached`.
   */
  createWithinLimit(
    profile: ProfileAggregate,
    maxProfiles: number,
    request: ProfileCreationRequest,
  ): Promise<CreateProfileOutcome>
  /** Local account/profile locks; decide is synchronous and must never perform I/O. */
  editDetails(
    owner: ProfileOwner,
    decide: (current: ProfileDetailsState) => ProfileDetailsDecision,
  ): Promise<ProfileAggregate | null>
  /** Archive only lifecycle state and cancel pending admission atomically; never restore or rewrite details. */
  archiveOwned(owner: ProfileOwner, now: Date): Promise<boolean>
}
