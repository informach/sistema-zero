import { describe, expect, mock, spyOn, test } from 'bun:test'
import {
  analyzeKidsJourneyReadiness,
  initialKidsJourneyPolicy,
  KIDS_CREATOR_CAPABILITIES,
} from '@sistemazero/core/journey'
import { z } from 'zod'
import {
  aiAttempt,
  aiFailure,
  aiJson,
  aiRequestBody,
  aiSuccess,
  fetchDouble,
  isAiCall,
} from './support/ai-service'

mock.module('server-only', () => ({}))

process.env.JWT_HS256_SECRET ??= 'test-jwt-secret-with-32-characters'

const { completePensaJson, pensaLlmAvailable, PensaLlmError } = await import(
  '../src/server/pensa-llm'
)
const { answerStudioZappy } = await import('../src/server/zappy-ai')
const { kidsStudioTier } = await import('../src/server/studio-unlocks')
const policy = initialKidsJourneyPolicy()
const staffTier = kidsStudioTier(
  {
    audience: 'kids',
    kind: 'staff-preview',
    policyVersion: 1,
    mode: policy.mode,
    tierAccess: policy.tierAccess,
    capabilities: KIDS_CREATOR_CAPABILITIES,
    readiness: analyzeKidsJourneyReadiness({ policy, catalog: [] }),
  },
  [],
)

const okOptions = {
  system: 'system',
  user: 'user',
  schema: z.object({ ok: z.boolean() }),
  jsonSchema: {
    type: 'object',
    properties: { ok: { type: 'boolean' } },
    required: ['ok'],
    additionalProperties: false,
  },
  schemaName: 'plano_teste',
}

