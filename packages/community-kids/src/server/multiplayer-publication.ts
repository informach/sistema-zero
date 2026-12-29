import 'server-only'
import { publicationRoomViewer } from '@sistemazero/member-shell/server/multiplayer-publication-room'
import { getGamificationReadonly } from './members'
import {
  childMayOpenRooms,
  isChild,
  multiplayerOpenForFamilies,
  type Viewer,
} from './multiplayer-kids'

/**
 * MP-45: "Jogar junto" na página do jogo publicado (`/jogar/<id>`) e a sala dele
 * (`/jogar/<id>/sala`): a mesma regra da aba "Jogar junto" (a chave "Abrir salas de jogo" dos
 * responsáveis), para a criança na própria sessão. Desde 28/12/2026 também no jogo de OUTRO autor
 * publicado no Mural (`other`): a sala abre pela publicação visível, com o direito de hospedar da
 * criança que abre, e o autor continua com o crédito. Só a tela: quem decide se a sala abre é o
 * servidor das salas.
 */
export async function childMayOpenPublicationRoom(
  viewer: Viewer,
  playId: string,
): Promise<'author' | 'other' | null> {
  if (!multiplayerOpenForFamilies() || !isChild(viewer) || !viewer?.id) return null
  const gamification = await getGamificationReadonly().catch(() => null)
  if (gamification?.status !== 200 || !childMayOpenRooms(viewer, gamification.body)) return null
  return publicationRoomViewer('kids', playId, viewer.id)
}
