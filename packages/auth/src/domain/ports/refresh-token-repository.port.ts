import type { KidsSessionClaim, RegularSessionApp } from '@sistemazero/core/security'
import type { CreateAuditLogInput } from './audit-log-repository.port'

/** Linha persistida de refresh token (somente o HASH do token é guardado). */
export interface RefreshTokenRecord {
  kidsContext?: KidsSessionClaim | null
  id: string
  userId: string
  /** Família de rotação: detectar reuso revoga a família inteira (token roubado). */
  familyId: string
  /** Expiração/revogação CANÔNICAS da família, independentes da linha rotativa. */
  familyExpiresAt: Date
  familyRevokedAt: Date | null
  /**
   * Última autenticação real do dono na família REGULAR (`authenticated_at`). `null` =
   * desconhecida ou família de outro tipo: nunca conta como login recente.
   */
  familyAuthenticatedAt: Date | null
  /**
   * App em que a família REGULAR foi aberta (J4b). `null` = família de outro tipo ou anterior à
   * J4b (vale como Família).
   */
  familyApp: RegularSessionApp | null
  tokenHash: string
  expiresAt: Date
  rotatedAt: Date | null
  revokedAt: Date | null
  /** Sessão de impersonação: admin navegando como `userId` (`null` = sessão normal). */
  impersonatorUserId: string | null
  /** Capacidade explícita de escrita da sessão de suporte. `false` também cobre sessão normal. */
  impersonationWritable: boolean
  /** Sessão de perfil: perfil de criança ativo (`userId` = conta; `null` = sessão da conta). */
  activeProfileId: string | null
}

export interface CreateRefreshTokenInput {
  kidsContext?: KidsSessionClaim | null
  id: string
  userId: string
  familyId: string
  tokenHash: string
  expiresAt: Date
  userAgent?: string | null
  ip?: string | null
  impersonatorUserId?: string | null
  impersonationWritable?: boolean
  activeProfileId?: string | null
  /**
   * Hora da autenticação real do dono que ABRE a família regular. Só é gravada quando a
   * família nasce; rotacionar nunca a altera (o adapter ignora o valor numa família existente).
   */
  authenticatedAt?: Date | null
  /** App da família REGULAR que nasce (J4b). Como a hora da autenticação, só vale ao nascer. */
  app?: RegularSessionApp | null
}

/**
 * Persistência de refresh tokens (rotação + revogação). O valor opaco do token
 * NUNCA é guardado — só o `tokenHash` (sha256), comparado em tempo constante.
 */
export interface RefreshTokenRepository {
  /** Retorna false quando a família já foi encerrada/expirou. */
  create(input: CreateRefreshTokenInput): Promise<boolean>
  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>
  /**
   * Reivindica o token para rotação de forma ATÔMICA: só consome (marca
   * `rotatedAt`+`revokedAt`) se ele ainda estiver vigente. Retorna `false` quando
   * outra requisição já o consumiu/revogou — dois `/refresh` concorrentes com o
   * MESMO token disputam aqui e só um vence (o perdedor é tratado como REUSO).
   * Um check-then-act não-atômico deixaria ambos passarem, contornando a
   * reuse-detection para sempre.
   */
  claimForRotation(id: string, rotatedAt: Date): Promise<boolean>
  /**
   * Muda a capacidade canônica sem consumir o refresh. Só aceita a linha atual
   * vigente de uma família de impersonação ativa; retry com o mesmo token/modo
   * é idempotente.
   */
  setImpersonationMode(
    id: string,
    familyId: string,
    writable: boolean,
    /** Quando presente, o adapter persiste modo + auditoria na MESMA transação. */
    audit?: CreateAuditLogInput,
  ): Promise<boolean>
  /** Revoga TODA a família (reuse-detection / logout global). */
  revokeFamily(familyId: string): Promise<void>
  /**
   * Revoga TODAS as sessões ativas de um usuário (moderação: suspender/bloquear
   * → derruba os refresh tokens vigentes para que não renovem). Idempotente.
   */
  revokeAllForUser(userId: string): Promise<void>
  /**
   * Apaga tokens cuja expiração passou antes de `before` (purga periódica —
   * a tabela cresce a cada login/rotação). Retorna o nº de linhas removidas.
   * O cutoff deve incluir uma FOLGA além do `expiresAt` (manter tokens
   * recém-expirados preserva a detecção tardia de reuso enquanto importa).
   */
  deleteExpired(before: Date): Promise<number>
}
