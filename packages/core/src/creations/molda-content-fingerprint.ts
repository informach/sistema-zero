import { canonicalJson, sha256Hex } from './content-fingerprint'

/** O transporte do modelo mantém estes campos fora da impressão do conteúdo. */
const MOLDA_IDENTITY_FIELDS: readonly string[] = ['id', 'name', 'createdAt', 'updatedAt', 'thumb']

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Impressão v1 do modelo 3D (sceneToJson, formato 2). Renomear, reabrir ou trocar a miniatura
 * preserva a impressão; mudar peça, pintura ou movimento exige novo envio.
 * Módulo próprio: não acrescentar esta implementação ao barrel de criações consumido pelo Python.
 */
export async function moldaContentFingerprint(sceneJson: unknown): Promise<string | null> {
  if (
    !record(sceneJson) ||
    sceneJson.formatVersion !== 2 ||
    typeof crypto === 'undefined' ||
    typeof crypto.subtle?.digest !== 'function' ||
    typeof TextEncoder === 'undefined'
  )
    return null
  const content: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(sceneJson)) {
    if (!MOLDA_IDENTITY_FIELDS.includes(key)) content[key] = value
  }
  return `v1:${await sha256Hex(canonicalJson({ v: 1, molda: content }))}`
}
