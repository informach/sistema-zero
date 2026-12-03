import 'server-only'
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  type GetObjectCommandOutput,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { deleteObjectPrefixes } from '@sistemazero/core/creations'
import type { VerifiedGzipBlob } from '@sistemazero/core/http/gzip-file'
import { pintaLessonModelUploadKey } from '@sistemazero/core/learning/pinta-lesson-model'
import { getEnv } from '@/lib/env'
import { digestStream, type ObjectDigest, ObjectTooLargeError } from './activity-material-digest'
import { createCourseObjectCopier } from './course-object-copy'

const DEFAULT_CACHE_CONTROL = 'public, max-age=31536000, immutable'

/** Lançado quando a feature não está configurada (env ausente) — vira 503 amigável. */
export class MediaNotConfiguredError extends Error {
  readonly code = 'MEDIA_NOT_CONFIGURED'
}

interface R2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
  publicBaseUrl: string
}

/** Bucket PRIVADO (materiais didáticos) — sem URL pública; leitura só via S3 API. */
interface R2PrivateConfig {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
}

/** Bucket privado de anexos UGC da comunidade. */
function requireUgcR2Config(): R2PrivateConfig {
  const env = getEnv()
  if (
    !env.R2_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_UGC_BUCKET
  ) {
    throw new MediaNotConfiguredError(
      'Anexos da comunidade indisponíveis: configure R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_UGC_BUCKET.',
    )
  }
  return {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_UGC_BUCKET,
  }
}

/** Config completa ou erro amigável (as envs são opcionais no schema). */
function requireR2Config(): R2Config {
  const env = getEnv()
  if (
    !env.R2_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_BUCKET ||
    !env.R2_PUBLIC_URL
  ) {
    throw new MediaNotConfiguredError(
      'Upload indisponível: configure R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_BUCKET/R2_PUBLIC_URL.',
    )
  }
  return {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_BUCKET,
    publicBaseUrl: env.R2_PUBLIC_URL.replace(/\/+$/, ''),
  }
}

/** Config do bucket privado ou erro amigável (mesmas credenciais; bucket próprio). */
function requirePrivateR2Config(): R2PrivateConfig {
  const env = getEnv()
  if (
    !env.R2_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_PRIVATE_BUCKET
  ) {
    throw new MediaNotConfiguredError(
      'Upload indisponível: configure R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_PRIVATE_BUCKET.',
    )
  }
  return {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_PRIVATE_BUCKET,
  }
}

let cachedClient: S3Client | null = null

/** Internal publication adapter. The worker, never a browser payload, resolves these buckets. */
const courseObjectStorage = {
  async head(bucket: string, key: string) {
    try {
      const object = await getClient(requireAccountConfig()).send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      )
      if (!object.ETag || object.ContentLength === undefined)
        throw new Error('Arquivo sem versão no armazenamento')
      return {
        etag: object.ETag,
        bytes: object.ContentLength,
        metadata: object.Metadata ?? {},
        contentType: object.ContentType,
        cacheControl: object.CacheControl,
        contentDisposition: object.ContentDisposition,
        contentEncoding: object.ContentEncoding,
      }
    } catch (error) {
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404)
        return null
      throw error
    }
  },
  async copy({
    source,
    destination,
    fingerprint,
    headers,
  }: Parameters<import('./course-object-copy').CourseObjectStorage['copy']>[0]) {
    const result = await getClient(requireAccountConfig()).send(
      new CopyObjectCommand({
        Bucket: destination.bucket,
        Key: destination.key,
        CopySource: `${source.bucket}/${source.key.split('/').map(encodeURIComponent).join('/')}`,
        CopySourceIfMatch: source.etag,
        MetadataDirective: 'REPLACE',
        Metadata: { ...headers.metadata, 'course-source': fingerprint },
        ContentType: headers.contentType,
        CacheControl: headers.cacheControl,
        ContentDisposition: headers.contentDisposition,
        ContentEncoding: headers.contentEncoding,
      }),
    )
    if (!result.CopyObjectResult?.ETag) throw new Error('Cópia sem confirmação de versão')
    return { etag: result.CopyObjectResult.ETag }
  },
}
export const r2HeadCourseObject = courseObjectStorage.head
export const r2CopyCourseObject = createCourseObjectCopier(courseObjectStorage)

