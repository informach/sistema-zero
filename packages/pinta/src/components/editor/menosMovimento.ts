/** "Menos movimento": o apoio da plataforma ou o do aparelho. */
export function menosMovimento(apoio: boolean): boolean {
  if (apoio) return true
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
