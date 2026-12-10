/** In-memory packaging provenance. This does not admit a player or grant network permissions. */
const preludeKey = Symbol('prepared-preview-prelude')
export interface PreparedPreviewPrelude {
  readonly [preludeKey]: true
}
const prepared = new WeakMap<PreparedPreviewPrelude, string>()

/** Only trusted packaging code prepares this; project JSON never contains execution scripts. */
export function preparePreviewPrelude(source: string): PreparedPreviewPrelude {
  if (!source.trim()) throw new Error('O início preparado da execução está vazio.')
  const prelude = Object.freeze({ [preludeKey]: true } satisfies PreparedPreviewPrelude)
  prepared.set(prelude, source)
  return prelude
}

export function readPreviewPrelude(prelude: PreparedPreviewPrelude): string {
  const source = prepared.get(prelude)
  if (source === undefined)
    throw new Error('O início desta execução precisa ser preparado novamente.')
  return source
}
