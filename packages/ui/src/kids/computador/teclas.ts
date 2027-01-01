import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { desde } from '../regua'

/** O teclado brasileiro ABNT2: que tecla faz cada letra, com que dedo, e o que cada rodada mostra. */
export type Tecla = readonly [tecla: string, dedo: number, largura: number]

/** A cor de cada dedo, do mindinho esquerdo ao direito. */
export const cores = [
  '#f35286',
  '#ff9639',
  '#37b979',
  '#4085ff',
  '#deb11a',
  '#deb11a',
  '#9563f8',
  '#14b5b7',
  '#ff9639',
  '#f35286',
]
/** No Explorador, uma cor por mão: azul na esquerda, roxo na direita. Os polegares não mudam. */
export const corDoDedo = (dedo: number, duasMaos = false) =>
  cores[duasMaos && dedo !== 4 && dedo !== 5 ? (dedo < 5 ? 3 : 6) : dedo]
const fila = (teclas: string, dedos: string): Tecla[] =>
  [...teclas].map((c, i) => [c, Number(dedos[i]), 1])
export const rows: readonly (readonly Tecla[])[] = [
  [["'", 0, 1], ...fila('1234567890-=', '012336678999'), ['Apagar', 9, 2]],
  [['Tab', 0, 1.5], ...fila('qwertyuiop´[', '012336678999'), ['Enter', 9, 1.5]],
  [['Caps', 0, 1.8], ...fila('asdfghjklç~]', '012336678999'), ['Enter', 9, 1.2]],
  [['Shift', 0, 1.3], ...fila('\\zxcvbnm,.;/', '001233667899'), ['Shift', 9, 1.7]],
  [
    ['Ctrl', 0, 1.4],
    ['Alt', 4, 1.4],
    [' ', 5, 8.6],
    ['Alt Gr', 5, 1.4],
    ['Ctrl', 9, 1.4],
  ],
]
/** O que cada tecla faz com o Shift. */
export const symbols: Record<string, string> = {
  "'": '"',
  1: '!',
  2: '@',
  3: '#',
  4: '$',
  5: '%',
  6: '¨',
  7: '&',
  8: '*',
  9: '(',
  0: ')',
  '-': '_',
  '=': '+',
  '´': '`',
  '[': '{',
  ']': '}',
  '~': '^',
  '\\': '|',
  ',': '<',
  '.': '>',
  ';': ':',
  '/': '?',
}
export const marks: Record<string, string> = {
  '´': '\u0301',
  '~': '\u0303',
  '^': '\u0302',
  '`': '\u0300',
}
const letra = (c: string) => c.toLowerCase() !== c.toUpperCase()

/** Fileira e posição da tecla, contando só as que escrevem. */
export function lugarDaTecla(tecla: string): readonly [fileira: number, posicao: number] | null {
  for (const [f, linha] of rows.entries()) {
    const i = linha.filter(([k]) => k.length === 1).findIndex(([k]) => k === tecla)
    if (i >= 0) return [f, i]
  }
  return null
}

export interface Alvo {
  tecla: string
  dedo: number
  /** Pede o Shift da mão oposta, junto. */
  shift: boolean
}
/** A tecla de agora: a da letra, com Shift se precisar, ou a do acento, que vem antes dela. */
export function alvoDe(char: string, acento = '', caps = false): Alvo {
  const [base = char, marca] = [...char.normalize('NFD')]
  const cedilha = char.toLowerCase() === 'ç'
  const sinal = cedilha ? undefined : Object.keys(marks).find((m) => marks[m] === marca)
  const agora = sinal && sinal !== acento ? sinal : cedilha ? char : base
  const comShift = Object.keys(symbols).find((k) => symbols[k] === agora)
  const tecla = comShift ?? agora.toLowerCase()
  return {
    tecla,
    dedo: rows.flat().find(([k]) => k === tecla)?.[1] ?? 9,
    shift: letra(agora) ? (agora === agora.toUpperCase()) !== caps : comShift !== undefined,
  }
}
/** O Shift é da mão que está livre. */
export const maoDoShift = (dedo: number) => (dedo < 5 ? 9 : 0)