/** Bounded immutable-art verification, with the same source version as the conditional copy. */
export async function r2ReadCourseObject(
  bucket: string,
  key: string,
  etag: string,
  maxBytes: number,
): Promise<Uint8Array> {
  const object = await getClient(requireAccountConfig()).send(
    new GetObjectCommand({ Bucket: bucket, Key: key, IfMatch: etag }),
  )
  if (!object.Body || object.ContentLength === undefined || object.ContentLength > maxBytes)
    throw new Error('Arte acima do tamanho permitido')
  const bytes = await object.Body.transformToByteArray()
  if (bytes.byteLength !== object.ContentLength || bytes.byteLength > maxBytes)
    throw new Error('Arte incompleta')
  return bytes
}

// O client S3 é por CONTA (endpoint+credenciais) — o bucket é parâmetro do comando,
// então público e privado compartilham a mesma instância cacheada.
function getClient(cfg: {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
}): S3Client {
  if (cachedClient) return cachedClient
  cachedClient = new S3Client({
    region: 'auto',
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    // Sem teto, R2 pendurado = handler pendurado. O requestTimeout é generoso
    // porque anexos chegam a 200MB (upload single-part).
    requestHandler: { connectionTimeout: 5_000, requestTimeout: 120_000 },
  })
  return cachedClient
}

function normalizeKey(key: string): string {
  return key.replace(/^\/+/, '')
}

export interface R2PutObjectInput {
  key: string
  body: Buffer | Uint8Array
  contentType: string
  cacheControl?: string
  contentDisposition?: string
}

/** Sobe um objeto no R2 e devolve a URL pública (cache imutável por padrão). */
export async function r2PutObject(input: R2PutObjectInput): Promise<{ key: string; url: string }> {
  const cfg = requireR2Config()
  const key = normalizeKey(input.key)
  const command: PutObjectCommandInput = {
    Bucket: cfg.bucket,
    Key: key,
    Body: input.body,
    ContentType: input.contentType,
    CacheControl: input.cacheControl ?? DEFAULT_CACHE_CONTROL,
    ContentDisposition: input.contentDisposition,
  }
  try {
    await getClient(cfg).send(new PutObjectCommand(command))
  } catch (error) {
    console.error('[r2] putObject falhou', { key, error })
    // Preserva o erro do S3 como `cause` → o Sentry (via mediaErrorResponse)
    // captura a causa real, não só a mensagem amigável.
    throw new Error('Falha ao enviar o arquivo para o armazenamento.', { cause: error })
  }
  return { key, url: r2PublicUrl(key) }
}

export interface R2PutObjectPrivateInput {
  key: string
  body: Buffer | Uint8Array
  contentType: string
}

/** Removes an object from the public bucket, for rolling back this upload's own new keys. */
export async function r2DeletePublicObject(key: string): Promise<void> {
  const cfg = requireR2Config()
  await getClient(cfg).send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }))
}

/**
 * Sobe um objeto no bucket PRIVADO (materiais didáticos). Devolve só a key —
 * NUNCA existe URL pública; o download é servido pelo community (com marca d'água).
 */
export async function r2DeletePrivateObject(key: string): Promise<void> {
  const cfg = requirePrivateR2Config()
  await getClient(cfg).send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }))
}

export async function r2PutObjectPrivate(input: R2PutObjectPrivateInput): Promise<{ key: string }> {
  const cfg = requirePrivateR2Config()
  const key = normalizeKey(input.key)
  try {
    await getClient(cfg).send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
      }),
    )
  } catch (error) {
    console.error('[r2] putObjectPrivate falhou', { key, error })
    throw new Error('Falha ao enviar o arquivo para o armazenamento.', { cause: error })
  }
  return { key }
}

const MAX_KNOWLEDGE_PDF_BYTES = 50 * 1024 * 1024

/** Lê um PDF privado para a ingestão didática; nunca devolve URL pública. */
export async function r2ReadPrivateObject(reference: string): Promise<Uint8Array> {
  if (!reference.startsWith('r2priv:')) throw new Error('Referência privada inválida')
  const cfg = requirePrivateR2Config()
  const key = normalizeKey(reference.slice('r2priv:'.length))
  const result = await getClient(cfg).send(new GetObjectCommand({ Bucket: cfg.bucket, Key: key }))
  if ((result.ContentLength ?? 0) > MAX_KNOWLEDGE_PDF_BYTES) {
    throw new Error('PDF excede 50 MB para extração de texto')
  }
  if (!result.Body) throw new Error('PDF privado sem conteúdo')
  const bytes = await result.Body.transformToByteArray()
  if (bytes.byteLength > MAX_KNOWLEDGE_PDF_BYTES) {
    throw new Error('PDF excede 50 MB para extração de texto')
  }
  return bytes
}

