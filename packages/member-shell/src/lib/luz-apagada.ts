/**
 * A luz apagada da Cena Viva no quiz: a mesma no palco parado e nas figuras das respostas. A lâmpada
 * escurece mas segue amarelada: em cinza, com os dois olhos pretos, ela parecia uma caveira.
 */
export const LAMPADA_APAGADA = 'filter:saturate(.6) brightness(.5)'
export const escurecer = (largura: number, altura: number) =>
  `<rect width="${largura}" height="${altura}" fill="#050a1c" fill-opacity=".45"/>`
