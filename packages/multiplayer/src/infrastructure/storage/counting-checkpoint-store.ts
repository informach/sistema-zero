import {
  type CheckpointBlobLister,
  type CheckpointBlobStore,
  canListBlobs,
} from '../../domain/ports/checkpoint-blob-store.port'

/**
 * MP-54: o armazenamento privado da retomada, contando cada gravação e os bytes dela (o provedor
 * cobra por operação de escrita e por GB guardado). Só conta o que deu certo; a listagem (retenção)
 * continua disponível quando o armazenamento a tem.
 */
export function countingCheckpointStore(
  store: CheckpointBlobStore,
  onWrite: (bytes: number) => void,
): CheckpointBlobStore {
  const counted: CheckpointBlobStore = {
    async put(key, bytes) {
      await store.put(key, bytes)
      onWrite(bytes.byteLength)
    },
    get: (key) => store.get(key),
    delete: (key) => store.delete(key),
  }
  if (!canListBlobs(store)) return counted
  const lister: CheckpointBlobStore & CheckpointBlobLister = {
    ...counted,
    list: (prefix, limit) => store.list(prefix, limit),
  }
  return lister
}
