import type { SponsoredGuestNicknameParts } from '@sistemazero/core/family-identity/sponsored-play'

/** Um convidado vivo, com o prazo do código que ainda vale (Multiplayer 5.4). */
export interface SponsoredGuestRecord {
  readonly id: string
  readonly sponsorUserId: string
  readonly parts: SponsoredGuestNicknameParts
  readonly createdAt: Date
  readonly codeExpiresAt: Date | null
}

/** A sessão que nasceu da troca de um código. */
export interface SponsoredGuestSessionRecord {
  readonly sessionId: string
  readonly guestId: string
  readonly sponsorUserId: string
  readonly parts: SponsoredGuestNicknameParts
  readonly expiresAt: Date
}

/**
 * Convidados gratuitos do Multiplayer (5.4, purpose `sponsored-play`). Os limites e as recusas
 * moram no banco: a vaga (1 a 3) é única entre os vivos, o código vivo é um por convidado, e cada
 * escrita trava a conta do responsável (também contra a remoção da conta).
 */
export interface SponsoredPlayRepository {
  /** `full`: as três vagas estão ocupadas; `inactive`: a conta não está ativa. */
  create(input: {
    id: string
    sponsorUserId: string
    parts: SponsoredGuestNicknameParts
    now: Date
  }): Promise<
    { outcome: 'created'; guest: SponsoredGuestRecord } | { outcome: 'full' | 'inactive' }
  >
  list(sponsorUserId: string, now: Date): Promise<SponsoredGuestRecord[]>
  /**
   * Apaga o convidado VIVO deste responsável, com os códigos e as sessões dele, na mesma
   * transação. `false`: não existe, já foi apagado ou é de outra conta (a mesma resposta).
   */
  remove(input: { sponsorUserId: string; guestId: string; now: Date }): Promise<boolean>
  /**
   * Grava o código novo (só o hash) do convidado vivo deste responsável e cancela o anterior que
   * ainda não foi usado. `false`: o mesmo que nada existir.
   */
  issueCode(input: {
    id: string
    sponsorUserId: string
    guestId: string
    tokenHash: string
    now: Date
    expiresAt: Date
  }): Promise<boolean>
  /**
   * Consome o código (uso único) e abre a sessão, que dura até o fim do código. `null`: código
   * desconhecido, vencido, usado, cancelado, de convidado apagado ou de conta inativa (sempre a
   * mesma resposta).
   */
  exchange(input: {
    tokenHash: string
    sessionId: string
    now: Date
  }): Promise<SponsoredGuestSessionRecord | null>
  /** A sessão vale agora (não venceu, não foi revogada, convidado vivo e conta ativa)? */
  session(input: {
    sessionId: string
    guestId: string
    sponsorUserId: string
    now: Date
  }): Promise<SponsoredGuestSessionRecord | null>
}

/**
 * MP-15 (Passo 2): apagar DE VEZ o convidado que o responsável apagou. O `remove` só marca o
 * apagamento (a vaga volta e a sessão cai na hora); a purga tira a linha, os códigos e as sessões
 * depois que o Multiplayer confirmou a exclusão dele lá.
 */
export interface SponsoredGuestPurgeRepository {
  /** Os convidados apagados que ainda têm linha, os mais antigos primeiro. */
  deletedGuests(limit: number): Promise<{ id: string; deletedAt: Date }[]>
  /** Tira de vez só os convidados que estão apagados (o vivo nunca). Devolve quantos saíram. */
  erase(guestIds: readonly string[]): Promise<number>
}
