import 'server-only'
import { createHash } from 'node:crypto'
import { Agent as HttpAgent } from 'node:http'
import { gunzipSync } from 'node:zlib'
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { deleteObjectKeysResilient, deleteObjectPrefixes } from '@sistemazero/core/creations'
import { getEnv } from '../lib/env'

// Espelha o @sistemazero/admin (src/server/r2.ts) — mesmo bucket R2, prefixo próprio.
const DEFAULT_CACHE_CONTROL = 'public, max-age=31536000, immutable'

/** Lançado quando a feature não está configurada (env ausente) — vira 503 amigável. */
export class MediaNotConfiguredError extends Error {
  readonly code = 'MEDIA_NOT_CONFIGURED'
}

/** A key missing from the private bucket is different from a failed storage request. */
export class PrivateObjectNotFoundError extends Error {}

/** The private bucket could not be read; callers may offer a retry. */
export class PrivateObjectUnavailableError extends Error {}

const PRIVATE_STORAGE_ERROR_CODES = new Set([
  'AccessDenied',
  'InvalidAccessKeyId',
  'SignatureDoesNotMatch',
  'NoSuchBucket',
  'RequestTimeout',
  'TimeoutError',
  'AbortError',
  'SlowDown',
  'InternalError',
  'ServiceUnavailable',
  'NetworkingError',
])
function storageErrorName(error: unknown): string | null {
  return error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
    ? error.name
    : null
}
/** SDK errors may contain signed URLs, keys, request bodies and identities. Never propagate them. */
function privateStorageFailure(
  operation: 'get' | 'head' | 'put' | 'create' | 'replace',
  message: string,
  error: unknown,
): PrivateObjectUnavailableError {
  const name = storageErrorName(error)
  const rawStatus =
    error &&
    typeof error === 'object' &&
    '$metadata' in error &&
    error.$metadata &&
    typeof error.$metadata === 'object' &&
    'httpStatusCode' in error.$metadata
      ? error.$metadata.httpStatusCode
      : null
  const status =
    typeof rawStatus === 'number' &&
    Number.isInteger(rawStatus) &&
    rawStatus >= 100 &&
    rawStatus <= 599
      ? rawStatus
      : null
  const diagnostics = {
    operation,
    code: name && PRIVATE_STORAGE_ERROR_CODES.has(name) ? name : 'StorageUnavailable',
    status,
  }
  console.error('[r2] private operation failed', diagnostics)
  return Object.assign(new PrivateObjectUnavailableError(message), diagnostics)
}

interface R2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
  publicBaseUrl: string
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

