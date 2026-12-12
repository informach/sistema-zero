import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { PintaCausalViewer } from '@sistemazero/core/creations/pinta-causal'
import type { PintaExportedAsset, PintaHostAdapter } from '@sistemazero/pinta'
import type { ReactNode } from 'react'
import { PintaAccountScope } from '../../src/components/creator/pinta-account-scope'

GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const canonical: PintaExportedAsset = {
  id: 'drawing',
  name: 'heroi',
  dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="16"><rect width="16" height="16" fill="red"/><rect x="16" width="16" height="16" fill="blue"/></svg>')}`,
  width: 32,
  height: 16,
  sprite: {
    frameW: 16,
    frameH: 16,
    animations: [{ name: 'andar', from: 0, to: 1, fps: 8, loop: true }],
  },
}
let current: PintaHostAdapter | undefined
let storageOwner: string | undefined
let lookupGate = Promise.withResolvers<void>()
let lookupEntered = Promise.withResolvers<void>()
let linked = false
let saveOk = true
const connections: {
  viewerId: string
  pintaPaletteWriteEnabled: boolean
  pintaCausalEnabled: boolean
}[] = []
const mirrors: Array<{ namespace: string; causal: boolean }> = []
const lookups: Array<{ id: string; namespace: string }> = []
const saves: Array<{ asset: PintaExportedAsset; namespace: string }> = []
const retired: Array<{ viewerId: string; abort?: boolean }> = []
const cleanups: Array<() => void> = []
const router = { push: () => {}, replace: () => {} }
const search = new URLSearchParams()

// Only external UI/cloud/storage boundaries are replaced. The tested callbacks
// are the real PintaClient adapter, including its await/captured namespace.
mock.module('next/navigation', () => ({
  usePathname: () => '/criar/pinta',
  useRouter: () => router,
  useSearchParams: () => search,
}))
mock.module('@sistemazero/pinta', () => ({
  setPintaStorageNamespace: () => {},
  createPintaPersistence: ({ namespace }: { namespace: string }) => ({ namespace }),
  isPintaAssetOpen: () => false,
  subscribePintaAssetOpenState: () => () => {},
  PintaHostChromeProvider: ({ children }: { children: ReactNode }) => children,
  PintaApp: ({
    adapter,
    persistence,
  }: {
    adapter: PintaHostAdapter
    persistence?: { namespace: string }
  }) => {
    current = adapter
    storageOwner = persistence?.namespace
    return null
  },
}))
// Sem conta, o host monta a oficina regional (etapa 1 das regiões); com a conta (o padrão de todo
// aluno desde 23/11/2026, sem flag), a mesma oficina vai para a fila causal. O dono do
// armazenamento é o mesmo nos dois casos.
mock.module('@sistemazero/pinta/workshop-reader', () => ({
  createWorkshopPintaPersistence: ({ namespace }: { namespace: string }) => ({
    namespace,
    causal: {},
  }),
}))
// O mock ESPALHA o módulo real (a receita do repositório): o host escolhe a nuvem por
// `creationsCloudFor` (virada, lote V6), e a porta e os transportes que ela carrega importam
// outros exports daqui (o fio V1, o gzip, o hash). Só a fila de verdade é trocada.
const realCreationsCloud = await import('../../src/lib/creations-cloud')
mock.module('../../src/lib/creations-cloud', () => ({
  ...realCreationsCloud,
  createCreationsCloud: (options: {
    viewerId: string
    pintaPaletteWriteEnabled: boolean
    pintaCausalEnabled: boolean
  }) => {
    const { viewerId } = options
    connections.push(options)
    return {
      ...(options.pintaCausalEnabled ? { pintaCausal: {} } : {}),
      flush: async () => {},
      dispose: (opts?: { abort?: boolean }) => retired.push({ viewerId, ...opts }),
    }
  },
}))
mock.module('../../src/lib/pinta-cloud-persistence', () => ({
  createCloudMirroredPintaPersistence: ({
    local,
    causal,
  }: {
    local: { namespace: string }
    causal?: unknown
  }) => {
    mirrors.push({ namespace: local.namespace, causal: !!causal })
    return { namespace: local.namespace, dispose: () => {} }
  },
}))
mock.module('../../src/components/creator/focus-mode', () => ({
  useFocusMode: () => ({ setWorkspaceActive: () => {} }),
}))
mock.module('../../src/components/creator/use-host-chrome', () => ({
  HostChromeAnnouncer: () => null,
  useHostChrome: () => ({ chrome: {}, announcement: '' }),
}))
mock.module('../../src/components/creator/use-pensa-mission-session', () => ({
  canOpenPensaMission: () => true,
  usePensaMissionHandoff: () => ({
    data: null,
    status: 'idle',
    error: null,
    retry: () => {},
    update: () => {},
  }),
  usePensaMissionOutline: () => null,
  usePensaMissionSession: () => undefined,
}))
mock.module('@sistemazero/studio/personal-assets', () => ({
  getPersonalAsset: async (id: string, options: { namespace: string }) => {
    lookups.push({ id, namespace: options.namespace })
    lookupEntered.resolve()
    await lookupGate.promise
    return linked ? { ...canonical, kind: 'image', updatedAt: 1 } : null
  },
  savePersonalAssetBundle: async (assets: PintaExportedAsset[], options: { namespace: string }) => {
    for (const asset of assets)
      saves.push({ asset: structuredClone(asset), namespace: options.namespace })
    return saveOk
      ? { ok: true, assets: assets.map((asset) => ({ ...asset, updatedAt: 1 })) }
      : { ok: false, error: 'quota' }
  },
}))
const { PintaClient } = await import('../../src/components/creator/pinta-client')

