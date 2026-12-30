/**
 * MP-58: um "R2 falso" local para a carga: um servidor HTTP que fala o pedaço da API S3 que o
 * `R2CheckpointStore` usa (PUT, GET, DELETE e a listagem v2 por prefixo, no estilo de caminho; o
 * HEAD ficou do cliente antigo). O nó fala com ele pelo MESMO `R2CheckpointStore` (`fetch` com a
 * assinatura SigV4) que fala com o R2 em produção; só o endereço muda. Nenhum custo no R2 de
 * verdade. A assinatura não é conferida aqui (o ensaio não prova credencial; a assinatura é provada
 * contra o VersityGW em `tests/integration/r2-checkpoint-store-versitygw.test.ts`).
 *
 * O contêiner VersityGW foi a primeira escolha da carga, mas o `S3Client` do Bun 1.3.11 (o cliente
 * de antes) recebeu `ConnectionClosed` dele em todo pedido (runs do recibo da MP-58); o servidor
 * próprio tira essa variável da medição e segue o mesmo nas comparações de memória.
 */
export interface FakeR2 {
  endpoint: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  /** Pedidos recebidos por método (a carga confere contra os contadores do nó). */
  requests: Record<string, number>
  stop(): void
}

const xmlEscape = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function startFakeR2(): FakeR2 {
  const bucket = 'sz-carga'
  const objects = new Map<string, Uint8Array<ArrayBuffer>>()
  const requests: Record<string, number> = {}
  const notFound = () =>
    new Response(
      '<?xml version="1.0" encoding="UTF-8"?><Error><Code>NoSuchKey</Code><Message>não existe</Message></Error>',
      { status: 404, headers: { 'content-type': 'application/xml' } },
    )
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const url = new URL(request.url)
      requests[request.method] = (requests[request.method] ?? 0) + 1
      const [, name, ...rest] = url.pathname.split('/')
      if (name !== bucket) return new Response('bucket desconhecido', { status: 404 })
      const key = decodeURIComponent(rest.join('/'))
      if (request.method === 'GET' && !key && url.searchParams.get('list-type') === '2') {
        const prefix = url.searchParams.get('prefix') ?? ''
        const max = Number(url.searchParams.get('max-keys') ?? 1000)
        const after = url.searchParams.get('continuation-token') ?? ''
        const keys = [...objects.keys()]
          .filter((item) => item.startsWith(prefix) && item > after)
          .sort()
        const page = keys.slice(0, max)
        const truncated = keys.length > page.length
        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">',
          `<Name>${bucket}</Name><Prefix>${xmlEscape(prefix)}</Prefix><KeyCount>${page.length}</KeyCount>`,
          `<MaxKeys>${max}</MaxKeys><IsTruncated>${truncated}</IsTruncated>`,
          truncated
            ? `<NextContinuationToken>${xmlEscape(page.at(-1)!)}</NextContinuationToken>`
            : '',
          ...page.map(
            (item) =>
              `<Contents><Key>${xmlEscape(item)}</Key><Size>${objects.get(item)?.byteLength ?? 0}</Size></Contents>`,
          ),
          '</ListBucketResult>',
        ].join('')
        return new Response(body, { headers: { 'content-type': 'application/xml' } })
      }
      if (!key) return new Response('sem chave', { status: 400 })
      if (request.method === 'PUT') {
        objects.set(key, new Uint8Array(await request.arrayBuffer()))
        return new Response(null, { status: 200, headers: { etag: `"${objects.size}"` } })
      }
      if (request.method === 'DELETE') {
        objects.delete(key)
        return new Response(null, { status: 204 })
      }
      const object = objects.get(key)
      if (!object)
        return request.method === 'HEAD' ? new Response(null, { status: 404 }) : notFound()
      const headers = {
        'content-length': String(object.byteLength),
        'content-type': 'application/octet-stream',
        etag: '"1"',
        'last-modified': new Date(0).toUTCString(),
      }
      if (request.method === 'HEAD') return new Response(null, { status: 200, headers })
      if (request.method === 'GET') return new Response(object, { status: 200, headers })
      return new Response('método', { status: 405 })
    },
  })
  return {
    endpoint: `http://127.0.0.1:${server.port}`,
    bucket,
    accessKeyId: 'carga',
    secretAccessKey: 'carga-sem-segredo',
    requests,
    stop: () => server.stop(true),
  }
}
