/** Strict authority transport; legacy text/HMAC readers keep their existing decoding contract. */
export class InvalidAuthorityResponseError extends Error {
  constructor() {
    super('Resposta da autoridade interna inválida ou acima do limite.')
  }
}

export async function readBoundedJsonResponse(
  response: Response,
  maxBytes: number,
  signal: AbortSignal,
): Promise<unknown> {
  signal.throwIfAborted()
  const length = response.headers.get('content-length')
  if (length !== null && (!/^\d{1,20}$/.test(length) || BigInt(length) > BigInt(maxBytes))) {
    void response.body?.cancel().catch(() => {})
    throw new InvalidAuthorityResponseError()
  }
  if (!response.body) throw new InvalidAuthorityResponseError()
  const reader = response.body.getReader()
  const bytes = new Uint8Array(maxBytes)
  let size = 0
  let onAbort: () => void = () => {}
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason)
    signal.addEventListener('abort', onAbort, { once: true })
    if (signal.aborted) onAbort()
  })
  async function readBody() {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      if (chunk.value.byteLength > maxBytes - size) throw new InvalidAuthorityResponseError()
      bytes.set(chunk.value, size)
      size += chunk.value.byteLength
    }
    try {
      return JSON.parse(
        new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes.subarray(0, size)),
      )
    } catch {
      throw new InvalidAuthorityResponseError()
    }
  }
  try {
    // One race for the whole body. Racing each chunk against a shared pending
    // promise would retain one reaction per chunk until timeout, bypassing the byte budget.
    return await Promise.race([readBody(), aborted])
  } catch (error) {
    // Cancellation may itself wait on a stalled upstream. Never extend the caller's deadline.
    void reader.cancel(error).catch(() => {})
    throw error
  } finally {
    signal.removeEventListener('abort', onAbort)
    reader.releaseLock()
  }
}
