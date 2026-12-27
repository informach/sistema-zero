import { describe, expect, test } from 'bun:test'
import { createHmac, randomBytes } from 'node:crypto'
import { isValidKeyRing, KEY_RING_LEGACY, parseKeyRing, ringPurposeKey } from './key-ring'

const LEGACY = 'token-interno-de-teste-sala-0001'
const entry = (id: string, bytes = 32) => `${id}:${randomBytes(bytes).toString('base64')}`

describe('MP-59: anel de chaves com kid', () => {
  test('sem a variável, o anel é só a chave de antes; sem as duas, nada assina', () => {
    const ring = parseKeyRing(undefined, LEGACY)
    expect(ring?.signer.id).toBeNull()
    expect(ring?.keys).toHaveLength(1)
    expect(parseKeyRing('  ', LEGACY)?.signer.id).toBeNull()
    expect(parseKeyRing(undefined, undefined)).toBeNull()
  })

  test('a primeira assina, todas conferem; legado entra em qualquer posição', () => {
    const ring = parseKeyRing(`${entry('k-2')}, ${KEY_RING_LEGACY} ,${entry('k_1')}`, LEGACY)
    expect(ring?.signer.id).toBe('k-2')
    expect(ring?.keys.map((key) => key.id)).toEqual(['k-2', null, 'k_1'])
    expect(ring?.find(null)?.secret.toString('utf8')).toBe(LEGACY)
    expect(ring?.find('k_1')).not.toBeNull()
    expect(ring?.find('k-3')).toBeNull()
    // Sem `legado`, o formato de antes não confere mais.
    expect(parseKeyRing(entry('k-2'), LEGACY)?.find(null)).toBeNull()
  })

  test('formato inválido recusa, sem repetir o valor da chave na mensagem', () => {
    const secret = randomBytes(32).toString('base64')
    const bad = [
      `k1:${randomBytes(31).toString('base64')}`,
      'k1:nao base64!',
      `k1:${secret},k1:${secret}`,
      `${KEY_RING_LEGACY},${KEY_RING_LEGACY}`,
      `:${secret}`,
      `k.1:${secret}`,
      `${KEY_RING_LEGACY}:${secret}`,
      `k1:${secret},`,
    ]
    for (const raw of bad) {
      expect(isValidKeyRing(raw, LEGACY)).toBe(false)
      try {
        parseKeyRing(raw, LEGACY)
      } catch (error) {
        expect(String(error)).not.toContain(secret)
      }
    }
    // `legado` sem o segredo de antes não vale.
    expect(isValidKeyRing(KEY_RING_LEGACY, undefined)).toBe(false)
    // base64url também vale.
    expect(isValidKeyRing(`k1:${randomBytes(48).toString('base64url')}`, undefined)).toBe(true)
  })

  test('a chave de antes deriva os mesmos bytes de sempre; cada kid e finalidade, uma chave', () => {
    const ring = parseKeyRing(`${entry('a')},${entry('b')},${KEY_RING_LEGACY}`, LEGACY)
    if (!ring) throw new Error('anel')
    const before = createHmac('sha256', LEGACY)
      .update('sistemazero/multiplayer/upgrade-ticket/v1')
      .digest()
    const legacy = ring.find(null)
    if (!legacy) throw new Error('legado')
    expect(ringPurposeKey(legacy, 'upgrade-ticket').equals(before)).toBe(true)
    const keys = ring.keys.flatMap((key) =>
      ['upgrade-ticket', 'upgrade-proof', 'node-registry'].map((purpose) =>
        ringPurposeKey(key, purpose).toString('hex'),
      ),
    )
    expect(new Set(keys).size).toBe(keys.length)
  })
})
