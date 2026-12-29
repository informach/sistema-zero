import { afterEach, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityAuthoringCursor,
  ActivityAuthoringLibrariesPageSchema,
  type ActivityLibraryActivitySummary,
  type ActivityLibraryView,
  ActivityLibraryViewSchema,
  type ActivityMaterialRecord,
  emptyActivityDraftContent,
} from '@sistemazero/core/activity-library'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react'),
  { createRoot } = await import('react-dom/client')
const { ActivityLibrariesClient } = await import(
  '../../src/app/admin/bibliotecas/activity-libraries-client'
)
const { useAuthoringPage } = await import('../../src/app/admin/bibliotecas/use-authoring-page')
const originalFetch = globalThis.fetch,
  roots: ReturnType<typeof createRoot>[] = []
afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount())
  document.body.replaceChildren()
  globalThis.fetch = originalFetch
})
const at = '2026-12-04T12:00:00.000Z',
  precise = '2026-12-04T12:00:00.000001Z',
  me = randomUUID()
const text = () => document.body.textContent ?? ''
const buttons = (label: string) =>
  [...document.querySelectorAll('button')].filter((item) => item.textContent?.trim() === label)
const button = (label: string) => {
  const found = buttons(label)[0]
  if (!found) throw new Error(`Missing button: ${label}`)
  return found
}
async function settle() {
  for (let i = 0; i < 5; i++)
    await act(async () => {
      await new Promise<void>((resolve) => setImmediate(resolve))
    })
}
async function click(label: string) {
  await act(async () => button(label).click())
  await settle()
}
function fixture() {
  const libraries: ActivityLibraryView[] = Array.from({ length: 201 }, (_, i) => ({
    id: randomUUID(),
    slug: `biblioteca-${i + 1}`,
    title: `Biblioteca ${i + 1}`,
    description: '',
    curriculumFramework: null,
    state: 'draft',
    version: 1,
    publishedAt: null,
    activityCount: i === 200 ? 201 : 0,
    publishedActivityCount: 0,
    updatedAt: at,
  }))
  const selectedLibrary = libraries.at(-1)
  if (!selectedLibrary) throw new Error('Missing volume fixture')
  const activities: ActivityLibraryActivitySummary[] = Array.from({ length: 201 }, (_, i) => ({
    activityId: randomUUID(),
    libraryId: selectedLibrary.id,
    draftId: randomUUID(),
    draftVersion: 7,
    title: `Atividade ${i + 1}`,
    currentRevisionId: null,
    currentRevisionNumber: null,
    updatedAt: at,
  }))
  const materials: ActivityMaterialRecord[] = Array.from({ length: 201 }, (_, i) => ({
    id: randomUUID(),
    sha256: createHash('sha256').update(String(i)).digest('hex'),
    mime: 'application/pdf',
    bytes: 10,
    audience: 'guardian',
    title: `Material ${i + 1}`,
    licenseRef: 'proprio',
    licenseNote: 'HTTP double; no storage claim.',
    state: 'confirmed',
    createdAt: at,
    confirmedAt: at,
  }))
  const selectedActivity = activities.at(-1),
    selectedMaterial = materials.at(-1)
  if (!selectedActivity || !selectedMaterial) throw new Error('Missing selection fixture')
  let draft = {
    id: selectedActivity.draftId,
    activityId: selectedActivity.activityId,
    libraryId: selectedLibrary.id,
    version: 7,
    content: {
      ...emptyActivityDraftContent('Atividade 201'),
      homeGuide: {
        kind: 'home_guide' as const,
        materialId: selectedMaterial.id,
        sha256: selectedMaterial.sha256,
      },
    },
    state: 'active',
    updatedAt: at,
  }
  let failNext = false,
    holdLibrary: string | null = null
  const late = Promise.withResolvers<Response>(),
    entered = Promise.withResolvers<void>()
  const calls: { path: string; after: string | null; method: string; body: unknown }[] = []
  // HTTP doubles. PG proves the physical ordering; this fixture tests real Admin navigation.
  function page<T>(
    items: T[],
    kind: ActivityAuthoringCursor['kind'],
    libraryId: string | null,
    url: URL,
    key: (item: T) => string,
  ) {
    const after = url.searchParams.get('after'),
      cursor = after ? JSON.parse(after) : null,
      start = cursor ? items.findIndex((item) => key(item) === cursor.id) + 1 : 0
    const current = items.slice(start, start + 20),
      hasMore = start + 20 < items.length,
      last = current.at(-1)
    return {
      items: current,
      hasMore,
      nextCursor: hasMore && last ? { kind, libraryId, createdAt: precise, id: key(last) } : null,
    }
  }
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const url = new URL(String(input), 'http://admin.test'),
        path = url.pathname.replace('/api/activity-library', ''),
        method = init?.method ?? 'GET',
        body = init?.body ? JSON.parse(String(init.body)) : null
      calls.push({ path, method, body, after: url.searchParams.get('after') })
      if (failNext && url.searchParams.has('after')) {
        failNext = false
        return Response.json(
          {
            error: { code: 'SERVICE_UNAVAILABLE', message: 'Página temporariamente indisponível.' },
          },
          { status: 503 },
        )
      }
      if (path === '/libraries')
        return Response.json(page(libraries, 'libraries', null, url, (item) => item.id))
      if (path === '/materials')
        return Response.json(page(materials, 'materials', null, url, (item) => item.id))
      if (path.endsWith('/activities')) {
        if (path === `/libraries/${holdLibrary}/activities`) {
          entered.resolve()
          return late.promise
        }
        return Response.json(
          page(
            path === `/libraries/${selectedLibrary.id}/activities` ? activities : [],
            'activities',
            path.split('/')[2] ?? null,
            url,
            (item) => item.activityId,
          ),
        )
      }
      if (path === `/libraries/${selectedLibrary.id}/activities/${selectedActivity.activityId}`)
        return Response.json(activities.at(-1))
      const library = libraries.find((item) => path === `/libraries/${item.id}`)
      if (library) return Response.json(library)
      if (path === `/drafts/${draft.id}` && method === 'PUT') {
        draft = { ...draft, version: draft.version + 1, content: body.content }
        activities[activities.length - 1] = {
          ...selectedActivity,
          draftVersion: draft.version,
          title: draft.content.title,
        }
        return Response.json(draft)
      }
      if (path === `/drafts/${draft.id}`) return Response.json(draft)
      if (path.endsWith('/previews') || path.endsWith('/revisions')) return Response.json([])
      return Response.json({ error: { code: 'NOT_FOUND', message: path } }, { status: 404 })
    },
    { preconnect: originalFetch.preconnect },
  )
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  roots.push(root)
  const render = async (userId = me) => {
    await act(async () => root.render(<ActivityLibrariesClient canWrite userId={userId} />))
    await settle()
  }
  return {
    libraries,
    activities,
    materials,
    selectedLibrary,
    selectedActivity,
    selectedMaterial,
    calls,
    render,
    fail: () => {
      failNext = true
    },
    hold: (id: string) => {
      holdLibrary = id
      return { late, entered }
    },
    root,
    getDraft: () => draft,
  }
}

