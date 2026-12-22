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

/**
 * Listar por prefixo (retenção do diário, 6.5): acha também os objetos órfãos, os enviados sem a
 * linha no banco (o envio deu certo e a gravação do ponteiro não). Devolve as chaves completas;
 * para no teto e devolve o que achou (a próxima volta continua).
 */
export interface CheckpointBlobLister {
  list(prefix: string, limit: number): Promise<string[]>
}

/** O armazenamento também lista por prefixo (R2 e diretório local; os falsos dos testes, não). */
export function canListBlobs(
  store: CheckpointBlobStore,
): store is CheckpointBlobStore & CheckpointBlobLister {
  return 'list' in store && typeof store.list === 'function'
}

/** As chaves são só do serviço: caminho relativo, minúsculo, sem `..`, até 512 caracteres. */
export const CHECKPOINT_BLOB_KEY = /^(?!.*\.\.)[a-z0-9][a-z0-9/._-]{0,511}$/

export function assertBlobKey(key: string): string {
  if (!CHECKPOINT_BLOB_KEY.test(key)) throw new Error('Chave de objeto privado inválida.')
  return key
}
