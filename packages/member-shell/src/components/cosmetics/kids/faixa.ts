import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'

/**
 * A faixa de quem monta o personagem ou o quarto. A página do Kids a passa; quando a tela abre
 * dentro do jogo do Arquipélago, vale a que o Kids pôs na raiz do documento. Sem faixa conhecida,
 * a do meio.
 */
export function faixaDaMesa(faixa?: AgeBand | null): AgeBand {
  const daRaiz = typeof document === 'undefined' ? undefined : document.documentElement.dataset.band
  return faixa ?? AGE_BANDS.find((uma) => uma === daRaiz) ?? 'construtor'
}
