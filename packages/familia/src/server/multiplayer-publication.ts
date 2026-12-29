import 'server-only'
import { learningDeliveryActor } from '@sistemazero/member-shell/lib/learning-delivery-actor'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { viewerAuthorsPublication } from '@sistemazero/member-shell/server/multiplayer-publication-room'
import { kidsBaseUrl } from './kids-url'
import { multiplayerControlsOffered } from './multiplayer-controls'

/**
 * MP-45: "Jogar junto" na página do jogo publicado (`/jogar/<id>`) e a sala dele
 * (`/jogar/<id>/sala`) no Família: só a conta adulta na própria sessão (a mesma régua do BFF da
 * sala, `learningDeliveryActor`), AUTORA da publicação (o recibo de propriedade que o BFF confere
 * ao abrir a sala), com o Multiplayer aberto para as famílias e o endereço do Kids deste ambiente
 * (o convite leva à página do convite do Kids). Só a tela: quem decide se a sala abre é o servidor.
 */
export async function adultMayOpenPublicationRoom(
  session: SessionUser | null,
  playId: string,
): Promise<{ readonly conviteOrigem: string } | null> {
  if (!session || !multiplayerControlsOffered()) return null
  if (learningDeliveryActor(session)?.kind !== 'adult_account') return null
  const kids = kidsBaseUrl()
  if (!kids) return null
  if (!(await viewerAuthorsPublication('adult', playId, session.id))) return null
  return { conviteOrigem: kids.origin }
}
