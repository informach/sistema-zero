/**
 * O armazenamento privado dos objetos da retomada (6.5, MP-23): checkpoints, lotes do diário e a
 * cópia conferida das regras da sala, sempre cifrados pela aplicação antes de chegar aqui. A chave
 * é imutável (sala, geração, posição e hash); gravar a mesma chave de novo só é aceito com os
 * mesmos bytes. Nenhuma chave nem endereço deste armazenamento chega a um cliente.
 */
export interface CheckpointBlobStore {
  put(key: string, bytes: Uint8Array): Promise<void>
  /** `null` quando o objeto não existe. */
  get(key: string): Promise<Uint8Array | null>
  delete(key: string): Promise<void>
}

/** As chaves são só do serviço: caminho relativo, minúsculo, sem `..`, até 512 caracteres. */
export const CHECKPOINT_BLOB_KEY = /^(?!.*\.\.)[a-z0-9][a-z0-9/._-]{0,511}$/

export function assertBlobKey(key: string): string {
  if (!CHECKPOINT_BLOB_KEY.test(key)) throw new Error('Chave de objeto privado inválida.')
  return key
}
