/**
 * Lote M: a cópia dos bytes de uma criação de S para a chave de F, no R2 das criações. Nunca
 * sobrescreve: um destino que já existe só vale com os mesmos bytes (senão, `conflict`).
 */
export interface ProfileMergeObjectCopier {
  copy(input: { sourceKey: string; targetKey: string }): Promise<{
    state: 'copied' | 'existing' | 'missing' | 'conflict'
    bytes: number
    sha256: string | null
  }>
}
