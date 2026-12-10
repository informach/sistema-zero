/** Metadata/proofs only, never a project or uploaded bytes. Keep Gateway policy in parity. */
export const NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES = 256 * 1024
export const NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES = 16 * 1024
/** Virada, lote V5: as páginas atestadas do Pinta causal canônico (o teto do Pinta de sempre). */
export const NATIVE_FREE_PINTA_PROOF_BODY_BYTES = 2 * 1024 * 1024
export function nativeFreeCreationsBodyLimit(path: string): number | undefined {
  const match =
    /^\/members\/internal\/free-creations\/(?:learner|adult)\/(inspect|list|usage|reserve|confirm|download|remove|numbered-intent|palette-head|palette-ticket|studio-head|studio-ticket)$/.exec(
      path,
    )
  if (!match) {
    // Virada, lote V5: o grafo causal canônico do Pinta, ao lado do NativeFree. As provas da unidade
    // e da adoção levam as páginas atestadas (o teto das provas do Pinta de sempre).
    const pinta =
      /^\/members\/internal\/free-creations\/(?:learner|adult)\/pinta\/(graph\/(?:page|item)|units\/(?:reserve|status|member|attest|commit|abort)|backfill\/(?:ticket|attest))$/.exec(
        path,
      )
    if (!pinta) return undefined
    return /^(?:units\/(?:reserve|attest)|backfill\/attest)$/.test(pinta[1] ?? '')
      ? NATIVE_FREE_PINTA_PROOF_BODY_BYTES
      : NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES
  }
  return match[1] === 'reserve' || match[1] === 'confirm'
    ? NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES
    : NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES
}
