import { PintaCausalRequestError } from './pinta-causal-cloud'

/** Enquanto a galeria está visível, confira só a época já aplicada. O download
 * continua passando pelo mesmo reconciliador e pelas travas dos editores. */
export function watchPintaGallery(options: {
  session: AbortSignal
  ready: () => boolean
  epoch: () => string | null
  verify: (epoch: string, signal: AbortSignal) => Promise<void>
  refresh: () => void
}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || options.session.aborted)
    return () => {}
  const controller = new AbortController()
  const { signal } = controller
  let timer: ReturnType<typeof setTimeout> | undefined
  let checking = false
  let delay = 12_000
  let resumeAfter = 0
  const active = () => !signal.aborted && !document.hidden && navigator.onLine !== false
  function schedule(ms: number) {
    clearTimeout(timer)
    if (active() && !checking) timer = setTimeout(check, Math.max(ms, resumeAfter - Date.now()))
  }
  async function check() {
    if (!active() || checking) return
    if (!options.ready()) return schedule(delay)
    checking = true
    const epoch = options.epoch()
    try {
      if (epoch === null) options.refresh()
      else await options.verify(epoch, signal)
      delay = 12_000
    } catch (error) {
      if (!active()) return
      if (error instanceof PintaCausalRequestError && error.reason === 'epoch-changed') {
        if (options.ready() && options.epoch() === epoch) options.refresh()
        delay = 12_000
      } else {
        // Uma consulta de fundo não muda o selo de uma edição já guardada.
        delay = Math.min(60_000, delay * 2)
        if (error instanceof PintaCausalRequestError && error.retryAfterMs)
          resumeAfter = Date.now() + error.retryAfterMs
      }
    } finally {
      checking = false
      schedule(delay)
    }
  }
  function resume() {
    schedule(300)
  }
  function stop() {
    clearTimeout(timer)
    controller.abort()
    options.session.removeEventListener('abort', stop)
  }
  options.session.addEventListener('abort', stop, { once: true })
  window.addEventListener('focus', resume, { signal })
  window.addEventListener('online', resume, { signal })
  document.addEventListener('visibilitychange', resume, { signal })
  schedule(3000)
  return stop
}
