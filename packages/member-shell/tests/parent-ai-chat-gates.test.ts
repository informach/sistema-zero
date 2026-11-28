import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar as portas.
mock.module('server-only', () => ({}))

const { parentAllowsAiChat } = await import('../src/lib/kids-journey-access')
const { aiQuotaMessage, consumeAiQuota, consumeAiQuotaStrict } = await import(
  '../src/server/ai-quota'
)

// Chave dos pais da conversa com o Zappy (Famílias e Escolas, lote 2): as portas de IA do BFF a
// conferem sem mexer nas conquistas da Jornada.

describe('chave dos pais nas portas de IA', () => {
  test('só aiChat falso desliga; members antigo (sem o campo) segue liberado', () => {
    expect(parentAllowsAiChat({ parentControls: { aiChat: false } })).toBe(false)
    expect(parentAllowsAiChat({ parentControls: { aiChat: true } })).toBe(true)
    expect(parentAllowsAiChat({})).toBe(true)
    expect(parentAllowsAiChat(null)).toBe(true)
  })

  test('a recusa dos pais no consumo vira o escopo próprio, com a frase dos pais', async () => {
    const members = {
      aiUsageConsume: async () => ({
        status: 200,
        body: { allowed: false, scope: 'parent', usedDay: 0, usedMonth: 0 },
      }),
    }
    const loose = await consumeAiQuota(members as never, 'studio-describe')
    const strict = await consumeAiQuotaStrict(members as never, 'studio-describe')
    expect(loose).toMatchObject({ allowed: false, scope: 'parent' })
    expect(strict).toMatchObject({ allowed: false, scope: 'parent' })
    expect(aiQuotaMessage('parent')).toContain('Seus responsáveis desligaram')
    expect(aiQuotaMessage('day')).toContain('Amanhã')
  })
})