/** Bucket PRIVADO (materiais didáticos) — sem URL pública; leitura só via S3 API. */
interface R2PrivateConfig {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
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
      'Download indisponível: configure R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_PRIVATE_BUCKET.',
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

// O client S3 é por CONTA (endpoint+credenciais) — o bucket é parâmetro do comando,
// então público e privado compartilham a mesma instância cacheada.
function getClient(cfg: {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
}): S3Client {
  if (cachedClient) return cachedClient
  const alternateEndpoint = getEnv().R2_S3_ENDPOINT
  cachedClient = new S3Client({
    region: 'auto',
    endpoint: alternateEndpoint ?? `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: Boolean(alternateEndpoint),
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    // Sem teto, R2 pendurado = request do aluno pendurada. O requestTimeout é
    // generoso porque materiais didáticos chegam a 200MB (stream). Espelha o admin.
    requestHandler: {
      connectionTimeout: 5_000,
      requestTimeout: 120_000,
      // Moto closes a missing HEAD response. Bun/Smithy may otherwise reuse its
      // closed socket and strand the next LIST; production R2 keeps pooling.
      ...(alternateEndpoint?.startsWith('http://')
        ? { httpAgent: new HttpAgent({ keepAlive: false }) }
        : {}),
    },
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
  }
  try {
    await getClient(cfg).send(new PutObjectCommand(command))
  } catch (error) {
    console.error('[r2] putObject falhou', { key, error })
    // `cause` preservada: o Sentry (mediaErrorResponse) enxerga o erro real do S3.
    throw new Error('Falha ao enviar o arquivo para o armazenamento.', { cause: error })
  }
  return { key, url: `${cfg.publicBaseUrl}/${key}` }
}

/** Atomic public creation: an existing object, including a terminal fence, wins. */
export async function r2CreateObject(
  input: R2PutObjectInput,
): Promise<{ key: string; url: string } | null> {
  const cfg = requireR2Config()
  const key = normalizeKey(input.key)
  try {
    await getClient(cfg).send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
        CacheControl: input.cacheControl ?? DEFAULT_CACHE_CONTROL,
        IfNoneMatch: '*',
      }),
    )
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      '$metadata' in error &&
      error.$metadata &&
      typeof error.$metadata === 'object' &&
      'httpStatusCode' in error.$metadata &&
      error.$metadata.httpStatusCode === 412
    )
      return null
    throw new Error('Falha ao criar o arquivo no armazenamento.', { cause: error })
  }
  return { key, url: `${cfg.publicBaseUrl}/${key}` }
}

/**
 * O objeto existe no bucket PÚBLICO? (HEAD, sem abrir o corpo). Espelha o `r2ObjectExists` do
 * admin: é o que deixa a voz do Zappy da plataforma reaproveitar o MP3 que a autoria já gerou.
 * ⚠️ Erro de rede NÃO vira "não existe" (pagaria o ElevenLabs à toa e mascararia um R2 fora do
 * ar): só o 404 responde falso; o resto lança.
 */
export async function r2PublicObjectExists(key: string): Promise<boolean> {
  const cfg = requireR2Config()
  try {
    await getClient(cfg).send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }))
    return true
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode
    const name = storageErrorName(error)
    if (status === 404 || name === 'NotFound' || name === 'NoSuchKey') return false
    throw new Error('Falha ao consultar o armazenamento.', { cause: error })
  }
}

/** A URL pública de uma key do bucket público (a mesma base do `r2PutObject`). */
export function r2PublicUrl(key: string): string {
  return `${requireR2Config().publicBaseUrl}/${normalizeKey(key)}`
}

/** Retain the exact key without source bytes so a delayed conditional PUT cannot recreate it. */
export async function r2FenceObject(key: string): Promise<void> {
  await r2PutObject({
    key,
    body: Buffer.alloc(0),
    contentType: 'application/octet-stream',
    cacheControl: 'no-store',
  })
}

/** Lista as keys sob um prefixo do bucket PÚBLICO (limpeza de avatares antigos). */
export async function r2ListKeys(prefix: string): Promise<string[]> {
  const cfg = requireR2Config()
  const res = await getClient(cfg).send(
    new ListObjectsV2Command({ Bucket: cfg.bucket, Prefix: normalizeKey(prefix), MaxKeys: 100 }),
  )
  return (res.Contents ?? [])
    .map((o) => o.Key)
    .filter((k): k is string => typeof k === 'string' && k.length > 0)
}

/** Bounded page for durable maintenance queues; failed entries cannot starve later pages. */
export async function r2ListPrivatePage(prefix: string, limit = 4, cursor?: string) {
  const cfg = requirePrivateR2Config()
  const page = await getClient(cfg).send(
    new ListObjectsV2Command({
      Bucket: cfg.bucket,
      Prefix: normalizeKey(prefix),
      MaxKeys: Math.max(1, Math.min(100, limit)),
      ContinuationToken: cursor,
    }),
  )
  return {
    keys: (page.Contents ?? []).flatMap((entry) => (entry.Key ? [entry.Key] : [])),
    cursor: page.IsTruncated ? page.NextContinuationToken : undefined,
  }
}

/** Apaga objetos do bucket PÚBLICO em lote (limpeza de avatares antigos). */
export async function r2DeleteObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return
  const cfg = requireR2Config()
  await createR2ObjectStore(getClient(cfg), cfg.bucket).deleteObjects(keys)
}

/** Objeto do bucket privado em STREAM — consuma OU bufferize (`bufferFromStream`). */
export interface R2PrivateObject {
  body: ReadableStream<Uint8Array>
  contentType: string | null
  /** Tamanho declarado — decide buffer (marca d'água) vs stream direto. */
  contentLength: number | null
}

/**
 * Abre um objeto do bucket PRIVADO (materiais didáticos) como STREAM para a
 * rota autenticada de download. Quem decide bufferizar é o caller (só os
 * formatos marcáveis precisam — office/zip de até 100MB seguem em stream,
 * sem materializar o arquivo inteiro em memória).
 */
export async function r2GetObjectPrivate(key: string): Promise<R2PrivateObject> {
  const cfg = requirePrivateR2Config()
  const normalized = normalizeKey(key)
  try {
    const res = await getClient(cfg).send(
      new GetObjectCommand({ Bucket: cfg.bucket, Key: normalized }),
    )
    if (!res.Body) throw new Error('Objeto sem corpo')
    return {
      body: res.Body.transformToWebStream() as ReadableStream<Uint8Array>,
      contentType: res.ContentType ?? null,
      contentLength: typeof res.ContentLength === 'number' ? res.ContentLength : null,
    }
  } catch (error) {
    const name = storageErrorName(error)
    if (name === 'NotFound' || name === 'NoSuchKey' || name === '404') {
      throw new PrivateObjectNotFoundError('Arquivo privado não encontrado.')
    }
    throw privateStorageFailure('get', 'Falha ao buscar o arquivo no armazenamento.', error)
  }
}

/**
 * Materializa um stream em Buffer (SÓ p/ aplicar marca d'água). `maxBytes` é um
 * teto DEFENSIVO: o caller já escolhe pelo Content-Length do HEAD, mas um HEAD
 * sem `Content-Length` (ou que MENTE) faria bufferizar um objeto sem limite na
 * memória da réplica única (OOM). Com o teto, o excedente ABORTA o stream e lança
 * — o caller cai no `mediaErrorResponse` (503) em vez de derrubar o host.
 */
export async function bufferFromStream(
  stream: ReadableStream<Uint8Array>,
  maxBytes?: number,
): Promise<Buffer> {
  if (maxBytes === undefined) {
    return Buffer.from(await new Response(stream).arrayBuffer())
  }
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new Error(`Objeto excede o teto de ${maxBytes} bytes para marca d'água.`)
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks)
}

/** Metadados de um objeto do bucket PRIVADO sem abrir o corpo (HEAD). */
export interface R2PrivateHead {
  contentType: string | null
  contentLength: number | null
  /**
   * ETag do objeto (sem aspas). Identifica a VERSÃO do arquivo: o admin regrava
   * um material substituído na MESMA key, então qualquer cache derivado (PDF
   * marcado por aluno) precisa entrar com o ETag, senão serve a versão antiga.
   */
  etag: string | null
}

/** HEAD no bucket privado — null se o objeto não existe (decide cache/caminho). */
export async function r2HeadObjectPrivate(key: string): Promise<R2PrivateHead | null> {
  const cfg = requirePrivateR2Config()
  const normalized = normalizeKey(key)
  try {
    const res = await getClient(cfg).send(
      new HeadObjectCommand({ Bucket: cfg.bucket, Key: normalized }),
    )
    return {
      contentType: res.ContentType ?? null,
      contentLength: typeof res.ContentLength === 'number' ? res.ContentLength : null,
      etag: typeof res.ETag === 'string' ? res.ETag.replace(/^"|"$/g, '') || null : null,
    }
  } catch (error) {
    const name = storageErrorName(error)
    if (name === 'NotFound' || name === 'NoSuchKey' || name === '404') return null
    throw privateStorageFailure('head', 'Falha ao consultar o arquivo no armazenamento.', error)
  }
}

/** Sobe um objeto no bucket PRIVADO (cache de PDFs com marca d'água por aluno). */
export async function r2PutObjectPrivate(input: R2PutObjectInput): Promise<void> {
  await putRestrictedObject(requirePrivateR2Config(), input, false)
}

/** Atomic creation: a concurrent writer or a retained tombstone wins over this PUT. */
export async function r2CreateObjectPrivate(input: R2PutObjectInput): Promise<boolean> {
  return putRestrictedObject(requirePrivateR2Config(), input, true)
}

/** Replace only the exact object whose ownership/content was checked by the caller. */
export async function r2ReplaceObjectPrivate(
  input: R2PutObjectInput,
  etag: string,
): Promise<boolean> {
  const normalized = etag.replace(/^"|"$/g, '')
  if (!normalized || /["\r\n]/.test(normalized)) throw new Error('Versão do objeto inválida.')
  return putRestrictedObject(requirePrivateR2Config(), input, false, `"${normalized}"`)
}

async function putRestrictedObject(
  cfg: R2PrivateConfig,
  input: R2PutObjectInput,
  onlyIfAbsent: boolean,
  etag?: string,
  signal?: AbortSignal,
  failureScope: 'private' | 'ugc' = 'private',
  confirmar?: (versao: string) => void,
): Promise<boolean> {
  const key = normalizeKey(input.key)
  try {
    const gravado = await getClient(cfg).send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
        // Cache HTTP é irrelevante aqui (bucket sem acesso público; a entrega é
        // por URL pré-assinada de TTL curto) — não usar o default público/imutável.
        CacheControl: input.cacheControl ?? 'private, no-store',
        ...(onlyIfAbsent ? { IfNoneMatch: '*' } : {}),
        ...(etag ? { IfMatch: etag } : {}),
      }),
      { abortSignal: signal },
    )
    if (gravado.ETag) confirmar?.(gravado.ETag)
    return true
  } catch (error) {
    if (
      (onlyIfAbsent || etag) &&
      error &&
      typeof error === 'object' &&
      '$metadata' in error &&
      error.$metadata &&
      typeof error.$metadata === 'object' &&
      'httpStatusCode' in error.$metadata &&
      error.$metadata.httpStatusCode === 412
    )
      return false
    if (failureScope === 'ugc') {
      console.error('[r2] putRestrictedObject falhou', { key, error })
      throw new Error('Falha ao gravar o arquivo no armazenamento.', { cause: error })
    }
    throw privateStorageFailure(
      onlyIfAbsent ? 'create' : etag ? 'replace' : 'put',
      'Falha ao gravar o arquivo no armazenamento.',
      error,
    )
  }
}

/**
 * Apaga UM objeto do bucket PRIVADO (limpeza do snapshot jogável `studio/play/<id>.json`
 * quando o post do Mural é APAGADO pela moderação — o `deleted` é terminal). Espelha
 * o `r2DeleteObjects` (público, em lote); aqui é 1 key só.
 */
export async function r2DeleteObjectPrivate(key: string): Promise<void> {
  const cfg = requirePrivateR2Config()
  await getClient(cfg).send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }))
}

