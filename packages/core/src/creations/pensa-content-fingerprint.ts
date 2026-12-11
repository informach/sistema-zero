import { PensaBoardDocumentSchema } from '../pensa/board'
import { canonicalJson, sha256Hex } from './content-fingerprint'

/** Posição e relações fazem parte da representação da ideia e entram na impressão. */
export async function pensaContentFingerprint(document: unknown): Promise<string | null> {
  const parsed = PensaBoardDocumentSchema.safeParse(document)
  if (!parsed.success) return null
  return `v1:${await sha256Hex(canonicalJson({ v: 1, pensa: parsed.data }))}`
}
