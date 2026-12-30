import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { createHash, createHmac } from 'node:crypto'
import { R2CheckpointStore } from '../../src/infrastructure/storage/r2-checkpoint-store'
import { signSigV4 } from '../../src/infrastructure/storage/s3-sigv4'

/**
 * MP-58: os checkpoints vão ao R2 por `fetch` com a assinatura SigV4 feita pelo serviço (o
 * `S3Client` do Bun 1.3.11 vaza memória nativa). Aqui um servidor S3 falso no loopback confere a
 * assinatura de cada pedido com uma conta independente da do serviço, e responde como o R2:
 * 404 `NoSuchKey` para o objeto que não existe, 5xx e 403 quando falha.
 */

const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex')
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest()
const strict = (value: string) =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  )

describe('a assinatura SigV4 confere com os exemplos da documentação da AWS', () => {
  // "Signature Calculations for the Authorization Header", exemplos GET Object e GET Bucket (S3).
  const credentials = {
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    region: 'us-east-1',
  }
  const empty = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  const now = new Date('2013-05-24T00:00:00Z')

  test('GET Object com Range', () => {
    const headers = signSigV4(
      {
        method: 'GET',
        url: new URL('https://examplebucket.s3.amazonaws.com/test.txt'),
        headers: { range: 'bytes=0-9' },
        payloadSha256: empty,
        now,
      },
      credentials,
    )
    expect(headers['x-amz-date']).toBe('20130524T000000Z')
    expect(headers['x-amz-content-sha256']).toBe(empty)
    expect(headers.authorization).toBe(
      'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41',
    )
  })

  test('GET Bucket (listagem) com a consulta fora de ordem', () => {
    const headers = signSigV4(
      {
        method: 'GET',
        url: new URL('https://examplebucket.s3.amazonaws.com/?prefix=J&max-keys=2'),
        headers: {},
        payloadSha256: empty,
        now,
      },
      credentials,
    )
    expect(headers.authorization).toBe(
      'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7',
    )
  })
})

interface Seen {
  method: string
  path: string
  query: string
  authorization: string
  amzDate: string
  contentSha256: string
  bodySha256: string
  signatureValid: boolean
}

