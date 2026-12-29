import { useEffect, useMemo, useState } from 'react'

export function useRoteadorAprender() {
  const [href, setHref] = useState(() => window.location.pathname + window.location.search)
  const url = useMemo(() => new URL(href, window.location.origin), [href])
  // O App Router sincroniza useSearchParams com a API nativa de histórico.
  useEffect(() => {
    const original = window.history.replaceState
    window.history.replaceState = (...args) => {
      original.apply(window.history, args)
      setHref(window.location.pathname + window.location.search)
    }
    return () => {
      window.history.replaceState = original
    }
  }, [])
  const router = useMemo(() => {
    const go = (next: string) => {
      const target = new URL(next, window.location.href)
      window.history.replaceState(null, '', target.pathname + target.search + target.hash)
    }
    return { back() {}, forward() {}, refresh() {}, prefetch() {}, push: go, replace: go }
  }, [])
  return { url, router }
}