/**
 * SHA-256, tamanho e tipo de um objeto do bucket PRIVADO, lidos em pedaços (P1-10: o BFF confere
 * o material enviado antes de confirmá-lo). Objeto ausente devolve `null`; acima do teto, recusa.
 */
export async function r2DigestPrivateObject(
  key: string,
  maxBytes: number,
): Promise<(ObjectDigest & { contentType: string | null }) | null> {
  const cfg = requirePrivateR2Config()
  let result: GetObjectCommandOutput
  try {
    result = await getClient(cfg).send(
      new GetObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }),
    )
  } catch (error) {
    const name = (error as { name?: string }).name
    if (name === 'NoSuchKey' || name === 'NotFound') return null
    throw error
  }
  if ((result.ContentLength ?? 0) > maxBytes) {
    // Não deixa a conexão presa num corpo que não vamos ler.
    await result.Body?.transformToWebStream()
      .cancel()
      .catch(() => undefined)
    throw new ObjectTooLargeError()
  }
  if (!result.Body) return null
  const digest = await digestStream(result.Body.transformToWebStream(), maxBytes)
  return { ...digest, contentType: result.ContentType ?? null }
}

/** Cabeçalho que o navegador manda no PUT quando a URL prende o SHA-256 do corpo. */
export const SHA256_CHECKSUM_HEADER = 'x-amz-checksum-sha256'
/** O S3/R2 recebe o SHA-256 em base64; os nossos registros guardam em hexadecimal. */
export const sha256HexToBase64 = (hex: string) => Buffer.from(hex, 'hex').toString('base64')

export interface R2PresignPrivatePutInput {
  key: string
  contentType: string
  /**
   * SHA-256 (hex) do corpo esperado. Presente, entra na assinatura e o R2 recusa outro conteúdo
   * (o cabeçalho precisa estar liberado no CORS do bucket privado: `admin-direct-upload`).
   */
  checksumSha256?: string
  /**
   * Tamanho exato (bytes). Quando presente, entra na ASSINATURA (`content-length`
   * em `signableHeaders`): o R2 recusa um PUT cujo corpo tenha tamanho diferente.
   * Sem isso o teto de 200MB checado na rota é só consultivo — o upload vai DIRETO
   * pro R2, então só a assinatura prende o tamanho de verdade (achado do review).
   */
  contentLength?: number
  /**
   * Validade do link (segundos). Default 1h — um PDF de 200MB em uplink lento
   * (BR) leva dezenas de minutos; janela curta demais faria o PUT falhar no meio.
   */
  expiresInSeconds?: number
}

/**
 * Gera uma URL PUT pré-assinada p/ o bucket PRIVADO: o browser sobe o arquivo
 * DIRETO no R2, sem passar pelo admin nem pela borda do Cloudflare (que no plano
 * Free corta o corpo em 100MB) — mesmo modelo do upload direto de vídeo (Vimeo
 * TUS). A `key` é SEMPRE gerada no servidor (o cliente não escolhe onde grava) e
 * o `content-type` entra na assinatura (`signableHeaders`): o PUT do browser
 * PRECISA mandar exatamente o mesmo valor, senão o R2 recusa. O objeto continua
 * sem URL pública — o download é servido pelo community (com marca d'água).
 */
export async function r2PresignPrivatePut(
  input: R2PresignPrivatePutInput,
): Promise<{ key: string; uploadUrl: string }> {
  const cfg = requirePrivateR2Config()
  const key = normalizeKey(input.key)
  const pinLength = typeof input.contentLength === 'number' && input.contentLength > 0
  const checksum = input.checksumSha256 ? sha256HexToBase64(input.checksumSha256) : null
  const command = new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    ContentType: input.contentType,
    ...(pinLength ? { ContentLength: input.contentLength } : {}),
    ...(checksum ? { ChecksumSHA256: checksum } : {}),
  })
  const signed = ['content-type']
  if (pinLength) signed.push('content-length')
  if (checksum) signed.push(SHA256_CHECKSUM_HEADER)
  const uploadUrl = await getSignedUrl(getClient(cfg), command, {
    expiresIn: input.expiresInSeconds ?? 3600,
    // `content-length` assinado só quando temos o tamanho → o browser SEMPRE manda
    // o Content-Length casando com o arquivo, então o R2 prende o teto de verdade.
    // O checksum fica no CABEÇALHO assinado (não na query): o R2 recusa o corpo cujo SHA-256
    // não bate, então a URL não serve para trocar os bytes depois da confirmação.
    signableHeaders: new Set(signed),
    ...(checksum ? { unhoistableHeaders: new Set([SHA256_CHECKSUM_HEADER]) } : {}),
  })
  return { key, uploadUrl }
}

