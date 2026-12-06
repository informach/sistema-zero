import { expect, test } from 'bun:test'
import {
  AI_PROVIDERS,
  AI_USES,
  aiSettingsSchema,
  aiSettingsUpdateRequestSchema,
  aiSettingsViewSchema,
} from '../src'

const settings = () =>
  aiSettingsSchema.parse({
    providers: Object.fromEntries(
      AI_PROVIDERS.map((provider) => [
        provider,
        { enabled: true, monthlyLimitUsd: null, creditResetDay: 1 },
      ]),
    ),
    defaultOrder: ['openai', 'anthropic', 'openrouter'],
    uses: Object.fromEntries(
      AI_USES.map((use) => [
        use,
        { order: null, models: { openai: null, anthropic: null, openrouter: null } },
      ]),
    ),
    prices: {},
  })
test('settings update requires the exact observed version instead of accepting an old complete form', () => {
  const value = settings()
  expect(
    aiSettingsUpdateRequestSchema.parse({ settings: value, expectedVersion: 0 }).expectedVersion,
  ).toBe(0)
  expect(
    aiSettingsUpdateRequestSchema.parse({ settings: value, expectedVersion: 7 }).expectedVersion,
  ).toBe(7)
  for (const request of [
    value,
    { settings: value },
    { settings: value, expectedVersion: -1 },
    { settings: value, expectedVersion: 1.5 },
    { settings: value, expectedVersion: 0, role: 'admin' },
  ])
    expect(aiSettingsUpdateRequestSchema.safeParse(request).success).toBe(false)
})
test('settings read carries a nonnegative version and every declared provider/use', () => {
  const value = {
    version: 0,
    settings: settings(),
    defaults: settings(),
    prices: {},
    chains: Object.fromEntries(AI_USES.map((use) => [use, []])),
    envModels: Object.fromEntries(
      AI_USES.map((use) => [use, { openai: [], anthropic: [], openrouter: [] }]),
    ),
    keys: { openai: false, anthropic: false, openrouter: false },
    updatedAt: null,
    updatedBy: null,
  }
  expect(aiSettingsViewSchema.parse(value).version).toBe(0)
  const { version, ...old } = value
  expect(aiSettingsViewSchema.safeParse(old).success).toBe(false)
  expect(aiSettingsViewSchema.safeParse({ ...value, version: -1 }).success).toBe(false)
  expect(aiSettingsViewSchema.safeParse({ ...value, chains: {} }).success).toBe(false)
})
