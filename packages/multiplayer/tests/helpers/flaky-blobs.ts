import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'

/**
 * O armazenamento privado da retomada que o teste derruba e levanta (MP-23): fora do ar, toda
 * gravação e toda leitura falham, como o R2 fora. O objeto de verdade fica no armazenamento de
 * baixo (o outro processo da retomada o lê direto).
 */
export class FlakyBlobs implements CheckpointBlobStore {
  down = false
  failures = 0

  constructor(private readonly inner: CheckpointBlobStore) {}

  #refuse(): never {
    this.failures++
    throw new Error('armazenamento privado fora do ar')
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    if (this.down) this.#refuse()
    await this.inner.put(key, bytes)
  }

  async get(key: string): Promise<Uint8Array | null> {
    if (this.down) this.#refuse()
    return this.inner.get(key)
  }

  async delete(key: string): Promise<void> {
    if (this.down) this.#refuse()
    await this.inner.delete(key)
  }
}
