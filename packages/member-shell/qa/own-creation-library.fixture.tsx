/** Real React DOM + cloud codec; HTTP and browser download ports are boundary doubles. */
import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { studioSealedFixture } from '../tests/fixtures/studio-sealed.fixture'

GlobalRegistrator.register({ url: 'https://familia.test/criar/acervo/molda' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { OwnCreationLibrary } = await import('../src/components/creator/own-creation-library')
const { LearningDocumentProvider } = await import('../src/components/learning-document-provider')
const { resetPageSessionIdForTests } = await import('../src/lib/session-fetch')
const accountId = '0d607800-3c42-4db3-a541-af9f2922d18d'
const sessionId = 'd27640b0-4cd0-47f0-ab11-ac4877171827'
const profileId = '94144494-72f9-400f-8e17-91f44ab97ec8'
let host = document.createElement('div')
let root = createRoot(host)
let requests: { path: string; headers: Headers; method: string }[] = []
const blobs: Blob[] = []
const saved: string[] = []
const makeUrl = spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
  if (!(blob instanceof Blob)) throw Error('O download não produziu um arquivo.')
  blobs.push(blob)
  return 'blob:fixture'
})
const click = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
  this: HTMLAnchorElement,
) {
  saved.push(this.download)
})
const originalFetch = globalThis.fetch
const item = (itemId: string) => ({
  itemId,
  name: itemId,
  kind: 'prop',
  revision: 1,
  bytes: 20,
})
function mount(
  selected = profileId,
  tool: Parameters<typeof OwnCreationLibrary>[0]['tool'] = 'molda',
) {
  const meta = document.createElement('meta')
  meta.name = 'sz-session'
  meta.content = sessionId
  meta.setAttribute('data-learning-profile', selected)
  document.head.replaceChildren(meta)
  document.body.append(host)
  return act(async () => {
    root.render(
      <LearningDocumentProvider scope={{ accountId, sessionId, profileId: selected }}>
        <OwnCreationLibrary tool={tool} accountId={accountId} sessionId={sessionId} />
      </LearningDocumentProvider>,
    )
  })
}
async function until(predicate: () => boolean) {
  for (let n = 0; n < 100; n += 1) {
    if (predicate()) return
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5))
    })
  }
  throw Error('O estado esperado do acervo não chegou.')
}
function button(text: string) {
  const found = [...host.querySelectorAll('button')].find((el) => el.textContent === text)
  if (!found) throw Error(`Botão ausente: ${text}`)
  return found
}
function transport(handle: (path: string, headers: Headers) => Promise<Response> | Response) {
  globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input),
      headers = new Headers(init?.headers)
    requests.push({ path, headers, method: init?.method ?? 'GET' })
    return handle(path, headers)
  }) as typeof fetch
}
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  host = document.createElement('div')
  root = createRoot(host)
  document.head.replaceChildren()
  resetPageSessionIdForTests()
  globalThis.fetch = originalFetch
  requests = []
  blobs.length = 0
  saved.length = 0
  makeUrl.mockClear()
  click.mockClear()
})

test('lê páginas sob D/SID/P e exporta o JSON somente com operações de leitura', async () => {
  const nativeFile = '{"formatVersion":2,"id":"casa","name":"casa","preservado":true}'
  transport((path) => {
    if (path === '/api/criacoes/livres/molda?limit=24')
      return Response.json({ items: [item('casa')], nextCursor: 'proxima' })
    if (path === '/api/criacoes/livres/molda?cursor=proxima&limit=24')
      return Response.json({ items: [item('barco')], nextCursor: null })
    if (path === '/api/criacoes/livres/molda/casa/baixar')
      return Response.json({
        item: item('casa'),
        revision: 1,
        bytes: 20,
        parts: [],
        downloadUrl: 'https://r2.test/casa',
      })
    if (path === 'https://r2.test/casa') return new Response(Bun.gzipSync(nativeFile))
    throw Error(`Pedido inesperado: ${path}`)
  })
  await mount()
  await until(() => host.textContent?.includes('Baixar arquivo') === true)
  expect(requests.map((r) => r.path)).toEqual(['/api/criacoes/livres/molda?limit=24'])
  expect(requests[0]!.headers.get('x-sz-viewer')).toBe(accountId)
  expect(requests[0]!.headers.get('x-sz-session')).toBe(sessionId)
  expect(requests[0]!.headers.get('x-learning-profile-id')).toBe(profileId)
  await act(async () => button('Ver mais criações').click())
  await until(() => host.textContent?.includes('barco') === true)
  await act(async () => button('Baixar arquivo').click())
  await until(() => saved.length === 1)
  expect(saved).toEqual(['casa.molda.json'])
  expect(await blobs[0]!.text()).toBe(nativeFile)
  expect(requests.every((r) => r.method === 'GET')).toBe(true)
  const r2 = requests.find((r) => r.path.startsWith('https://r2.test/'))!
  expect(r2.headers.has('x-sz-session')).toBe(false)
  expect(r2.headers.has('x-sz-viewer')).toBe(false)
  expect(r2.headers.has('x-learning-profile-id')).toBe(false)
})

