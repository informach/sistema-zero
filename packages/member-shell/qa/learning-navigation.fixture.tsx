/** React DOM and installed Next Link; router hooks are boundary doubles. No Next server/Auth. */
import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ComponentProps } from 'react'

GlobalRegistrator.register({ url: 'https://familia.test/aprender' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const calls: { method: string; href?: string }[] = []
const router: ReturnType<typeof useLearningRouter> = {
  bfcacheId: 'document-navigation-fixture',
  back: () => {
    calls.push({ method: 'back' })
  },
  forward: () => {
    calls.push({ method: 'forward' })
  },
  refresh: () => {
    calls.push({ method: 'refresh' })
  },
  push: (href) => {
    calls.push({ method: 'push', href })
  },
  replace: (href) => {
    calls.push({ method: 'replace', href })
  },
  prefetch: (href) => {
    calls.push({ method: 'prefetch', href })
  },
  experimental_gesturePush: (href) => {
    calls.push({ method: 'gesture', href })
  },
}
mock.module('next/navigation', () => ({ usePathname: () => '/aprender', useRouter: () => router }))
const { LearningDocumentProvider, useLearningDocumentScope } = await import(
  '../src/components/learning-document-provider'
)
const { LearningLink } = await import('../src/components/learning-link')
const { useLearningRouter } = await import('../src/lib/use-learning-router')
const { useCreatorStorageNamespace } = await import(
  '../src/components/creator/use-creator-storage-namespace'
)
const scope = { accountId: randomUUID(), sessionId: randomUUID(), profileId: randomUUID() }
let observed:
  | {
      router: ReturnType<typeof useLearningRouter>
      scope: ReturnType<typeof useLearningDocumentScope>
      namespace: string
    }
  | undefined
function Probe() {
  observed = {
    router: useLearningRouter(),
    scope: useLearningDocumentScope(),
    namespace: useCreatorStorageNamespace(scope.accountId, 'adult'),
  }
  return null
}
let host = document.createElement('div'),
  root = createRoot(host)
const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
const replace = spyOn(window.location, 'replace').mockImplementation(() => {})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  host = document.createElement('div')
  root = createRoot(host)
  observed = undefined
  calls.length = 0
  assign.mockClear()
  replace.mockClear()
  router.bfcacheId = 'document-navigation-fixture'
})
async function mount(props: ComponentProps<typeof LearningLink>) {
  document.body.append(host)
  await act(async () =>
    root.render(
      <LearningDocumentProvider scope={scope}>
        <LearningLink {...props}>Destino</LearningLink>
        <Probe />
      </LearningDocumentProvider>,
    ),
  )
  // React's root listener runs first; suppress the DOM emulator's native navigation afterwards.
  host.addEventListener('click', (event) => event.preventDefault())
  const anchor = host.querySelector('a')
  if (!anchor) throw new Error('Expected the real rendered Next anchor')
  return anchor
}
async function click(anchor: HTMLAnchorElement, options: MouseEventInit = {}) {
  await act(async () => {
    anchor.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...options }),
    )
  })
}

