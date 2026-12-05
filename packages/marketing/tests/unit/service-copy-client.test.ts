import { describe, expect, test } from 'bun:test'
import type { AiCompleteResult } from '@sistemazero/ai-contracts'
import { type AiSender, createAiClient } from '@sistemazero/ai-contracts/client'
import { z } from 'zod'
import { AiCopyError } from '../../src/infrastructure/gateways/ai/ai-copy.port'
import { ServiceAiCopyClient } from '../../src/infrastructure/gateways/ai/service-copy-client'

const Caption = z.object({ caption: z.string(), hashtags: z.array(z.string()).default([]) })

const success = (text: string): AiCompleteResult => ({
  ok: true,
  text,
  provider: 'openai',
  model: 'gpt-4.1',
  generationId: null,
  inputTokens: 10,
  outputTokens: 5,
  costUsd: 0.0001,
  certainty: 'confirmed',
  attempts: [],
})

function client(send: AiSender) {
  return new ServiceAiCopyClient(createAiClient(send), { maxTokens: 900, timeoutMs: 30_000 })
}

describe('ServiceAiCopyClient', () => {
  test('pede ao serviço de IA o uso marketing com o JSON Schema do Zod', async () => {
    const bodies: Record<string, unknown>[] = []
    const copy = client(async ({ path, body }) => {
      if (path === '/ai/internal/status')
        return { status: 200, body: { uses: { marketing: { configured: true, chain: [] } } } }
      bodies.push(body as Record<string, unknown>)
      return { status: 200, body: success('{"caption":"Olá","hashtags":["robo"]}') }
    })
    const out = await copy.complete({
      system: 's',
      user: 'u',
      schema: Caption,
      schemaName: 'marketing_caption',
    })
    expect(out).toEqual({ caption: 'Olá', hashtags: ['robo'] })
    expect(bodies[0]).toMatchObject({
      use: 'marketing',
      maxOutputTokens: 900,
      temperature: 0.5,
      timeoutMs: 30_000,
      output: { type: 'json', name: 'marketing_caption' },
    })
  })

  test('JSON cortado: um reparo e depois invalid_output', async () => {
    let calls = 0
    const copy = client(async () => {
      calls++
      return { status: 200, body: success('{"caption": "cortad') }
    })
    const err = await copy
      .complete({ system: 's', user: 'u', schema: Caption, schemaName: 'x' })
      .catch((e) => e)
    expect(err).toBeInstanceOf(AiCopyError)
    expect((err as AiCopyError).kind).toBe('invalid_output')
    expect(calls).toBe(2)
  })

  test('serviço sem fornecedor = not_configured; fora do ar = unavailable', async () => {
    const notConfigured = client(async () => ({
      status: 200,
      body: {
        ok: false,
        kind: 'not_configured',
        message: 'x',
        certainty: 'rejected',
        attempts: [],
      },
    }))
    const e1 = await notConfigured
      .complete({ system: 's', user: 'u', schema: Caption, schemaName: 'x' })
      .catch((e) => e)
    expect((e1 as AiCopyError).kind).toBe('not_configured')

    const down = client(async () => {
      throw new Error('ECONNREFUSED')
    })
    const e2 = await down
      .complete({ system: 's', user: 'u', schema: Caption, schemaName: 'x' })
      .catch((e) => e)
    expect((e2 as AiCopyError).kind).toBe('unavailable')
  })

  test('sem HMAC do marketing: desligada; com HMAC, segue o status do serviço', async () => {
    expect(new ServiceAiCopyClient(null, { maxTokens: 1, timeoutMs: 1 }).isConfigured()).toBe(false)
    const copy = client(async () => ({
      status: 200,
      body: { uses: { marketing: { configured: false, chain: [] } } },
    }))
    expect(copy.isConfigured()).toBe(true)
    await new Promise((r) => setTimeout(r, 5))
    expect(copy.isConfigured()).toBe(false)
  })
})
