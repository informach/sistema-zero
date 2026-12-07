import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar as portas.
mock.module('server-only', () => ({}))

const { aiChatAllowed, parentAllowsAiChat, schoolAllowsAiChat } = await import(
  '../src/lib/kids-journey-access'
)
const { isStudioZappyAllowed } = await import('../src/server/zappy-access')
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

describe('a regra do Zappy da escola junto da chave dos pais (E6)', () => {
  test('a escola só desliga: sem o campo, segue como antes', () => {
    expect(schoolAllowsAiChat({ schoolControls: { aiChat: false } })).toBe(false)
    expect(schoolAllowsAiChat({ schoolControls: null })).toBe(true)
    expect(schoolAllowsAiChat({})).toBe(true)
    expect(
      aiChatAllowed({ parentControls: { aiChat: true }, schoolControls: { aiChat: false } }),
    ).toBe(false)
    expect(
      aiChatAllowed({ parentControls: { aiChat: false }, schoolControls: { aiChat: true } }),
    ).toBe(false)
    expect(
      aiChatAllowed({ parentControls: { aiChat: true }, schoolControls: { aiChat: true } }),
    ).toBe(true)
  })

  test('o Zappy do Estúdio fecha com a escola desligando, mesmo com a Jornada e os pais deixando', () => {
    const journey = {
      kind: 'staff-preview',
      capabilities: ['ai'],
    } as never
    expect(
      isStudioZappyAllowed({ role: 'customer' }, journey, { parentControls: { aiChat: true } }),
    ).toBe(true)
    expect(
      isStudioZappyAllowed({ role: 'customer' }, journey, {
        parentControls: { aiChat: true },
        schoolControls: { aiChat: false },
      }),
    ).toBe(false)
  })

  test('revisão: a recusa da escola no consumo diz que foi a escola, com a frase do Members', async () => {
    const message = 'Na sua faixa, a escola deixa o Zappy desligado.'
    const members = {
      aiUsageConsume: async () => ({
        status: 200,
        body: { allowed: false, scope: 'school', message, usedDay: 0, usedMonth: 0 },
      }),
    }
    const loose = await consumeAiQuota(members as never, 'studio-describe')
    const strict = await consumeAiQuotaStrict(members as never, 'studio-describe')
    expect(loose).toMatchObject({ allowed: false, scope: 'school', message })
    expect(strict).toMatchObject({ allowed: false, scope: 'school', message })
    expect(aiQuotaMessage('school', message)).toBe(message)
    // Sem a frase (Members antigo), a escola continua sendo quem desligou, nunca os pais.
    expect(aiQuotaMessage('school')).toContain('escola')
    expect(aiQuotaMessage('school').includes('responsáveis')).toBe(false)
  })
})
