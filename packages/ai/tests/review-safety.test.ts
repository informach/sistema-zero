import { expect, test } from 'bun:test'
import { aiCompleteRequestSchema, aiTranscribeRequestSchema } from '@sistemazero/ai-contracts'
import type { ReserveInput, SettingsRecord } from '../src/domain/ports'
import {
  baseEnv,
  FakeGateway,
  MemoryLedger,
  MemorySettingsStore,
  makeEngine,
  ok,
  QA_ADMIN_ID,
  QA_STAFF_ID,
  qaAuthority,
} from './fakes'

const request = () =>
  aiCompleteRequestSchema.parse({
    use: 'marketing',
    messages: [{ role: 'user', content: 'QA' }],
    maxOutputTokens: 500,
  })

test('a failed durable reservation never sends either platform or family-funded AI', async () => {
  class OfflineLedger extends MemoryLedger {
    override async reserve(_input: ReserveInput): ReturnType<MemoryLedger['reserve']> {
      throw new Error('QA unavailable')
    }
  }
  for (const family of [false, true]) {
    const gateway = new FakeGateway({
      'openai:gpt-4.1': () => ok('must not send'),
      'openrouter:openai/gpt-4.1': () => ok('must not send'),
    })
    const { engine } = makeEngine({ gateway, ledger: new OfflineLedger() })
    const command = request()
    if (family)
      command.credential = { provider: 'openrouter', apiKey: 'qa-key-never-a-real-provider-key' }
    const result = await engine.complete(command, 'marketing')
    expect(result.ok).toBe(false)
    expect(gateway.textCalls).toHaveLength(0)
  }
})

test('an unknown model price cannot reserve zero under a finite platform budget', async () => {
  const env = baseEnv({
    defaultOrder: ['openrouter'],
    limits: { openai: null, anthropic: null, openrouter: 0.01 },
  })
  env.slugs.marketing = ['vendor/unknown-price']
  const gateway = new FakeGateway({
    'openrouter:vendor/unknown-price': () => ok('must not send', { reportedCostUsd: 0.1 }),
  })
  const { engine } = makeEngine({ gateway, env })
  expect((await engine.complete(request(), 'marketing')).ok).toBe(false)
  expect(gateway.textCalls).toHaveLength(0)
})

test('invalid saved controls never reset the platform to unlimited enabled defaults', async () => {
  const store = new MemorySettingsStore()
  store.record = {
    document: { defaultOrder: [] },
    updatedAt: new Date(),
    updatedBy: 'qa-admin',
    version: 1,
  }
  const { settings } = makeEngine({ gateway: new FakeGateway(), store })
  await expect(settings.current()).rejects.toThrow()
})

test('a cold settings outage never pretends that no administrative controls exist', async () => {
  class OfflineSettings extends MemorySettingsStore {
    override async read(): Promise<SettingsRecord | null> {
      throw new Error('QA unavailable')
    }
  }
  const { settings } = makeEngine({ gateway: new FakeGateway(), store: new OfflineSettings() })
  await expect(settings.current()).rejects.toThrow()
})

test('an earlier in-flight settings read cannot overwrite a newly saved disable', async () => {
  const reached = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  class PausedRead extends MemorySettingsStore {
    first = true
    override async read() {
      const old = this.record
      if (this.first) {
        this.first = false
        reached.resolve()
        await release.promise
      }
      return old
    }
  }
  const store = new PausedRead(),
    { settings } = makeEngine({ gateway: new FakeGateway(), store })
  const loading = settings.current()
  await reached.promise
  const disabled = settings.defaults()
  disabled.providers.openai.enabled = false
  await settings.save(
    disabled,
    QA_ADMIN_ID,
    0,
    await qaAuthority('settings_write', { settings: disabled, expectedVersion: 0 }),
  )
  release.resolve()
  expect((await loading).settings.providers.openai.enabled).toBe(false)
  expect((await settings.current()).settings.providers.openai.enabled).toBe(false)
})

test('an unexpected post-dispatch failure remains uncertain and obeys no-fallback', async () => {
  const gateway = new FakeGateway({
    'openai:gpt-4.1': () => {
      throw new Error('QA private provider body')
    },
    'openrouter:openai/gpt-4.1': () => ok('must not fall back'),
  })
  const { engine, ledger } = makeEngine({ gateway })
  const command = request()
  command.fallbackOnUncertain = false
  const result = await engine.complete(command, 'marketing')
  expect(result.ok).toBe(false)
  expect(!result.ok && result.certainty).toBe('uncertain')
  expect(ledger.calls[0]?.status).toBe('uncertain')
  expect(gateway.textCalls).toHaveLength(1)
})

