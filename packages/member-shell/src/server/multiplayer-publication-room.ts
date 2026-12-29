import 'server-only'
import { readStudioPublicationOwner } from './studio-publication-ownership'

/**
 * MP-45: quem vê o caminho "Jogar junto" na página do jogo publicado (`/jogar/<id>`). Só o autor da
 * publicação, pelo MESMO recibo de propriedade que o BFF confere ao abrir a sala da publicação
 * (MP-27). Isto só decide o que a tela mostra: abrir a sala continua sendo a decisão do BFF (o
 * autor de novo) e do serviço de salas (a regra de hospedagem de agora). Recibo ilegível ou fora
 * do ar: não mostra (nunca abre por omissão).
 */
export async function viewerAuthorsPublication(
  audience: 'kids' | 'adult',
  playId: string,
  viewerId: string | null | undefined,
): Promise<boolean> {
  if (!viewerId) return false
  try {
    const owner = await readStudioPublicationOwner(audience, playId)
    return Boolean(owner && owner.authorId.toLowerCase() === viewerId.toLowerCase())
  } catch {
    return false
  }
}
