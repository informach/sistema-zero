import { expect, mock, test } from 'bun:test'

const user = { id: '11111111-aaaa-4111-8111-111111111111', passwordSet: true }
const ok = (body: unknown) => ({ status: 200, body })
const avatar = Promise.withResolvers<ReturnType<typeof ok>>()
const started = Promise.withResolvers<void>()
let capabilities = ['ai', 'pensa']
let calls = 0
mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({ cookies: async () => new Map() }))
mock.module('@sistemazero/member-shell/server/voice-transcribe', () => ({
  isVoiceInputConfigured: () => false,
}))
mock.module('@/server/session', () => ({ getSession: async () => user }))
mock.module('@/server/auth', () => ({ getMeReadonly: async () => ok({ user }) }))
mock.module('@/server/members', () => ({ getAvatarReadonly: () => avatar.promise }))
mock.module('@/server/own-account', () => ({ isOwnAdultAccountSession: () => true }))
mock.module('@/server/public-identity', () => ({ readPublicIdentityReadonly: async () => null }))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      getAdultProfileReadonly: async () => null,
      getAmbassadorEnrollmentReadonly: async () => null,
      getGamificationReadonly: async () =>
        ok({ tools: { band: 'realizador', capabilities, upcoming: [], catalog: 'earned' } }),
      getAiCreditsReadonly: async () => {
        calls++
        started.resolve()
        throw new Error('saldo indisponível')
      },
    },
  },
}))
const { readConta } = await import('../../src/server/conta')
test('saldo independente do avatar e restrito às contas com assistente', async () => {
  const reading = readConta()
  try {
    expect(
      await Promise.race([started.promise.then(() => true), Bun.sleep(1400).then(() => false)]),
    ).toBe(true)
  } finally {
    avatar.resolve(ok(null))
  }
  expect((await reading)?.ai).toEqual({
    credits: null,
    voiceConfigured: false,
    pensaUnlocked: true,
  })
  capabilities = ['pensa']
  expect((await readConta())?.ai).toBeNull()
  expect(calls).toBe(1)
})
