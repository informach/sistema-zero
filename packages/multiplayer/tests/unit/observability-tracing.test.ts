import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { redact, Tracer } from '../../src/infrastructure/observability/tracing'

describe('MP-54: rastros amostrados, pseudônimos e sem segredo', () => {
  test('fora da amostra não há rastro nenhum', () => {
    const emitted: unknown[] = []
    const tracer = new Tracer({ emit: (...event) => emitted.push(event), random: () => 0.99 })
    expect(tracer.start('room.create', { roomId: randomUUID() })).toBeNull()
    expect(emitted).toHaveLength(0)
  })

  test('na amostra, o id real nunca sai: só o pseudônimo estável do processo', () => {
    const emitted: { event: string; details: Record<string, unknown> }[] = []
    const tracer = new Tracer({
      emit: (event, details) => emitted.push({ event, details }),
      random: () => 0,
    })
    const roomId = randomUUID()
    const profileId = randomUUID()
    tracer.start('room.create', { roomId, profileId })?.end('created', { code: 'OK' })
    tracer.start('room.create', { roomId: roomId.toUpperCase() })?.end('refused')
    const text = JSON.stringify(emitted)
    expect(text).not.toContain(roomId)
    expect(text).not.toContain(profileId)
    const [first, second] = emitted.map((item) => item.details.ids as Record<string, string>)
    expect(first?.roomId).toMatch(/^p_[A-Za-z0-9_-]{16}$/)
    expect(second?.roomId).toBe(first?.roomId)
    // Outro processo (outra chave) não casa o mesmo pseudônimo.
    const other = new Tracer({ emit: () => {}, random: () => 0 })
    expect(other.pseudonym(roomId)).not.toBe(first?.roomId)
  })

  test('token, consulta, e-mail, nome e id no texto saem redigidos', () => {
    const id = randomUUID()
    expect(
      redact({
        token: 'abc',
        upgradeTicket: 'xyz',
        url: `https://storage.test/obj?X-Amz-Signature=segredo&id=${id}`,
        detail: `falhou para ana@example.com na sala ${id}`,
        profileName: 'Ana',
        nested: { authorization: 'Bearer x', code: 'CAPACITY_REACHED' },
        list: [id],
        count: 3,
      }),
    ).toEqual({
      token: '[redacted]',
      upgradeTicket: '[redacted]',
      url: 'https://storage.test/obj',
      detail: 'falhou para [redacted] na sala [id]',
      profileName: '[redacted]',
      nested: { authorization: '[redacted]', code: 'CAPACITY_REACHED' },
      list: '[redacted]',
      count: 3,
    })
  })
})
