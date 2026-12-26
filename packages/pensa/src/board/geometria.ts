import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'

/** O tamanho do quadro. Um registro cabe inteiro dentro dele. */
const LADO = 4000
const LIMITE = { x: 3760, y: 3820 }
export const LARGURA_DO_CARTAO = 230

/** A altura que vale até o cartão ser medido na tela. */
const ANTES_DE_MEDIR = { text: 110, image: 210, group: 150, drawing: 0 }
/** Entre a borda do grupo e as ideias dele; em cima cabe o nome. */
const BORDA_DO_GRUPO = 16
const NOME_DO_GRUPO = 46

export interface Caixa {
  x: number
  y: number
  largura: number
  altura: number
}
export interface Arrasto {
  id: string
  dx: number
  dy: number
}
type Ponto = { x: number; y: number }

const dentroDe = (valor: number, maximo: number) => Math.max(0, Math.min(maximo, valor))
/** O lugar de um registro, sem sair do quadro. */
export const noQuadro = (x: number, y: number): Ponto => ({
  x: dentroDe(x, LIMITE.x),
  y: dentroDe(y, LIMITE.y),
})
/** Um ponto de um traço, sem sair do papel. */
export const noPapel = (x: number, y: number): Ponto => ({
  x: dentroDe(x, LADO),
  y: dentroDe(y, LADO),
})

/** A caixa em volta dos traços de um desenho, ou `null` quando não há nenhum. */
function caixaDosTracos(node: PensaBoardNode): Caixa | null {
  const pontos = node.strokes.flat()
  if (!pontos.length) return null
  const xs = pontos.map((p) => p.x)
  const ys = pontos.map((p) => p.y)
  const x = Math.min(...xs) - 8
  const y = Math.min(...ys) - 8
  return {
    x,
    y,
    largura: Math.max(24, Math.max(...xs) + 8 - x),
    altura: Math.max(24, Math.max(...ys) + 8 - y),
  }
}

/** O pedaço do papel que o desenho mostra, onde quer que ele esteja no quadro. */
export function vistaDosTracos(node: PensaBoardNode): string | undefined {
  const caixa = caixaDosTracos(node)
  return caixa ? `${caixa.x} ${caixa.y} ${caixa.largura} ${caixa.altura}` : undefined
}

/**
 * Onde cada registro está na tela. O grupo é a caixa em volta das ideias dele, e cresce com elas; ao
 * arrastar um grupo, as ideias vão junto.
 */
export function caixasDoQuadro(
  nodes: readonly PensaBoardNode[],
  alturas: ReadonlyMap<string, number>,
  arrasto: Arrasto | null,
): Map<string, Caixa> {
  const caixas = new Map<string, Caixa>()
  for (const node of nodes) {
    const vai = arrasto && (node.id === arrasto.id || node.groupId === arrasto.id) ? arrasto : null
    const tracos = node.kind === 'drawing' ? caixaDosTracos(node) : null
    const caixa = tracos
      ? { ...tracos, x: node.x + tracos.x, y: node.y + tracos.y }
      : {
          x: node.x,
          y: node.y,
          largura: LARGURA_DO_CARTAO,
          altura: alturas.get(node.id) || ANTES_DE_MEDIR[node.kind],
        }
    caixas.set(node.id, vai ? { ...caixa, x: caixa.x + vai.dx, y: caixa.y + vai.dy } : caixa)
  }
  for (const grupo of nodes) {
    const caixa = caixas.get(grupo.id)
    if (grupo.kind !== 'group' || !caixa) continue
    const dentro = nodes.flatMap((node) => {
      const dela = node.groupId === grupo.id ? caixas.get(node.id) : undefined
      return dela ? [dela] : []
    })
    if (!dentro.length) continue
    const x = Math.min(caixa.x, ...dentro.map((c) => c.x - BORDA_DO_GRUPO))
    const y = Math.min(caixa.y, ...dentro.map((c) => c.y - NOME_DO_GRUPO))
    caixas.set(grupo.id, {
      x,
      y,
      largura: Math.max(...dentro.map((c) => c.x + c.largura + BORDA_DO_GRUPO)) - x,
      altura: Math.max(...dentro.map((c) => c.y + c.altura + BORDA_DO_GRUPO)) - y,
    })
  }
  return caixas
}

const meio = (c: Caixa): Ponto => ({ x: c.x + c.largura / 2, y: c.y + c.altura / 2 })

/** A linha de um cartão ao outro, de borda a borda, e o meio dela, onde fica a palavra. */
export function linhaEntre(de: Caixa, ate: Caixa): { inicio: Ponto; fim: Ponto; meio: Ponto } {
  const a = meio(de)
  const b = meio(ate)
  const dx = b.x - a.x
  const dy = b.y - a.y
  // Quanto da linha fica embaixo de cada cartão.
  const parte = (c: Caixa) =>
    Math.min(
      dx ? (c.largura / 2 + 5) / Math.abs(dx) : Number.POSITIVE_INFINITY,
      dy ? (c.altura / 2 + 5) / Math.abs(dy) : Number.POSITIVE_INFINITY,
    )
  const saida = parte(de)
  const chegada = parte(ate)
  const [t1, t2] = saida + chegada < 1 ? [saida, 1 - chegada] : [0, 1]
  const em = (t: number): Ponto => ({ x: a.x + dx * t, y: a.y + dy * t })
  return { inicio: em(t1), fim: em(t2), meio: em((t1 + t2) / 2) }
}

/** Até onde vai o que está no quadro, com uma folga em volta. */
export function fimDoQuadro(
  doc: Pick<PensaBoardDocument, 'nodes'>,
  caixas: ReadonlyMap<string, Caixa>,
) {
  const todas = doc.nodes.flatMap((node) => caixas.get(node.id) ?? [])
  return {
    x: Math.max(0, ...todas.map((c) => c.x + c.largura)) + 48,
    y: Math.max(0, ...todas.map((c) => c.y + c.altura)) + 48,
  }
}
