import 'server-only'
import { viewerAuthorsPublication } from '@sistemazero/member-shell/server/multiplayer-publication-room'
import { getGamificationReadonly } from './members'
import {
  childMayOpenRooms,
  isChild,
  multiplayerOpenForFamilies,
  type Viewer,
} from './multiplayer-kids'

/**
 * MP-45: "Jogar junto" na página do jogo publicado (`/jogar/<id>`) e a sala dele
 * (`/jogar/<id>/sala`): a mesma regra da aba "Jogar junto" (a chave "Abrir salas com os jogos que
 * criou"), só para a criança AUTORA da publicação (o recibo de propriedade que o BFF confere ao
 * abrir a sala). Só a tela: quem decide se a sala abre é o servidor.
 */
export async function childMayOpenPublicationRoom(
  viewer: Viewer,
  playId: string,
): Promise<boolean> {
  if (!multiplayerOpenForFamilies() || !isChild(viewer) || !viewer?.id) return false
  const gamification = await getGamificationReadonly().catch(() => null)
  if (gamification?.status !== 200 || !childMayOpenRooms(viewer, gamification.body)) return false
  return viewerAuthorsPublication('kids', playId, viewer.id)
}