/**
 * URL pré-assinada de GET no bucket PRIVADO (TTL curto). É como arquivos GRANDES
 * chegam ao aluno: o browser baixa DIRETO do R2 (rápido, com Range), em vez de
 * arrastar 100MB+ por Next→Railway→Cloudflare — cadeia que segura o arquivo
 * inteiro na memória do servidor enquanto escoa (era a causa do community
 * degradar com poucos downloads simultâneos).
 */
export async function r2PresignGetPrivate(
  key: string,
  opts: {
    expiresInSeconds?: number
    responseContentDisposition?: string
    /** O `Cache-Control` que o R2 devolve na resposta (`response-cache-control`). */
    responseCacheControl?: string
    /**
     * A hora da assinatura (padrão: agora). Assinar sempre com a mesma hora dá o MESMO link,
     * e o cache do navegador, que é pelo endereço, reaproveita o arquivo.
     */
    signingDate?: Date
    /** Separa o cache CORS de apps com origens diferentes, mantendo o link estável dentro do app. */
    browserOrigin?: string
  } = {},
): Promise<string> {
  const cfg = requirePrivateR2Config()
  return getSignedUrl(
    getClient(cfg),
    browserOriginGetCommand(
      new GetObjectCommand({
        Bucket: cfg.bucket,
        Key: normalizeKey(key),
        ResponseContentDisposition: opts.responseContentDisposition,
        ResponseCacheControl: opts.responseCacheControl,
      }),
      opts.browserOrigin,
    ),
    {
      expiresIn: opts.expiresInSeconds ?? 300,
      ...(opts.signingDate ? { signingDate: opts.signingDate } : {}),
    },
  )
}

