/**
 * O tamanho de uma peça em casas da mesa e comparado com outra (proposta visual do Inventor,
 * 11/12/2026, prancha F7). O guia do Inventor pede comparar proporções e usar referências para
 * conferir as relações: "o drone tem quase 3 robôs de largura". Uma casa da mesa é 1 unidade.
 */
import type { Bounds } from '../model/transform'

export interface MedidasEmCasas {
  largura: number
  altura: number
  fundo: number
}

/** Meia casa é o passo que a criança lê. */
function meiaCasa(valor: number): number {
  return Math.round(valor * 2) / 2
}

export function medidasEmCasas(bounds: Bounds): MedidasEmCasas {
  return {
    largura: meiaCasa(bounds.max[0] - bounds.min[0]),
    altura: meiaCasa(bounds.max[1] - bounds.min[1]),
    fundo: meiaCasa(bounds.max[2] - bounds.min[2]),
  }
}

/** "6 casas", "meia casa", "1 casa e meia". */
export function casas(valor: number): string {
  if (valor === 0.5) return 'meia casa'
  const inteiro = Math.floor(valor)
  const meia = valor - inteiro >= 0.5
  const base = `${inteiro} ${inteiro === 1 ? 'casa' : 'casas'}`
  return meia ? `${base} e meia` : base
}

const MEDIDA = { largura: 'a largura', altura: 'a altura', fundo: 'o fundo' } as const
const NOME = { largura: 'largura', altura: 'altura', fundo: 'profundidade' } as const

/**
 * Uma frase por medida: quantas vezes a peça cabe na referência (ou o contrário). Arredonda para
 * o inteiro mais perto e diz "quase" ou "pouco mais de" quando não bate.
 */
export function comparacaoDeTamanho(
  peca: { nome: string; bounds: Bounds },
  referencia: { nome: string; bounds: Bounds },
  medida: keyof typeof MEDIDA,
): string | null {
  const indice = { largura: 0, altura: 1, fundo: 2 }[medida]
  const a = (peca.bounds.max[indice] ?? 0) - (peca.bounds.min[indice] ?? 0)
  const b = (referencia.bounds.max[indice] ?? 0) - (referencia.bounds.min[indice] ?? 0)
  if (!(a > 1e-6) || !(b > 1e-6)) return null
  const maior = a >= b
  const razao = maior ? a / b : b / a
  const vezes = Math.round(razao)
  if (vezes <= 1 && razao < 1.15)
    return `A peça ${peca.nome} tem a mesma ${NOME[medida]} da peça ${referencia.nome}.`
  const jeito = razao < vezes - 0.05 ? 'quase ' : razao > vezes + 0.05 ? 'pouco mais de ' : ''
  const n = Math.max(vezes, 1)
  if (maior)
    return `A peça ${peca.nome} tem ${jeito}${n} vezes ${MEDIDA[medida]} da peça ${referencia.nome}.`
  return `A peça ${referencia.nome} tem ${jeito}${n} vezes ${MEDIDA[medida]} da peça ${peca.nome}.`
}