// Este cenário percorre trinta páginas em três listas, edita e confere a volta.
// Reserve parte dos 30 s do processo isolado para essa sequência de interações.
test('FAM27 item201 is reachable in all three lists and in draft material selectors', async () => {
  const f = fixture()
  await f.render()
  expect(f.calls.filter((call) => call.path === '/libraries')).toHaveLength(1)
  for (let i = 0; i < 10; i++) await click('Ver mais bibliotecas')
  await click('Biblioteca 201')
  for (let i = 0; i < 10; i++) await click('Ver mais atividades')
  await click('Atividade 201')
  const selected = () =>
    [...document.querySelectorAll('select')].find((item) => item.value === f.selectedMaterial.id)
  expect(selected()?.value).toBe(f.selectedMaterial.id)
  for (let i = 0; i < 10; i++) await click('Ver mais materiais')
  expect(selected()?.selectedOptions[0]?.textContent).toContain('Material 201')
  expect(f.getDraft().content.homeGuide.sha256).toBe(f.selectedMaterial.sha256)
  const title = document.getElementById('draft-title')
  if (!(title instanceof HTMLInputElement)) throw new Error('Missing real draft title input')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
      title,
      'Atividade 201 revisada',
    )
    title.dispatchEvent(new Event('input', { bubbles: true }))
    title.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await click('Salvar o rascunho')
  expect(f.getDraft().version).toBe(8)
  expect(f.getDraft().content.homeGuide.sha256).toBe(f.selectedMaterial.sha256)
  await click('Voltar à biblioteca')
  expect(button('Atividade 201 revisada').textContent).toBe('Atividade 201 revisada')
  expect(text().includes('Versão 8')).toBe(true)
  await click('Todas as bibliotecas')
  expect(button('Biblioteca 201').textContent).toBe('Biblioteca 201')
  await click('Materiais')
  expect(text().includes('Material 201')).toBe(true)
}, 15_000)

test('FAM27 failed next page keeps loaded rows and can retry', async () => {
  const f = fixture()
  await f.render()
  f.fail()
  await click('Ver mais bibliotecas')
  expect(text().includes('Biblioteca 1')).toBe(true)
  expect(text().includes('Biblioteca 21')).toBe(false)
  expect(text().includes('As bibliotecas não responderam. Tente de novo em instantes.')).toBe(true)
  await click('Ver mais bibliotecas')
  expect(text().includes('Biblioteca 21')).toBe(true)
})

test('FAM27 library/session switch discards the previous library page ACK', async () => {
  const f = fixture(),
    first = f.libraries[0],
    second = f.libraries[1]
  if (!first || !second) throw new Error('Missing library selections')
  const pending = f.hold(first.id)
  await f.render()
  await click('Biblioteca 1')
  await pending.entered.promise
  await click('Todas as bibliotecas')
  await click('Biblioteca 2')
  await act(async () => {
    pending.late.resolve(
      Response.json({
        items: [{ ...f.selectedActivity, title: 'Old private activity', libraryId: first.id }],
        hasMore: false,
        nextCursor: null,
      }),
    )
    await pending.late.promise
  })
  expect(text().includes('Old private activity')).toBe(false)
  await f.render(randomUUID())
  expect(text().includes('Todas as bibliotecas')).toBe(false)
  expect(text().includes('Biblioteca 1')).toBe(true)
})

