import { describe, expect, test } from 'bun:test'
import {
  type AiSettings,
  aiCompleteRequestSchema,
  aiTranscribeRequestSchema,
} from '@sistemazero/ai-contracts'
import type { SettingsService } from '../src/application/settings.service'
import {
  baseEnv,
  FakeGateway,
  MemoryLedger,
  MemoryPauses,
  MemorySettingsStore,
  makeEngine,
  ok,
  QA_ADMIN_ID,
  qaAuthority,
} from './fakes'

const saveSettings = async (settings: SettingsService, document: AiSettings, version: number) =>
  settings.save(
    document,
    QA_ADMIN_ID,
    version,
    await qaAuthority('settings_write', { settings: document, expectedVersion: version }),
  )

const request = (over: Record<string, unknown> = {}) =>
  aiCompleteRequestSchema.parse({
    use: 'marketing',
    messages: [
      { role: 'system', content: 'Você escreve legendas.' },
      { role: 'user', content: 'Uma legenda sobre robôs.' },
    ],
    maxOutputTokens: 500,
    ...over,
  })

describe('fila padrão: mesmo modelo, OpenAI direto e OpenRouter de reserva', () => {
  test('usa a OpenAI direto e calcula o custo pela tabela', async () => {
    const gateway = new FakeGateway({ 'openai:gpt-4.1': () => ok('legenda') })
    const { engine, ledger } = makeEngine({ gateway })
    const result = await engine.complete(request(), 'marketing')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.provider).toBe('openai')
    expect(result.model).toBe('gpt-4.1')
    // 1000 × US$ 2/M + 500 × US$ 8/M = US$ 0,006
    expect(result.costUsd).toBeCloseTo(0.006, 9)
    expect(result.attempts[0]?.estimated).toBe(true)
    expect(result.certainty).toBe('confirmed')
    expect(ledger.calls[0]?.status).toBe('confirmed')
    expect(ledger.calls[0]?.settle?.actualMicroUsd).toBe(6000)
  })

  test('sem crédito na OpenAI: pausa a OpenAI e cai para o mesmo modelo no OpenRouter', async () => {
    const gateway = new FakeGateway({
      'openai:gpt-4.1': () => ({
        kind: 'error',
        reason: 'quota',
        certainty: 'rejected',
        status: 429,
      }),
      'openrouter:openai/gpt-4.1': () =>
        ok('legenda', { reportedCostUsd: 0.0123, generationId: 'gen-abc' }),
    })
    const { engine, pauses } = makeEngine({ gateway })
    const result = await engine.complete(request(), 'marketing')
    expect(result.ok && result.provider).toBe('openrouter')
    if (!result.ok) return
    expect(result.costUsd).toBeCloseTo(0.0123, 9)
    expect(result.attempts[result.attempts.length - 1]?.estimated).toBe(false)
    expect(result.generationId).toBe('gen-abc')
    expect(pauses.pauses.map((p) => [p.provider, p.reason])).toEqual([['openai', 'quota']])

    // Próximo pedido: a OpenAI fica fora da fila (pausada), sem nova chamada a ela.
    gateway.textCalls.length = 0
    const again = await engine.complete(request(), 'marketing')
    expect(again.ok && again.provider).toBe('openrouter')
    expect(gateway.textCalls.map((c) => c.provider)).toEqual(['openrouter'])
    expect(again.attempts[0]).toMatchObject({
      provider: 'openai',
      outcome: 'skipped',
      reason: 'paused',
    })
  })

  test('429 comum e 5xx também caem para o próximo; 400 não', async () => {
    const limited = new FakeGateway({
      'openai:gpt-4.1': () => ({ kind: 'error', reason: 'rate_limit', certainty: 'rejected' }),
      'openrouter:openai/gpt-4.1': () => ok('ok'),
    })
    expect((await makeEngine({ gateway: limited }).engine.complete(request(), 'm')).ok).toBe(true)

    const broken = new FakeGateway({
      'openai:gpt-4.1': () => ({ kind: 'error', reason: 'invalid_request', certainty: 'rejected' }),
      'openrouter:openai/gpt-4.1': () => ok('não devia chegar'),
    })
    const result = await makeEngine({ gateway: broken }).engine.complete(request(), 'm')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.kind).toBe('invalid_request')
    expect(broken.textCalls).toHaveLength(1)
  })

  test('incerto não cai para o próximo quando o pedido desliga (Estúdio)', async () => {
    const gateway = new FakeGateway({
      'openai:gpt-4.1-mini': () => ({ kind: 'error', reason: 'timeout', certainty: 'uncertain' }),
      'openrouter:openai/gpt-4.1-mini': () => ok('não devia chegar'),
    })
    const { engine, ledger } = makeEngine({ gateway })
    const result = await engine.complete(
      request({ use: 'zappy', fallbackOnUncertain: false }),
      'member-shell',
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.certainty).toBe('uncertain')
    expect(gateway.textCalls).toHaveLength(1)
    expect(ledger.calls[0]?.status).toBe('uncertain')
  })

  test('incerto cai para o próximo quando o pedido deixa (padrão)', async () => {
    const gateway = new FakeGateway({
      'openai:gpt-4.1': () => ({ kind: 'error', reason: 'timeout', certainty: 'uncertain' }),
      'openrouter:openai/gpt-4.1': () => ok('ok'),
    })
    const result = await makeEngine({ gateway }).engine.complete(request(), 'm')
    expect(result.ok && result.provider).toBe('openrouter')
  })

  test('sem nenhuma chave: "não configurado"', async () => {
    const gateway = new FakeGateway()
    const { engine } = makeEngine({ gateway, keys: { openai: '', anthropic: '', openrouter: '' } })
    const result = await engine.complete(request(), 'm')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.kind).toBe('not_configured')
    expect(gateway.textCalls).toHaveLength(0)
  })

  test('prazo curto demais para o 1º elo: indisponível, nunca "não configurado"', async () => {
    const gateway = new FakeGateway({ 'openai:gpt-4.1': () => ok('não chega') })
    const result = await makeEngine({ gateway }).engine.complete(request({ timeoutMs: 1_000 }), 'm')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.kind).toBe('unavailable')
    expect(gateway.textCalls).toHaveLength(0)
  })

  test('helpdesk com slug da Anthropic vai direto na Anthropic com o nome dela', async () => {
    const gateway = new FakeGateway({ 'anthropic:claude-sonnet-4-5': () => ok('rascunho') })
    const result = await makeEngine({ gateway }).engine.complete(
      request({ use: 'helpdesk' }),
      'helpdesk',
    )
    expect(result.ok && `${result.provider}:${result.model}`).toBe('anthropic:claude-sonnet-4-5')
  })
})