test('an invalid audio request does not send the same invalid audio to another provider', async () => {
  const gateway = new FakeGateway(
    {},
    {
      'openai:gpt-transcribe': () => ({
        kind: 'error',
        reason: 'invalid_request',
        certainty: 'rejected',
      }),
      'openai:gpt-4o-mini-transcribe': () => ({
        kind: 'ok',
        text: 'must not send',
        durationSeconds: 1,
      }),
    },
  )
  const { engine } = makeEngine({ gateway })
  const result = await engine.transcribe(
    aiTranscribeRequestSchema.parse({
      audioBase64: Buffer.from('qa audio').toString('base64'),
      format: 'webm',
    }),
    'member-shell',
  )
  expect(result.ok).toBe(false)
  expect(!result.ok && result.kind).toBe('invalid_request')
  expect(gateway.audioCalls).toHaveLength(1)
})

test('a stale settings save cannot reactivate a provider disabled by a concurrent admin', async () => {
  const { settings } = makeEngine({ gateway: new FakeGateway() })
  const stale = settings.defaults(),
    disabled = settings.defaults()
  disabled.providers.openai.enabled = false
  await settings.save(
    disabled,
    QA_ADMIN_ID,
    0,
    await qaAuthority('settings_write', { settings: disabled, expectedVersion: 0 }),
  )
  await expect(
    settings.save(
      stale,
      QA_STAFF_ID,
      0,
      await qaAuthority('settings_write', { settings: stale, expectedVersion: 0 }, QA_STAFF_ID),
    ),
  ).rejects.toThrow()
  expect((await settings.current()).settings.providers.openai.enabled).toBe(false)
  expect((await settings.current()).version).toBe(1)
})

test('a reservation that returns after the original request deadline never dispatches', async () => {
  const start = Date.now()
  let clock = start
  class LateLedger extends MemoryLedger {
    override async reserve(input: ReserveInput) {
      const result = await super.reserve(input)
      clock = start + 6000
      return result
    }
  }
  const gateway = new FakeGateway({
    'openai:gpt-4.1': () => ok('must not send'),
    'openrouter:openai/gpt-4.1': () => ok('must not send'),
  })
  const { engine, ledger } = makeEngine({
    gateway,
    ledger: new LateLedger(),
    now: () => new Date(clock),
  })
  const command = request()
  command.timeoutMs = 5000
  expect((await engine.complete(command, 'marketing')).ok).toBe(false)
  expect(gateway.textCalls).toHaveLength(0)
  expect(ledger.calls[0]?.status).toBe('rejected')
})

test('missing audio duration never turns compressed-byte estimation into a confirmed charge', async () => {
  const env = baseEnv({ defaultOrder: ['openai'] })
  env.slugs.voice = ['openai/gpt-4o-mini-transcribe']
  const gateway = new FakeGateway(
    {},
    { 'openai:gpt-4o-mini-transcribe': () => ({ kind: 'ok', text: 'QA', durationSeconds: null }) },
  )
  const { engine, ledger } = makeEngine({ gateway, env })
  const result = await engine.transcribe(
    aiTranscribeRequestSchema.parse({
      audioBase64: Buffer.from('qa compressed bytes').toString('base64'),
      format: 'webm',
    }),
    'member-shell',
  )
  expect(result.ok).toBe(true)
  expect(result.ok && result.costUsd).toBeNull()
  expect(result.attempts.at(-1)?.certainty).toBe('uncertain')
  expect(ledger.calls[0]?.status).toBe('uncertain')
  expect(ledger.calls[0]?.estimateMicroUsd).toBeGreaterThan(0)
})

test('reported audio cost confirms exact safe micros without duration or a local price', async () => {
  for (const reportedCostUsd of [0, 0.0123451, 1001.000001]) {
    const env = baseEnv({ defaultOrder: ['openrouter'] })
    env.slugs.voice = ['vendor/qa-transcribe-no-price']
    const gateway = new FakeGateway(
      {},
      {
        'openrouter:vendor/qa-transcribe-no-price': () => ({
          kind: 'ok',
          text: 'QA',
          durationSeconds: null,
          reportedCostUsd,
        }),
      },
    )
    const { engine, ledger } = makeEngine({ gateway, env })
    const result = await engine.transcribe(
      aiTranscribeRequestSchema.parse({
        audioBase64: Buffer.from('qa audio').toString('base64'),
        format: 'webm',
      }),
      'member-shell',
    )
    const micros = Math.ceil(reportedCostUsd * 1_000_000)
    expect(result.ok).toBe(true)
    expect(result.ok && result.costUsd).toBe(micros / 1_000_000)
    expect(result.attempts.at(-1)).toMatchObject({ certainty: 'confirmed', estimated: false })
    expect(ledger.calls[0]?.settle).toMatchObject({
      status: 'confirmed',
      actualMicroUsd: micros,
      estimated: false,
    })
  }
})

