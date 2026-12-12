/** A second key exists only during a coordinated rollout. No primary means closed. */
export function runtimeTokens(primary: string, next?: string): readonly string[] {
  return primary
    ? Object.freeze([
        ...new Set([primary, next].filter((token): token is string => Boolean(token))),
      ])
    : []
}

export function isRuntimeAuthorized(request: Request, primary: string, next?: string): boolean {
  const header = request.headers.get('authorization') ?? ''
  const provided = header.startsWith('Bearer ') ? header.slice(7) : ''
  let matched = 0
  for (const expected of runtimeTokens(primary, next)) {
    if (provided.length !== expected.length) continue
    let different = 0
    for (let index = 0; index < expected.length; index++)
      different |= provided.charCodeAt(index) ^ expected.charCodeAt(index)
    matched |= Number(different === 0)
  }
  return matched !== 0
}

/** Fixed server-owned endpoint and replayable body only. Never follow a token-bearing redirect.
 * Retry only an explicit authentication rejection, sharing the original abort deadline.
 */
export async function fetchWithRuntimeTokens(
  url: string,
  init: RequestInit,
  tokens: readonly string[],
  fetchImpl: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<Response> {
  if (!tokens.length || tokens.length > 2) throw new Error('Runtime authorization unavailable')
  for (const [index, token] of tokens.entries()) {
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${token}`)
    const response = await fetchImpl(url, { ...init, headers, redirect: 'manual' })
    if (response.status !== 401 || index === tokens.length - 1) return response
    await response.body?.cancel()
    init.signal?.throwIfAborted()
  }
  throw new Error('Runtime authorization unavailable')
}