describe('teto mensal por fornecedor', () => {
  test('acima do teto, o fornecedor é pulado e a fila segue', async () => {
    const gateway = new FakeGateway({
      'openai:gpt-4.1': () => ok('caro'),
      'openrouter:openai/gpt-4.1': () => ok('reserva', { reportedCostUsd: 0.001 }),
    })
    const ledger = new MemoryLedger()
    const { engine } = makeEngine({
      gateway,
      ledger,
      env: baseEnv({ limits: { openai: 0.01, anthropic: null, openrouter: null } }),
    })
    // 1º pedido: estimativa cabe no teto de US$ 0,01 e gasta US$ 0,006.
    const first = await engine.complete(request(), 'm')
    expect(first.ok && first.provider).toBe('openai')
    // 2º: 0,006 gastos + estimativa > 0,01 → OpenAI pulada.
    const second = await engine.complete(request(), 'm')
    expect(second.ok && second.provider).toBe('openrouter')
    if (!second.ok) return
    expect(second.attempts[0]).toMatchObject({
      provider: 'openai',
      outcome: 'skipped',
      reason: 'ceiling',
    })
  })

  test('reserva aberta (em andamento) conta no teto', async () => {
    let release: () => void = () => {}
    const slow = new Promise<void>((r) => {
      release = r
    })
    const gateway = new FakeGateway({
      'openai:gpt-4.1': async () => {
        await slow
        return ok('lento')
      },
      'openrouter:openai/gpt-4.1': () => ok('reserva', { reportedCostUsd: 0.001 }),
    })
    const { engine } = makeEngine({
      gateway,
      env: baseEnv({ limits: { openai: 0.006, anthropic: null, openrouter: null } }),
    })
    const pending = engine.complete(request(), 'm')
    await new Promise((r) => setTimeout(r, 5))
    const parallel = await engine.complete(request(), 'm')
    expect(parallel.ok && parallel.provider).toBe('openrouter')
    release()
    expect((await pending).ok).toBe(true)
  })
})