test('reported audio cost takes priority over the duration estimate without treating invalid cost as factual', async () => {
  for (const reportedCostUsd of [
    0.02,
    null,
    undefined,
    -1,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER,
  ]) {
    const env = baseEnv({ defaultOrder: ['openai'] })
    env.slugs.voice = ['openai/gpt-4o-mini-transcribe']
    const gateway = new FakeGateway(
      {},
      {
        'openai:gpt-4o-mini-transcribe': () => ({
          kind: 'ok',
          text: 'QA',
          durationSeconds: 60,
          ...(reportedCostUsd === undefined ? {} : { reportedCostUsd }),
        }),
      },
    )
    const { engine, ledger } = makeEngine({ gateway, env })
    const result = await engine.transcribe(
      aiTranscribeRequestSchema.parse({
        audioBase64: Buffer.from('qa audio').toString('base64'),
        format: 'webm',
      }),
      'member-shell',
    )
    const factual = reportedCostUsd === 0.02
    expect(result.ok).toBe(true)
    expect(result.ok && result.costUsd).toBe(factual ? 0.02 : 0.003)
    expect(ledger.calls[0]?.settle).toMatchObject({
      status: 'confirmed',
      actualMicroUsd: factual ? 20000 : 3000,
      estimated: !factual,
    })
  }
})

test('invalid audio duration or overflowing estimates preserve transcription and the uncertain reservation', async () => {
  for (const durationSeconds of [-1, NaN, Infinity, Number.MAX_SAFE_INTEGER, 1e308]) {
    for (const reportedCostUsd of [null, 0.02]) {
      const env = baseEnv({ defaultOrder: ['openai'] })
      env.slugs.voice = ['openai/gpt-4o-mini-transcribe']
      const gateway = new FakeGateway(
        {},
        {
          'openai:gpt-4o-mini-transcribe': () => ({
            kind: 'ok',
            text: 'QA transcription',
            durationSeconds,
            reportedCostUsd,
          }),
        },
      )
      const { engine, ledger } = makeEngine({ gateway, env })
      const result = await engine.transcribe(
        aiTranscribeRequestSchema.parse({
          audioBase64: Buffer.from('qa audio').toString('base64'),
          format: 'webm',
        }),
        'member-shell',
      )
      const factual = reportedCostUsd !== null
      expect(result.ok && result.text).toBe('QA transcription')
      expect(result.ok && result.costUsd).toBe(factual ? 0.02 : null)
      expect(result.attempts.at(-1)).toMatchObject({
        certainty: factual ? 'confirmed' : 'uncertain',
        estimated: false,
      })
      expect(ledger.calls[0]?.settle).toMatchObject({
        status: factual ? 'confirmed' : 'uncertain',
        actualMicroUsd: factual ? 20000 : null,
        estimated: false,
      })
      expect(ledger.calls[0]?.estimateMicroUsd).toBeGreaterThan(0)
      expect(gateway.audioCalls).toHaveLength(1)
    }
  }
})

test('JSON output schema bytes participate in the same platform reservation before dispatch', async () => {
  const env = baseEnv({
    defaultOrder: ['openai'],
    limits: { openai: 0.01, anthropic: null, openrouter: null },
  })
  const gateway = new FakeGateway({ 'openai:gpt-4.1': () => ok('must not send') })
  const { engine } = makeEngine({ gateway, env })
  const command = request()
  command.output = {
    type: 'json',
    name: 'qa',
    schema: {
      type: 'object',
      properties: { value: { type: 'string', description: 'x'.repeat(30000) } },
    },
  }
  expect((await engine.complete(command, 'marketing')).ok).toBe(false)
  expect(gateway.textCalls).toHaveLength(0)
})

test('a family credential honors an exact configured OpenRouter pin and refuses incompatible pins before dispatch', async () => {
  const env = baseEnv()
  env.slugs.marketing = ['openai/gpt-4.1', 'openai/gpt-4o-mini']
  for (const model of ['openai/gpt-4o-mini', 'outside/not-configured', 'gpt-4.1']) {
    const gateway = new FakeGateway({
      'openrouter:openai/gpt-4.1': () => ok('wrong first model'),
      'openrouter:openai/gpt-4o-mini': () => ok('exact model'),
    })
    const { engine } = makeEngine({ gateway, env })
    const command = request()
    command.credential = { provider: 'openrouter', apiKey: 'qa-family-provider-key-never-real' }
    command.pin = { provider: model === 'gpt-4.1' ? 'openai' : 'openrouter', model }
    const result = await engine.complete(command, 'member-shell')
    if (model === 'openai/gpt-4o-mini') {
      expect(result.ok && result.model).toBe(model)
      expect(gateway.textCalls.map((call) => call.model)).toEqual([model])
    } else {
      expect(result.ok).toBe(false)
      expect(gateway.textCalls).toHaveLength(0)
    }
  }
})