/** A origem integra a URL ANTES da assinatura; o navegador não reutiliza o CORS de outro app. */
function browserOriginGetCommand(command: GetObjectCommand, origin: string | undefined) {
  if (!origin) return command
  const browserOrigin = new URL(origin).origin
  command.middlewareStack.add(
    (next) => async (args) => {
      const request = args.request
      if (
        !request ||
        typeof request !== 'object' ||
        !('query' in request) ||
        !request.query ||
        typeof request.query !== 'object'
      )
        throw new Error('Requisição de armazenamento sem consulta serializada.')
      request.query = { ...request.query, 'x-sz-origin': browserOrigin }
      return next(args)
    },
    { name: 'browserOriginCacheKey', step: 'build' },
  )
  return command
}

// ── UGC (anexos da comunidade/fórum) ─────────────────────────────────────────
// Bucket PRIVADO próprio. Diferente dos materiais didáticos: NÃO leva marca
// d'água (é conteúdo do próprio aluno) e o upload/download é DIRETO browser↔R2
// (presigned PUT/GET com CORS) — o BFF só assina, o hub autoriza.

interface R2UgcConfig {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
}

function requireUgcR2Config(): R2UgcConfig {
  const env = getEnv()
  if (
    !env.R2_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_UGC_BUCKET
  ) {
    throw new MediaNotConfiguredError(
      'Anexos indisponíveis: configure R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_UGC_BUCKET.',
    )
  }
  return {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_UGC_BUCKET,
  }
}

