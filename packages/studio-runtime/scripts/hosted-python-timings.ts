// Fixed labels only. Do not record request bodies, file digests, headers or URLs.
function phase(path: string) {
  if (path.endsWith('/receipt')) return 'receipts'
  if (path.endsWith('/remove')) return 'cleanup'
  if (path.endsWith('/analyze')) return 'sourceAnalysis'
  if (path.endsWith('/curate')) return 'sdkCuration'
  if (path.endsWith('/check') || path.endsWith('/validate')) return 'execution'
  if (path.includes('/upload/') || path.includes('/files/')) return 'uploads'
  return 'setup'
}

/** Per grade, until response headers. Concurrent calls within one phase count only once. */
export function hostedPythonTimings(request = fetch, clock = () => performance.now()) {
  const phases = new Map<
    string,
    { calls: number; active: number; start: number; elapsed: number }
  >()
  const timed = async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const key = phase(new URL(input instanceof Request ? input.url : input).pathname)
    const item = phases.get(key) ?? { calls: 0, active: 0, start: 0, elapsed: 0 }
    phases.set(key, item)
    item.calls++
    if (item.active++ === 0) item.start = clock()
    try {
      return await request(input, init)
    } finally {
      if (--item.active === 0) item.elapsed += clock() - item.start
    }
  }
  return {
    fetchImpl: Object.assign(timed, { preconnect: request.preconnect }),
    reset: () => phases.clear(),
    report: () =>
      Object.fromEntries(
        Array.from(phases, ([key, item]) => [
          key,
          { calls: item.calls, wallMs: Math.round(item.elapsed) },
        ]),
      ),
  }
}