/** O que a tecla da tela escreve. */
export function virtualKey(k: string, shift: boolean, caps: boolean): string {
  const alt = symbols[k]
  if (alt) return shift ? alt : k
  return shift !== caps ? k.toUpperCase() : k
}

/** `soNoComputador`: no celular ela sai, porque esta frase não pede. */
export type TeclaDaRodada = readonly [...Tecla, soNoComputador: boolean]

const VOGAIS = [fila('aeiou', '02786')]
const NUMEROS = [fila('123', '012')]
/**
 * As fileiras que a frase pede. Até o Explorador, só as letras; do Construtor em diante o teclado
 * aparece inteiro, e a fileira dos números entra quando a frase usa um.
 */
export function fileirasDa(faixa: AgeBand, frase: string): TeclaDaRodada[][] {
  if (faixa === 'faisca')
    return (/\d/.test(frase) ? NUMEROS : VOGAIS).map((l) => l.map((t) => [...t, false] as const))
  const usadas = new Set<string>()
  for (const c of frase) {
    usadas.add(alvoDe(c).tecla)
    const base = c.normalize('NFD')[0]
    if (base && c.toLowerCase() !== 'ç') usadas.add(alvoDe(base).tecla)
  }
  const usa = (l: readonly Tecla[]) => l.some(([k]) => usadas.has(k))
  const comNumeros = usa(rows[0] ?? [])
  if (faixa === 'explorador')
    return rows
      .filter((_, i) => i || comNumeros)
      .map((l) =>
        l
          .filter(([k]) => k === ' ' || (k.length === 1 && (/[a-zç]/.test(k) || usadas.has(k))))
          .map((t) => [...t, false] as const),
      )
  return rows
    .filter((_, i) => i || comNumeros)
    .map((l) =>
      l.map((t) => {
        const [k] = t
        const fica = usadas.has(k) || k === 'Shift' || /^[a-zç0-9 ´~]$/.test(k)
        return [...t, !fica] as const
      }),
    )
}
/** Do Arquiteto em diante, um pontinho com a cor do dedo; antes, uma faixa embaixo da letra. */
export const teclaSobria = (faixa: AgeBand) => desde(faixa, 'arquiteto')

/** Um texto livre pode conter emoji, sinais ou letras que o ABNT2 da tela não escreve. */
export function cabeNoTeclado(frase: string) {
  return [...frase].every((c) => {
    const { tecla, shift } = alvoDe(c)
    if (!lugarDaTecla(tecla)) return false
    const primeira = virtualKey(tecla, shift, false)
    if (!marks[primeira]) return primeira === c
    const base = alvoDe(c, primeira)
    return (virtualKey(base.tecla, base.shift, false) + marks[primeira]).normalize('NFC') === c
  })
}

/** O teclado da rodada é mais restrito que o ABNT2 completo. Use as teclas que
 * ficam visíveis também no celular, incluindo Shift e a sequência de acento. */
export function cabeNoTecladoDaFaixa(faixa: AgeBand, frase: string) {
  if (!frase || !cabeNoTeclado(frase)) return false
  const visiveis = new Set(
    fileirasDa(faixa, frase)
      .flat()
      .filter((tecla) => !tecla[3])
      .map(([tecla]) => tecla),
  )
  return [...frase].every((letra) => {
    const [, marca] = [...letra.normalize('NFD')]
    const acento =
      letra.toLowerCase() === 'ç'
        ? undefined
        : Object.keys(marks).find((sinal) => marks[sinal] === marca)
    const alvos = acento ? [alvoDe(letra), alvoDe(letra, acento)] : [alvoDe(letra)]
    return alvos.every(
      ({ tecla, shift }) => visiveis.has(tecla) && (!shift || visiveis.has('Shift')),
    )
  })
}