/**
 * URL pré-assinada de PUT no bucket UGC. ASSINA `Content-Length` e `Content-Type`
 * exatos: o browser PUTa DIRETO no R2 e não consegue subir mais bytes nem outro
 * tipo do que foi autorizado (o tamanho deixa de ser "confiança no cliente"). TTL
 * curto. O arquivo grande nunca toca o Next/gateway (teto de 2MB da borda intacto).
 */
export interface R2PresignUgcPutInput {
  key: string
  contentType: string
  contentLength: number
  expiresInSeconds?: number
  signingDate?: Date
  /** Arquivos por hash: uma URL de envio não pode substituir conteúdo já confirmado. */
  criarUmaVez?: boolean
  /** SHA256 hexadecimal dos bytes enviados, nunca do JSON descomprimido. CORS do bucket UGC deve admitir o cabeçalho. */
  checksumSha256?: string
}
export const UGC_SHA256_CHECKSUM_HEADER = 'x-amz-checksum-sha256'
export function ugcSha256ChecksumBase64(hex: string): string {
  if (!/^[a-f0-9]{64}$/.test(hex)) throw new Error('Checksum SHA256 inválido.')
  return Buffer.from(hex, 'hex').toString('base64')
}
/** Mesmo comando/opções da produção, isolados para prova SigV4 real sem rede ou configuração. */
export function buildUgcPutPresign(bucket: string, input: R2PresignUgcPutInput) {
  const checksum =
    input.checksumSha256 === undefined ? undefined : ugcSha256ChecksumBase64(input.checksumSha256)
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: normalizeKey(input.key),
    ContentType: input.contentType,
    ContentLength: input.contentLength,
    ...(input.criarUmaVez ? { IfNoneMatch: '*' } : {}),
    ...(checksum ? { ChecksumSHA256: checksum } : {}),
  })
  return {
    command,
    options: {
      expiresIn: input.expiresInSeconds ?? 300,
      ...(input.signingDate ? { signingDate: input.signingDate } : {}),
      signableHeaders: new Set([
        'content-type',
        'content-length',
        ...(input.criarUmaVez ? ['if-none-match'] : []),
        ...(checksum ? [UGC_SHA256_CHECKSUM_HEADER] : []),
      ]),
      ...(checksum ? { unhoistableHeaders: new Set([UGC_SHA256_CHECKSUM_HEADER]) } : {}),
    },
  }
}
export async function r2PresignPutUgc(input: R2PresignUgcPutInput): Promise<string> {
  const cfg = requireUgcR2Config(),
    { command, options } = buildUgcPutPresign(cfg.bucket, input)
  return getSignedUrl(getClient(cfg), command, options)
}

/** Leitura autenticada pelo servidor para conferir um upload UGC sem materializar seu corpo. */
export async function r2GetObjectUgc(
  key: string,
  signal?: AbortSignal,
): Promise<R2PrivateObject | null> {
  const cfg = requireUgcR2Config()
  try {
    const r = await getClient(cfg).send(
      new GetObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }),
      { abortSignal: signal },
    )
    if (!r.Body) throw new Error('Objeto sem corpo')
    return {
      body: r.Body.transformToWebStream() as ReadableStream<Uint8Array>,
      contentType: r.ContentType ?? null,
      contentLength: r.ContentLength ?? null,
    }
  } catch (error) {
    const name = error && typeof error === 'object' && 'name' in error ? error.name : null
    if (name === 'NotFound' || name === 'NoSuchKey' || name === '404') return null
    throw new Error('Não consegui ler o arquivo no armazenamento.', { cause: error })
  }
}

