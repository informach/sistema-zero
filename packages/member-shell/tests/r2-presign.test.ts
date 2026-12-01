import { describe, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))

const { r2PresignGetPrivate, r2PresignPutUgc } = await import('../src/server/r2')

test('GET privado mantém cache no app e separa as origens antes de assinar', async () => {
  const opts = {
    signingDate: new Date('2026-12-01T18:00:00Z'),
    expiresInSeconds: 25200,
    responseCacheControl: 'private, max-age=25200, immutable',
  }
  const key = 'morada/models/a91631cf39b4f56f64b8581b.glb'
  const adult = await r2PresignGetPrivate(key, {
    ...opts,
    browserOrigin: 'https://comunidade.sistemazero.com.br',
  })
  const kids = await r2PresignGetPrivate(key, {
    ...opts,
    browserOrigin: 'https://kids.sistemazero.com.br',
  })
  const again = await r2PresignGetPrivate(key, {
    ...opts,
    browserOrigin: 'https://kids.sistemazero.com.br',
  })
  expect(kids).toBe(again)
  expect(adult).not.toBe(kids)
  const a = new URL(adult).searchParams,
    k = new URL(kids).searchParams
  expect(k.get('x-sz-origin')).toBe('https://kids.sistemazero.com.br')
  expect(a.get('x-sz-origin')).toBe('https://comunidade.sistemazero.com.br')
  expect(a.get('X-Amz-Signature')).not.toBe(k.get('X-Amz-Signature'))
  expect(k.get('X-Amz-Date')).toBe('20261201T180000Z')
  expect(k.get('X-Amz-Expires')).toBe('25200')
  expect(k.get('response-cache-control')).toBe(opts.responseCacheControl)
})

describe('R2 UGC — assinatura de PUT', () => {
  test('assina o tipo e o tamanho exatos exigidos do navegador', async () => {
    const url = await r2PresignPutUgc({
      key: 'creations/perfil/pinta/desenho/1.json.gz',
      contentType: 'application/gzip',
      contentLength: 1234,
      expiresInSeconds: 600,
    })

    const signedHeaders = new URL(url).searchParams.get('X-Amz-SignedHeaders')?.split(';')
    expect(signedHeaders).toContain('content-type')
    expect(signedHeaders).toContain('content-length')
  })
})

test('o ticket causal assina If-None-Match e ancora o prazo na hora da reserva', async () => {
  const url = await r2PresignPutUgc({
    key: 'creations/perfil/pinta/desenho/units/nonce/1.upload.gz',
    contentType: 'application/gzip',
    contentLength: 1234,
    expiresInSeconds: 60,
    signingDate: new Date('2026-11-22T12:00:00Z'),
    criarUmaVez: true,
  })

  const signed = new URL(url).searchParams
  expect(signed.get('X-Amz-SignedHeaders')?.split(';')).toContain('if-none-match')
  expect(signed.get('X-Amz-Date')).toBe('20261122T120000Z')
  expect(signed.get('X-Amz-Expires')).toBe('60')
})
