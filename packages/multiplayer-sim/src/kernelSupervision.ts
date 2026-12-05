/** Host-owned observation of one synchronous ABI invocation. Never supplied by a project. */
export interface KernelSupervision {
  readonly begin: (operation: string) => (durationMs: number) => void
}
const now = performance.now.bind(performance)

/** Capture before asynchronous initialization; later mutation cannot replace the observer. */
export function captureKernelSupervision(
  observer?: KernelSupervision,
): KernelSupervision | undefined {
  if (!observer) return undefined
  const begin = observer.begin.bind(observer)
  return Object.freeze({
    begin(operation: string) {
      return begin(operation).bind(undefined)
    },
  })
}

/** Memory/ABI work only. JSON parsing, validation and recipient projection stay outside. */
export function runKernelInvocation<T>(
  observer: KernelSupervision | undefined,
  operation: string,
  invoke: () => T,
): T {
  if (!observer) return invoke()
  const finish = observer.begin(operation)
  const started = now()
  try {
    return invoke()
  } finally {
    finish(now() - started)
  }
}