/** O R2 falso: confere a assinatura de cada pedido com a SUA conta (não a do serviço). */
function fakeR2(secretAccessKey: string) {
  const bucket = 'sz-checkpoints'
  const accessKeyId = 'chave-do-teste'
  const objects = new Map<string, Uint8Array<ArrayBuffer>>()
  const seen: Seen[] = []
  /** A próxima resposta forçada (status e código S3), para provar a falha. */
  let failNext: { status: number; code: string } | null = null
  const xmlError = (status: number, code: string) =>
    new Response(`<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code></Error>`, {
      status,
      headers: { 'content-type': 'application/xml' },
    })

  function verify(request: Request, url: URL, body: Uint8Array): Omit<Seen, 'method' | 'path'> {
    const authorization = request.headers.get('authorization') ?? ''
    const amzDate = request.headers.get('x-amz-date') ?? ''
    const contentSha256 = request.headers.get('x-amz-content-sha256') ?? ''
    const match =
      /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/auto\/s3\/aws4_request, SignedHeaders=([a-z0-9;-]+), Signature=([0-9a-f]{64})$/.exec(
        authorization,
      )
    let signatureValid = false
    if (match && match[1] === accessKeyId && amzDate.startsWith(match[2]!)) {
      const signed = match[3]!.split(';')
      const canonicalQuery = url.search
        .slice(1)
        .split('&')
        .filter(Boolean)
        .map((pair) => {
          const [name, value = ''] = pair.split('=')
          return [strict(decodeURIComponent(name!)), strict(decodeURIComponent(value))] as const
        })
        .sort(([a, x], [b, y]) => (a === b ? (x < y ? -1 : 1) : a < b ? -1 : 1))
        .map(([name, value]) => `${name}=${value}`)
        .join('&')
      const canonical = [
        request.method,
        url.pathname,
        canonicalQuery,
        ...signed.map((name) => `${name}:${(request.headers.get(name) ?? '').trim()}`),
        '',
        signed.join(';'),
        contentSha256,
      ].join('\n')
      const scope = `${match[2]}/auto/s3/aws4_request`
      const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n')
      const key = hmac(
        hmac(hmac(hmac(`AWS4${secretAccessKey}`, match[2]!), 'auto'), 's3'),
        'aws4_request',
      )
      signatureValid =
        signed.includes('host') &&
        signed.includes('x-amz-date') &&
        signed.includes('x-amz-content-sha256') &&
        createHmac('sha256', key).update(toSign).digest('hex') === match[4]
    }
    return {
      query: url.search,
      authorization,
      amzDate,
      contentSha256,
      bodySha256: sha256(body),
      signatureValid,
    }
  }

  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const url = new URL(request.url)
      const body = new Uint8Array(await request.arrayBuffer())
      const check = verify(request, url, body)
      seen.push({ method: request.method, path: url.pathname, ...check })
      if (!check.signatureValid) return xmlError(403, 'SignatureDoesNotMatch')
      if (check.contentSha256 !== check.bodySha256)
        return xmlError(400, 'XAmzContentSHA256Mismatch')
      if (failNext) {
        const fail = failNext
        failNext = null
        return xmlError(fail.status, fail.code)
      }
      const [, name, ...rest] = url.pathname.split('/')
      if (name !== bucket) return xmlError(404, 'NoSuchBucket')
      const key = rest.map(decodeURIComponent).join('/')
      if (request.method === 'GET' && !key) {
        const prefix = url.searchParams.get('prefix') ?? ''
        const max = Number(url.searchParams.get('max-keys') ?? 1000)
        const after = url.searchParams.get('continuation-token') ?? ''
        const keys = [...objects.keys()].filter((k) => k.startsWith(prefix) && k > after).sort()
        const page = keys.slice(0, max)
        const truncated = keys.length > page.length
        return new Response(
          [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">',
            `<Name>${bucket}</Name><Prefix>${prefix}</Prefix><KeyCount>${page.length}</KeyCount>`,
            `<MaxKeys>${max}</MaxKeys><IsTruncated>${truncated}</IsTruncated>`,
            truncated
              ? `<NextContinuationToken>${page.at(-1)!.replaceAll('/', '&#47;')}</NextContinuationToken>`
              : '',
            ...page.map((k) => `<Contents><Key>${k}</Key><Size>1</Size></Contents>`),
            '</ListBucketResult>',
          ].join(''),
          { headers: { 'content-type': 'application/xml' } },
        )
      }
      if (request.method === 'PUT') {
        objects.set(key, body)
        return new Response(null, { status: 200, headers: { etag: '"1"' } })
      }
      if (request.method === 'DELETE') {
        objects.delete(key)
        return new Response(null, { status: 204 })
      }
      if (request.method === 'GET') {
        const object = objects.get(key)
        return object ? new Response(object) : xmlError(404, 'NoSuchKey')
      }
      return xmlError(405, 'MethodNotAllowed')
    },
  })
  return {
    endpoint: `http://127.0.0.1:${server.port}`,
    bucket,
    accessKeyId,
    objects,
    seen,
    fail(status: number, code: string) {
      failNext = { status, code }
    },
    stop: () => server.stop(true),
  }
}

