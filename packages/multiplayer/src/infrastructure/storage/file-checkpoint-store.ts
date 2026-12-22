import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'
import {
  assertBlobKey,
  type CheckpointBlobLister,
  type CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'

/**
 * Objetos privados num diretório local: desenvolvimento e os testes com mais de um processo (o
 * mesmo diretório para os dois). Fora da produção; lá vale o bucket privado do R2. A escrita vai
 * num arquivo temporário e troca de nome: ninguém lê objeto pela metade.
 */
export class FileCheckpointStore implements CheckpointBlobStore, CheckpointBlobLister {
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

  async list(prefix: string, limit: number): Promise<string[]> {
    const start = this.#path(prefix.replace(/\/+$/, ''))
    let entries: string[]
    try {
      entries = await readdir(start, { recursive: true })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw error
    }
    const keys: string[] = []
    for (const entry of entries) {
      if (entry.endsWith('.tmp')) continue
      const key = relative(this.#root, join(start, entry)).split(sep).join('/')
      // Diretórios intermediários não são objetos: só o que tem bytes.
      if (
        await this.get(key)
          .then((bytes) => bytes !== null)
          .catch(() => false)
      )
        keys.push(key)
      if (keys.length >= limit) break
    }
    return keys
  }
}
