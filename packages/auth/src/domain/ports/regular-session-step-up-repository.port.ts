/** Conta e família de refresh da sessão regular que pede a confirmação de identidade. */
export type RegularSessionActor = Readonly<{ userId: string; sessionId: string }>

/**
 * Hora da autenticação da sessão regular PRÓPRIA (`refresh_token_families.authenticated_at`).
 * Só o dono da sessão, depois de provar senha ou código, a renova; nada mais a escreve.
 */
export interface RegularSessionStepUpRepository {
  /** A sessão regular própria vale agora? Leitura sem trava, antes de conferir a prova. */
  isCurrent(actor: RegularSessionActor, at: Date): Promise<boolean>
  /**
   * Trava a família, revalida a sessão regular própria e grava a autenticação em `at`, tudo
   * na MESMA transação. `null` quando a sessão já não vale (revogada, vencida, conta inativa,
   * perfil ativo, suporte, Kids ou desktop): nada é gravado. Não toca nos refresh tokens.
   */
  confirm(
    actor: RegularSessionActor,
    at: Date,
  ): Promise<{ authenticatedAt: Date; expiresAt: Date } | null>
}
