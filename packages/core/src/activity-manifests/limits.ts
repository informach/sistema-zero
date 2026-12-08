/** O arquivo portátil e o comando de importação têm limites separados. */
export const ACTIVITY_MANIFEST_SCHEMA_VERSION = 1
export const ACTIVITY_MANIFEST_ACTIVITIES_MAX = 50
export const ACTIVITY_MANIFEST_MAX_BYTES = 2 * 1024 * 1024
export const ACTIVITY_MANIFEST_COMMAND_MAX_BYTES = ACTIVITY_MANIFEST_MAX_BYTES + 64 * 1024
/** Reserva espaço para requestId, draftId e expectedVersion no save normal de 1 MiB. */
export const ACTIVITY_MANIFEST_CONTENT_MAX_BYTES = 1024 * 1024 - 4096
export const ACTIVITY_MANIFEST_KEY_MAX = 100

export function activityManifestJsonBytes(value: unknown): number {
  const text = JSON.stringify(value)
  if (text === undefined) throw new Error('O manifesto precisa ser um objeto JSON.')
  return new TextEncoder().encode(text).byteLength
}