describe('Estúdio (uso que cobra das famílias)', () => {
  test('modelo direto sem preço conhecido não entra; o OpenRouter entra', async () => {
    const env = baseEnv()
    env.slugs.zappy = ['openai/modelo-sem-preco']
    const gateway = new FakeGateway({
      'openai:modelo-sem-preco': () => ok('não devia chegar'),
      'openrouter:openai/modelo-sem-preco': () => ok('ok', { reportedCostUsd: 0.002 }),
    })
    const result = await makeEngine({ gateway, env }).engine.complete(
      request({ use: 'zappy' }),
      'member-shell',
    )
    expect(result.ok && result.provider).toBe('openrouter')
    if (!result.ok) return
    expect(result.attempts[0]).toMatchObject({ provider: 'openai', reason: 'no_price' })
  })

  test('elo acima do teto de preço do pedido é pulado; o teto vai ao OpenRouter', async () => {
    const env = baseEnv()
    env.slugs.zappy = ['openai/gpt-4.1']
    const gateway = new FakeGateway({
      'openai:gpt-4.1': () => ok('caro'),
      'openrouter:openai/gpt-4.1': () => ok('ok', { reportedCostUsd: 0.001 }),
    })
    const result = await makeEngine({ gateway, env }).engine.complete(
      request({ use: 'zappy', priceCaps: { prompt: 1, completion: 4 } }),
      'member-shell',
    )
    // gpt-4.1 custa 2/8 > teto 1/4 nos dois caminhos (o OpenRouter também tem preço na tabela).
    expect(result.ok).toBe(false)
    expect(gateway.textCalls).toHaveLength(0)

    const cheap = baseEnv()
    cheap.slugs.zappy = ['openai/gpt-4o-mini']
    const g2 = new FakeGateway({ 'openai:gpt-4o-mini': () => ok('barato') })
    const r2 = await makeEngine({ gateway: g2, env: cheap }).engine.complete(
      request({ use: 'zappy', priceCaps: { prompt: 1, completion: 4 } }),
      'member-shell',
    )
    expect(r2.ok && r2.provider).toBe('openai')
    expect(g2.textCalls[0]?.priceCaps).toBeUndefined()
  })

  test('chave do responsável: só OpenRouter com a chave dele, fora do teto e sem pausa', async () => {
    const gateway = new FakeGateway({
      'openrouter:openai/gpt-4.1-mini': (call) =>
        call.apiKey === 'sk-or-familia-1234567890'
          ? ok('ok', { reportedCostUsd: 0.01 })
          : ok('chave errada'),
    })
    const ledger = new MemoryLedger()
    const pauses = new MemoryPauses()
    pauses.pauses.push({
      provider: 'openrouter',
      reason: 'quota',
      until: new Date(Date.now() + 60_000),
    })
    const { engine } = makeEngine({
      gateway,
      ledger,
      pauses,
      env: baseEnv({ limits: { openai: null, anthropic: null, openrouter: 0 } }),
    })
    const result = await engine.complete(
      request({
        use: 'zappy',
        credential: { provider: 'openrouter', apiKey: 'sk-or-familia-1234567890' },
      }),
      'member-shell',
    )
    expect(result.ok && result.text).toBe('ok')
    expect(gateway.textCalls.map((c) => c.provider)).toEqual(['openrouter'])
    expect(ledger.calls[0]?.funding).toBe('family')
  })
})