/** URL pré-assinada de GET no bucket UGC (TTL curto) — entrega direta browser←R2. */
export async function r2PresignGetUgc(
  key: string,
  opts: {
    expiresInSeconds?: number
    responseContentDisposition?: string
    responseContentType?: string
    /** O `Cache-Control` que o R2 devolve com o arquivo (para o que é guardado por conteúdo). */
    responseCacheControl?: string
    /** A hora da assinatura (padrão: agora). A mesma hora dá o MESMO link, que o navegador reaproveita. */
    signingDate?: Date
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
      ResponseCacheControl: opts.responseCacheControl,
    }),
    {
      expiresIn: opts.expiresInSeconds ?? 300,
      ...(opts.signingDate ? { signingDate: opts.signingDate } : {}),
    },
  )
}

/** Sobe um objeto no bucket UGC (caminho de IMAGEM: o BFF re-encoda antes de subir). */
export async function r2CopyObjectUgc(source: string, destination: string): Promise<void> {
  const cfg = requireUgcR2Config()
  await getClient(cfg).send(
    new CopyObjectCommand({
      Bucket: cfg.bucket,
      CopySource: `${cfg.bucket}/${normalizeKey(source).split('/').map(encodeURIComponent).join('/')}`,
      Key: normalizeKey(destination),
    }),
  )
}

/**
 * Lê uma criação guardada (gzip de JSON). `expectedSha256`: o hash do arquivo comprimido que a
 * leitura TEM de encontrar (a cópia de um desenho causal); bytes diferentes nunca são abertos.
 */
export async function r2ReadCreationJson(key: string, expectedSha256?: string): Promise<unknown> {
  const cfg = requireUgcR2Config()
  const object = await getClient(cfg).send(
    new GetObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }),
  )
  if (!object.Body) throw new Error('O trabalho não está disponível. Atualize a galeria.')
  const compressed = await bufferFromStream(object.Body.transformToWebStream(), 40 * 1024 * 1024)
  if (
    expectedSha256 !== undefined &&
    createHash('sha256').update(compressed).digest('hex') !== expectedSha256
  )
    throw new Error('A cópia não confere com o desenho escolhido. Atualize a galeria.')
  const json = gunzipSync(compressed, { maxOutputLength: 128 * 1024 * 1024 }).toString('utf8')
  return JSON.parse(json)
}

/** The sealed Pinta prefix has no browser PUT. A concurrent seal cannot replace an object. */
export async function r2CreateObjectUgc(
  input: R2PutObjectInput,
  signal?: AbortSignal,
): Promise<boolean> {
  return putRestrictedObject(requireUgcR2Config(), input, true, undefined, signal, 'ugc')
}

export async function r2PutObjectUgc(input: R2PutObjectInput): Promise<void> {
  const cfg = requireUgcR2Config()
  const key = normalizeKey(input.key)
  try {
    await getClient(cfg).send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
        CacheControl: input.cacheControl ?? 'private, max-age=86400',
      }),
    )
  } catch (error) {
    console.error('[r2] putObjectUgc falhou', { key, error })
    throw new Error('Falha ao enviar o anexo para o armazenamento.', { cause: error })
  }
}

/**
 * Apaga UM objeto do bucket UGC. Usado pelo "guardado na sua conta": a cada commit de
 * revisão nova, a revisão ANTERIOR do mesmo item é apagada (best-effort — quem chama
 * engole a falha), para o bucket não crescer a cada autosave. Espelha `r2DeleteObjectPrivate`.
 */
export async function r2DeleteObjectUgc(key: string): Promise<void> {
  const cfg = requireUgcR2Config()
  await getClient(cfg).send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: normalizeKey(key) }))
}

/**
 * Apaga VÁRIOS objetos do bucket UGC de uma vez (até 1000 por comando): o commit de uma
 * revisão com partes solta o manifesto anterior + as partes não referenciadas, e a lixeira
 * solta tudo de um item. Best-effort (quem chama engole a falha).
 */