function mountedAdapter(): PintaHostAdapter {
  if (!current) throw new Error('Pinta adapter was not mounted')
  return current
}

beforeEach(() => {
  current = undefined
  storageOwner = undefined
  linked = false
  saveOk = true
  lookups.length = saves.length = 0
  connections.length = 0
  mirrors.length = 0
  retired.length = 0
  lookupGate = Promise.withResolvers<void>()
  lookupEntered = Promise.withResolvers<void>()
})
afterEach(async () => {
  lookupGate.resolve()
  await act(async () => {
    for (const cleanup of cleanups.splice(0)) cleanup()
  })
})
async function harness(audience: 'kids' | 'adult', owned = true) {
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  let mounted = true
  const unmount = () => {
    if (!mounted) return
    mounted = false
    root.unmount()
    element.remove()
  }
  cleanups.push(unmount)
  // Todo aluno logado tem o escopo da sua conta (o servidor o entrega sem flag): é o padrão aqui.
  const render = async (
    viewerId: string | null,
    scope: PintaCausalViewer | null = viewerId
      ? { userId: viewerId, accountId: `conta-${viewerId}`, audience }
      : null,
  ) => {
    current = undefined
    await act(async () => {
      root.render(
        <PintaAccountScope viewer={scope}>
          <PintaClient viewerId={viewerId} audience={audience} studioAvailable={owned} />
        </PintaAccountScope>,
      )
    })
    return mountedAdapter()
  }
  return { render, unmount: async () => act(unmount) }
}

test('switching to the local workshop retires the prior queue and changes the storage owner', async () => {
  const view = await harness('adult')
  await view.render('a')
  expect(storageOwner).toBe('adult:a')
  expect(mirrors.at(-1)).toEqual({ namespace: 'adult:a', causal: true })
  await view.render(null)
  expect(storageOwner).toBe('')
  expect(retired).toEqual([{ viewerId: 'a', abort: true }])
  await view.render('b')
  expect(storageOwner).toBe('adult:b')
})

test('unlinked resync does not create a canonical record or expose an unowned send button', async () => {
  const view = await harness('kids', false)
  const adapter = await view.render('a')
  expect(adapter.sendToStudio).toBeUndefined()
  lookupGate.resolve()
  expect(await adapter.resyncToStudio?.(canonical)).toEqual({
    updated: false,
    reason: 'not-linked',
  })
  expect(lookups).toEqual([{ id: canonical.id, namespace: 'a' }])
  expect(saves).toEqual([])
})

