import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { sha256Base64, sha256Bytes, sha256Hex } from './sha256'

test('SHA-256 mantém os vetores conhecidos, inclusive entrada vazia', () => {
  expect(sha256Hex(new Uint8Array())).toBe(
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  )
  expect(sha256Hex(new TextEncoder().encode('abc'))).toBe(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  )
})

test('padding, bytes binários e recortes mantêm o digest independente do Node', () => {
  for (const length of [1, 31, 55, 56, 63, 64, 65, 119, 120, 127, 128, 129, 4096, 65536]) {
    const backing = Uint8Array.from({ length: length + 13 }, (_, i) => (i * 73 + 251) % 256)
    const bytes = backing.subarray(7, length + 7)
    const original = backing.slice()
    expect(sha256Hex(bytes), `length ${length}`).toBe(
      createHash('sha256').update(bytes).digest('hex'),
    )
    expect(backing).toEqual(original)
  }
})

test('UTF-8 e base64 preservam os hashes de CSP, inclusive Unicode e surrogates', () => {
  for (const text of ['', 'abc', 'Olá, família! 🐢', '\u0000\u00ff', '\ud800', '🌊'.repeat(40000)])
    expect(sha256Base64(text)).toBe(createHash('sha256').update(text).digest('base64'))
})

test('um milhão de bytes coincide com WebCrypto sem reter estado entre chamadas', async () => {
  const bytes = new Uint8Array(1_000_000).fill(97)
  const native = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  expect(sha256Bytes(bytes)).toEqual(native)
  const changed = sha256Bytes(bytes)
  changed.fill(0)
  expect(sha256Bytes(bytes)).toEqual(native)
  expect(sha256Hex(bytes)).toBe('cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0')
})
