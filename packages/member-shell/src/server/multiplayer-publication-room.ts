import 'server-only'
import { readStudioPublicationOwner } from './studio-publication-ownership'

/**
 * MP-45: quem vê o caminho "Jogar junto" na página do jogo publicado (`/jogar/<id>`), pelo MESMO
 * recibo de propriedade que o BFF confere ao abrir a sala da publicação (MP-27).
 *
 * - `author`: o autor da publicação;
 * - `other` (28/12/2026): outra pessoa com sessão, no mesmo público; a sala do jogo de outro autor
 *   abre a partir da publicação visível no Mural, com o direito de hospedar de quem abre;
 * - `null`: sem sessão, sem recibo neste público, recibo ilegível ou fora do ar (nunca abre por
 *   omissão).
 *
 * Isto só decide o que a tela mostra: abrir a sala continua sendo a decisão do serviço de salas (o
 * post visível no Mural e a regra de hospedagem de agora).
 */
export async function publicationRoomViewer(
  audience: 'kids' | 'adult',
  playId: string,
  viewerId: string | null | undefined,
): Promise<'author' | 'other' | null> {
  if (!viewerId) return null
  try {
    const owner = await readStudioPublicationOwner(audience, playId)
    if (!owner) return null
    return owner.authorId.toLowerCase() === viewerId.toLowerCase() ? 'author' : 'other'
  } catch {
    return null
  }
}

/** O autor da publicação (o mesmo recibo); veja `publicationRoomViewer`. */
export async function viewerAuthorsPublication(
  audience: 'kids' | 'adult',
  playId: string,
  viewerId: string | null | undefined,
): Promise<boolean> {
  return (await publicationRoomViewer(audience, playId, viewerId)) === 'author'
}
