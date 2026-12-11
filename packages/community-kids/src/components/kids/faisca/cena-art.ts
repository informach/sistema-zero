import { CENA_READY_ART, svgDataUrl } from '@sistemazero/studio/cena-viva-arte'

/**
 * As artes prontas da Cena Viva (o gato, o peixe, a estrela e as cenas do Estúdio da Faísca)
 * compostas numa imagem só, para os heróis da Faísca. É o mesmo desenho que a criança vê no palco
 * do Estúdio, então o Início, a trilha e o curso falam da mesma cena da aula.
 *
 * A composição usa as medidas da cena (1180 × 600): a imagem é recortada pelo `object-fit: cover`
 * de quem mostra, nunca esticada.
 */
export type CenaPersonagem = 'gato' | 'peixe' | 'estrela' | 'lampada'
export type CenaFundo = 'praia' | 'floresta' | 'noite'

export interface CenaPeca {
  id: CenaPersonagem
  /** Centro da figura, nas medidas da cena (1180 × 600). */
  x: number
  y: number
  /** A figura pronta mede 80 px; `escala` 2 = 160 px na cena. */
  escala: number
}

const PORTA = 'pronta:'

function corpo(svg: string): string {
  return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
}

function arte(id: string): string {
  const achada = CENA_READY_ART.find((item) => item.value === `${PORTA}${id}`)
  if (!achada) throw new Error(`Arte pronta inexistente: ${id}`)
  return achada.svg
}

/** As casas do caminho (retângulos claros no chão), em fila, do `de` ao `ate`. */
export function casas(de: number, ate: number, y: number, passo = 110): string {
  let out = ''
  for (let x = de; x <= ate; x += passo)
    out += `<rect x="${x - 44}" y="${y - 22}" width="88" height="44" rx="12" fill="#fff" fill-opacity=".6"/>`
  return out
}

/** Um brilho amarelo atrás de uma figura (a estrela que é a meta). */
export function brilho(x: number, y: number, raio = 80): string {
  return `<circle cx="${x}" cy="${y}" r="${raio}" fill="#ffe27a" opacity=".7"/>`
}

/** A cena composta, como `data:` URL para um `<img>`. */
export function cenaComposta({
  fundo,
  pecas = [],
  extras = '',
}: {
  fundo: CenaFundo
  pecas?: readonly CenaPeca[]
  extras?: string
}): string {
  const figuras = pecas
    .map(
      (peca) =>
        `<g transform="translate(${peca.x} ${peca.y}) scale(${peca.escala})">${corpo(arte(peca.id))}</g>`,
    )
    .join('')
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="600" viewBox="0 0 1180 600">${corpo(arte(fundo))}${extras}${figuras}</svg>`,
  )
}

/** Uma figura pronta sozinha (miniaturas, peças de tela). */
export function figura(id: CenaPersonagem | CenaFundo): string {
  return svgDataUrl(arte(id))
}