describe('configuração do Admin', () => {
  test('ordem padrão e ordem/modelo por uso vencem as variáveis', async () => {
    const gateway = new FakeGateway({
      'anthropic:claude-haiku-4-5': () => ok('claude'),
      'openai:gpt-4.1': () => ok('openai'),
    })
    const { engine, settings } = makeEngine({ gateway })
    const doc: AiSettings = structuredClone(settings.defaults())
    doc.defaultOrder = ['anthropic', 'openai', 'openrouter']
    doc.uses.marketing = {
      order: null,
      models: { openai: null, anthropic: ['claude-haiku-4-5'], openrouter: null },
    }
    await saveSettings(settings, doc, 0)
    const result = await engine.complete(request(), 'm')
    expect(result.ok && result.text).toBe('claude')

    doc.uses.marketing.order = ['openai']
    await saveSettings(settings, doc, 1)
    const custom = await engine.complete(request(), 'm')
    expect(custom.ok && custom.text).toBe('openai')
  })

  test('fornecedor desligado sai da fila', async () => {
    const gateway = new FakeGateway({ 'openrouter:openai/gpt-4.1': () => ok('reserva') })
    const { engine, settings } = makeEngine({ gateway })
    const doc = structuredClone(settings.defaults())
    doc.providers.openai.enabled = false
    await saveSettings(settings, doc, 0)
    const result = await engine.complete(request(), 'm')
    expect(result.ok && result.provider).toBe('openrouter')
    if (!result.ok) return
    expect(result.attempts[0]).toMatchObject({ provider: 'openai', reason: 'disabled' })
  })

  test('configuração inválida é recusada', async () => {
    const { settings } = makeEngine({ gateway: new FakeGateway() })
    const doc = structuredClone(settings.defaults())
    doc.defaultOrder = ['openai', 'openai']
    await expect(saveSettings(settings, doc, 0)).rejects.toThrow('Configuração inválida')
  })

  test('status mostra a fila que vale em cada uso', async () => {
    const { engine } = makeEngine({ gateway: new FakeGateway(), keys: { anthropic: '' } })
    const status = await engine.status()
    expect(status.uses.marketing).toEqual({
      configured: true,
      chain: ['openai:gpt-4.1', 'openrouter:openai/gpt-4.1'],
    })
    expect(status.uses.helpdesk.chain).toEqual(['openrouter:anthropic/claude-sonnet-4.5'])
  })
})

describe('correções da revisão', () => {
  test('a configuração salva no Admin vale depois de reiniciar (nova instância lendo o banco)', async () => {
    const gateway = new FakeGateway({ 'openrouter:openai/gpt-4.1': () => ok('reserva') })
    const store = new MemorySettingsStore()
    const first = makeEngine({ gateway, store })
    const doc = structuredClone(first.settings.defaults())
    doc.providers.openai.enabled = false
    doc.providers.openai.monthlyLimitUsd = 50
    await saveSettings(first.settings, doc, 0)
    // Outra réplica (ou o mesmo serviço depois do deploy): só o banco.
    const restarted = makeEngine({ gateway, store })
    const snap = await restarted.settings.current()
    expect(snap.settings.providers.openai).toMatchObject({ enabled: false, monthlyLimitUsd: 50 })
    expect(snap.updatedBy).toBe(QA_ADMIN_ID)
    const result = await restarted.engine.complete(request(), 'm')
    expect(result.ok && result.provider).toBe('openrouter')
  })

  test('elo fixo: só ele, sem reserva; elo fora da fila = não configurado', async () => {
    const gateway = new FakeGateway({
      'anthropic:claude-sonnet-4-5': () => ({
        kind: 'error',
        reason: 'unavailable',
        certainty: 'rejected',
      }),
      'openrouter:anthropic/claude-sonnet-4.5': () => ok('não devia chegar'),
    })
    const { engine } = makeEngine({ gateway })
    const pinned = await engine.complete(
      request({ use: 'helpdesk', pin: { provider: 'anthropic', model: 'claude-sonnet-4-5' } }),
      'helpdesk',
    )
    expect(pinned.ok).toBe(false)
    expect(gateway.textCalls.map((c) => c.provider)).toEqual(['anthropic'])
    const outside = await engine.complete(
      request({ use: 'helpdesk', pin: { provider: 'openai', model: 'gpt-4.1' } }),
      'helpdesk',
    )
    expect(outside.ok === false && outside.kind).toBe('not_configured')
  })

  test('chave do responsável funciona mesmo com o OpenRouter fora da fila do uso', async () => {
    const gateway = new FakeGateway({
      'openrouter:openai/gpt-4.1-mini': () => ok('ok', { reportedCostUsd: 0.001 }),
    })
    const { engine, settings } = makeEngine({ gateway })
    const doc = structuredClone(settings.defaults())
    doc.uses.zappy = { order: null, models: { openai: null, anthropic: null, openrouter: [] } }
    await saveSettings(settings, doc, 0)
    const result = await engine.complete(
      request({
        use: 'zappy',
        credential: { provider: 'openrouter', apiKey: 'sk-or-familia-1234567890' },
      }),
      'member-shell',
    )
    expect(result.ok && result.text).toBe('ok')
  })

  test('pausa não muda a fila do status (identidade do piloto do helpdesk)', async () => {
    const pauses = new MemoryPauses()
    pauses.pauses.push({
      provider: 'anthropic',
      reason: 'quota',
      until: new Date(Date.now() + 60_000),
    })
    const { engine } = makeEngine({ gateway: new FakeGateway(), pauses })
    expect((await engine.status()).uses.helpdesk.chain[0]).toBe('anthropic:claude-sonnet-4-5')
  })
})

