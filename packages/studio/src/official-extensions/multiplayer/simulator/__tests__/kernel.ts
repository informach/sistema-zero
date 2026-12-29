import { readQualifiedKernel } from '../../../../../../../scripts/multiplayer/qualified-kernel'

export interface QualifiedKernel {
  bytes: Uint8Array
  hash: string
}

let loaded: Promise<QualifiedKernel> | undefined

/** Same source/build/hash/ABI verification as the browser and CI artifact consumer. */
export function qualifiedKernel(): Promise<QualifiedKernel> {
  loaded ??= readQualifiedKernel()
  return loaded
}