test('creator storage follows the mounted profile and survives a new login for that profile', async () => {
  await mount({ href: '/pinta' })
  const first = observed?.namespace
  expect(first).toBe(`adult:${scope.accountId}:profile:${scope.profileId}`)
  const nextProfile = { ...scope, profileId: randomUUID() }
  await act(async () =>
    root.render(
      <LearningDocumentProvider scope={nextProfile}>
        <Probe />
      </LearningDocumentProvider>,
    ),
  )
  const second = observed?.namespace
  expect(second).not.toBe(first)
  await act(async () =>
    root.render(
      <LearningDocumentProvider scope={{ ...nextProfile, sessionId: randomUUID() }}>
        <Probe />
      </LearningDocumentProvider>,
    ),
  )
  expect(observed?.namespace).toBe(second)
  await act(async () =>
    root.render(
      <LearningDocumentProvider scope={{ ...scope, profileId: null }}>
        <Probe />
      </LearningDocumentProvider>,
    ),
  )
  expect(observed?.namespace).toBe(`adult:${scope.accountId}`)
})
test('same-profile link preserves query and account transition uses a full document', async () => {
  const anchor = await mount({ href: '/conta' })
  await click(anchor)
  expect(assign).toHaveBeenCalledWith('https://familia.test/conta')
  expect(observed?.scope).toMatchObject(scope)
  expect(observed?.scope?.key).toBe(
    JSON.stringify([scope.accountId, scope.sessionId, scope.profileId]),
  )
})
test('same-profile link retains Next behavior and the original ref', async () => {
  let originalRef: HTMLAnchorElement | null = null
  const anchor = await mount({
    href: '/cursos/teste#parte',
    ref: (element) => {
      originalRef = element
    },
  })
  expect(originalRef).toBe(anchor)
  expect(anchor.getAttribute('href')).toBe(`/cursos/teste?perfilDeEstudo=${scope.profileId}#parte`)
  await click(anchor)
  expect(assign).not.toHaveBeenCalled()
})
test('click and navigation vetoes and modified clicks do not force a document change', async () => {
  let vetoes = 0
  const anchor = await mount({
    href: '/conta',
    onNavigate: (event) => {
      vetoes++
      event.preventDefault()
    },
  })
  await click(anchor)
  expect(vetoes).toBe(1)
  expect(assign).not.toHaveBeenCalled()
  await click(anchor, { ctrlKey: true })
  expect(vetoes).toBe(1)
  expect(assign).not.toHaveBeenCalled()
  let clicks = 0
  const prevented = await mount({
    href: '/conta',
    onClick: (event) => {
      clicks++
      event.preventDefault()
    },
  })
  await click(prevented)
  expect(clicks).toBe(1)
  expect(assign).not.toHaveBeenCalled()
})
test('a masked explicit profile transition retains the selected subject in the real anchor', async () => {
  const otherProfile = randomUUID(),
    anchor = await mount({
      href: `/cursos/teste?perfilDeEstudo=${otherProfile}`,
      as: '/cursos/alias',
    })
  expect(anchor.getAttribute('href')).toBe(`/cursos/alias?perfilDeEstudo=${otherProfile}`)
  await click(anchor)
  expect(assign).toHaveBeenCalledWith(
    `https://familia.test/cursos/alias?perfilDeEstudo=${otherProfile}`,
  )
})
test('router push, replace, prefetch and gesture preserve the profile and bypass SPA only across contexts', async () => {
  await mount({ href: '/aprender' })
  const current = observed?.router
  if (!current) throw new Error('Expected the real contextual router hook')
  current.push('/cursos/teste')
  current.replace('/progresso')
  current.prefetch('/aprender')
  current.experimental_gesturePush?.('/ranking')
  expect(calls).toEqual([
    { method: 'push', href: `/cursos/teste?perfilDeEstudo=${scope.profileId}` },
    { method: 'replace', href: `/progresso?perfilDeEstudo=${scope.profileId}` },
    { method: 'prefetch', href: `/aprender?perfilDeEstudo=${scope.profileId}` },
    { method: 'gesture', href: `/ranking?perfilDeEstudo=${scope.profileId}` },
  ])
  current.push('/conta')
  current.replace('/minha-familia')
  current.prefetch('/pacote')
  current.experimental_gesturePush?.('/conta')
  expect(assign.mock.calls.map(([href]) => href)).toEqual(['/conta', '/conta'])
  expect(replace).toHaveBeenCalledWith('/minha-familia')
  expect(calls).toHaveLength(4)
  router.bfcacheId = 'new-segment'
  expect(current.bfcacheId).toBe('new-segment')
  current.refresh()
  current.back()
  current.forward()
  expect(calls.slice(-3)).toEqual([
    { method: 'refresh' },
    { method: 'back' },
    { method: 'forward' },
  ])
})

test('router delegation preserves omitted options and explicit options exactly', async () => {
  const push = spyOn(router, 'push'),
    replaceRoute = spyOn(router, 'replace'),
    prefetch = spyOn(router, 'prefetch')
  try {
    await mount({ href: '/aprender' })
    const current = observed?.router
    if (!current) throw new Error('Contextual router absent.')
    const href = `/aprender?perfilDeEstudo=${scope.profileId}`,
      options = { scroll: false }
    current.push('/aprender')
    current.push('/aprender', options)
    current.replace('/aprender')
    current.replace('/aprender', options)
    current.prefetch('/aprender')
    expect(push.mock.calls[0]).toHaveLength(1)
    expect(push.mock.calls[1]).toHaveLength(2)
    expect(push.mock.calls[1]?.[1]).toBe(options)
    expect(replaceRoute.mock.calls[0]).toHaveLength(1)
    expect(prefetch.mock.calls[0]).toHaveLength(1)
    expect(push.mock.calls).toEqual([[href], [href, options]])
    expect(replaceRoute.mock.calls).toEqual([[href], [href, options]])
    expect(prefetch.mock.calls).toEqual([[href]])
  } finally {
    push.mockRestore()
    replaceRoute.mockRestore()
    prefetch.mockRestore()
  }
})
