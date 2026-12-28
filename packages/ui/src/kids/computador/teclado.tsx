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
  const first = sinal && !accent ? sinal : char.toLowerCase() === 'ç' ? char : base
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
      aria-label="Teclado brasileiro ABNT2"
    >
      {layout.map((row, n) => (
        <div className={`kz-dt-row kz-dt-r${n}`} key={row[0]?.[0]}>
          {row.map(([k, f, w]) => {
            const active = tips && k === target[0] && f === target[1]
            const special = k.length > 1 || k === '↵'
            const meta = ['Ctrl', 'Alt', 'Alt Gr', 'Tab', 'Enter', '↵'].includes(k)
            const label =
              k === ' ' ? 'Espaço' : k.length === 1 ? virtualKey(k, shift, false).toUpperCase() : k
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
                tabIndex={meta ? -1 : 0}
                data-key={k}
                aria-label={label}
                title={label}
                className={[
                  'key',
                  special ? 'special' : '',
                  active ? 'next' : '',

                  k === flash ? 'flash' : '',
                  (k === 'Caps' && caps) || (k === 'Shift' && shift) || k === accent ? 'held' : '',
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
