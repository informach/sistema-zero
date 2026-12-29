type LibraryScope = import('./restore-creation-library').LibraryScope

export async function readLibrary<T>(
  read: () => Promise<T[]>,
  scope: LibraryScope | null,
  tool: 'pinta' | 'molda',
  namespace: string,
  signal: AbortSignal,
  restore: typeof import('./restore-creation-library').restoreLibrary = async (...args) =>
    (await import('./restore-creation-library')).restoreLibrary(...args),
) {
  const local = await read()
  signal.throwIfAborted()
  if (local.length || !scope || !namespace || globalThis.navigator?.onLine === false) return local
  await restore(scope, tool, namespace, signal)
  signal.throwIfAborted()
  return read()
}
