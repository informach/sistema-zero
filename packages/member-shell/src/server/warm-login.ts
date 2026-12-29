import 'server-only'
import { setTimeout as delay } from 'node:timers/promises'
import { preloadSessionKeys } from './session'

type Area = 'kids' | 'familia'
type Preload = (area: Area) => Promise<void>

function standalonePreload() {
  const key = Symbol.for('@sistemazero/member-shell:preload')
  return (globalThis as Record<symbol, Preload | undefined>)[key]
}

/** Uma tentativa por réplica. Cada etapa é opcional e não afeta a saúde. */
export function createLoginWarmup(
  area: Area,
  env: Readonly<Record<string, string | undefined>>,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
  preload = standalonePreload(),
  prepareKeys = preloadSessionKeys,
) {
  if (env.NODE_ENV !== 'production' || env.RAILWAY_ENVIRONMENT_NAME !== 'staging') return null
  const port = env.PORT
  let started: Promise<void> | undefined
  const run = async () => {
    if (!port || !/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) return
    const start = performance.now()
    const signal = AbortSignal.timeout(10000)
    const step = async (work: () => Promise<void>) => {
      const before = performance.now()
      try {
        await work()
        return Math.round(performance.now() - before)
      } catch {
        return -1
      }
    }
    // A importação síncrona das rotas frias pode ocupar o processo por mais de 5 s,
    // o prazo do JWKS. Dê à resposta da rede privada a chance de chegar antes.
    // Se a rede demorar, as páginas seguem e a mesma consulta continua em paralelo.
    const keys = step(prepareKeys)
    await Promise.race([keys, delay(300, undefined, { ref: false })])
    const finished = Promise.all([
      step(async () => {
        const response = await request(`http://[::1]:${port}/login`, {
          cache: 'no-store',
          credentials: 'omit',
          redirect: 'error',
          signal,
        })
        await response.arrayBuffer()
        if (!response.ok) throw new Error('Login indisponível')
      }),
      keys,
      preload ? step(() => preload(area)) : null,
    ])
    const timeout = new Promise<null>((resolve) => {
      if (signal.aborted) resolve(null)
      else signal.addEventListener('abort', () => resolve(null), { once: true })
    })
    const result = await Promise.race([finished, timeout])
    const [loginMs, keysMs, pagesMs] = result ?? [-1, -1, -1]
    console.info(
      JSON.stringify({
        event: `${area}.login_warmup`,
        ready: result?.every((ms) => ms !== null && ms >= 0) ?? false,
        loginMs,
        keysMs,
        pagesMs,
        elapsedMs: Math.round(performance.now() - start),
      }),
    )
  }
  return () => {
    started ??= run()
    return started
  }
}
