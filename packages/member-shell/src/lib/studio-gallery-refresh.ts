/** A primeira leitura da galeria pode chegar antes do salvamento no outro aparelho
 * (10 s de espera no Estúdio, mais o envio). Reconfere com folga e para quando
 * a galeria fica ociosa. O editor mantém a revisão que a criança está editando. */
export function watchStudioGallery(
  pull: () => Promise<void>,
  host: Pick<
    Window,
    'addEventListener' | 'removeEventListener' | 'setTimeout' | 'clearTimeout' | 'navigator'
  > = window,
  page: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'> = document,
  now = Date.now,
) {
  const delays = [18_000, 60_000]
  let next = 0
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
    if (!available() || busy || next >= delays.length) return
    timer = host.setTimeout(() => {
      timer = undefined
      next++
      void refresh()
    }, delays[next])
  }
  async function refresh() {
    if (busy || !available()) return
    busy = true
    last = now()
    try {
      await pull()
    } catch {
      // A lista local continua disponível. A próxima leitura usa a mesma fila.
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
    next = 0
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
