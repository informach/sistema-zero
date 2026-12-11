import { stripHelpMarkdown } from '../help/search'

/**
 * O comentário que o cartão do Mural do Construtor mostra (proposta visual de 11/12/2026, prancha
 * P9): o PRIMEIRO comentário visível do post, vindo junto da lista de posts (uma leitura em lote,
 * sem uma ida por cartão). Pendente, oculto pela moderação ou escondido pela troca de mural não
 * entra. O nome segue a mesma régua dos comentários do Mural: o Hub projeta o apelido atual e o BFF
 * redige como redige qualquer comentário (o `authorId` cru nunca chega ao navegador de terceiros).
 */
export interface PrimeiroComentarioDoPost {
  id: string
  authorId: string | null
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  authorDisplayName: string | null
  authorPublic: boolean
  /** Do próprio viewer (a UI pode dizer "Você"). */
  isOwn: boolean
  /** Texto corrido, sem markdown, até {@link TRECHO_DO_COMENTARIO_MAX} caracteres. */
  texto: string
}

export const TRECHO_DO_COMENTARIO_MAX = 160

/** O comentário em texto corrido para o cartão: sem markdown, cortado com reticências. */
export function trechoDoComentario(body: string): string {
  const plano = stripHelpMarkdown(body)
  return plano.length > TRECHO_DO_COMENTARIO_MAX
    ? `${plano.slice(0, TRECHO_DO_COMENTARIO_MAX - 1).trimEnd()}…`
    : plano
}
