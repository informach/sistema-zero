import 'server-only'
import { learningDeliveryActor } from '@sistemazero/member-shell/lib/learning-delivery-actor'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { publicationRoomViewer } from '@sistemazero/member-shell/server/multiplayer-publication-room'
import { kidsBaseUrl } from './kids-url'
import { multiplayerControlsOffered } from './multiplayer-controls'

/**
 * MP-45: "Jogar junto" na página do jogo publicado (`/jogar/<id>`) e a sala dele
 * (`/jogar/<id>/sala`) no Família: só a conta adulta na própria sessão (a mesma régua do BFF da
 * sala, `learningDeliveryActor`), com o Multiplayer aberto para as famílias e o endereço do Kids
 * deste ambiente (o convite leva à página do convite do Kids). O autor (`autor: true`) e, desde
 * 28/12/2026, quem não é o autor do jogo publicado no Mural (a sala abre pela publicação visível,
 * com o direito de hospedar de quem abre; o autor continua com o crédito). Só a tela: quem decide
 * se a sala abre é o servidor.
 */
export async function adultMayOpenPublicationRoom(
  session: SessionUser | null,
  playId: string,
): Promise<{ readonly conviteOrigem: string; readonly autor: boolean } | null> {
  if (!session || !multiplayerControlsOffered()) return null
  if (learningDeliveryActor(session)?.kind !== 'adult_account') return null
  const kids = kidsBaseUrl()
  if (!kids) return null
  const viewer = await publicationRoomViewer('adult', playId, session.id)
  if (!viewer) return null
  return { conviteOrigem: kids.origin, autor: viewer === 'author' }
}
