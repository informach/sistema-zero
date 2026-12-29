/** SigV4/SDK reais, credenciais sintéticas e zero rede/env. Não qualifica configuração CORS do R2. */
import { expect, mock, test } from 'bun:test'
import { S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

mock.module('server-only', () => ({}))
const { buildUgcPutPresign, ugcSha256ChecksumBase64 } = await import('../src/server/r2')
let networkCalls = 0
const client = new S3Client({
  region: 'auto',
  endpoint: 'https://fixture.invalid',
  credentials: { accessKeyId: 'fixture-access', secretAccessKey: 'fixture-secret-only' },
  requestHandler: {
    async handle() {
      networkCalls++
      throw new Error('Rede não permitida nesta prova.')
    },
  },
})
const input = {
  key: 'subject-creations/v1/adult_account/creations/adult/qa/molda/obra/1.json.gz',
  contentType: 'application/gzip',
  contentLength: 123,
  criarUmaVez: true,
  signingDate: new Date('2027-05-01T12:00:00Z'),
  expiresInSeconds: 600,
}
test('SDK assina checksum gzip como cabeçalho, comprimento, tipo e If-None-Match, sem checksum na query', async () => {
  const sha = 'ab'.repeat(32),
    first = buildUgcPutPresign('ugc-fixture', { ...input, checksumSha256: sha }),
    url = new URL(await getSignedUrl(client, first.command, first.options)),
    signed = url.searchParams.get('X-Amz-SignedHeaders')?.split(';')
  expect(first.command.input.ChecksumSHA256).toBe(Buffer.from(sha, 'hex').toString('base64'))
  expect(first.command.input.IfNoneMatch).toBe('*')
  for (const header of ['content-type', 'content-length', 'if-none-match', 'x-amz-checksum-sha256'])
    expect(signed).toContain(header)
  expect(url.searchParams.get('x-amz-checksum-sha256')).toBeNull()
  expect(url.searchParams.get('X-Amz-Expires')).toBe('600')
  const changed = buildUgcPutPresign('ugc-fixture', { ...input, checksumSha256: 'cd'.repeat(32) }),
    other = new URL(await getSignedUrl(client, changed.command, changed.options))
  expect(url.searchParams.get('X-Amz-Signature')).not.toBe(
    other.searchParams.get('X-Amz-Signature'),
  )
  expect(networkCalls).toBe(0)
})
test('HEX inválido ou injeção de cabeçalho não chega ao SDK; ausência preserva comando legado', async () => {
  for (const sha of ['', 'a'.repeat(63), 'gg'.repeat(32), `${'ab'.repeat(32)}\r\nx-malicious: sim`])
    expect(() => buildUgcPutPresign('ugc-fixture', { ...input, checksumSha256: sha })).toThrow(
      'Checksum SHA256 inválido.',
    )
  expect(ugcSha256ChecksumBase64('00'.repeat(32))).toBe(Buffer.alloc(32).toString('base64'))
  const old = buildUgcPutPresign('ugc-fixture', input),
    url = new URL(await getSignedUrl(client, old.command, old.options))
  expect(old.command.input.ChecksumSHA256).toBeUndefined()
  expect(url.searchParams.get('X-Amz-SignedHeaders')?.split(';')).not.toContain(
    'x-amz-checksum-sha256',
  )
  expect(networkCalls).toBe(0)
})
