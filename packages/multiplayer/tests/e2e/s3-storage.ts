/**
 * O armazenamento compatível com S3 do ensaio da aula do tablet (`online-stack.ts` com
 * `MP_ONLINE_STACK_SCHOOL_LESSON=1`): o lugar do bucket UGC do R2, onde o Estúdio da aula grava o
 * rascunho do C1 por PUT assinado e de onde o BFF e o serviço de salas leem a cópia.
 *
 * É o VersityGW (gateway S3 em Go, backend POSIX), num contêiner descartável fixado por digest e
 * preso ao loopback. Ele confere a assinatura SigV4 de cada pedido (cabeçalhos, região, validade)
 * como o R2: um endereço assinado trocado ou vencido é recusado de verdade. As credenciais e o
 * bucket são sorteados a cada ensaio.
 *
 * O navegador alcança o bucket pela porta única do app Kids (a política `connect-src 'self'
 * https:` do app só deixa `http:` na mesma origem): o caminho `/<bucket>/...` vai ao contêiner com
 * o MESMO `Host` que foi assinado (`proxy`).
 */

import { createHash, createHmac, randomBytes } from 'node:crypto'
import {
  qualificationDocker as docker,
  prepareQualificationImage,
} from '../../src/qualification/docker'

/** VersityGW v1.12.0 (Docker Hub `versity/versitygw`, o índice multiarquitetura da tag). */
const VERSITYGW_IMAGE =
  'versity/versitygw@sha256:6c597c8e9f7aa4ea25ebc1c414349949d1b385a08eac84705e1ec2a876bb8158'
/** A região que o cliente S3 do member-shell assina (`region: 'auto'`, como o R2). */
const REGION = 'auto'

export interface S3Storage {
  /** A origem do contêiner no loopback (só o servidor do ensaio fala direto com ela). */
  readonly endpoint: string
  readonly bucket: string
  readonly accessKeyId: string
  readonly secretAccessKey: string
  /** Repassa um pedido do navegador ao bucket, com o `Host` assinado e o corpo inteiro. */
  proxy(request: Request, url: URL): Promise<Response>
  stop(): Promise<void>
}

const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex')
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest()

/** Um pedido SigV4 ao contêiner (criar o bucket do ensaio). */
async function signedRequest(
  region: string,
  endpoint: string,
  method: 'PUT' | 'GET',
  path: string,
  credentials: { accessKeyId: string; secretAccessKey: string },
  body = '',
): Promise<Response> {
  const url = new URL(path, endpoint)
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const day = amzDate.slice(0, 8)
  const payload = sha256(body)
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date'
  const canonical = [
    method,
    url.pathname,
    '',
    `host:${url.host}`,
    `x-amz-content-sha256:${payload}`,
    `x-amz-date:${amzDate}`,
    '',
    signedHeaders,
    payload,
  ].join('\n')
  const scope = `${day}/${region}/s3/aws4_request`
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n')
  const key = hmac(
    hmac(hmac(hmac(`AWS4${credentials.secretAccessKey}`, day), region), 's3'),
    'aws4_request',
  )
  const signature = createHmac('sha256', key).update(toSign).digest('hex')
  return fetch(url, {
    method,
    body: body || undefined,
    headers: {
      'x-amz-content-sha256': payload,
      'x-amz-date': amzDate,
      authorization: `AWS4-HMAC-SHA256 Credential=${credentials.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  })
}

/**
 * `region`: a região que o contêiner confere na assinatura. O padrão é a do R2 (`auto`, a do
 * member-shell); a certificação de carga (MP-58) usa `us-east-1`, a que o cliente S3 do Bun assina
 * sem tradução (com `auto`, a assinatura do Bun e a conferida pelo contêiner não batiam).
 */
export async function startS3Storage(options: { region?: string } = {}): Promise<S3Storage> {
  const region = options.region ?? REGION
  await prepareQualificationImage(VERSITYGW_IMAGE)
  const accessKeyId = `ensaio${randomBytes(8).toString('hex')}`
  const secretAccessKey = randomBytes(24).toString('hex')
  const bucket = `sz-ensaio-ugc-${randomBytes(4).toString('hex')}`
  const label = `sistemazero.multiplayer.s3=${bucket}`
  const id = await docker([
    'run',
    '--detach',
    '--rm',
    '--label',
    label,
    '--publish',
    '127.0.0.1::7070',
    VERSITYGW_IMAGE,
    '--access',
    accessKeyId,
    '--secret',
    secretAccessKey,
    '--region',
    region,
    '--port',
    ':7070',
    'posix',
    '/tmp/vgw',
  ])
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('Identidade de contêiner inválida.')
  const stop = async () => {
    await docker(['rm', '--force', id]).catch(() => undefined)
  }
  try {
    const address = await docker(['port', id, '7070/tcp'])
    if (!/^127\.0\.0\.1:\d+$/.test(address))
      throw new Error('O armazenamento precisa ficar restrito ao loopback.')
    const endpoint = `http://${address}`
    const credentials = { accessKeyId, secretAccessKey }
    let created: Response | null = null
    for (let attempt = 0; attempt < 150 && !created; attempt++) {
      // A região do ensaio não é a padrão do S3: o bucket declara a dele (como no R2, `auto`).
      created = await signedRequest(
        region,
        endpoint,
        'PUT',
        `/${bucket}`,
        credentials,
        // No S3, a região padrão (`us-east-1`) não se declara: o corpo vai vazio.
        region === 'us-east-1'
          ? ''
          : `<CreateBucketConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><LocationConstraint>${region}</LocationConstraint></CreateBucketConfiguration>`,
      ).catch(() => null)
      if (!created) await Bun.sleep(200)
    }
    if (!created?.ok)
      throw new Error(
        `O bucket do ensaio não foi criado (${created?.status ?? 'sem resposta'}): ${await created?.text()}`,
      )
    // O bucket existe e a assinatura é conferida: um pedido sem assinatura é recusado.
    const anonymous = await fetch(`${endpoint}/${bucket}?list-type=2`)
    if (anonymous.ok) throw new Error('O armazenamento do ensaio aceitou um pedido sem assinatura.')
    return {
      endpoint,
      bucket,
      accessKeyId,
      secretAccessKey,
      async proxy(request, url) {
        const headers = new Headers()
        for (const [name, value] of request.headers) {
          // Só o que o S3 lê: nada dos cookies nem da página do app vai ao armazenamento.
          if (['cookie', 'origin', 'referer', 'connection'].includes(name)) continue
          headers.set(name, value)
        }
        headers.set('host', url.host)
        const body =
          request.method === 'GET' || request.method === 'HEAD'
            ? undefined
            : new Uint8Array(await request.arrayBuffer())
        const upstream = await fetch(`${endpoint}${url.pathname}${url.search}`, {
          method: request.method,
          headers,
          body,
          redirect: 'manual',
          // Os bytes como o armazenamento mandou: o tamanho e a codificação seguem iguais (o BFF
          // confere o `Content-Length` do objeto, como no R2).
          decompress: false,
        })
        // O corpo inteiro (os objetos do ensaio são pequenos): o tamanho volta exato.
        const bytes =
          request.method === 'HEAD' ? null : new Uint8Array(await upstream.arrayBuffer())
        return new Response(bytes, { status: upstream.status, headers: upstream.headers })
      },
      stop,
    }
  } catch (error) {
    await stop()
    throw error
  }
}