/** Credenciais da CONTA R2 (o bucket vem do chamador, já conferido contra a configuração). */
function requireAccountConfig(): {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
} {
  const env = getEnv()
  if (!env.R2_ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    throw new MediaNotConfiguredError(
      'Envio ao Vimeo indisponível: configure R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY.',
    )
  }
  return {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  }
}

/**
 * Tamanho de um objeto PRIVADO de um bucket conhecido (a gravação de um encontro). ⚠️ O bucket
 * chega aqui já conferido por `resolveRecordingBucket`: esta função nunca recebe nome vindo do
 * navegador.
 */
export async function r2HeadObjectIn(bucket: string, key: string): Promise<{ sizeBytes: number }> {
  const cfg = requireAccountConfig()
  try {
    const result = await getClient(cfg).send(
      new HeadObjectCommand({ Bucket: bucket, Key: normalizeKey(key) }),
    )
    return { sizeBytes: result.ContentLength ?? 0 }
  } catch (error) {
    throw new Error('Não foi possível ler a gravação no armazenamento.', { cause: error })
  }
}

/** Small private operation receipts, never a URL exposed to the browser. */
export async function r2DeleteObjectIn(bucket: string, key: string): Promise<void> {
  await getClient(requireAccountConfig()).send(
    new DeleteObjectCommand({ Bucket: bucket, Key: key }),
  )
}

export async function r2ReadJsonIn(bucket: string, key: string): Promise<unknown | null> {
  try {
    const result = await getClient(requireAccountConfig()).send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    )
    if (!result.Body || (result.ContentLength ?? 0) > 16_384)
      throw new Error('Registro de envio inválido.')
    return JSON.parse(await result.Body.transformToString())
  } catch (error) {
    if (error instanceof Error && error.name === 'NoSuchKey') return null
    throw error
  }
}

export async function r2WriteJsonIn(
  bucket: string,
  key: string,
  value: unknown,
  createOnly = false,
): Promise<boolean> {
  try {
    await getClient(requireAccountConfig()).send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: JSON.stringify(value),
        ContentType: 'application/json',
        CacheControl: 'private, no-store',
        ...(createOnly ? { IfNoneMatch: '*' } : {}),
      }),
    )
    return true
  } catch (error) {
    if (createOnly && error instanceof Error && error.name === 'PreconditionFailed') return false
    throw error
  }
}

/** URL GET temporária de um objeto PRIVADO de um bucket conhecido (o Vimeo baixa por ela). */
export async function r2PresignGetIn(
  bucket: string,
  key: string,
  expiresInSeconds: number,
): Promise<string> {
  const cfg = requireAccountConfig()
  return getSignedUrl(
    getClient(cfg),
    new GetObjectCommand({ Bucket: bucket, Key: normalizeKey(key) }),
    { expiresIn: expiresInSeconds },
  )
}

/** URL GET de curta duração para um anexo UGC já autorizado pelo Hub. */
export async function r2PresignGetUgc(
  key: string,
  opts: {
    expiresInSeconds?: number
    responseContentDisposition?: string
    responseContentType?: string
  } = {},
): Promise<string> {
  const cfg = requireUgcR2Config()
  return getSignedUrl(
    getClient(cfg),
    new GetObjectCommand({
      Bucket: cfg.bucket,
      Key: normalizeKey(key),
      ResponseContentDisposition: opts.responseContentDisposition,
      ResponseContentType: opts.responseContentType,
    }),
    { expiresIn: opts.expiresInSeconds ?? 300 },
  )
}

/** Apaga, com paginação, todos os objetos do bucket UGC sob os prefixos informados. */
export async function r2DeleteUgcPrefixes(prefixes: readonly string[]): Promise<void> {
  const cfg = requireUgcR2Config()
  const client = getClient(cfg)
  await deleteObjectPrefixes(prefixes.map(normalizeKey), {
    async listFirstPage(prefix) {
      const page = await client.send(
        new ListObjectsV2Command({
          Bucket: cfg.bucket,
          Prefix: prefix,
          MaxKeys: 1000,
        }),
      )
      return (page.Contents ?? []).flatMap((entry) => (entry.Key ? [entry.Key] : []))
    },
    async deleteMany(keys) {
      const result = await client.send(
        new DeleteObjectsCommand({
          Bucket: cfg.bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
        }),
      )
      return {
        failedKeys: (result.Errors ?? [])
          .map((entry) => entry.Key)
          .filter((key): key is string => typeof key === 'string'),
      }
    },
    async deleteOne(key) {
      await client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }))
    },
    onBatchFailure(error, keys) {
      console.warn('[r2] lote UGC falhou, apagando um a um', { count: keys.length, error })
    },
    onPartialFailure(failedKeys) {
      console.warn('[r2] exclusão UGC parcial, apagando falhas uma a uma', { failedKeys })
    },
  })
}

