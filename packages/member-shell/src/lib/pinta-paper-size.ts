import {
  type PintaPaperSize,
  parentPintaPaperSize,
  pintaPaperSizePixels,
} from '@sistemazero/core/parent-controls'

/**
 * O tamanho da folha nova do Pinta da criança (Criações na área do responsável, 16/12/2026): o
 * responsável escolhe na aba Criações do Família (`parentControls.pintaPaperSize`) e a página do
 * Pinta passa as medidas ao editor. Lê o corpo do `/gamification/me` (`getGamificationReadonly`),
 * que já traz as chaves dos pais. Sem a leitura, sem o campo ou com valor fora da régua: a média
 * (480 por 360). O editor usa essa área de referência para criar um cenário de 590 × 300.
 */
export function pintaPaperSizeFromGamification(body: unknown): PintaPaperSize {
  const controls =
    body && typeof body === 'object' && 'parentControls' in body
      ? (body as { parentControls?: { pintaPaperSize?: unknown } | null }).parentControls
      : null
  return parentPintaPaperSize(controls ?? null)
}

/** As medidas da folha nova (`{width, height}`) a partir do corpo do `/gamification/me`. */
export function newDrawingSizeFromGamification(body: unknown): { width: number; height: number } {
  return pintaPaperSizePixels(pintaPaperSizeFromGamification(body))
}