for (const variant of ['complete', 'corrupt', 'session-change'] as const)
  test(`Estúdio: exportação integral e proteção do documento (${variant})`, async () => {
    const asset = { id: 'imagem', name: 'Desenho', dataUrl: 'data:image/png;base64,b3JpZ2luYWw=' }
    const fixture = await studioSealedFixture({ assets: [asset], documentId: 'jogo' })
    const program = { ...fixture.project, assets: [], sessionId: 'private-session' }
    const native = JSON.stringify({ ...JSON.parse(fixture.json), program })
    const compressed = Bun.gzipSync(native)
    const delayedPart = Promise.withResolvers<Response>()
    const hash = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
    transport((path) => {
      if (path === '/api/criacoes/livres/studio?limit=24')
        return Response.json({ items: [{ ...item('jogo'), kind: 'classic', formatVersion: 2 }] })
      if (path.startsWith('/api/criacoes/livres/studio/jogo/baixar?studioReader='))
        return Response.json({
          item: { ...item('jogo'), kind: 'classic', formatVersion: 2 },
          revision: 1,
          bytes: compressed.length,
          parts: fixture.parts.map((part) => ({
            hash: part.hash,
            bytes: part.bytes.length,
            url: 'https://r2.test/asset',
          })),
          downloadUrl: 'https://r2.test/project',
          studioSealReceipt: {
            protocol: fixture.ticket.protocol,
            nonce: fixture.ticket.nonce,
            requirements: fixture.ticket.requirements,
            gzipSha256: hash(compressed),
            jsonSha256: hash(native),
            manifestBytes: compressed.length,
          },
        })
      if (path === 'https://r2.test/project') return new Response(compressed)
      if (path === 'https://r2.test/asset')
        return variant === 'session-change'
          ? delayedPart.promise
          : new Response(variant === 'corrupt' ? Bun.gzipSync('{}') : fixture.parts[0]!.bytes)
      throw Error(`Pedido inesperado: ${path}`)
    })
    await mount(profileId, 'studio')
    await until(() => host.textContent?.includes('Baixar arquivo') === true)
    await act(async () => button('Baixar arquivo').click())
    if (variant === 'session-change') {
      await until(() => requests.some((request) => request.path === 'https://r2.test/asset'))
      await act(async () => {
        window.dispatchEvent(new Event('sz:session-changed'))
        delayedPart.resolve(new Response(fixture.parts[0]!.bytes))
        await new Promise((resolve) => setTimeout(resolve, 20))
      })
      expect(saved).toEqual([])
      expect(blobs).toEqual([])
    } else if (variant === 'corrupt') {
      await until(() => host.textContent?.includes('Não foi possível baixar') === true)
      expect(saved).toEqual([])
    } else {
      await until(() => saved.length === 1)
      expect(saved).toEqual(['jogo.szproject.json'])
      const exported = JSON.parse(await blobs[0]!.text())
      expect(exported.id).toBe('jogo')
      expect(exported.assets).toEqual([asset])
      expect(exported.files).toEqual(fixture.project.files)
      expect(Object.hasOwn(exported, 'sessionId')).toBe(false)
    }
    expect(requests.every((request) => request.method === 'GET')).toBe(true)
    expect(requests.some((request) => request.path === 'https://r2.test/asset')).toBe(true)
    for (const request of requests.filter((request) =>
      request.path.startsWith('https://r2.test/'),
    )) {
      expect(request.headers.has('x-sz-session')).toBe(false)
      expect(request.headers.has('x-sz-viewer')).toBe(false)
      expect(request.headers.has('x-learning-profile-id')).toBe(false)
    }
  })

for (const change of ['unmount', 'session'] as const)
  test(`a mudança de ${change} impede um arquivo atrasado de ser entregue`, async () => {
    let release: ((response: Response) => void) | undefined
    transport((path) => {
      if (path.endsWith('?limit=24')) return Response.json({ items: [item('casa')] })
      if (path.endsWith('/baixar'))
        return Response.json({
          item: item('casa'),
          revision: 1,
          bytes: 20,
          parts: [],
          downloadUrl: 'https://r2.test/casa',
        })
      return new Promise<Response>((resolve) => {
        release = resolve
      })
    })
    await mount()
    await until(() => host.textContent?.includes('Baixar arquivo') === true)
    await act(async () => button('Baixar arquivo').click())
    await until(() => release !== undefined)
    await act(async () => {
      if (change === 'unmount') root.render(null)
      else window.dispatchEvent(new Event('sz:session-changed'))
    })
    await act(async () => {
      release!(new Response(Bun.gzipSync('{"id":"casa"}')))
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(saved).toEqual([])
    expect(blobs).toEqual([])
    if (change === 'session') expect(host.textContent?.includes('A sessão mudou.')).toBe(true)
  })
