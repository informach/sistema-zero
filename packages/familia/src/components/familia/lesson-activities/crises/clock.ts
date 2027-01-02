import { beto } from './beto'
export type Day = 'bom' | 'ruim'
export const sizes = ['short', 'long', 'minute'] as const
export const supports = ['count', 'explain', 'silent'] as const
export function observe(day: Day, seconds: number, support: number, elapsed: number, stop = false) {
  const max = beto.aguenta[day][support] ?? 0
  const time = Math.max(0, Math.min(elapsed, max, seconds))
  const ratio = time / max
  const signal = ratio >= 1 ? 3 : ratio >= beto.sinalEm[1] ? 2 : ratio >= beto.sinalEm[0] ? 1 : 0
  const end: keyof typeof beto.fins | 'deu' | null =
    seconds === 0
      ? 'amanha'
      : time >= max
        ? 'passou'
        : time >= seconds
          ? day === 'bom'
            ? 'deu'
            : 'pouco'
          : stop
            ? signal === 2
              ? 'parou'
              : 'cedo'
            : null
  return { time, signal, end } as const
}
export function report(
  end: ReturnType<typeof observe>['end'],
  p: number,
  m: number,
  time: number,
  signal: number,
) {
  const n = Math.floor(time)
  switch (end) {
    case 'deu':
      return `${p === 3 ? 'Três segundos' : p === 5 ? 'Cinco segundos' : 'Um segundo'}, ${['contando nos dedos', 'com você explicando', 'em silêncio'][m]}. ${signal === 2 ? 'Já tava ficando difícil, mas ele chegou até o fim.' : 'Ele ficou calmo até o fim.'}`
    case 'parou':
      return `Você parou em ${n < 2 ? '1 segundo' : n + ' segundos'} e entregou a bolha.`
    case 'cedo':
      return n < 1
        ? 'Você parou logo no começo e entregou a bolha.'
        : `Você parou em ${n < 2 ? '1 segundo' : n + ' segundos'}, e ele ainda tava calmo.`
    case 'passou':
      return `Você pediu ${p === 60 ? 'um minuto' : p + ' segundos'}. ${n < 2 ? 'Em 1 segundo' : 'Aos ' + n + ' segundos'}, ${['mesmo contando nos dedos', 'no meio da explicação', 'em silêncio'][m]}, ficou demais pra ele.`
    default:
      return ''
  }
}
