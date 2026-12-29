import { afterEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { SubjectToolUsageSchema } from '@sistemazero/core/learning-identity/tool-usage'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
const id = '10000000-0000-4000-8000-000000000001'
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    push() {},
    replace() {},
    refresh() {},
    back() {},
    forward() {},
    prefetch() {},
  }),
  useSearchParams: () => new URLSearchParams({ learner: id, subjectKind: 'learner_profile' }),
  usePathname: () => `/admin/membros/${id}`,
}))
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { PlatformProvider } = await import('../../src/components/admin/platform-provider')
const { setPlatform } = await import('../../src/components/admin/platform-store')
const { MemberDetailClient } = await import(
  '../../src/app/admin/membros/[userId]/member-detail-client'
)
const originalFetch = globalThis.fetch
const cleanups: Array<() => Promise<void>> = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup()
  globalThis.fetch = originalFetch
})
const detail = {
  userId: id,
  user: {
    id,
    firstName: 'Adulto',
    lastName: 'Teste',
    email: 'adult@example.invalid',
    status: 'active',
    role: 'customer',
    version: 1,
  },
  profiles: [{ id, name: 'Criança', avatarUrl: null, progress: [] }],
  progress: [],
  entitlements: [
    {
      id: 'license',
      version: 1,
      status: 'active',
      accessType: 'course',
      productId: 'tool',
      productKind: 'tool',
      courseRef: 'pinta',
      offerId: null,
      name: 'Pinta',
      sku: 'pinta',
      sourceKind: 'manual',
      sourceId: 'declared',
      subscriptionId: null,
      grantedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: null,
      revokedAt: null,
    },
    {
      id: 'pensa-license',
      version: 1,
      status: 'active',
      accessType: 'course',
      productId: 'pensa',
      productKind: 'tool',
      courseRef: 'pensa',
      offerId: null,
      name: 'Pensa',
      sku: 'pensa',
      sourceKind: 'manual',
      sourceId: 'declared',
      subscriptionId: null,
      grantedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: null,
      revokedAt: null,
    },
  ],
}
function usage(kind: 'adult_account' | 'learner_profile', drawings: number) {
  return SubjectToolUsageSchema.parse({
    subject: kind === 'adult_account' ? { kind, accountId: id } : { kind, profileId: id },
    pensa: null,
    pinta: { drawings, deliveries: 1, lastActivityAt: null },
    estudio: null,
    molda: null,
    clube: null,
    mural: null,
    states: {
      pensa: 'classification_pending',
      pinta: 'known',
      estudio: 'classification_pending',
      molda: 'classification_pending',
      clube: 'unavailable',
      mural: 'unavailable',
    },
  })
}
async function mount(accountId = id) {
  setPlatform('kids')
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  await act(async () =>
    root.render(
      <PlatformProvider initialPlatform="kids">
        <MemberDetailClient userId={accountId} currentUser={{ id: 'admin', role: 'admin' }} />
      </PlatformProvider>,
    ),
  )
  cleanups.push(async () => {
    await act(async () => root.unmount())
    element.remove()
  })
  return element
}
async function settle() {
  for (let index = 0; index < 6; index++)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
}
test('página produtiva envia namespace e conserva pendência sem planos/contagens inventados', async () => {
  const paths: string[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      paths.push(path)
      if (path === `/api/members/${id}`) return Response.json(detail)
      if (path.includes('/tool-usage')) return Response.json(usage('learner_profile', 2))
      return Response.json({}, { status: 404 })
    },
    { preconnect: originalFetch.preconnect },
  )
  const view = await mount()
  await settle()
  expect(paths).toContain(`/api/members/${id}/tool-usage?subjectKind=learner_profile`)
  expect(view.textContent).toContain('2 desenhos na nuvem')
  expect(view.textContent).toContain('O histórico ainda precisa de conferência.')
  expect(view.textContent).not.toContain('0 planos de jogo')
})
test('ACK tardio infantil não preenche o adulto de UUID igual após troca de plataforma', async () => {
  const pending = Promise.withResolvers<Response>(),
    paths: string[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      paths.push(path)
      if (path === `/api/members/${id}`) return Response.json(detail)
      if (path.endsWith('subjectKind=learner_profile')) return pending.promise
      if (path.endsWith('subjectKind=adult_account'))
        return Response.json(usage('adult_account', 1))
      return Response.json({}, { status: 404 })
    },
    { preconnect: originalFetch.preconnect },
  )
  const view = await mount()
  await settle()
  await act(async () => setPlatform('adult'))
  await settle()
  expect(paths).toContain(`/api/members/${id}/tool-usage?subjectKind=adult_account`)
  await act(async () => pending.resolve(Response.json(usage('learner_profile', 42))))
  await settle()
  expect(view.textContent).toContain('1 desenho na nuvem')
  expect(view.textContent).not.toContain('42 desenhos na nuvem')
  expect(view.textContent).not.toContain('Ferramentas e comunidades de Criança')
})
test('B sem compra mantém cartões da criança com origemA ausente, sem conceder editor', async () => {
  const authorizer = '10000000-0000-4000-8000-000000000003',
    paths: string[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      paths.push(path)
      if (path === `/api/members/${authorizer}`)
        return Response.json({
          ...detail,
          userId: authorizer,
          user: { ...detail.user, id: authorizer, firstName: 'Acompanhante' },
          entitlements: [],
        })
      if (path.includes('/tool-usage')) return Response.json(usage('learner_profile', 2))
      return Response.json({}, { status: 404 })
    },
    { preconnect: originalFetch.preconnect },
  )
  const view = await mount(authorizer)
  await settle()
  expect(paths).toContain(`/api/members/${id}/tool-usage?subjectKind=learner_profile`)
  expect(view.textContent).toContain('2 desenhos na nuvem')
  expect(view.textContent).toContain('O uso registrado não indica acesso atual.')
  expect(view.querySelector('a[href="/criar"]')).toBeNull()
})