test('explicit PUSH and linked resync pass the unchanged canonical sheet; failures keep their reason', async () => {
  const view = await harness('kids')
  const adapter = await view.render('a')
  // O envio ao Estúdio parte da oficina na fila causal: o padrão de todo perfil.
  expect(connections.at(-1)).toMatchObject({ viewerId: 'a', pintaCausalEnabled: true })
  expect(mirrors.at(-1)).toEqual({ namespace: 'a', causal: true })
  expect(await adapter.sendToStudio?.(canonical)).toMatchObject({ ok: true })
  linked = true
  lookupGate.resolve()
  expect(await adapter.resyncToStudio?.(canonical)).toEqual({ updated: true })
  saveOk = false
  expect(await adapter.resyncToStudio?.(canonical)).toEqual({
    updated: false,
    reason: 'failed',
    error: 'quota',
  })
  expect(saves).toEqual(Array.from({ length: 3 }, () => ({ asset: canonical, namespace: 'a' })))
  expect(Object.hasOwn(saves[0]!.asset, 'pintaImage')).toBe(false)
})

for (const audience of ['kids', 'adult'] as const) {
  test(`${audience}: a pending resync lookup and its save stay in the original profile`, async () => {
    const view = await harness(audience)
    const original = await view.render('a')
    linked = true
    const pending = original.resyncToStudio!(canonical)
    await lookupEntered.promise
    const next = await view.render('b')
    lookupGate.resolve()
    expect(await pending).toEqual({ updated: true })
    const prefix = audience === 'adult' ? 'adult:' : ''
    expect(lookups).toEqual([{ id: canonical.id, namespace: `${prefix}a` }])
    expect(saves).toEqual([{ asset: canonical, namespace: `${prefix}a` }])
    expect(await next.sendToStudio?.(canonical)).toMatchObject({ ok: true })
    expect(saves[1]).toEqual({ asset: canonical, namespace: `${prefix}b` })
  })

  test(`${audience}: unmount during a linked lookup preserves the captured canonical write only`, async () => {
    const view = await harness(audience)
    const adapter = await view.render('a')
    linked = true
    const pending = adapter.resyncToStudio!(canonical)
    await lookupEntered.promise
    await view.unmount()
    lookupGate.resolve()
    expect(await pending).toEqual({ updated: true })
    expect(saves).toEqual([{ asset: canonical, namespace: audience === 'adult' ? 'adult:a' : 'a' }])
  })
}

test('a sessão do Pinta confere a audiência e o perfil e aposenta a fila ao mudar a conta', async () => {
  const viewer = { userId: 'A', accountId: 'P', audience: 'kids' } as const
  const view = await harness('kids')
  // Sem escopo (suporte em modo leitura, servidor sem storage): o armazenamento de sempre.
  await view.render('A', null)
  expect(connections.at(-1)).toMatchObject({
    pintaPaletteWriteEnabled: false,
    pintaCausalEnabled: false,
  })
  expect(mirrors.at(-1)).toEqual({ namespace: 'A', causal: false })
  await view.render('A', viewer)
  expect(connections.at(-1)).toMatchObject({
    pintaPaletteWriteEnabled: true,
    pintaCausalEnabled: true,
  })
  const count = retired.length
  await view.render('A', { ...viewer, accountId: 'P2' })
  expect(retired).toHaveLength(count + 1)
  await view.render('A', { ...viewer, audience: 'adult' })
  expect(connections.at(-1)).toMatchObject({
    pintaPaletteWriteEnabled: false,
    pintaCausalEnabled: false,
  })
  await view.render('B', viewer)
  expect(connections.at(-1)).toMatchObject({
    viewerId: 'B',
    pintaPaletteWriteEnabled: false,
    pintaCausalEnabled: false,
  })
})