describe('R2CheckpointStore por fetch assinado', () => {
  const secretAccessKey = 'segredo-do-teste-0123456789'
  let r2: ReturnType<typeof fakeR2>
  let store: R2CheckpointStore
  const key = 'rooms/0d7c1f0e-1111-4222-8333-444455556666/g1/checkpoint/30-abc'

  beforeAll(() => {
    r2 = fakeR2(secretAccessKey)
  })
  afterAll(() => r2.stop())
  beforeEach(() => {
    r2.objects.clear()
    r2.seen.length = 0
    store = new R2CheckpointStore({
      endpoint: r2.endpoint,
      accountId: 'conta',
      bucket: r2.bucket,
      accessKeyId: r2.accessKeyId,
      secretAccessKey,
    })
  })

  test('PUT assinado com o hash do corpo; GET devolve os mesmos bytes num pedido só', async () => {
    const bytes = new Uint8Array([9, 8, 7, 6, 5, 4, 3, 2, 1])
    await store.put(key, bytes)
    expect([...(await store.get(key))!]).toEqual([...bytes])
    expect(r2.seen.map((item) => `${item.method} ${item.path}`)).toEqual([
      `PUT /${r2.bucket}/${key}`,
      `GET /${r2.bucket}/${key}`,
    ])
    const [put, get] = r2.seen
    for (const item of r2.seen) {
      expect(item.signatureValid).toBe(true)
      expect(item.amzDate).toMatch(/^\d{8}T\d{6}Z$/)
      expect(item.authorization).toStartWith(
        `AWS4-HMAC-SHA256 Credential=${r2.accessKeyId}/${item.amzDate.slice(0, 8)}/auto/s3/aws4_request, `,
      )
    }
    expect(put!.contentSha256).toBe(sha256(bytes))
    expect(get!.contentSha256).toBe(sha256(''))
  })

  test('o corpo enviado é só o pedaço da vista, não o buffer inteiro', async () => {
    const backing = new Uint8Array([0, 0, 1, 2, 3, 0, 0])
    await store.put(key, backing.subarray(2, 5))
    expect([...r2.objects.get(key)!]).toEqual([1, 2, 3])
    expect(r2.seen[0]!.contentSha256).toBe(sha256(new Uint8Array([1, 2, 3])))
  })

  test('objeto ausente (404 NoSuchKey) é null; DELETE assinado apaga', async () => {
    expect(await store.get(key)).toBeNull()
    await store.put(key, new Uint8Array([1]))
    await store.delete(key)
    expect(r2.objects.has(key)).toBe(false)
    expect(await store.get(key)).toBeNull()
    expect(r2.seen.map((item) => item.method)).toEqual(['GET', 'PUT', 'DELETE', 'GET'])
    expect(r2.seen.every((item) => item.signatureValid)).toBe(true)
  })

  test('lista o prefixo pelas páginas da listagem v2, com o token de continuação', async () => {
    const prefix = 'rooms/0d7c1f0e-1111-4222-8333-444455556666/'
    const keys = Array.from({ length: 5 }, (_, i) => `${prefix}g1/journal/${i}`)
    for (const item of keys) await store.put(item, new Uint8Array([1]))
    await store.put('rooms/outra-sala/g1/checkpoint/1', new Uint8Array([1]))
    r2.seen.length = 0
    expect(await store.list(prefix, 100)).toEqual(keys)
    expect(await store.list(prefix, 3)).toEqual(keys.slice(0, 3))
    const lists = r2.seen.filter((item) => item.method === 'GET')
    expect(lists.every((item) => item.signatureValid)).toBe(true)
    expect(lists[0]!.query).toContain('list-type=2')
    expect(lists[0]!.query).toContain(`prefix=${strict(prefix)}`)
  })

  test('a listagem pagina de verdade quando o R2 corta a página', async () => {
    const prefix = 'rooms/0d7c1f0e-1111-4222-8333-444455556666/'
    const keys = Array.from(
      { length: 1205 },
      (_, i) => `${prefix}g1/journal/${String(i).padStart(5, '0')}`,
    )
    for (const item of keys) r2.objects.set(item, new Uint8Array([1]))
    expect(await store.list(prefix, 5000)).toEqual(keys)
    const lists = r2.seen.filter((item) => item.method === 'GET')
    expect(lists).toHaveLength(2)
    expect(lists[1]!.query).toContain('continuation-token=')
    expect(lists.every((item) => item.signatureValid)).toBe(true)
  })

  test('5xx, 403 e o bucket que não existe chegam como erro (nunca como ausência)', async () => {
    r2.fail(500, 'InternalError')
    await expect(store.put(key, new Uint8Array([1]))).rejects.toMatchObject({
      status: 500,
      code: 'InternalError',
    })
    r2.fail(503, 'SlowDown')
    await expect(store.get(key)).rejects.toMatchObject({ status: 503, code: 'SlowDown' })
    r2.fail(500, 'InternalError')
    await expect(store.delete(key)).rejects.toMatchObject({ status: 500 })
    r2.fail(500, 'InternalError')
    await expect(store.list('rooms/x/', 10)).rejects.toMatchObject({ status: 500 })
    r2.fail(403, 'AccessDenied')
    await expect(store.get(key)).rejects.toMatchObject({ status: 403, code: 'AccessDenied' })

    const otherBucket = new R2CheckpointStore({
      endpoint: r2.endpoint,
      accountId: 'conta',
      bucket: 'bucket-que-nao-existe',
      accessKeyId: r2.accessKeyId,
      secretAccessKey,
    })
    await expect(otherBucket.get(key)).rejects.toMatchObject({ status: 404, code: 'NoSuchBucket' })
  })

  test('com o segredo errado o R2 recusa a assinatura e o erro sobe', async () => {
    const wrong = new R2CheckpointStore({
      endpoint: r2.endpoint,
      accountId: 'conta',
      bucket: r2.bucket,
      accessKeyId: r2.accessKeyId,
      secretAccessKey: 'x'.repeat(40),
    })
    await expect(wrong.put(key, new Uint8Array([1]))).rejects.toMatchObject({
      status: 403,
      code: 'SignatureDoesNotMatch',
    })
    expect(r2.objects.size).toBe(0)
    // A mensagem não leva credencial nem assinatura.
    const error = await wrong.get(key).catch((caught: unknown) => caught as Error)
    expect(String(error)).not.toContain('x'.repeat(40))
    expect(String(error)).not.toContain('Signature=')
  })

  test('chave inválida é recusada antes de qualquer pedido', async () => {
    await expect(store.put('../fora', new Uint8Array([1]))).rejects.toThrow()
    await expect(store.get('Rooms/Maiuscula')).rejects.toThrow()
    expect(r2.seen).toHaveLength(0)
  })
})