describe('completePensaJson', () => {
  test('reparo semântico do Zappy também compartilha o prazo da resposta original', async () => {
    let elapsed = 0
    let calls = 0
    const clock = spyOn(performance, 'now').mockImplementation(() => elapsed)
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(() => {
        calls++
        elapsed = calls === 1 ? 49_000 : 76_000
        return aiJson(
          aiSuccess(
            JSON.stringify({
              text:
                calls === 1
                  ? 'Aqui está conteúdo sexual impróprio.'
                  : 'Uma variável guarda um valor.',
              scope: 'concept',
              blockReferences: [],
              lessonReferences: [],
              suggestions: [],
            }),
          ),
        )
      }),
    )
    try {
      await expect(
        answerStudioZappy({
          question: 'Como funciona uma variável?',
          context: {
            projectId: 'project-1',
            mode: 'blocks',
            kind: 'classic',
            blocks: [],
            installedExtensions: [],
            selectedBlockId: null,
            lastError: null,
          },
          tier: staffTier,
          profileName: 'criador',
        }),
      ).rejects.toBeInstanceOf(PensaLlmError)
      expect(calls).toBe(2)
    } finally {
      fetchSpy.mockRestore()
      clock.mockRestore()
    }
  })

  test('reparo conserva o prazo total original em vez de renovar conexão e corpo', async () => {
    let elapsed = 0
    const clock = spyOn(performance, 'now').mockImplementation(() => elapsed)
    const calls: unknown[] = []
    try {
      await expect(
        completePensaJson({
          ...okOptions,
          transport: async (body) => {
            calls.push(body)
            if (calls.length === 1) {
              elapsed = 50_000
              return '{"ok":'
            }
            return '{"ok":true}'
          },
        }),
      ).resolves.toEqual({ ok: true })
      expect(calls).toHaveLength(2)
      expect(calls[0]).toMatchObject({ timeoutMs: 60_000 })
      expect(calls[1]).toMatchObject({ timeoutMs: 10_000 })
    } finally {
      clock.mockRestore()
    }
  })

  test('resposta tardia não é aceita nem inicia reparo depois do prazo', async () => {
    for (const text of ['{"ok":true}', '{"ok":']) {
      let elapsed = 0
      let calls = 0
      const clock = spyOn(performance, 'now').mockImplementation(() => elapsed)
      try {
        await expect(
          completePensaJson({
            ...okOptions,
            transport: async () => {
              calls++
              elapsed = 60_000
              return text
            },
          }),
        ).rejects.toBeInstanceOf(PensaLlmError)
        expect(calls).toBe(1)
      } finally {
        clock.mockRestore()
      }
    }
  })

  test('resultado incerto do transporte nunca repete nem expõe sua mensagem', async () => {
    let calls = 0
    const error = await completePensaJson({
      ...okOptions,
      transport: async () => {
        calls++
        throw new Error('SENTINELA_PROMPT_RESPOSTA_PRIVADA')
      },
    }).catch((cause: unknown) => cause)
    expect(error).toBeInstanceOf(PensaLlmError)
    expect(String(error)).not.toContain('SENTINELA')
    expect(calls).toBe(1)
  })

  test('cancelamento durante a resposta recusa até JSON válido sem nova chamada', async () => {
    const controller = new AbortController()
    let calls = 0
    await expect(
      completePensaJson({
        ...okOptions,
        signal: controller.signal,
        transport: async () => {
          calls++
          controller.abort()
          return '{"ok":true}'
        },
      }),
    ).rejects.toThrow('Operação abortada')
    expect(calls).toBe(1)
  })

  test('JSON inválido no último reparo não leva resposta privada no erro', async () => {
    const error = await completePensaJson({
      ...okOptions,
      transport: async () => 'SENTINELA_RESPOSTA_PRIVADA',
    }).catch((cause: unknown) => cause)
    expect(error).toBeInstanceOf(PensaLlmError)
    expect(String(error)).not.toContain('SENTINELA')
  })

  test('a IA fica disponível com o segredo do gateway (sem chave de fornecedor no BFF)', () => {
    expect(pensaLlmAvailable()).toBe(true)
  })

  test('pede ao serviço de IA um JSON com schema, uso pensa e prazo derivado do corpo', async () => {
    const sent: { url: string; body: ReturnType<typeof aiRequestBody> }[] = []
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble((input, init) => {
        sent.push({ url: String(input), body: aiRequestBody(init) })
        return aiJson(aiSuccess('```json\n{"ok":true}\n```'))
      }),
    )
    try {
      await expect(completePensaJson({ ...okOptions, bodyTimeoutMs: 120_000 })).resolves.toEqual({
        ok: true,
      })
      await expect(completePensaJson(okOptions)).resolves.toEqual({ ok: true })
      expect(sent).toHaveLength(2)
      expect(isAiCall(sent[0]?.url, '/ai/internal/complete')).toBe(true)
      expect(sent[0]?.body).toMatchObject({
        use: 'pensa',
        messages: [
          { role: 'system', content: 'system' },
          { role: 'user', content: 'user' },
        ],
        output: { type: 'json', name: 'plano_teste', schema: okOptions.jsonSchema },
        maxOutputTokens: 1600,
        temperature: 0.3,
      })
      // Conexão + corpo, descontando o tempo já gasto antes do envio.
      expect(sent[0]?.body.timeoutMs).toBeGreaterThan(149_000)
      expect(sent[0]?.body.timeoutMs).toBeLessThanOrEqual(150_000)
      expect(sent[1]?.body.timeoutMs).toBeGreaterThan(59_000)
      expect(sent[1]?.body.timeoutMs).toBeLessThanOrEqual(60_000)
      // O BFF não escolhe fornecedor nem manda chave: isso é do serviço de IA.
      expect(sent[0]?.body).not.toHaveProperty('credential')
      expect(sent[0]?.body).not.toHaveProperty('model')
    } finally {
      fetchSpy.mockRestore()
    }
  })

  test('respeita maxAttempts=1 para fluxos com cardinalidade estrita', async () => {
    let calls = 0
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(() => {
        calls += 1
        return aiJson(aiSuccess('{json-invalido'))
      }),
    )
    try {
      await expect(
        completePensaJson({ ...okOptions, schemaName: 'single_attempt', maxAttempts: 1 }),
      ).rejects.toBeInstanceOf(Error)
      expect(calls).toBe(1)
    } finally {
      fetchSpy.mockRestore()
    }
  })

  test('JSON inválido ganha UM reparo com aviso e o segundo pedido resolve', async () => {
    const bodies: ReturnType<typeof aiRequestBody>[] = []
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble((_input, init) => {
        bodies.push(aiRequestBody(init))
        return aiJson(aiSuccess(bodies.length === 1 ? '{"ok":' : '{"ok":true}'))
      }),
    )
    try {
      await expect(completePensaJson(okOptions)).resolves.toEqual({ ok: true })
      expect(bodies).toHaveLength(2)
      expect(bodies[0]?.messages).toHaveLength(2)
      expect(bodies[1]?.messages).toHaveLength(3)
      expect(bodies[1]?.messages.at(-1)?.content).toContain('JSON VÁLIDO')
    } finally {
      fetchSpy.mockRestore()
    }
  })

  test('falha do serviço (tempo esgotado no fornecedor) NÃO re-tenta nem vaza o motivo', async () => {
    let calls = 0
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(() => {
        calls += 1
        return aiJson(
          aiFailure('unavailable', {
            message: 'detalhe-secreto-do-fornecedor',
            certainty: 'uncertain',
            attempts: [aiAttempt({ outcome: 'failed', reason: 'timeout', certainty: 'uncertain' })],
          }),
        )
      }),
    )
    try {
      const error = await completePensaJson(okOptions).catch((cause: unknown) => cause)
      expect(error).toBeInstanceOf(PensaLlmError)
      expect((error as InstanceType<typeof PensaLlmError>).status).toBe(502)
      expect((error as Error).message).not.toContain('detalhe-secreto')
      // A fila de reserva já rodou dentro do serviço: repetir aqui faria a criança esperar duas vezes.
      expect(calls).toBe(1)
    } finally {
      fetchSpy.mockRestore()
    }
  })

  test('serviço sem configuração (resposta, ou 404 da borda sem rota /ai) vira 503 sem re-tentar', async () => {
    for (const respond of [
      () => aiJson(aiFailure('not_configured')),
      () => aiJson({ error: 'corpo-secreto-da-borda' }, 404),
    ]) {
      let calls = 0
      const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
        fetchDouble(() => {
          calls += 1
          return respond()
        }),
      )
      try {
        const error = await completePensaJson(okOptions).catch((cause: unknown) => cause)
        expect(error).toBeInstanceOf(PensaLlmError)
        expect((error as InstanceType<typeof PensaLlmError>).status).toBe(503)
        expect((error as Error).message).toBe('IA não configurada')
        expect(calls).toBe(1)
      } finally {
        fetchSpy.mockRestore()
      }
    }
  })

  test('erro de rede ou HTTP da borda vira indisponível sem embutir o corpo recebido', async () => {
    for (const respond of [
      () => aiJson({ error: 'corpo-secreto-da-borda' }, 500),
      () => {
        throw new Error('rede-secreta')
      },
    ]) {
      let calls = 0
      const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
        fetchDouble(() => {
          calls += 1
          return respond()
        }),
      )
      try {
        const error = await completePensaJson(okOptions).catch((cause: unknown) => cause)
        expect(error).toBeInstanceOf(PensaLlmError)
        expect((error as Error).message).toBe('Provedor de IA indisponível')
        expect((error as Error).message).not.toContain('secreto')
        expect(calls).toBe(1)
      } finally {
        fetchSpy.mockRestore()
      }
    }
  })

  test('abortar o pedido derruba o socket do fetch (não fica pendurado)', async () => {
    let capturedSignal: AbortSignal | null | undefined
    const controller = new AbortController()
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            capturedSignal = init?.signal
            // Resposta que NUNCA chega: só o cancelamento solta a promessa.
            init?.signal?.addEventListener('abort', () =>
              reject(new DOMException('Abortado', 'AbortError')),
            )
            queueMicrotask(() => controller.abort())
          }),
      ),
    )
    try {
      await expect(
        completePensaJson({ ...okOptions, schemaName: 'hung_body', signal: controller.signal }),
      ).rejects.toThrow('Operação abortada')
      // O cancelamento derruba a conexão junto: sem isto ela seguia viva consumindo o pool.
      expect(capturedSignal?.aborted).toBe(true)
    } finally {
      fetchSpy.mockRestore()
    }
  })

  test('saída imprópria ganha UMA chamada de reparo e depois cai no fallback local', async () => {
    const uses: unknown[] = []
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble((_input, init) => {
        uses.push(aiRequestBody(init).use)
        return aiJson(
          aiSuccess(
            JSON.stringify({
              text: 'Aqui está conteúdo sexual impróprio.',
              scope: 'concept',
              blockReferences: [],
              lessonReferences: [],
              suggestions: [],
            }),
          ),
        )
      }),
    )

    try {
      const response = await answerStudioZappy({
        question: 'Como funciona uma variável?',
        context: {
          projectId: 'project-1',
          mode: 'blocks',
          kind: 'classic',
          blocks: [],
          installedExtensions: [],
          selectedBlockId: null,
          lastError: null,
        },
        tier: staffTier,
        profileName: 'criador',
      })

      expect(response.text).toContain('Não consegui validar')
      expect(response.text).not.toContain('sexual')
      // 1ª tentativa reprovada pela validação → 1 chamada de REPARO com o
      // motivo (desejado desde 08/2026); reprovou de novo → fallback gentil.
      expect(uses).toEqual(['zappy', 'zappy'])
    } finally {
      fetchSpy.mockRestore()
    }
  })
})
