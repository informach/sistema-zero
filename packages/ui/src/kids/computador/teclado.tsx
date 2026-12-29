'use client'
import type { CSSProperties } from 'react'

type Tecla = [string, number, number]
type Alvo = [string, number]

import { ArrowBigUp, ArrowRightToLine, CornerDownLeft, Delete } from 'lucide-react'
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
const row = (chars: string, nums: string): Tecla[] =>
  [...chars].map((c, i) => [c, Number(nums[i]), 1])
export const rows: Tecla[][] = [
  [["'", 0, 1], ...row('1234567890-=', '012336678999'), ['Apagar', 9, 2]],
  [['Tab', 0, 1.5], ...row('qwertyuiop´[', '012336678999'), ['Enter', 9, 1.5]],
  [['Caps', 0, 1.8], ...row('asdfghjklç~]', '012336678999'), ['↵', 9, 1.2]],
  [['Shift', 0, 1.3], ...row('\\zxcvbnm,.;/', '0012336678999'), ['Shift', 9, 1.7]],
  [
    ['Ctrl', 0, 1.6],
    ['Alt', 3, 1.6],
    [' ', 5, 8.6],
    ['Alt Gr', 6, 1.6],
    ['Ctrl', 9, 1.6],
  ],
]
const symbols: Record<string, string> = {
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
const markFor = (c: string | undefined) => Object.keys(marks).find((m) => marks[m] === c)
const letters = rows.flat().filter(([k]) => k.length === 1)
export function nextKey(char: string, accent: string, shift: boolean, caps: boolean): Alvo {
  const [base = char, mark] = [...char.normalize('NFD')]
  const sinal = markFor(mark)
  // Um acento incorreto pode ser trocado antes de digitar a vogal.
  if (accent && !sinal) return ['Apagar', 9]
  const first = sinal && sinal !== accent ? sinal : char.toLowerCase() === 'ç' ? char : base
  const sym = Object.keys(symbols).find((k) => symbols[k] === first)
  const key = sym || first.toLowerCase()
  const finger = letters.find(([c]) => c === key)?.[1] ?? 9
  const upper =
    first.toLowerCase() !== first.toUpperCase() ? (first === first.toUpperCase()) !== caps : !!sym
  if (upper !== shift) return ['Shift', finger < 5 ? 9 : 0]
  return [key, finger]
}
export function virtualKey(k: string, shift: boolean, caps: boolean): string {
  const alt = symbols[k]
  if (alt) return shift ? alt : k
  return shift !== caps ? k.toUpperCase() : k
}
// A pista e a tecla visível precisam mostrar o mesmo símbolo depois de Shift.
export function nomeTecla(k: string, shift: boolean) {
  return k === ' ' ? 'Espaço' : k.length === 1 ? virtualKey(k, shift, false).toUpperCase() : k
}
/** Uma única parada de Tab no teclado. As setas percorrem apenas teclas visíveis. */
export function navegarTeclas(e: React.KeyboardEvent<HTMLButtonElement>) {
  if (e.altKey || e.metaKey || e.ctrlKey || !e.key.startsWith('Arrow')) return
  const atual = e.currentTarget
  const linha = atual.parentElement
  if (!linha) return
  const teclas = (el: Element | null) =>
    Array.from(el?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? []).filter(
      (b) => b.offsetWidth,
    )
  e.preventDefault()
  let destino: HTMLButtonElement | undefined
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const visiveis = teclas(linha)
    destino = visiveis[visiveis.indexOf(atual) + (e.key === 'ArrowLeft' ? -1 : 1)]
  } else {
    const centro = (b: HTMLElement) => b.offsetLeft + b.offsetWidth / 2
    const distancia = (b: HTMLElement) => Math.abs(centro(atual) - centro(b))
    destino = teclas(
      e.key === 'ArrowUp' ? linha.previousElementSibling : linha.nextElementSibling,
    ).sort((a, b) => distancia(a) - distancia(b))[0]
  }
  destino?.focus()
}

const vogais = ['aeiou'.split('').map((letra): Tecla => [...nextKey(letra, '', false, false), 1])]
const numeros = [row('123', '012')]
export function TecladoDoPc({
  target,
  tips,
  onPress,
  shift,
  caps,
  accent,
  flash,
  reduzido,
}: {
  target: Alvo
  tips: boolean
  onPress: (key: string) => void
  shift: boolean
  caps: boolean
  accent: string
  flash: string
  reduzido?: boolean
}) {
  const layout = reduzido ? (/^[0-9]$/.test(target[0]) ? numeros : vogais) : rows
  return (
    <div
      data-reduzido={reduzido || undefined}
      className="kz-dt-keyboard"
      role="group"
      aria-label={reduzido ? 'Teclado de treino' : 'Teclado brasileiro ABNT2'}
      aria-description="Use as setas para navegar e Enter para pressionar uma tecla."
    >
      {layout.map((row, n) => (
        <div className={`kz-dt-row kz-dt-r${n}`} key={row[0]?.[0]}>
          {row.map(([k, f, w]) => {
            const active = tips && k === target[0] && f === target[1]
            const special = k.length > 1 || k === '↵'
            const meta = ['Ctrl', 'Alt', 'Alt Gr', 'Tab', 'Enter', '↵'].includes(k)
            const label = nomeTecla(k, shift)
            const icon =
              k === 'Apagar' ? (
                <Delete />
              ) : k === 'Shift' ? (
                <ArrowBigUp />
              ) : k === 'Tab' ? (
                <ArrowRightToLine />
              ) : k === '↵' ? (
                <CornerDownLeft />
              ) : null
            return (
              <button
                key={k + f}
                type="button"
                disabled={meta}
                tabIndex={active || (!tips && (reduzido ? k === row[0]?.[0] : k === 'f')) ? 0 : -1}
                onKeyDown={navegarTeclas}
                aria-pressed={k === 'Caps' ? caps : k === 'Shift' ? shift : undefined}
                data-key={k}
                aria-label={k === 'Shift' ? (f === 0 ? 'Shift esquerdo' : 'Shift direito') : label}
                title={label}
                className={[
                  'key',
                  special ? 'special' : '',
                  active ? 'next' : '',

                  k === flash ? 'flash' : '',
                  (k === 'Caps' && caps) ||
                  (k === 'Shift' && shift) ||
                  virtualKey(k, shift, caps) === accent
                    ? 'held'
                    : '',
                ]
                  .filter(Boolean)
                  .map((c) => `kz-dt-${c}`)
                  .join(' ')}
                style={{ '--finger': cores[f], flex: w } as CSSProperties}
                onClick={() => onPress(k)}
              >
                {icon || label}
                {(k === 'f' || k === 'j') && <i />}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
