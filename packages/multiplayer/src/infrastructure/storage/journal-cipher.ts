import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

export interface SealedBlob {
  readonly stored: Uint8Array
  readonly blobHash: string
  readonly keyId: string
  readonly nonce: string
  readonly tag: string
  readonly plainBytes: number
  readonly storedBytes: number
}

export class SealedBlobRefused extends Error {
  constructor(readonly reason: 'blob-hash' | 'blob-key' | 'blob-auth') {
    super(reason)
    this.name = 'SealedBlobRefused'
  }
}

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

export interface JournalKey {
  readonly id: string
  readonly key: Buffer
}

const KEY_ID = /^[a-z0-9][a-z0-9-]{0,31}$/

/**
 * O anel de chaves do diário (`MP_JOURNAL_KEYS`): `id:chave-base64` separados por vírgula, a
 * PRIMEIRA cifra e as outras ainda decifram (rotação sem perder as salas abertas). Cada chave tem
 * 32 bytes aleatórios e um id único; nada é derivado de outro segredo do serviço.
 */
export function parseJournalKeys(value: string): JournalKey[] {
  const keys = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const separator = item.indexOf(':')
      const id = item.slice(0, separator)
      const key = Buffer.from(item.slice(separator + 1), 'base64')
      if (separator < 1 || !KEY_ID.test(id) || key.byteLength !== 32)
        throw new Error('Chave do diário inválida: use id:base64 de 32 bytes.')
      return { id, key }
    })
  if (!keys.length) throw new Error('O anel de chaves do diário está vazio.')
  if (new Set(keys.map((item) => item.id)).size !== keys.length)
    throw new Error('Id de chave do diário repetido.')
  return keys
}

/**
 * Cifra dos objetos privados da retomada: AES-256-GCM com nonce aleatório de 96 bits por objeto e
 * a chave do objeto como dado associado (um objeto não vale em outra chave). A chave atual do anel
 * cifra; o id dela vai em cada lote e checkpoint (`key_id`), e as anteriores continuam decifrando.
 * Id desconhecido é recusa terminal (`blob-key`). O SHA-256 é dos bytes guardados: confere objeto
 * truncado ou trocado antes de decifrar.
 */
export class JournalCipher {
  readonly keyId: string
  readonly #current: Buffer
  readonly #keys: ReadonlyMap<string, Buffer>

  constructor(keys: readonly JournalKey[]) {
    const current = keys[0]
    if (!current) throw new Error('O anel de chaves do diário está vazio.')
    this.keyId = current.id
    this.#current = current.key
    this.#keys = new Map(keys.map((item) => [item.id, item.key]))
  }

  seal(plain: Uint8Array, key: string): SealedBlob {
    const nonce = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.#current, nonce)
    cipher.setAAD(Buffer.from(key, 'utf8'))
    const stored = new Uint8Array(Buffer.concat([cipher.update(plain), cipher.final()]))
    return {
      stored,
      blobHash: sha256(stored),
      keyId: this.keyId,
      nonce: nonce.toString('hex'),
      tag: cipher.getAuthTag().toString('hex'),
      plainBytes: plain.byteLength,
      storedBytes: stored.byteLength,
    }
  }

  open(
    stored: Uint8Array,
    meta: { blobHash: string; keyId: string; nonce: string; tag: string; storedBytes: number },
    key: string,
  ): Uint8Array {
    if (stored.byteLength !== meta.storedBytes || sha256(stored) !== meta.blobHash)
      throw new SealedBlobRefused('blob-hash')
    const secret = this.#keys.get(meta.keyId)
    if (!secret) throw new SealedBlobRefused('blob-key')
    try {
      const decipher = createDecipheriv('aes-256-gcm', secret, Buffer.from(meta.nonce, 'hex'))
      decipher.setAAD(Buffer.from(key, 'utf8'))
      decipher.setAuthTag(Buffer.from(meta.tag, 'hex'))
      return new Uint8Array(Buffer.concat([decipher.update(stored), decipher.final()]))
    } catch {
      throw new SealedBlobRefused('blob-auth')
    }
  }

  /**
   * Objeto que se descreve sozinho (sem linha no banco, como a cópia das regras da sala): o
   * cabeçalho leva `keyId`, nonce e tag. A autenticação do GCM (com a chave do objeto como dado
   * associado) recusa objeto truncado, trocado ou de outra chave.
   */
  sealStandalone(plain: Uint8Array, key: string): Uint8Array {
    const sealed = this.seal(plain, key)
    const header = Buffer.from(
      JSON.stringify({ keyId: sealed.keyId, nonce: sealed.nonce, tag: sealed.tag }),
    )
    const length = Buffer.alloc(2)
    length.writeUInt16BE(header.byteLength)
    return new Uint8Array(Buffer.concat([length, header, sealed.stored]))
  }

  openStandalone(stored: Uint8Array, key: string): Uint8Array {
    const bytes = Buffer.from(stored)
    if (bytes.byteLength < 2) throw new SealedBlobRefused('blob-hash')
    const length = bytes.readUInt16BE(0)
    let header: { keyId?: unknown; nonce?: unknown; tag?: unknown }
    try {
      header = JSON.parse(bytes.subarray(2, 2 + length).toString('utf8'))
    } catch {
      throw new SealedBlobRefused('blob-hash')
    }
    if (
      typeof header.keyId !== 'string' ||
      typeof header.nonce !== 'string' ||
      !/^[a-f0-9]{24}$/.test(header.nonce) ||
      typeof header.tag !== 'string' ||
      !/^[a-f0-9]{32}$/.test(header.tag)
    )
      throw new SealedBlobRefused('blob-hash')
    const body = new Uint8Array(bytes.subarray(2 + length))
    return this.open(
      body,
      {
        blobHash: sha256(body),
        keyId: header.keyId,
        nonce: header.nonce,
        tag: header.tag,
        storedBytes: body.byteLength,
      },
      key,
    )
  }
}
