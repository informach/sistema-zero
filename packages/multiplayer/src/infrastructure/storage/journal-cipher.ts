import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto'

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

/**
 * Cifra dos objetos privados da retomada: AES-256-GCM com nonce aleatório de 96 bits por objeto e
 * a chave do objeto como dado associado (um objeto não vale em outra chave). A chave vem do segredo
 * interno do serviço por HKDF com rótulo próprio (nunca a mesma chave do bilhete de upgrade); o
 * `keyId` identifica a derivação sem revelá-la. O SHA-256 é dos bytes guardados: confere objeto
 * truncado ou trocado antes de decifrar.
 */
export class JournalCipher {
  readonly keyId: string
  readonly #key: Buffer

  constructor(secret: string) {
    if (secret.trim().length < 16) throw new Error('Segredo curto para a cifra do diário.')
    this.#key = Buffer.from(
      hkdfSync('sha256', secret, 'sistemazero-multiplayer', 'room-journal-aes-256-gcm-v1', 32),
    )
    this.keyId = `k1-${sha256(this.#key).slice(0, 16)}`
  }

  seal(plain: Uint8Array, key: string): SealedBlob {
    const nonce = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.#key, nonce)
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
    if (meta.keyId !== this.keyId) throw new SealedBlobRefused('blob-key')
    try {
      const decipher = createDecipheriv('aes-256-gcm', this.#key, Buffer.from(meta.nonce, 'hex'))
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
