import type { AnoFigura, FaiscaCardOption } from '../comum'
import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { CenaDoAno, QuadroDoAno } from './aula-exp-ano'

/**
 * Atalhos para escrever as rodadas do conteúdo do ano (aulas e catálogos). Só o gerador, os testes
 * e o Admin usam: aqui moram as soluções. Uma alternativa é `[resposta, porquê]`; a certa tem o
 * porquê vazio, e tem de haver só uma.
 */
export type Alternativa = readonly [resposta: string, porque: string]
export type AlternativaDoCartao = readonly [
  resposta:
    | number
    | string
    | Readonly<{ label: string; figura: AnoFigura; gira?: number }>
    | Readonly<{ label: string; cells: readonly (readonly [number, number])[] }>,
  porque: string,
]
type Extra = Readonly<{
  depois?: string
  cartas?: readonly Alternativa[]
  certo?: readonly number[]
  porItem?: readonly string[]
  aceita?: readonly (readonly number[])[]
  outroJeito?: readonly (readonly number[])[]
  cartao?: Readonly<{
    brinquedo: string
    opcoes: readonly AlternativaDoCartao[]
    /** O que o cartão mostra parado, com os dados da pergunta. */
    cena?: CenaDoAno
  }>
}>

function certa(alternativas: readonly (readonly [unknown, string])[]) {
  const certas = alternativas.flatMap(([, porque], i) => (porque ? [] : [i]))
  if (certas.length !== 1 || certas[0] === undefined)
    throw new Error('Só uma alternativa certa, com o porquê vazio.')
  return certas[0]
}
const opcao = (resposta: AlternativaDoCartao[0]): FaiscaCardOption =>
  typeof resposta === 'number'
    ? resposta <= 999
      ? { kind: 'numero', value: resposta }
      : { kind: 'texto', label: String(resposta) }
    : typeof resposta === 'string'
      ? { kind: 'texto', label: resposta }
      : 'cells' in resposta
        ? { kind: 'figura', ...resposta }
        : { kind: 'texto', ...resposta }

export function rodadaDoAno(
  quadro: QuadroDoAno,
  explanation: string,
  { depois, cartas, certo, porItem, aceita, outroJeito, cartao }: Extra = {},
): Readonly<{ config: FaiscaGameConfig; solution: FaiscaGameSolution }> {
  return {
    config: {
      mechanic: 'aula_exp_ano',
      quadro,
      ...(depois ? { depois } : {}),
      ...(cartas ? { cartas: cartas.map(([texto]) => texto) } : {}),
      ...(cartao?.cena ? { cena: cartao.cena } : {}),
      ...(cartao
        ? { card: { options: cartao.opcoes.map(([r]) => opcao(r)), toyPrompt: cartao.brinquedo } }
        : {}),
    },
    solution: {
      mechanic: 'aula_exp_ano',
      ...(certo ? { certo } : {}),
      ...(porItem ? { porItem } : {}),
      ...(aceita ? { aceita } : {}),
      ...(outroJeito ? { outroJeito } : {}),
      ...(cartas ? { resposta: certa(cartas), porques: cartas.map(([, porque]) => porque) } : {}),
      explanation,
      ...(cartao
        ? { card: { answer: certa(cartao.opcoes), reasons: cartao.opcoes.map(([, p]) => p) } }
        : {}),
    },
  }
}

/** Itens só de texto (os números para ordenar, os nomes para separar). */
export const textos = (...itens: string[]) => itens.map((texto) => ({ texto }))
/** Itens só de figura. */
export const figuras = (...itens: AnoFigura[]) => itens.map((figura) => ({ figura }))
/** Uma pilha de peças: `[valor, rótulo]`. */
export const pecas = (...itens: readonly (readonly [number, string])[]) =>
  itens.map(([valor, rotulo]) => ({ valor, rotulo }))
/** As respostas de uma pesquisa, a partir das contagens, embaralhadas sempre do mesmo jeito. */
export function respostasDa(contagens: readonly number[]): number[] {
  const lista = contagens.flatMap((n, i) => Array.from({ length: n }, () => i))
  const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)
  let passo = 3
  while (mdc(passo, lista.length) !== 1) passo++
  return lista.map((_, i) => lista[(i * passo) % lista.length] ?? 0)
}
/** O problema inventado: um texto é fixo; uma lista é uma lacuna para a criança escolher. */
export const historia = (...partes: (string | readonly string[])[]) =>
  partes.map((parte) => (typeof parte === 'string' ? { texto: parte } : { opcoes: [...parte] }))
