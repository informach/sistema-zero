import { describe, expect, test } from 'bun:test'
import { PINTA_DELIVERY_UNCERTAIN, sendPintaDelivery } from '../src/lib/pinta-delivery-send'

/**
 * Revisão do C2b: quando o BFF do tablet diz que o confirmar foi enviado e a resposta não veio
 * (`PINTA_DELIVERY_UNCERTAIN`), o bloco do Pinta repete o MESMO pedido e recebe o recibo guardado.
 * Qualquer outra resposta segue como veio, como no envio da família.
 */
const uncertain = { status: 503, code: PINTA_DELIVERY_UNCERTAIN, message: 'x', retryAfterMs: 1000 }

describe('envio do desenho com resultado incerto', () => {
  test('repete o mesmo pedido depois do prazo pedido e devolve o recibo', async () => {
    const waits: number[] = []
    let calls = 0
    const receipt = await sendPintaDelivery(
      async () => {
        calls++
        if (calls === 1) throw uncertain
        return { submittedAt: '2026-12-05T13:00:00.000Z' }
      },
      { wait: async (ms) => void waits.push(ms) },
    )
    expect(receipt).toEqual({ submittedAt: '2026-12-05T13:00:00.000Z' })
    expect([calls, waits]).toEqual([2, [1000]])
  })

  test('outra recusa não repete', async () => {
    const waits: number[] = []
    let calls = 0
    const refusal = { status: 409, code: 'LEARNING_CONFLICT', message: 'Mudou.' }
    let caught: unknown = null
    try {
      await sendPintaDelivery(
        async () => {
          calls++
          throw refusal
        },
        { wait: async (ms) => void waits.push(ms) },
      )
    } catch (error) {
      caught = error
    }
    expect(caught === refusal).toBe(true)
    expect([calls, waits]).toEqual([1, []])
  })

  test('para depois de três tentativas e devolve o estado incerto', async () => {
    const waits: number[] = []
    let calls = 0
    let caught: unknown = null
    try {
      await sendPintaDelivery(
        async () => {
          calls++
          throw { ...uncertain, retryAfterMs: 60_000 }
        },
        { wait: async (ms) => void waits.push(ms) },
      )
    } catch (error) {
      caught = error
    }
    expect((caught as { code?: string } | null)?.code ?? null).toBe(PINTA_DELIVERY_UNCERTAIN)
    // A espera pedida pelo servidor tem teto de 5 s.
    expect([calls, waits]).toEqual([3, [5000, 5000]])
  })
})
