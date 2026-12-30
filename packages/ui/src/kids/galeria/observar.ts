/** A primeira leitura pode terminar antes de outro aparelho enviar. Enquanto a galeria
 * está visível, verifica também os envios tardios. Cada ferramenta preserva seu editor. */
export function watchCreationGallery(
  pull: () => Promise<void>,
  host: Pick<
    Window,
    'addEventListener' | 'removeEventListener' | 'setTimeout' | 'clearTimeout' | 'navigator'
  > = window,
  page: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'> = document,
  now = Date.now,
) {
  const interval = 12_000
  let delay = interval
  let last = -Infinity
  let timer: number | undefined
  let busy = false
  let stopped = false
  const available = () =>
    !stopped && page.visibilityState === 'visible' && host.navigator.onLine !== false

  function clear() {
    if (timer !== undefined) host.clearTimeout(timer)
    timer = undefined
  }
  function schedule() {
    clear()
    if (!available() || busy) return
    timer = host.setTimeout(() => {
      timer = undefined
      void refresh()
    }, delay)
  }
  async function refresh() {
    if (busy || !available()) return
    busy = true
    last = now()
    try {
      await pull()
      delay = interval
    } catch {
      delay = Math.min(60_000, delay * 2)
    } finally {
      busy = false
      schedule()
    }
  }
  function resume() {
    if (!available()) {
      clear()
      return
    }
    if (busy || now() - last < 3000) {
      if (timer === undefined) schedule()
      return
    }
    delay = interval
    clear()
    void refresh()
  }

  host.addEventListener('focus', resume)
  host.addEventListener('online', resume)
  host.addEventListener('offline', clear)
  page.addEventListener('visibilitychange', resume)
  schedule()
  return () => {
    stopped = true
    clear()
    host.removeEventListener('focus', resume)
    host.removeEventListener('online', resume)
    host.removeEventListener('offline', clear)
    page.removeEventListener('visibilitychange', resume)
  }
}
