import type { FamilyShowcaseRoster } from '@sistemazero/core/family-membership'

/**
 * Quem é da família AGORA para o Mural "Da minha família" (proposta Família). O Auth é a fonte:
 * revalida a sessão regular do adulto e devolve os adultos atuais das famílias dele e as crianças
 * do diretório de responsável dele. O Hub só filtra o que já está publicado.
 */
export interface FamilyShowcaseRosterSource {
  /** Lança quando o Auth recusa ou não responde: quem chama fecha (nunca mostra nada a mais). */
  read(actor: Readonly<{ userId: string; sessionId: string }>): Promise<FamilyShowcaseRoster>
}
