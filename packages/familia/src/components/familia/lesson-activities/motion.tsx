import { useEffect, useState } from 'react'
export function useReduced() {
  const [reduced, set] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => set(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return reduced
}
export function useFilm(start: number, end: number, resumeOnReturn = false) {
  const [time, seek] = useState(start)
  const reduced = useReduced()
  const [play, run] = useState(true)
  useEffect(() => {
    function pause() {
      if (document.hidden) run(false)
      else if (resumeOnReturn) run(true)
    }
    document.addEventListener('visibilitychange', pause)
    return () => document.removeEventListener('visibilitychange', pause)
  }, [resumeOnReturn])
  useEffect(() => {
    if (!play || reduced || document.hidden) return
    let previous = performance.now(),
      id = 0
    function tick(now: number) {
      const increment = Math.min(0.1, (now - previous) / 1000)
      previous = now
      seek((t) => Math.min(end, t + increment))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [play, reduced, end])
  useEffect(() => {
    if (time >= end) run(false)
  }, [time, end])
  return { time, seek, play, run, reduced }
}
export function Picture({
  id,
  x = 0,
  y = 0,
  w = 720,
  h = 405,
}: {
  id: string
  x?: number
  y?: number
  w?: number
  h?: number
}) {
  return <image href={'/atividades/' + id + '.svg'} x={x} y={y} width={w} height={h} />
}