export async function r2DeleteObjectsUgc(keys: readonly string[]): Promise<void> {
  const cfg = requireUgcR2Config()
  await createR2ObjectStore(getClient(cfg), cfg.bucket).deleteObjects(keys)
}

/**
 * HEAD no bucket UGC: `true` = existe, `false` = 404 definitivo, `null` = não deu para saber
 * (erro de rede/permissão — o chamador decide; o commit das criações segue best-effort).
 */
export async function r2HeadObjectUgc(key: string): Promise<boolean | null> {
  const cfg = requireUgcR2Config()
  return createR2ObjectStore(getClient(cfg), cfg.bucket).head(key)
}

/** Apaga prefixos inteiros e só retorna depois de confirmar uma primeira página vazia. */
export async function r2DeleteUgcPrefixes(prefixes: readonly string[]): Promise<void> {
  const cfg = requireUgcR2Config()
  await createR2ObjectStore(getClient(cfg), cfg.bucket).deletePrefixes(prefixes)
}

/** Operações de objetos compartilhadas por buckets públicos e UGC. */
export function createR2ObjectStore(client: S3Client, bucket: string) {
  const operations = {
    async listFirstPage(prefix: string): Promise<string[]> {
      const page = await client.send(
        new ListObjectsV2Command({ Bucket: bucket, Prefix: normalizeKey(prefix), MaxKeys: 1000 }),
      )
      return (page.Contents ?? []).flatMap((entry) => (entry.Key ? [entry.Key] : []))
    },
    async deleteMany(keys: readonly string[]) {
      const result = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
        }),
      )
      return {
        failedKeys: (result.Errors ?? [])
          .map((entry) => entry.Key)
          .filter((key): key is string => typeof key === 'string'),
      }
    },
    async deleteOne(key: string): Promise<void> {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
    },
    onBatchFailure(error: unknown, keys: readonly string[]): void {
      console.warn('[r2] lote falhou, apagando um a um', { count: keys.length, error })
    },
    onPartialFailure(failedKeys: readonly string[]): void {
      console.warn('[r2] alguns objetos não foram apagados no lote', { failedKeys })
    },
  }
  return {
    async deleteObjects(keys: readonly string[]): Promise<void> {
      await deleteObjectKeysResilient(keys.map(normalizeKey), operations)
    },
    async deletePrefixes(prefixes: readonly string[]): Promise<void> {
      await deleteObjectPrefixes(prefixes.map(normalizeKey), operations)
    },
    async head(key: string): Promise<boolean | null> {
      try {
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: normalizeKey(key) }))
        return true
      } catch (error) {
        const name = (error as { name?: string }).name
        if (name === 'NotFound' || name === 'NoSuchKey' || name === '404') return false
        return null
      }
    },
  }
}

/** O conteúdo e a versão vêm do mesmo GET. Um HEAD separado deixaria uma janela
 * para substituir um disco diferente daquele que o cliente recebeu. */
export async function lerDiscoUgc(key: string, anterior: string | null, limite: number) {
  const cfg = requireUgcR2Config()
  try {
    const r = await getClient(cfg).send(
      new GetObjectCommand({
        Bucket: cfg.bucket,
        Key: normalizeKey(key),
        IfNoneMatch: anterior && anterior !== 'novo' ? anterior : undefined,
      }),
    )
    if (!r.Body || !r.ETag) throw Error('Disco incompleto')
    return {
      versao: r.ETag,
      bytes: await bufferFromStream(
        r.Body.transformToWebStream() as ReadableStream<Uint8Array>,
        limite,
      ),
    }
  } catch (e) {
    const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
    if (status === 304) return null
    if (storageErrorName(e) === 'NoSuchKey')
      return anterior === 'novo' ? null : { versao: 'novo', bytes: null }
    throw e
  }
}
export function gravarDiscoUgc(
  input: R2PutObjectInput,
  versao: string,
  confirmar: (versao: string) => void,
) {
  const novo = versao === 'novo'
  if (!novo && !/^"[a-f0-9-]+"$/i.test(versao)) throw Error('Versão inválida')
  return putRestrictedObject(
    requireUgcR2Config(),
    input,
    novo,
    novo ? undefined : versao,
    undefined,
    'ugc',
    confirmar,
  )
}
