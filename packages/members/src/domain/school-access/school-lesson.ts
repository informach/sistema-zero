import type { LessonWithContent } from '../course/course'

/**
 * C2 (Sistema Zero Escola): o tablet da escola usa o player comum, com os mesmos gravadores e
 * critérios da família (quiz, partes, objetivos, vídeo assistido, Estúdio e Molda pela entrega da
 * aula). A trava genérica do E6 ("tem editor, não conclui") saiu: a regra real de cada aula decide,
 * e o que ela pede e não foi feito continua recusado.
 *
 * Ficam fora da sessão do crachá só os caminhos que ela não alcança, e a aula que depende de um
 * deles não conclui no tablet:
 * - o certificado (emitir pede o nome da conta; a borda não abre ao crachá);
 * - o "em breve" (ninguém conclui);
 * - a entrega do desenho do Pinta e a entrega pela galeria (a entrega privada ainda só aceita o
 *   ator de conta, e o crachá não tem galeria de ferramenta livre);
 * - a parte com ação na plataforma (avatar, tema, quarto) ou com material para baixar (o download
 *   do material não abre ao crachá).
 *
 * `tabletCompletion` do cartão do professor (A3) é esta régua.
 */
const TABLET_CLOSED_BLOCK_KINDS = new Set(['certificate', 'coming_soon', 'pinta'])

type TabletSection = {
  intent?: string
  completion?: {
    materialItems?: readonly unknown[]
    platformAction?: unknown
  }
}

function hasGalleryDelivery(content: unknown): boolean {
  return (
    typeof content === 'object' &&
    content !== null &&
    'gallery' in content &&
    Boolean((content as { gallery?: unknown }).gallery)
  )
}

export function schoolTabletCompletion(
  lesson: Pick<LessonWithContent, 'blocks'>,
  sections: readonly TabletSection[],
): boolean {
  if (
    lesson.blocks.some(
      (block) =>
        TABLET_CLOSED_BLOCK_KINDS.has(block.content.kind) || hasGalleryDelivery(block.content),
    )
  )
    return false
  return !sections.some(
    (section) =>
      section.intent === 'material' ||
      section.completion?.platformAction !== undefined ||
      (section.completion?.materialItems?.length ?? 0) > 0,
  )
}
