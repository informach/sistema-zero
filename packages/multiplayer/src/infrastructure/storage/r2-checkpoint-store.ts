import {
  assertBlobKey,
  type CheckpointBlobLister,
  type CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'
import { EMPTY_PAYLOAD_SHA256, encodeRfc3986, sha256Hex, signSigV4 } from './s3-sigv4'

export interface R2CheckpointStoreConfig {
  accountId: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  /**
   * Só a certificação de carga (MP-58): um servidor S3 local no lugar do R2 (nenhum custo no R2 de
   * verdade). Sem isto, o endereço é sempre o da conta no R2.
   */
  endpoint?: string
}

/** O R2 respondeu fora do esperado. `code` é o código S3 do corpo (ou `HTTP_<status>`). */
export class R2RequestError extends Error {
  override readonly name = 'R2RequestError'
  readonly code: string

  constructor(
    readonly operation: 'PUT' | 'GET' | 'DELETE' | 'LIST',
    readonly status: number,
    code: string | null,
  ) {
    super(`O R2 recusou ${operation}: HTTP ${status}${code ? ` (${code})` : ''}.`)
    this.code = code ?? `HTTP_${status}`
  }
}

/** Uma página da listagem v2 (o que a limpeza da sala precisa dela). */
export interface CheckpointListPage {
  contents?: { key?: string }[]
  isTruncated?: boolean
  nextContinuationToken?: string
}

export interface CheckpointPageLister {
  list(options: {
    prefix: string
    maxKeys: number
    continuationToken?: string
  }): Promise<CheckpointListPage>
}

const REGION = 'auto'

/**
 * Bucket PRIVADO do R2 para os objetos da retomada (6.5), separado dos artefatos públicos. Fala a
 * API S3 do R2 por `fetch` com a assinatura SigV4 do serviço (`s3-sigv4.ts`), no estilo de
 * caminho (`<endpoint>/<bucket>/<chave>`). NÃO usa o `S3Client` do Bun: no 1.3.11 ele vaza memória
 * nativa a cada pedido (MP-58, soak de 8 h). Não depende de cabeçalhos S3 que o R2 não suporta; o
 * corpo vai com o SHA-256 assinado (o R2 recusa o que chegar diferente), e a integridade do
 * conteúdo continua sendo o SHA-256 que a aplicação calcula e confere. Sem retentativa aqui (como
 * antes): quem chama decide. Credencial só do serviço; nenhuma mensagem de erro a carrega.
 */
export class R2CheckpointStore implements CheckpointBlobStore, CheckpointBlobLister {
  readonly #bucketUrl: string
  readonly #credentials: { accessKeyId: string; secretAccessKey: string; region: string }

  constructor(config: R2CheckpointStoreConfig) {
    const endpoint = (
      config.endpoint ?? `https://${config.accountId}.r2.cloudflarestorage.com`
    ).replace(/\/+$/, '')
    this.#bucketUrl = `${endpoint}/${encodeRfc3986(config.bucket)}`
    this.#credentials = {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      region: REGION,
    }
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    const response = await this.#request('PUT', objectPath(key), {
      body: sendable(bytes),
      headers: { 'content-type': 'application/octet-stream' },
    })
    await expectOk(response, 'PUT')
  }

  async get(key: string): Promise<Uint8Array | null> {
    const response = await this.#request('GET', objectPath(key))
    if (response.status === 404) {
      const code = errorCode(await response.text())
      // Só o objeto que não existe é ausência; o bucket errado (ou qualquer outro 404) é falha.
      if (code === 'NoSuchKey') return null
      throw new R2RequestError('GET', 404, code)
    }
    await expectOk(response, 'GET', false)
    return new Uint8Array(await response.arrayBuffer())
  }

  async delete(key: string): Promise<void> {
    await expectOk(await this.#request('DELETE', objectPath(key)), 'DELETE')
  }

  list(prefix: string, limit: number): Promise<string[]> {
    return listCheckpointKeys({ list: (options) => this.#listPage(options) }, prefix, limit)
  }

  async #listPage(options: {
    prefix: string
    maxKeys: number
    continuationToken?: string
  }): Promise<CheckpointListPage> {
    const query: [string, string][] = [
      ['list-type', '2'],
      ['max-keys', String(options.maxKeys)],
      ['prefix', options.prefix],
    ]
    if (options.continuationToken) query.push(['continuation-token', options.continuationToken])
    const response = await this.#request('GET', '', { query })
    await expectOk(response, 'LIST', false)
    return parseListPage(await response.text())
  }

  async #request(
    method: 'PUT' | 'GET' | 'DELETE',
    path: string,
    init: {
      body?: Uint8Array<ArrayBuffer>
      headers?: Record<string, string>
      query?: [string, string][]
    } = {},
  ): Promise<Response> {
    const search = (init.query ?? [])
      .map(([name, value]) => `${encodeRfc3986(name)}=${encodeRfc3986(value)}`)
      .join('&')
    const url = new URL(`${this.#bucketUrl}${path}${search ? `?${search}` : ''}`)
    const headers = signSigV4(
      {
        method,
        url,
        headers: init.headers ?? {},
        payloadSha256: init.body ? sha256Hex(init.body) : EMPTY_PAYLOAD_SHA256,
        now: new Date(),
      },
      this.#credentials,
    )
    return fetch(url, { method, headers, body: init.body, redirect: 'manual' })
  }
}

