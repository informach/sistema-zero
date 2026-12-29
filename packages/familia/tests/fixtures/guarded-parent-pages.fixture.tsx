import { afterEach, expect, mock, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import { render, screen } from '@testing-library/react'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'

// Isolated subprocess: exercise actual page orchestration without leaking server module doubles.
mock.module('server-only', () => ({}))
const transcribe = await import('@sistemazero/member-shell/server/voice-transcribe')
mock.module('@sistemazero/member-shell/server/voice-transcribe', () => ({
  ...transcribe,
  isVoiceInputConfigured: () => false,
}))
const parentId = '22222222-2222-4222-8222-222222222222'
const profile: GuardedProfileSummary = {
  profileId: '11111111-1111-4111-8111-111111111111',
  label: 'Lua',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 1 },
}
const entry: ParentLearnerDirectoryEntry = { kind: 'guarded_profile', profile }
let permitted = true
const ownershipReads: string[] = []
const progressReads: string[] = []
const avatarReads: string[][] = []
const grantReads: string[][] = []
// A sessão PRÓPRIA do responsável no Família: o `sid` regular (`readParentSession` do member-shell).
mock.module('@/server/session', () => ({
  getSession: async () => ({
    id: parentId,
    firstName: 'Bia',
    status: 'active',
    regularSessionId: '33333333-3333-4333-8333-333333333333',
  }),
}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () => ({ kind: 'ok', value: [entry] }),
  readParentLearner: async () => (permitted ? { kind: 'ok', value: entry } : { kind: 'not_found' }),
}))
mock.module('@/server/parent-dashboard', () => ({
  readParentDashboard: async (id: string) => {
    progressReads.push(id)
    return { kind: 'ok', value: parentDashboardFixture(id) }
  },
}))
mock.module('@/server/profiles', () => ({
  listReadonly: async () => {
    ownershipReads.push('legacy profiles')
    throw new Error('Guardian is not the purchaser')
  },
}))
mock.module('@/server/family-access', () => ({
  listFamilyGrantsReadonly: async (ids: string[]) => {
    grantReads.push(ids)
    if (ids.length) ownershipReads.push('financial grants')
    return {}
  },
}))
const members = await import('../../src/server/members')
mock.module('@/server/members', () => ({
  ...members,
  getProfileAllowanceReadonly: async () => ({ status: 503 }),
  listChildAvatarsReadonly: async (ids: string[]) => {
    avatarReads.push(ids)
    return null
  },
}))
// As páginas da Mesa da família (lote 3) leem as rotas da criança aqui mesmo, com o pedido que
// `homeRequest` monta dos cabeçalhos do documento.
const nextHeaders = await import('next/headers')
mock.module('next/headers', () => ({
  ...nextHeaders,
  headers: async () => new Headers({ host: 'familia.test', 'x-forwarded-proto': 'https' }),
}))
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh() {},
  }),
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
}))
const originalFetch = globalThis.fetch
globalThis.fetch = Object.assign(async () => Response.json({}, { status: 503 }), {
  preconnect: originalFetch.preconnect,
})
afterEach(() => {
  ownershipReads.length = 0
  progressReads.length = 0
  avatarReads.length = 0
  grantReads.length = 0
  permitted = true
})

const childPage = (await import('../../src/app/(app)/minha-familia/crianca/[id]/page')).default
const familyPage = (await import('../../src/app/(app)/minha-familia/criancas/page')).default
const homePage = (await import('../../src/app/(app)/minha-familia/page')).default
const accompanimentPage = (await import('../../src/app/(app)/minha-familia/acompanhamento/page'))
  .default

test('actual ChildPage routes B to the guardian report without looking up purchaser profiles', async () => {
  const node = await childPage({
    params: Promise.resolve({ id: profile.profileId }),
    searchParams: Promise.resolve({}),
  })
  render(node)
  expect(screen.getByRole('heading', { name: 'Lua', level: 1 })).toBeTruthy()
  expect(progressReads).toEqual([profile.profileId])
  expect(ownershipReads).toEqual([])
})
test('actual FamilyPage remains available with a guardian child when financial dependencies are unavailable', async () => {
  render(await familyPage({ searchParams: Promise.resolve({}) }))
  // Mesa da família, lote 3: o nome da criança no cartão leva à página dela.
  expect(screen.getAllByRole('link', { name: 'Lua' }).length).toBeGreaterThan(0)
  expect(ownershipReads).toEqual([])
  expect(avatarReads).toEqual([[profile.profileId]])
  expect(grantReads).toEqual([])
})
test('actual ParentsPage includes the guardian child without requiring a family purchase', async () => {
  render(await homePage({ searchParams: Promise.resolve({}) }))
  // Redesenho do Realizador (12/12/2026): o endereço da área mostra as crianças, como a página
  // Crianças (Resumo e Crianças viraram uma tela só).
  // Mesa da família, lote 3: o nome da criança no cartão leva à página dela.
  expect(screen.getAllByRole('link', { name: 'Lua' }).length).toBeGreaterThan(0)
  expect(ownershipReads).toEqual([])
  expect(avatarReads).toEqual([[profile.profileId]])
  expect(grantReads).toEqual([])
})
test('old accompaniment URL finds the guardian child through the parental directory', async () => {
  await expect(
    accompanimentPage({ searchParams: Promise.resolve({ crianca: profile.profileId }) }),
  ).rejects.toThrow(`redirect:/minha-familia/crianca/${profile.profileId}`)
  expect(ownershipReads).toEqual([])
})
test('revoked directory entry redirects before any progress or purchaser query', async () => {
  permitted = false
  await expect(
    childPage({
      params: Promise.resolve({ id: profile.profileId }),
      searchParams: Promise.resolve({}),
    }),
  ).rejects.toThrow('redirect:/minha-familia/criancas')
  expect(progressReads).toEqual([])
  expect(ownershipReads).toEqual([])
})
