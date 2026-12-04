import { expect, test } from 'bun:test'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import { NativeStudioPublicationProofGateway } from '../../src/infrastructure/gateways/native-studio-publication-proof.gateway'
import type { StudioProvenanceHttpOptions } from '../../src/infrastructure/gateways/studio-provenance-http'
import { StudioPublicationProofGateway } from '../../src/infrastructure/gateways/studio-publication-proof.gateway'
import { at, operationId, publicationId, source } from '../fakes/native-publication-fixture'

const requestBody = z.strictObject({
  publicationId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
})
const nativePath = '/hub/internal/studio-publication-native-provenance'
const secret = 'segredo-sintetico-do-transporte-privado'

function options(
  fetchImpl: NonNullable<StudioProvenanceHttpOptions['fetchImpl']>,
): StudioProvenanceHttpOptions {
  return { baseUrl: 'https://hub.example.test', secret, now: () => at, fetchImpl }
}

test('o caminho nativo tem HMAC próprio, corpo mínimo e leitura privada sem redirecionamento', async () => {
  const requests: Request[] = []
  const client = new NativeStudioPublicationProofGateway(
    options(async (url, init) => {
      const request = new Request(url, init)
      requests.push(request)
      const raw = await request.text()
      const body = requestBody.parse(JSON.parse(raw))
      expect(new URL(request.url).pathname).toBe(nativePath)
      expect(body.publicationId).toBe(publicationId)
      expect(request.headers.get('x-signature')).toBe(
        `t=${at / 1000},v1=${signHmac(
          secret,
          canonicalHmacMessage({ method: 'POST', path: nativePath, body: raw }),
          at / 1000,
        )}`,
      )
      expect(request.headers.get('cache-control')).toBe('no-store')
      expect(request.headers.get('authorization')).toBeNull()
      expect(request.redirect).toBe('error')
      return Response.json(
        body.audience === 'kids'
          ? { status: 'available', proof: source() }
          : { status: 'not-found' },
      )
    }),
  )
  expect(await client.read(publicationId)).toEqual(source())
  expect(requests).toHaveLength(2)
})

test('a expansão conserva o endpoint e o corpo da proveniência histórica', async () => {
  const client = new StudioPublicationProofGateway(
    options(async (url, init) => {
      expect(new URL(url).pathname).toBe('/hub/internal/studio-publication-provenance')
      const body = requestBody.parse(JSON.parse(String(init?.body)))
      return Response.json(
        body.audience === 'kids'
          ? { status: 'available', proof: source().publication }
          : { status: 'not-found' },
      )
    }),
  )
  expect(await client.read(publicationId)).toEqual(source().publication)
})

test('ausência explícita não fabrica origem; uma fonte não resolvida impede resposta positiva', async () => {
  const missing = new NativeStudioPublicationProofGateway(
    options(async () => Response.json({ status: 'not-found' })),
  )
  expect(await missing.read(publicationId)).toBeNull()
  const unresolved = new NativeStudioPublicationProofGateway(
    options(async (_, init) => {
      const body = requestBody.parse(JSON.parse(String(init?.body)))
      return Response.json(
        body.audience === 'kids'
          ? { status: 'available', proof: source() }
          : { status: 'unresolved', reason: 'legacy-identity' },
      )
    }),
  )
  await expect(unresolved.read(publicationId)).rejects.toMatchObject({
    reason: 'source-unresolved',
  })
})

test('duas origens, versão antiga ou resposta de outro pedido são recusadas', async () => {
  for (const variant of ['ambiguous', 'legacy', 'audience', 'publication'] as const) {
    const client = new NativeStudioPublicationProofGateway(
      options(async (_, init) => {
        const body = requestBody.parse(JSON.parse(String(init?.body)))
        if (variant === 'ambiguous')
          return Response.json({ status: 'available', proof: source(body.audience === 'adult') })
        if (body.audience === 'adult') return Response.json({ status: 'not-found' })
        const original = source()
        const proof =
          variant === 'legacy'
            ? original.publication
            : variant === 'audience'
              ? source(true)
              : {
                  ...original,
                  publication: { ...original.publication, publicationId: operationId },
                }
        return Response.json({ status: 'available', proof })
      }),
    )
    await expect(client.read(publicationId)).rejects.toMatchObject({ reason: 'source-unresolved' })
  }
})

test('falha HTTP e corpo excessivo nunca usam dado antigo como fallback', async () => {
  const unavailable = new NativeStudioPublicationProofGateway(
    options(async () => new Response('', { status: 503 })),
  )
  await expect(unavailable.read(publicationId)).rejects.toMatchObject({
    reason: 'source-unavailable',
  })
  const excess = new NativeStudioPublicationProofGateway(
    options(async () => new Response(' '.repeat(4097))),
  )
  await expect(excess.read(publicationId)).rejects.toBeInstanceOf(Error)
})

test('a configuração rejeita credenciais na URL e segredo insuficiente', () => {
  const original = options(async () => Response.json({ status: 'not-found' }))
  for (const baseUrl of [
    'file:///local',
    'https://user:password@hub.example.test',
    'https://hub.example.test/path',
    'https://hub.example.test/?token=privado',
  ])
    expect(() => new NativeStudioPublicationProofGateway({ ...original, baseUrl })).toThrow()
  expect(() => new NativeStudioPublicationProofGateway({ ...original, secret: '' })).toThrow()
})
