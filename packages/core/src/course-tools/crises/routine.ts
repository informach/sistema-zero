import { type Figure, PARADA_LIVRE, TAMANHOS } from './texts'
export function benefits(figure: Figure, age: number) {
  return figure.boas.filter((option) => age < 12 || !option.pequeno)
}
export function stopping(figure: Figure, index = 0) {
  return figure.paradas[index] ?? figure.paradas[0] ?? PARADA_LIVRE
}
export function sizeAfter(seconds: number, feedback: 'easy' | 'same' | 'hard') {
  const current = TAMANHOS.indexOf(seconds)
  if (current === -1) throw new RangeError('Escolha o tamanho da espera.')
  const delta = feedback === 'easy' ? 1 : feedback === 'hard' ? -1 : 0
  return TAMANHOS[current + delta] ?? seconds
}
export function dots(seconds: number, leftMs: number) {
  const count = Math.min(seconds, 10)
  const total = seconds * 1000
  const loaded = (1 - leftMs / total) * count
  return Array.from({ length: count }, (_, i) => ({
    number: seconds <= 10 ? i + 1 : null,
    fill: Math.max(0, Math.min(1, loaded - i)),
  }))
}
// The deadline uses the server clock. Resync on reload and resume, independent of the phone's clock.
export function timing(
  minutes: number,
  deadline: number,
  serverAtSync: number,
  monotonicAtSync: number,
  current: number,
) {
  const length = minutes * 60000
  const remaining = Math.min(
    length,
    Math.max(0, deadline - serverAtSync - Math.max(0, current - monotonicAtSync)),
  )
  return {
    remaining,
    fraction: remaining / length,
    done: remaining === 0,
    warning: remaining > 0 && remaining <= (minutes <= 2 ? 30000 : 60000),
  }
}
export type Assembly =
  | { mode: 'stop'; now: string; next: string; stop: number; benefit?: number; minutes: number }
  | { mode: 'day'; figures: string[] }
  | { mode: 'wait'; figure: string; seconds: number }
function key(a: Assembly) {
  switch (a.mode) {
    case 'stop':
      return JSON.stringify([a.mode, a.now, a.next, a.stop, a.benefit, a.minutes])
    case 'day':
      return JSON.stringify([a.mode, ...a.figures])
    case 'wait':
      return JSON.stringify([a.mode, a.figure, a.seconds])
  }
}
export function recent(list: Assembly[], item: Assembly) {
  return [item, ...list.filter((a) => key(a) !== key(item))].slice(0, 3)
}
export function variants(age: number, female: boolean) {
  const prefix = age >= 12 ? (female ? 'u' : 't') : female ? 'f' : 'm'
  return [1, 2, 3].map((i) => `${prefix}${i}`)
}
