import type { PublicationBinding } from '@sistemazero/core/multiplayer'

/**
 * MP-25: a publicação de uma sala ainda está no ar? `hidden`: o autor retirou ou apagou o post, a
 * moderação escondeu ou apagou, a família tirou do Mural, ou o autor do post não é mais o da sala.
 * `unavailable`: a fonte não respondeu (nunca vira visível nem retirada; a sala pergunta de novo).
 */
export type PublicationVisibilityVerdict = 'visible' | 'hidden' | 'unavailable'

export interface PublicationVisibility {
  visibility(binding: PublicationBinding): Promise<PublicationVisibilityVerdict>
}