/**
 * O `fetch` só manda bytes de um `ArrayBuffer` comum. Os checkpoints já vêm assim (a cifra da
 * aplicação); um `SharedArrayBuffer` seria copiado, nunca enviado pela metade.
 */
function sendable(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  return isArrayBufferBacked(bytes) ? bytes : new Uint8Array(bytes)
}

function isArrayBufferBacked(bytes: Uint8Array): bytes is Uint8Array<ArrayBuffer> {
  return bytes.buffer instanceof ArrayBuffer
}

/** `/<chave>` com cada trecho no RFC 3986 (a chave já passou por `assertBlobKey`). */
function objectPath(key: string): string {
  return `/${assertBlobKey(key).split('/').map(encodeRfc3986).join('/')}`
}

/**
 * Confere o status e sempre consome o corpo da resposta de erro (nada de conexão presa). Com
 * `drain`, o corpo da resposta boa também é lido e descartado.
 */
async function expectOk(
  response: Response,
  operation: R2RequestError['operation'],
  drain = true,
): Promise<void> {
  if (response.ok) {
    if (drain) await response.arrayBuffer()
    return
  }
  throw new R2RequestError(operation, response.status, errorCode(await response.text()))
}

function errorCode(xml: string): string | null {
  const code = /<Code>([^<]*)<\/Code>/.exec(xml)?.[1]
  return code ? decodeXml(code) : null
}

const XML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decodeXml(value: string): string {
  return value.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-z]+);/g, (_entity, body: string) => {
    if (body.startsWith('#x')) return String.fromCodePoint(Number.parseInt(body.slice(2), 16))
    if (body.startsWith('#')) return String.fromCodePoint(Number.parseInt(body.slice(1), 10))
    const named = XML_ENTITIES[body]
    if (named === undefined) throw new Error('Listagem do R2 com entidade XML desconhecida.')
    return named
  })
}

/** O pedaço da resposta `ListBucketResult` (v2) que a limpeza usa. */
export function parseListPage(xml: string): CheckpointListPage {
  if (!/<ListBucketResult[\s>]/.test(xml)) throw new Error('Resposta da listagem do R2 inválida.')
  const contents = [...xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)].map((match) => {
    const key = /<Key>([^<]*)<\/Key>/.exec(match[1]!)?.[1]
    return { key: key === undefined ? undefined : decodeXml(key) }
  })
  const truncated = /<IsTruncated>([^<]*)<\/IsTruncated>/.exec(xml)?.[1]?.trim()
  const token = /<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml)?.[1]
  return {
    contents,
    isTruncated: truncated === 'true',
    ...(token ? { nextContinuationToken: decodeXml(token) } : {}),
  }
}

/** Uma página incompleta não pode ser interpretada como o fim da limpeza da sala. */
export async function listCheckpointKeys(
  client: CheckpointPageLister,
  prefix: string,
  limit: number,
): Promise<string[]> {
  assertBlobKey(prefix)
  const keys: string[] = []
  const seen = new Set<string>()
  let continuationToken: string | undefined
  while (keys.length < limit) {
    const page = await client.list({
      prefix,
      maxKeys: Math.min(1000, limit - keys.length),
      ...(continuationToken ? { continuationToken } : {}),
    })
    for (const item of page.contents ?? []) {
      if (!item.key?.startsWith(prefix)) throw new Error('Objeto fora do prefixo solicitado.')
      keys.push(assertBlobKey(item.key))
      if (keys.length >= limit) return keys
    }
    if (!page.isTruncated) break
    continuationToken = page.nextContinuationToken
    if (!continuationToken || seen.has(continuationToken)) {
      throw new Error('Paginação incompleta do diário da sala.')
    }
    seen.add(continuationToken)
  }
  return keys
}
