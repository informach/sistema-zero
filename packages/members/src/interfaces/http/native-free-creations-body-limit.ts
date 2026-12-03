/** Metadata/proofs only, never a project or uploaded bytes. Keep Gateway policy in parity. */
export const NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES = 256 * 1024
export const NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES = 16 * 1024
export function nativeFreeCreationsBodyLimit(path: string): number | undefined {
  const match =
    /^\/members\/internal\/free-creations\/(?:learner|adult)\/(inspect|list|usage|reserve|confirm|download|remove|numbered-intent|palette-head|palette-ticket|studio-head|studio-ticket)$/.exec(
      path,
    )
  if (!match) return undefined
  return match[1] === 'reserve' || match[1] === 'confirm'
    ? NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES
    : NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES
}
