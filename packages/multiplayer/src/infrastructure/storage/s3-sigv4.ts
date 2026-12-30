import { createHash, createHmac } from 'node:crypto'

/**
 * A assinatura AWS Signature Version 4 dos pedidos à API S3 do R2 (MP-58). Existe porque o
 * `S3Client` do Bun 1.3.11 vaza memória nativa a cada pedido (o soak de 8 h reprovou por isso);
 * os checkpoints vão por `fetch`, e a assinatura é esta. Conferida contra os exemplos da
 * documentação da AWS (`tests/unit/r2-checkpoint-store-sigv4.test.ts`).
 *
 * O caminho e a consulta assinados são os da própria URL, decodificados e codificados de novo no
 * RFC 3986 (o S3 não codifica duas vezes nem normaliza o caminho). Quem monta a URL já a escreve
 * assim, então o que vai na rede é exatamente o que foi assinado.
 */

export interface SigV4Credentials {
  accessKeyId: string
  secretAccessKey: string
  /** No R2 é `auto`. */
  region: string
}

export interface SigV4Request {
  method: string
  url: URL
  /** Cabeçalhos a assinar além de `host`, `x-amz-date` e `x-amz-content-sha256`. */
  headers: Record<string, string>
  /** SHA-256 do corpo em hexadecimal (o do corpo vazio nos pedidos sem corpo). */
  payloadSha256: string
  now: Date
}

const ALGORITHM = 'AWS4-HMAC-SHA256'
const SERVICE = 's3'

export const EMPTY_PAYLOAD_SHA256 = createHash('sha256').update('').digest('hex')

export function sha256Hex(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex')
}

/** `encodeURIComponent` mais o que o RFC 3986 reserva e ele deixa passar (`!'()*`). */
export function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  )
}

function canonicalPath(pathname: string): string {
  return pathname
    .split('/')
    .map((segment) => encodeRfc3986(decodeURIComponent(segment)))
    .join('/')
}

function canonicalQuery(search: string): string {
  return search
    .replace(/^\?/, '')
    .split('&')
    .filter(Boolean)
    .map((pair) => {
      const separator = pair.indexOf('=')
      const name = separator < 0 ? pair : pair.slice(0, separator)
      const value = separator < 0 ? '' : pair.slice(separator + 1)
      return [
        encodeRfc3986(decodeURIComponent(name)),
        encodeRfc3986(decodeURIComponent(value)),
      ] as const
    })
    .sort(([a, x], [b, y]) => (a === b ? compare(x, y) : compare(a, b)))
    .map(([name, value]) => `${name}=${value}`)
    .join('&')
}

/** Ordem por código, a que a assinatura exige (não a do idioma). */
function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest()

/**
 * Devolve os cabeçalhos do pedido: os pedidos em `headers` (em minúsculas), `x-amz-date`,
 * `x-amz-content-sha256` e `authorization`. O `host` é assinado mas não volta: o `fetch` o escreve
 * a partir da mesma URL.
 */
export function signSigV4(
  request: SigV4Request,
  credentials: SigV4Credentials,
): Record<string, string> {
  const amzDate = request.now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const day = amzDate.slice(0, 8)
  const headers: Record<string, string> = {}
  for (const [name, value] of Object.entries(request.headers))
    headers[name.toLowerCase()] = value.trim().replace(/\s+/g, ' ')
  headers['x-amz-date'] = amzDate
  headers['x-amz-content-sha256'] = request.payloadSha256
  const signed = { ...headers, host: request.url.host }
  const names = Object.keys(signed).sort(compare)
  const signedHeaders = names.join(';')
  const canonicalRequest = [
    request.method,
    canonicalPath(request.url.pathname),
    canonicalQuery(request.url.search),
    ...names.map((name) => `${name}:${signed[name as keyof typeof signed]}`),
    '',
    signedHeaders,
    request.payloadSha256,
  ].join('\n')
  const scope = `${day}/${credentials.region}/${SERVICE}/aws4_request`
  const stringToSign = [ALGORITHM, amzDate, scope, sha256Hex(canonicalRequest)].join('\n')
  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${credentials.secretAccessKey}`, day), credentials.region), SERVICE),
    'aws4_request',
  )
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex')
  return {
    ...headers,
    authorization: `${ALGORITHM} Credential=${credentials.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  }
}