/**
 * O objeto já está no bucket público?
 *
 * ⚠⚠ É o que faz a voz do Zappy ser paga UMA vez por frase. A key é o hash do texto: a frase
 * que já tem áudio nunca volta ao ElevenLabs, nem quando a aula é republicada, nem quando a
 * mesma frase aparece em dez aulas. Erro de rede não pode virar "não existe" (gastaria crédito à
 * toa, mas sobretudo mascararia um R2 fora do ar), então só o 404/NotFound responde falso.
 */
export async function r2ObjectExists(key: string): Promise<boolean> {
  const cfg = requireR2Config()
  try {
    await getClient(cfg).send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }))
    return true
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode
    const nome = (error as { name?: string })?.name
    if (status === 404 || nome === 'NotFound' || nome === 'NoSuchKey') return false
    throw new Error('Falha ao consultar o armazenamento.', { cause: error })
  }
}

export function r2PublicUrl(key: string): string {
  return `${requireR2Config().publicBaseUrl}/${normalizeKey(key)}`
}

function isTeachingModelKey(key: string, finalOnly = false): boolean {
  if (/^admin\/pinta-lesson-models\/[a-f0-9]{64}\.pinta-lesson\.gz$/.test(key)) return true
  if (finalOnly) return false
  const parts = key.split('/')
  if (
    parts.length !== 6 ||
    parts[0] !== 'admin' ||
    parts[1] !== 'pinta-lesson-model-uploads' ||
    parts[5] !== 'document.gz'
  )
    return false
  const [, , userId, lessonId, requestId] = parts
  if (!userId || !lessonId || !requestId) return false
  try {
    return pintaLessonModelUploadKey(userId, lessonId, requestId) === key
  } catch {
    return false
  }
}

/** Didactic model files share one private-bucket adapter, separate from account creations. */
export const r2TeachingModelStorage = {
  async open(key: string, signal?: AbortSignal): Promise<VerifiedGzipBlob | null> {
    if (!isTeachingModelKey(key)) throw Error('Chave do modelo didático inválida.')
    const cfg = requirePrivateR2Config()
    try {
      const object = await getClient(cfg).send(
        new GetObjectCommand({ Bucket: cfg.bucket, Key: key }),
        { abortSignal: signal },
      )
      if (!object.Body) throw Error('Modelo sem conteúdo.')
      return {
        body: object.Body.transformToWebStream(),
        contentLength: object.ContentLength ?? null,
        contentType: object.ContentType ?? null,
      }
    } catch (error) {
      const name = error && typeof error === 'object' && 'name' in error ? error.name : null
      if (name === 'NoSuchKey' || name === 'NotFound' || name === '404') return null
      throw error
    }
  },
  async create(
    input: { key: string; body: Uint8Array; contentType: string },
    signal?: AbortSignal,
  ): Promise<boolean> {
    if (
      !isTeachingModelKey(input.key, true) ||
      input.contentType !== 'application/gzip' ||
      input.body.byteLength < 1 ||
      input.body.byteLength > 40 * 1024 * 1024
    )
      throw Error('Arquivo do modelo didático inválido.')
    const cfg = requirePrivateR2Config()
    try {
      await getClient(cfg).send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: input.key,
          Body: input.body,
          ContentType: input.contentType,
          CacheControl: 'private, max-age=31536000, immutable',
          IfNoneMatch: '*',
        }),
        { abortSignal: signal },
      )
      return true
    } catch (error) {
      const name = error && typeof error === 'object' && 'name' in error ? error.name : null
      if (name === 'PreconditionFailed') return false
      throw error
    }
  },
}
export async function r2PresignTeachingModelGet(key: string): Promise<string> {
  if (!isTeachingModelKey(key, true)) throw Error('Chave do modelo didático inválida.')
  return r2PresignGetIn(requirePrivateR2Config().bucket, key, 300)
}

/** Production course transfers can create only a canonical didactic model in the configured private target. */
export async function r2CreateCoursePintaModel(
  input: { bucket: string; key: string; body: Uint8Array; contentType: string },
  signal: AbortSignal,
) {
  if (input.bucket !== requirePrivateR2Config().bucket)
    throw Error('Bucket de destino do modelo inválido.')
  return r2TeachingModelStorage.create(
    { key: input.key, body: input.body, contentType: input.contentType },
    signal,
  )
}