test('FAM27 a still pending page from the previous session cannot reopen its selection', async () => {
  const f = fixture(),
    first = f.libraries[0]
  if (!first) throw new Error('Missing first library')
  const pending = f.hold(first.id)
  await f.render()
  await click('Biblioteca 1')
  await pending.entered.promise
  await f.render(randomUUID())
  await act(async () => {
    pending.late.resolve(
      Response.json({
        items: [
          { ...f.selectedActivity, libraryId: first.id, title: 'Old session private activity' },
        ],
        hasMore: false,
        nextCursor: null,
      }),
    )
    await pending.late.promise
  })
  await settle()
  expect(text().includes('Old session private activity')).toBe(false)
  expect(buttons('Todas as bibliotecas').length).toBe(0)
  expect(buttons('Biblioteca 1').length).toBe(1)
})

const libraryKey = (item: ActivityLibraryView) => item.id
const latestLibrary = (before: ActivityLibraryView, after: ActivityLibraryView) =>
  after.version < before.version ? before : after
function PointDuringPage() {
  const page = useAuthoringPage(
    'test-session',
    '/libraries',
    ActivityAuthoringLibrariesPageSchema,
    libraryKey,
    latestLibrary,
  )
  return (
    <>
      <button onClick={() => void page.refreshItem('/libraries/native', ActivityLibraryViewSchema)}>
        Conferir item
      </button>
      <button onClick={() => void page.reload()}>Recarregar</button>
      <output>
        {page.page
          ? page.page.items.map((item) => `${item.title} v${item.version}`).join(',')
          : 'pending'}
      </output>
      {page.page?.hasMore ? (
        <button onClick={() => void page.more()}>Continuar página</button>
      ) : null}
    </>
  )
}
test('FAM27 a point refresh cannot complete/cancel the initial page or let its old snapshot overwrite the update', async () => {
  const f = fixture(),
    row = f.libraries[0]
  if (!row) throw new Error('Missing point fixture')
  const initial = Promise.withResolvers<Response>()
  let reads = 0,
    initialSignal: AbortSignal | null | undefined
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (String(input).endsWith('/native'))
        return Response.json({ ...row, title: 'Updated point', version: 2 })
      if (++reads === 1) {
        initialSignal = init?.signal
        return initial.promise
      }
      return Response.json({
        items: [{ ...row, title: 'Fresh page', version: 3 }],
        nextCursor: null,
        hasMore: false,
      })
    },
    { preconnect: originalFetch.preconnect },
  )
  await act(async () => f.root.render(<PointDuringPage />))
  await settle()
  await click('Conferir item')
  expect(text()).toContain('pending')
  expect(initialSignal?.aborted).toBe(false)
  await act(async () => {
    initial.resolve(
      Response.json({
        items: [row],
        hasMore: true,
        nextCursor: { kind: 'libraries', libraryId: null, id: row.id, createdAt: precise },
      }),
    )
    await initial.promise
  })
  await settle()
  expect(text()).toContain('Updated point v2')
  expect(buttons('Continuar página').length).toBe(1)
  await click('Recarregar')
  expect(text()).toContain('Fresh page v3')
  expect(text().includes('Updated point v2')).toBe(false)
})

for (const kind of ['libraries', 'activities', 'materials'] as const) {
  test(`FAM27 ${kind}: an empty page with continuation is never presented as the complete empty catalogue`, async () => {
    const f = fixture(),
      transport = globalThis.fetch,
      first = f.libraries[0]
    if (!first) throw new Error('Missing catalogue fixture')
    const path =
      kind === 'activities'
        ? `/api/activity-library/libraries/${first.id}/activities`
        : `/api/activity-library/${kind}`
    globalThis.fetch = Object.assign(
      async (...args: Parameters<typeof fetch>) => {
        if (new URL(String(args[0]), 'http://admin.test').pathname === path)
          return Response.json({
            items: [],
            hasMore: true,
            nextCursor: {
              kind,
              libraryId: kind === 'activities' ? first.id : null,
              id: randomUUID(),
              createdAt: precise,
            },
          })
        return transport(...args)
      },
      { preconnect: originalFetch.preconnect },
    )
    await f.render()
    if (kind === 'activities') await click('Biblioteca 1')
    if (kind === 'materials') await click('Materiais')
    const label =
      kind === 'libraries' ? 'bibliotecas' : kind === 'activities' ? 'atividades' : 'materiais'
    expect(buttons(`Ver mais ${label}`).length).toBe(1)
    expect(text().includes(`Ainda há ${label} para consultar.`)).toBe(true)
    expect(
      text().includes(
        kind === 'libraries'
          ? 'Nenhuma biblioteca ainda'
          : kind === 'activities'
            ? 'Nenhuma atividade ainda'
            : 'Nenhum material ainda',
      ),
    ).toBe(false)
  })
}
