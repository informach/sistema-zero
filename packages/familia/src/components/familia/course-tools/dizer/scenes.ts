import { useEffect, useState } from 'react'

// Uma requisição por grupo, sem o índice da escolha. As imagens ficam na memória
// mesmo quando o navegador não mantém o cache HTTP ou perde a conexão.
async function loadGroup(group: string, signal: AbortSignal) {
  const response = await fetch('/dizer/grupo-' + group + '.svg', { signal })
  if (!response.ok) throw Error('Desenhos indisponíveis')
  const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml')
  const images: Record<string, string> = {}
  for (const symbol of doc.querySelectorAll('symbol')) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="122" height="88" viewBox="0 0 122 88">' +
      symbol.innerHTML +
      '</svg>'
    images[group + symbol.id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  }
  if (!Object.keys(images).length) throw Error('Grupo vazio')
  return images
}
export function useScenes(groups: readonly (readonly [string, ...string[]])[]) {
  const [images, setImages] = useState<Record<string, string>>({})
  useEffect(() => {
    const controller = new AbortController()
    const pending = new Set(groups.map(([group]) => group))
    async function load(group: string) {
      try {
        const next = await loadGroup(group, controller.signal)
        pending.delete(group)
        setImages((current) => ({ ...current, ...next }))
      } catch {
        /* O texto continua disponível. Tenta de novo quando a rede voltar. */
      }
    }
    const retry = () => {
      for (const group of pending) void load(group)
    }
    retry()
    window.addEventListener('online', retry)
    return () => {
      controller.abort()
      window.removeEventListener('online', retry)
    }
  }, [groups])
  return images
}
