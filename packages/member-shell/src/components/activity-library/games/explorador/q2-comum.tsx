'use client'

/**
 * Peças comuns das experiências novas das aulas do Arquiteto, grupo 2 (A19 separadores, A23 raiz,
 * A28 sistema; protótipos `gen-aulas-arq/a19.py`, `a23.py`, `a28.py`). As coordenadas são as do
 * quadro (1152 × 552): as do protótipo menos 24 e 112. O quadro, o plano, a previsão, a revisão,
 * o teclado e as lacunas são do kit comum (`./kit-aulas`); a lacuna com as caixas à vista, o
 * teclado encolhido e os textos da cena são os do Inventor (`./n1-comum`).
 */

/**
 * O momento já acertou o brinquedo: o servidor pediu a revisão ou a fronteira do Visionário (ou já
 * foi tocada uma linha ou um caso), ou a rodada passou (`passou`).
 */
export const acertouQ2 = (
  marks: ReadonlySet<string>,
  play: Readonly<{
    revisaoLinha?: number | null
    fronteiraCaso?: number | null
    situacaoMetodo?: number | null
  }>,
  passou: boolean,
) =>
  passou ||
  marks.has('revisao') ||
  play.revisaoLinha != null ||
  marks.has('fronteira') ||
  play.fronteiraCaso != null ||
  marks.has('situacao') ||
  play.situacaoMetodo != null

/** A caixa da tinta clara do fundo (o cinza do registro que ainda não chegou). */
export const Q2_APAGADO = '#9aa6bb'
