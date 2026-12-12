import type { PensaBoardDocument } from './board'

/**
 * Marco C (C3b): a miniatura desenhada de um quadro do Pensa, para as listas de criações (Criar,
 * Início, galeria do Pensa). Leve como as das outras ferramentas: um SVG em data URL com um bloco
 * colorido na posição de cada registro (a cor do papel: ideia, dúvida, decisão, alternativa; o
 * desenho e a imagem em cinza; o grupo em contorno) e as ligações em linha. Sem texto, sem imagem
 * e sem traço: nada do conteúdo da criança sai daqui além da forma do quadro.
 *
 * O Members gera e guarda ao salvar (`pensa_boards.thumb`); o teto é o mesmo da miniatura das
 * criações da nuvem (`creationThumb`: data URL de imagem com até 20 mil caracteres). Passando do
 * teto, as ligações saem; ainda passando, `null` (a lista mostra o ícone da ferramenta).
 */
export const PENSA_BOARD_THUMB_MAX = 20_000

/** O tamanho de um registro no quadro (`BoardCanvas`: 230 × 150, a imagem 230 × 200). */
const LARGURA = 230
const ALTURA = 150
const ALTURA_IMAGEM = 200

const COR_DO_PAPEL: Record<PensaBoardDocument['nodes'][number]['role'], string> = {
  idea: '#ffd166',
  question: '#8ecae6',
  decision: '#95d5b2',
  alternative: '#cdb4db',
}

type Registro = Pick<PensaBoardDocument['nodes'][number], 'id' | 'kind' | 'x' | 'y' | 'role'>

function altura(no: Registro): number {
  return no.kind === 'image' ? ALTURA_IMAGEM : ALTURA
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function pensaBoardThumb(doc: {
  readonly nodes: readonly Registro[]
  readonly links: readonly Pick<PensaBoardDocument['links'][number], 'from' | 'to'>[]
}): string | null {
  if (!doc.nodes.length) return null
  const r = Math.round
  const minX = Math.min(...doc.nodes.map((no) => no.x)) - 40
  const minY = Math.min(...doc.nodes.map((no) => no.y)) - 40
  const maxX = Math.max(...doc.nodes.map((no) => no.x + LARGURA)) + 40
  const maxY = Math.max(...doc.nodes.map((no) => no.y + altura(no))) + 40
  // A proporção das outras miniaturas (8:5): o quadro fica centrado nela.
  let largura = maxX - minX
  let alturaTotal = maxY - minY
  if (largura / alturaTotal < 8 / 5) largura = (alturaTotal * 8) / 5
  else alturaTotal = (largura * 5) / 8
  const ox = minX - (largura - (maxX - minX)) / 2
  const oy = minY - (alturaTotal - (maxY - minY)) / 2
  const porId = new Map(doc.nodes.map((no) => [no.id, no]))
  const linhas = doc.links
    .flatMap((link) => {
      const de = porId.get(link.from)
      const para = porId.get(link.to)
      return de && para
        ? [
            `M${r(de.x + 100 - ox)} ${r(de.y + 70 - oy)}L${r(para.x + 100 - ox)} ${r(para.y + 70 - oy)}`,
          ]
        : []
    })
    .join('')
  // Os grupos atrás, como no quadro.
  const blocos = [...doc.nodes]
    .sort((a, b) => Number(b.kind === 'group') - Number(a.kind === 'group'))
    .map((no) => {
      const x = r(no.x - ox)
      const y = r(no.y - oy)
      const h = altura(no)
      if (no.kind === 'group')
        return `<rect x="${x}" y="${y}" width="${LARGURA}" height="${h}" rx="24" fill="none" stroke="#9aa7bd" stroke-width="8" stroke-dasharray="20 14"/>`
      const cor = no.kind === 'text' ? COR_DO_PAPEL[no.role] : '#dfe5ee'
      return `<rect x="${x}" y="${y}" width="${LARGURA}" height="${h}" rx="24" fill="${cor}"/>`
    })
    .join('')
  const abre = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(largura)} ${r(alturaTotal)}"><rect width="100%" height="100%" fill="#f7f9fc"/>`
  const comLigacoes = svgDataUrl(
    `${abre}${linhas ? `<path d="${linhas}" stroke="#7b8aa5" stroke-width="10" stroke-linecap="round"/>` : ''}${blocos}</svg>`,
  )
  if (comLigacoes.length <= PENSA_BOARD_THUMB_MAX) return comLigacoes
  const soBlocos = svgDataUrl(`${abre}${blocos}</svg>`)
  return soBlocos.length <= PENSA_BOARD_THUMB_MAX ? soBlocos : null
}
