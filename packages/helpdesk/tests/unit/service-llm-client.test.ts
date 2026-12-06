import { describe, expect, it } from 'bun:test'
import { AI_USES, type AiCompleteResult, type AiStatusView } from '@sistemazero/ai-contracts'
import { type AiSender, createAiClient } from '@sistemazero/ai-contracts/client'
import type { AiAttemptView } from '@sistemazero/helpdesk-contracts'
import { z } from 'zod'
import { LlmError } from '../../src/domain/ports/llm-client.port'
import { ServiceLlmClient } from '../../src/infrastructure/gateways/ai/service-llm-client'

const schema = z.object({ reply: z.string() })
const attempt = (over: Partial<AiCompleteResult['attempts'][number]> = {}) => ({
  provider: 'anthropic' as const,
  model: 'claude-sonnet-4-5',
  outcome: 'completed' as const,
  reason: null,
  certainty: 'confirmed' as const,
  costUsd: 0.002,
  estimated: true,
  inputTokens: 100,
  outputTokens: 20,
  generationId: null,
  durationMs: 5,
  ...over,
})
const ok = (text: string, attempts = [attempt()]): AiCompleteResult => ({
  ok: true,
  text,
  provider: 'anthropic',
  model: 'claude-sonnet-4-5',
  generationId: null,
  inputTokens: 100,
  outputTokens: 20,
  costUsd: 0.002,
  certainty: 'confirmed',
  attempts,
})
/** Estado do serviço como ele responde: todos os usos, com a fila dada só nos indicados. */
function statusOf(uses: Partial<AiStatusView['uses']>): AiStatusView {
  return {
    uses: Object.fromEntries(
      AI_USES.map((use) => [use, uses[use] ?? { configured: false, chain: [] }]),
    ) as AiStatusView['uses'],
  }
}
const status = statusOf({
  helpdesk: {
    configured: true,
    chain: ['anthropic:claude-sonnet-4-5', 'openrouter:anthropic/claude-sonnet-4.5'],
  },
})

function client(send: AiSender) {
  return new ServiceLlmClient(createAiClient(send), { maxTokens: 1500, timeoutMs: 60_000 })
}

describe('ServiceLlmClient: uso de cada tentativa', () => {
  it('um pedido ao serviço por tentativa, com custo e modelo reais no fim', async () => {
    const events: AiAttemptView[] = []
    const bodies: Record<string, unknown>[] = []
    const llm = client(async ({ path, body }) => {
      if (path === '/ai/internal/status') return { status: 200, body: status }
      bodies.push(body as Record<string, unknown>)
      return { status: 200, body: ok('{"reply":"olá"}') }
    })
    const out = await llm.complete({
      system: 's',
      user: 'u',
      schema,
      label: 'draft',
      temperature: 0,
      onAttempt: async (e) => {
        events.push(e)
      },
    })
    expect(out).toEqual({ reply: 'olá' })
    expect(events.map((e) => e.outcome)).toEqual(['started', 'completed'])
    expect(events[1]).toMatchObject({
      model: 'anthropic:claude-sonnet-4-5',
      costUsd: 0.002,
      inputTokens: 100,
      outputTokens: 20,
    })
    expect(bodies[0]).toMatchObject({
      use: 'helpdesk',
      temperature: 0,
      output: { type: 'json', name: 'draft' },
    })
  })

  it('JSON fora do contrato: reparo com aviso e invalid_output no fim', async () => {
    const events: string[] = []
    let calls = 0
    const llm = client(async () => {
      calls++
      return { status: 200, body: ok('{"outro":1}') }
    })
    const err = await llm
      .complete({
        system: 's',
        user: 'u',
        schema,
        onAttempt: async (e) => void events.push(e.outcome),
      })
      .catch((e) => e)
    expect(err).toBeInstanceOf(LlmError)
    expect((err as LlmError).kind).toBe('invalid_output')
    expect(calls).toBe(2)
    expect(events).toEqual(['started', 'invalid_output', 'started', 'invalid_output'])
  })

  it('falha do serviço não repara e o custo incerto fica desconhecido (nunca grátis)', async () => {
    const events: AiAttemptView[] = []
    const llm = client(async () => ({
      status: 200,
      body: {
        ok: false,
        kind: 'unavailable',
        message: 'fora',
        certainty: 'uncertain',
        attempts: [
          attempt({ outcome: 'failed', reason: 'timeout', certainty: 'uncertain', costUsd: null }),
        ],
      },
    }))
    const err = await llm
      .complete({ system: 's', user: 'u', schema, onAttempt: async (e) => void events.push(e) })
      .catch((e) => e)
    expect((err as LlmError).kind).toBe('unavailable')
    expect(events.at(-1)).toMatchObject({ outcome: 'unavailable', costUsd: null })
  })

  it('não chama o serviço se o prazo vencer durante a reserva', async () => {
    let calls = 0
    const deadline = new Date(Date.now() + 60_000)
    const llm = client(async () => {
      calls++
      return { status: 200, body: ok('{"reply":"x"}') }
    })
    const err = await llm
      .complete({
        system: 's',
        user: 'u',
        schema,
        deadline,
        maxAttempts: 1,
        beforeAttempt: async () => {
          deadline.setTime(0)
        },
      })
      .catch((e) => e)
    expect((err as LlmError).kind).toBe('unavailable')
    expect(calls).toBe(0)
  })

  it('automação fixa o modelo avaliado: o pedido leva só aquele elo', async () => {
    const bodies: Record<string, unknown>[] = []
    const llm = client(async ({ path, body }) => {
      if (path === '/ai/internal/status') return { status: 200, body: status }
      bodies.push(body as Record<string, unknown>)
      return { status: 200, body: ok('{"reply":"ok"}') }
    })
    await llm.complete({ system: 's', user: 'u', schema, pinModel: true })
    expect(bodies[0]?.pin).toEqual({ provider: 'anthropic', model: 'claude-sonnet-4-5' })
    await llm.complete({ system: 's', user: 'u', schema })
    expect(bodies[1]?.pin).toBeUndefined()
  })

  it('identidade do piloto = 1º elo da fila do helpdesk no serviço de IA', async () => {
    const llm = client(async () => ({ status: 200, body: status }))
    expect(llm.modelIdentity()).toBeNull()
    expect(await llm.loadIdentity()).toBe('anthropic:claude-sonnet-4-5')
    expect(llm.modelIdentity()).toBe('anthropic:claude-sonnet-4-5')
  })
})
