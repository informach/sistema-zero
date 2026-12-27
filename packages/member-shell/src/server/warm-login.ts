import 'server-only'

/**
 * O primeiro render de uma página usa outro conjunto de módulos do Next que o
 * da rota de saúde. Antes do primeiro acesso, renderizamos uma página pública
 * no próprio processo. Nunca repassamos Host, cookies ou cabeçalhos do pedido.
 */
export function createLoginWarmup(
  area: 'kids' | 'familia',
  env: Readonly<Record<string, string | undefined>>,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
) {
  // Só o build de staging tem esta espera. O primeiro acesso nunca depende da sonda.
  if (env.NODE_ENV !== 'production' || env.RAILWAY_ENVIRONMENT_NAME !== 'staging') return null
  const port = env.PORT
  let started: Promise<void> | undefined
  const run = async () => {
    const start = performance.now()
    let ready = false
    try {
      if (!port || !/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) return
      const response = await request(`http://[::1]:${port}/login`, {
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      })
      // O primeiro trecho do HTML já pode ter saído durante o render.
      await response.arrayBuffer()
      ready = response.ok
    } catch {
      // A otimização é facultativa. Jamais repetir em cada sonda ou prender o deploy.
    } finally {
      console.info(
        JSON.stringify({
          event: `${area}.login_warmup`,
          ready,
          elapsedMs: Math.round(performance.now() - start),
        }),
      )
    }
  }
  return () => {
    started ??= run()
    return started
  }
}