describe('transcrição', () => {
  test('vocabulário em keywords só no 1º modelo; a reserva recebe o prompt próprio', async () => {
    const gateway = new FakeGateway(
      {},
      {
        'openai:gpt-transcribe': () => ({
          kind: 'error',
          reason: 'unavailable',
          certainty: 'rejected',
        }),
        'openai:gpt-4o-mini-transcribe': () => ({
          kind: 'ok',
          text: 'olá zappy',
          durationSeconds: 6,
        }),
      },
    )
    const { engine } = makeEngine({ gateway })
    const result = await engine.transcribe(
      aiTranscribeRequestSchema.parse({
        audioBase64: Buffer.from('audio').toString('base64'),
        format: 'webm',
        prompt: 'principal',
        fallbackPrompt: 'reserva com vocabulário',
        keywords: ['Zappy'],
      }),
      'member-shell',
    )
    expect(result.ok && result.text).toBe('olá zappy')
    if (!result.ok) return
    // 6 s × US$ 0,003/min = US$ 0,0003
    expect(result.costUsd).toBeCloseTo(0.0003, 9)
    expect(gateway.audioCalls.map((c) => [c.model, c.prompt, c.keywords])).toEqual([
      ['gpt-transcribe', 'principal', ['Zappy']],
      ['gpt-4o-mini-transcribe', 'reserva com vocabulário', undefined],
    ])
  })

  test('elo da Anthropic na fila da voz é pulado, e a fila segue', async () => {
    const gateway = new FakeGateway(
      {},
      {
        'openai:gpt-transcribe': () => ({ kind: 'ok', text: 'olá', durationSeconds: 3 }),
      },
    )
    const { engine, settings } = makeEngine({ gateway })
    const doc: AiSettings = structuredClone(settings.defaults())
    doc.uses.voice = {
      order: ['anthropic', 'openai'],
      models: { openai: ['gpt-transcribe'], anthropic: ['claude-haiku-4-5'], openrouter: null },
    }
    await saveSettings(settings, doc, 0)
    const result = await engine.transcribe(
      aiTranscribeRequestSchema.parse({
        audioBase64: Buffer.from('audio').toString('base64'),
        format: 'webm',
      }),
      'member-shell',
    )
    expect(result.ok && result.text).toBe('olá')
    if (!result.ok) return
    expect(result.attempts[0]).toMatchObject({ provider: 'anthropic', outcome: 'skipped' })
    expect(gateway.audioCalls.map((c) => c.provider)).toEqual(['openai'])
  })

  test('gpt-transcribe sem duração fica incerto pelo valor estimado (não "sem custo")', async () => {
    const gateway = new FakeGateway(
      {},
      {
        'openai:gpt-transcribe': () => ({ kind: 'ok', text: 'olá', durationSeconds: null }),
      },
    )
    const { engine, ledger } = makeEngine({ gateway })
    const result = await engine.transcribe(
      aiTranscribeRequestSchema.parse({
        audioBase64: Buffer.alloc(24_000).toString('base64'),
        format: 'webm',
      }),
      'member-shell',
    )
    expect(result.ok).toBe(true)
    expect(ledger.calls[0]?.status).toBe('uncertain')
    // 24 000 bytes ÷ 4 000 bytes/s = 6 s × US$ 0,0045/min = 450 micro-USD reservados
    expect(ledger.calls[0]?.estimateMicroUsd).toBe(450)
    expect((await ledger.totals('openai', new Date(0), new Date(8.64e15))).unknownCostCalls).toBe(0)
  })
})
