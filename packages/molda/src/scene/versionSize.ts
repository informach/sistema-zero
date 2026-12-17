/**
 * O tamanho das versões nomeadas como ficam no ARQUIVO (`sceneToJson`): em memória os pixels são
 * `Uint8Array`, que o `JSON.stringify` viraria um objeto de índices (várias vezes maior); no
 * arquivo são base64. É a régua do teto `CREATION_VERSION_LIMITS.maxChars` no leitor e no
 * `saveSceneVersion`.
 */
export function sceneVersionsChars(versions: readonly unknown[]): number {
  let base64 = 0
  const json = JSON.stringify(versions, (_key, value: unknown) => {
    if (value instanceof Uint8Array) {
      base64 += Math.ceil(value.byteLength / 3) * 4
      return ''
    }
    return value
  })
  return json.length + base64
}
