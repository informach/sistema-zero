/**
 * As PARTES do Pinta do Explorador (17/12/2026, prancha 2 do canvas do Explorador): até quatro,
 * cada uma com um nome pronto (Céu, Chão, Personagem, Coisa, Detalhe), sem digitar.
 *
 * ⭐ Sem campo novo no formato: o desenho vetorial não tem camadas (o painel "Camadas" é uma
 * linha por FORMA). A parte é um GRUPO (`groupId`) com o id fixo `parte-<nome>`. Assim ela já
 * viaja no arquivo, na nuvem e no Estúdio, tocar numa forma dela escolhe a parte inteira (o
 * "Toque numa parte do desenho" do Escolher) e o olho é o `hidden` que todo export já respeita.
 * Como o nome é fixo e cada nome vale uma vez, o id do grupo diz o nome.
 *
 * Só dados e funções puras (sem React).
 */
import type { VectorShape } from '../../../vector/model'

export const PARTES = ['ceu', 'chao', 'personagem', 'coisa', 'detalhe'] as const
export type ParteId = (typeof PARTES)[number]

/** O canvas: até quatro partes ("Nova parte" desliga na quarta). */
export const PARTES_MAX = 4

/** A cor da figura de cada parte (o quadradinho da linha). */
export const PARTE_COR: Record<ParteId, string> = {
  ceu: '#BFE3FF',
  chao: '#7BD389',
  personagem: '#FFB347',
  coisa: '#FFC02E',
  detalhe: '#F368A6',
}

const PREFIXO = 'parte-'

export function grupoDaParte(id: ParteId): string {
  return `${PREFIXO}${id}`
}

export function parteDoGrupo(groupId: string | undefined): ParteId | null {
  if (!groupId?.startsWith(PREFIXO)) return null
  const id = groupId.slice(PREFIXO.length)
  return (PARTES as readonly string[]).includes(id) ? (id as ParteId) : null
}

/** As partes que o desenho tem, na ordem em que aparecem (do fundo para a frente). */
export function partesDoDesenho(shapes: readonly VectorShape[]): ParteId[] {
  const vistas: ParteId[] = []
  for (const shape of shapes) {
    const parte = parteDoGrupo(shape.groupId)
    if (parte && !vistas.includes(parte)) vistas.push(parte)
  }
  return vistas
}

/** A lista da coluna: as já mostradas, na ordem delas, e depois as que o desenho trouxe. */
export function juntarPartes(ordem: readonly ParteId[], doDesenho: readonly ParteId[]): ParteId[] {
  return [...ordem, ...doDesenho.filter((id) => !ordem.includes(id))]
}

export function formasDaParte(shapes: readonly VectorShape[], id: ParteId): VectorShape[] {
  const grupo = grupoDaParte(id)
  return shapes.filter((shape) => shape.groupId === grupo)
}

/** Visível = alguma forma dela aparece (a parte vazia conta como visível). */
export function parteVisivel(shapes: readonly VectorShape[], id: ParteId): boolean {
  const formas = formasDaParte(shapes, id)
  return formas.length === 0 || formas.some((shape) => shape.hidden !== true)
}

/**
 * O olho: esconde a parte inteira, ou mostra tudo dela. Mostrar TIRA a chave `hidden` (a
 * convenção do sanitize: `false` não é gravado). Devolve o MESMO array quando nada muda.
 */
export function alternarParte(shapes: readonly VectorShape[], id: ParteId): VectorShape[] {
  const grupo = grupoDaParte(id)
  const esconder = parteVisivel(shapes, id)
  let mudou = false
  const next = shapes.map((shape) => {
    if (shape.groupId !== grupo) return shape
    if (esconder) {
      if (shape.hidden === true) return shape
      mudou = true
      return { ...shape, hidden: true } as VectorShape
    }
    if (shape.hidden !== true) return shape
    mudou = true
    const { hidden: _hidden, ...visivel } = shape
    return visivel as VectorShape
  })
  return mudou ? next : (shapes as VectorShape[])
}
