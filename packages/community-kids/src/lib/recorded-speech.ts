import { parentAllowsRecordedVoices } from '@sistemazero/core/parent-controls'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'

/**
 * O gravador das falas da Cena Viva no Estúdio (proteção do menor, 07/12/2026): só a criança (perfil
 * de aluno), com a chave "Falas gravadas" dos pais ligada (`recordedVoices`, aba Limites do
 * Família). A sessão de suporte nunca grava a voz de ninguém. A publicação continua recusando o
 * projeto com fala gravada no servidor. A mesma régua no Estúdio livre, no Pro, no Arquipélago e na
 * aula.
 */
export function studioRecordedSpeechAllowed(
  session: Pick<SessionUser, 'kids' | 'act'> | null | undefined,
  gamification: Parameters<typeof parentAllowsRecordedVoices>[0],
): boolean {
  return Boolean(
    session?.kids?.kind === 'student' && !session.act && parentAllowsRecordedVoices(gamification),
  )
}
