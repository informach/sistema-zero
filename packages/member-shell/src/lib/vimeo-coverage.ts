import type { VideoWatchCoverage } from '@sistemazero/core/learning'

// O Vimeo arredonda a duração, mas devolve o fim assistido com frações de segundo.
// Ex.: o clipe de 2 s termina em 2,005333 s. Só recortamos a sobra do intervalo.
export function vimeoCoverage(duration: number, played: readonly unknown[]): VideoWatchCoverage {
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('Duração do Vimeo inválida.')
  const ranges: VideoWatchCoverage['ranges'] = []
  for (const range of played) {
    // O SDK tipa objetos e o iframe também envia pares.
    const [start, end] = Array.isArray(range)
      ? range
      : range && typeof range === 'object' && 'start' in range && 'end' in range
        ? [range.start, range.end]
        : []
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end <= start ||
      end > duration + 0.5
    )
      throw new Error('Trechos do Vimeo inválidos.')
    if (start < duration) ranges.push([start, Math.min(end, duration)])
  }
  return { duration, ranges }
}
