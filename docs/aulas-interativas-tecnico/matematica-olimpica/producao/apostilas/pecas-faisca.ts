/**
 * Peças só do Faísca: os bichinhos e os objetos das videoaulas, em `art/aulas/estudio`. A criança
 * reconhece na folha o mesmo ursinho, a mesma garagem e o mesmo tabuleiro que viu no vídeo.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Cor, caminho, circ, ret, txt } from './pecas'

const PASTA = resolve(import.meta.dir, '../../../../../art/aulas/estudio')
const quadros = new Map<string, { url: string; vb: [number, number, number, number] }>()
/** O arquivo do desenho e o quadro dele. Para na hora se o nome não existir. */
function abrir(nome: string) {
  let q = quadros.get(nome)
  if (!q) {
    const arquivo = resolve(PASTA, `${nome}.svg`)
    const m = readFileSync(arquivo, 'utf8').match(/viewBox="([^"]+)"/)
    if (!m) throw new Error(`${nome}.svg sem viewBox.`)
    q = {
      url: `file:///${arquivo.replaceAll('\\', '/')}`,
      vb: m[1]!.split(/\s+/).map(Number) as [number, number, number, number],
    }
    quadros.set(nome, q)
  }
  return q
}
/** A altura que o desenho tem quando a largura é `w`. */
export const altura = (nome: string, w: number) => {
  const { vb } = abrir(nome)
  return (w * vb[3]) / vb[2]
}
/** Um desenho da videoaula com o centro em (x, y) e a largura `w`. `vira` espelha; `gira`, em graus. */
export function arte(
  nome: string,
  x: number,
  y: number,
  w: number,
  o: { gira?: number; vira?: boolean } = {},
) {
  const h = altura(nome, w)
  const t = `translate(${x} ${y})${o.gira ? ` rotate(${o.gira})` : ''}${o.vira ? ' scale(-1 1)' : ''}`
  return `<g transform="${t}"><image href="${abrir(nome).url}" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/></g>`
}
/** O mesmo desenho apoiado no chão: `y` é a linha de baixo. */
export const emPe = (
  nome: string,
  x: number,
  y: number,
  w: number,
  o: { gira?: number; vira?: boolean } = {},
) => arte(nome, x, y - altura(nome, w) / 2, w, o)

let recorte = 0
/**
 * Um pedaço de um cenário da videoaula, com cantos redondos. `de` é o canto do pedaço no cenário e
 * `escala`, quanto ele encolhe. O que vem por cima se desenha depois, por fora.
 */
export function cenario(
  nome: string,
  de: [number, number],
  escala: number,
  w: number,
  h: number,
  x = 0,
  y = 0,
) {
  const { url, vb } = abrir(nome)
  const id = `cf${++recorte}`
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/></clipPath><g clip-path="url(#${id})"><image href="${url}" x="${x + (vb[0] - de[0]) * escala}" y="${y + (vb[1] - de[1]) * escala}" width="${vb[2] * escala}" height="${vb[3] * escala}"/></g>${ret(x, y, w, h, { b: 'linha', e: 2, r: 16 })}`
}

/** O número da contagem, numa bolinha branca. */
export const selo = (x: number, y: number, n: number | string, c: Cor = 'azul', r = 17) =>
  circ(x, y, r, { c: 'papel', b: c, e: 3.5 }) +
  txt(x, y + r * 0.42, n, { t: r * 1.25, f: 'titulo', c })
/** O pulo de uma casa para a outra: um arco tracejado com a ponta no fim. */
export const pulo = (x1: number, y1: number, x2: number, y2: number, sobe: number, c: Cor) => {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2 - sobe * 2
  const a = Math.atan2(y2 - my, x2 - mx)
  const ponta = [2.6, -2.6].map((d) => `${x2 + 17 * Math.cos(a + d)} ${y2 + 17 * Math.sin(a + d)}`)
  return (
    `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11"/>` +
    caminho(`M${ponta[0]} L${x2} ${y2} L${ponta[1]}`, { b: c, e: 5 })
  )
}
/** O ponto mais alto do pulo, para pôr o número. */
export const topoDoPulo = (x1: number, y1: number, x2: number, y2: number, sobe: number) =>
  [(x1 + x2) / 2, (y1 + y2) / 2 - sobe] as const
/** Moldura em volta de alguma coisa que a frase manda olhar. */
export const moldura = (x: number, y: number, w: number, h: number, c: Cor = 'coral', r = 16) =>
  ret(x, y, w, h, { b: c, e: 5, r })
