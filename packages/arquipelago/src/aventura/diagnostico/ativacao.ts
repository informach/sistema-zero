const ambientes = new Set([
  'localhost',
  '127.0.0.1',
  'community-kids-staging.up.railway.app',
  'community-family-staging.up.railway.app',
])
export function inspecaoSolicitada(url: Pick<URL, 'hostname' | 'search'>) {
  return ambientes.has(url.hostname) && new URLSearchParams(url.search).get('depurarIlhas') === '1'
}
