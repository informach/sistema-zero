import { afterEach, expect, mock, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import { render, screen } from '@testing-library/react'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'

// Isolated subprocess: exercise actual page orchestration without leaking server module doubles.
mock.module('server-only', () => ({}))
mock.module('@sistemazero/member-shell/server/openrouter-transcribe', () => ({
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
mock.module('@/server/session', () => ({
  getSession: async () => ({ id: parentId, firstName: 'Bia', kids: { kind: 'parent' } }),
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
    if (ids.length) ownershipReads.push('financial grants')
    return {}
  },
}))
mock.module('@/server/family-plans', () => ({ readFamilyPlanOptions: async () => null }))
mock.module('@/server/institution-enrollments', () => ({
  listEnrollments: async () => null,
  readEnrollmentFollowUp: async () => null,
}))
mock.module('@/server/parent-course-offers', () => ({ loadParentSaleOffers: async () => ({}) }))
mock.module('@/server/members', () => ({
  getProfileAllowanceReadonly: async () => ({ status: 503 }),
  listParentCourses: async () => null,
  listParentCatalog: async () => null,
  getMyCourse: async () => null,
  listAvatarsByProfileIdsReadonly: async () => {
    ownershipReads.push('financial avatars')
    return null
  },
}))
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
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
  permitted = true
})

const childPage = (await import('../../src/app/pais/crianca/[id]/page')).default
const familyPage = (await import('../../src/app/pais/familia/page')).default
const homePage = (await import('../../src/app/pais/page')).default
const accompanimentPage = (await import('../../src/app/pais/acompanhamento/page')).default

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
  expect(screen.getByRole('link', { name: 'Ver a página de Lua' })).toBeTruthy()
  expect(ownershipReads).toEqual([])
})
test('actual ParentsPage includes the guardian child without requiring a family purchase', async () => {
  render(await homePage({ searchParams: Promise.resolve({}) }))
  expect(screen.getByRole('link', { name: /Lua Responsável acompanhante/ })).toBeTruthy()
  expect(ownershipReads).toEqual([])
})
test('old accompaniment URL finds the guardian child through the parental directory', async () => {
  await expect(
    accompanimentPage({ searchParams: Promise.resolve({ crianca: profile.profileId }) }),
  ).rejects.toThrow(`redirect:/pais/crianca/${profile.profileId}?aba=progresso`)
  expect(ownershipReads).toEqual([])
})
test('revoked directory entry redirects before any progress or purchaser query', async () => {
  permitted = false
  await expect(
    childPage({
      params: Promise.resolve({ id: profile.profileId }),
      searchParams: Promise.resolve({}),
    }),
  ).rejects.toThrow('redirect:/pais/familia')
  expect(progressReads).toEqual([])
  expect(ownershipReads).toEqual([])
})
