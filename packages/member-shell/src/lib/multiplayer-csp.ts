// O navegador mantém a política do documento inicial durante a navegação do Next.
// Só a origem da borda configurada pelo operador pode receber o socket das salas.
export function multiplayerConnectSrc(raw: string | undefined, development: boolean): string {
  const base = "connect-src 'self' https:"
  if (!raw?.trim()) return base
  const url = new URL(raw)
  const local = development && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    /[\s;*\\]/.test(raw) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.hash ||
    url.search ||
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
  )
    throw new Error('MULTIPLAYER_SOCKET_URL precisa ser a origem HTTPS da borda.')
  url.protocol = local && url.protocol === 'http:' ? 'ws:' : 'wss:'
  return `${base} ${url.origin}`
}
