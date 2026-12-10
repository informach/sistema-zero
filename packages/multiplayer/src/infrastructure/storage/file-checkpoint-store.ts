import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import {
  assertBlobKey,
  type CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'

/**
 * Objetos privados num diretório local: desenvolvimento e os testes com mais de um processo (o
 * mesmo diretório para os dois). Fora da produção; lá vale o bucket privado do R2. A escrita vai
 * num arquivo temporário e troca de nome: ninguém lê objeto pela metade.
 */
export class FileCheckpointStore implements CheckpointBlobStore {
  readonly #root: string

  constructor(root: string) {
    this.#root = resolve(root)
  }

  #path(key: string): string {
    const path = resolve(join(this.#root, assertBlobKey(key)))
    if (!path.startsWith(this.#root + sep)) throw new Error('Chave fora do diretório.')
    return path
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    const path = this.#path(key)
    const existing = await this.get(key)
    if (existing) {
      if (Buffer.compare(Buffer.from(existing), Buffer.from(bytes)) !== 0)
        throw new Error('Objeto imutável já gravado com outros bytes.')
      return
    }
    await mkdir(dirname(path), { recursive: true })
    const temporary = `${path}.${crypto.randomUUID()}.tmp`
    await writeFile(temporary, bytes)
    await rename(temporary, path)
  }

  async get(key: string): Promise<Uint8Array | null> {
    try {
      return new Uint8Array(await readFile(this.#path(key)))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }

  async delete(key: string): Promise<void> {
    await rm(this.#path(key), { force: true })
  }
}
