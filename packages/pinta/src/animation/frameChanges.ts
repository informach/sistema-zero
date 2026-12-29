/**
 * "O que muda" de um quadro em relação ao anterior (proposta visual do Inventor, 11/12/2026,
 * prancha F6): o guia pede organizar as partes e conferir o efeito de cada mudança na composição.
 * Calculado do próprio desenho, sem nada novo no formato:
 * - vetor: as formas são reconhecidas entre os quadros pelo `motionId` (o `duplicateFrame` o
 *   carimba) e, sem ele, pela posição na pilha;
 * - pixel: a camada cujo cel mudou, com quantos pontos.
 */
import { COPY } from '../core/copy'
import type { PintaPixelFrame, PintaPixelLayer } from '../core/project'
import type { VectorShape } from '../vector/model'

/** Até quantos nomes a frase lista; o resto vira "e mais N". */
const MAX_NOMES = 3

function igual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function nomeDaForma(shape: VectorShape): string {
  if (shape.type === 'text') return `${COPY.vector.shapeNames.text} “${shape.text}”`
  return COPY.vector.shapeNames[shape.type] ?? shape.type
}

function semIdentidade(shape: VectorShape): Record<string, unknown> {
  const { id: _id, motionId: _motionId, ...resto } = shape
  return resto
}

function listar(nomes: readonly string[]): string {
  const unicos = [...new Set(nomes)]
  const vistos = unicos.slice(0, MAX_NOMES)
  const resto = unicos.length - vistos.length
  const base =
    vistos.length <= 1 ? (vistos[0] ?? '') : `${vistos.slice(0, -1).join(', ')} e ${vistos.at(-1)}`
  return resto > 0 ? `${base} e mais ${resto}` : base
}

export interface MudancaDoQuadro {
  /** O número do quadro (1 = o primeiro), como a criança vê. */
  quadro: number
  /** A frase pronta para a tela. */
  frase: string
  /** Quantas partes mudaram (0 = igual ao anterior; o primeiro quadro é sempre 0). */
  mudaram: number
}

function frase(quadro: number, nomes: readonly string[], extra = ''): MudancaDoQuadro {
  if (quadro === 1)
    return {
      quadro,
      frase: 'É o ponto de partida: os outros quadros mudam a partir dele.',
      mudaram: 0,
    }
  if (nomes.length === 0)
    return { quadro, frase: `Igual ao quadro ${quadro - 1}: nada muda aqui.`, mudaram: 0 }
  return {
    quadro,
    frase: `Muda ${listar(nomes)}${extra}. O resto fica igual ao quadro ${quadro - 1}.`,
    mudaram: nomes.length,
  }
}

/** O que muda no quadro vetorial `index` em relação ao anterior. */
export function mudancaDoQuadroVetorial(
  frames: readonly (readonly VectorShape[])[],
  index: number,
): MudancaDoQuadro | null {
  const atual = frames[index]
  if (!atual) return null
  if (index === 0) return frase(1, [])
  const anterior = frames[index - 1] ?? []
  const porMovimento = new Map(
    anterior.filter((s) => s.motionId).map((s) => [s.motionId as string, s]),
  )
  const usadas = new Set<VectorShape>()
  const nomes: string[] = []
  atual.forEach((shape, pos) => {
    const par =
      (shape.motionId ? porMovimento.get(shape.motionId) : undefined) ??
      (!shape.motionId ? anterior[pos] : undefined)
    if (!par) {
      nomes.push(`${nomeDaForma(shape)} (nova)`)
      return
    }
    usadas.add(par)
    if (!igual(semIdentidade(shape), semIdentidade(par))) nomes.push(nomeDaForma(shape))
  })
  for (const shape of anterior) {
    if (!usadas.has(shape)) nomes.push(`${nomeDaForma(shape)} (sai)`)
  }
  return frase(index + 1, nomes)
}

/** O que muda no quadro de pixel `index` em relação ao anterior, camada por camada. */
export function mudancaDoQuadroPixel(
  frames: readonly PintaPixelFrame[],
  layers: readonly PintaPixelLayer[],
  index: number,
): MudancaDoQuadro | null {
  const atual = frames[index]
  if (!atual) return null
  if (index === 0) return frase(1, [])
  const anterior = frames[index - 1] ?? []
  const nomes: string[] = []
  let pontos = 0
  layers.forEach((layer, l) => {
    const a = atual[l]?.data
    const b = anterior[l]?.data
    if (!a || !b) return
    let diferentes = 0
    const n = Math.min(a.length, b.length)
    for (let i = 0; i < n; i++) if (a[i] !== b[i]) diferentes++
    diferentes += Math.abs(a.length - b.length)
    if (diferentes > 0) {
      nomes.push(`a camada ${layer.name}`)
      pontos += diferentes
    }
  })
  return frase(
    index + 1,
    nomes,
    pontos > 0 ? ` (${pontos} ${pontos === 1 ? 'ponto' : 'pontos'})` : '',
  )
}
