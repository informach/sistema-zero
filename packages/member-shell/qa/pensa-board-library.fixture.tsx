/** Real board UI/codec; HTTP and browser download ports are controlled boundaries. */
import { expect, spyOn, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { emptyPensaBoard } from '@sistemazero/core/pensa'

GlobalRegistrator.register({ url: 'https://familia.test/criar/acervo/pensa' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { LearningDocumentProvider } = await import('../src/components/learning-document-provider')
const { PensaBoardLibrary } = await import('../src/components/creator/pensa-board-library')
const { resetPageSessionIdForTests } = await import('../src/lib/session-fetch')

test('titular lê e exporta o mesmo quadro; nenhuma edição ou IA; troca de documento fecha o transporte', async () => {
  const accountId = crypto.randomUUID(),
    sessionId = crypto.randomUUID(),
    profileId = crypto.randomUUID(),
    id = crypto.randomUUID()
  const documentData = { ...emptyPensaBoard(), title: 'Ideias preservadas' }
  const requests: { path: string; headers: Headers; method: string }[] = []
  const blobs: Blob[] = []
  const originalFetch = globalThis.fetch
  const blobUrl = spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    blobs.push(blob as Blob)
    return 'blob:pensa-library'
  })
  const clicks = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const host = document.createElement('div'),
    root = createRoot(host)
  document.body.append(host)
  document.head.innerHTML = `<meta name="sz-session" content="${sessionId}" data-learning-profile="${profileId}">`
  resetPageSessionIdForTests()
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input)
    requests.push({ path, headers: new Headers(init?.headers), method: init?.method ?? 'GET' })
    if (path === '/api/pensa/boards?page=1&limit=24')
      return Response.json({
        items: [
          { id, title: documentData.title, revision: 7, updatedAt: '2027-04-01T12:00:00.000Z' },
        ],
        nextCursor: { id, updatedAt: '2027-04-01T12:00:00.000123Z' },
      })
    if (
      path.startsWith('/api/pensa/boards?') &&
      new URL(path, location.origin).searchParams.has('after')
    )
      return Response.json({
        items: [
          {
            id: crypto.randomUUID(),
            title: 'Outra ideia preservada',
            revision: 1,
            updatedAt: '2027-03-30T12:00:00.000Z',
          },
        ],
        nextCursor: null,
      })
    if (path === `/api/pensa/boards/${id}`)
      return Response.json({
        id,
        revision: 7,
        document: documentData,
        updatedAt: '2027-04-01T12:00:00.000Z',
      })
    if (path === `/api/pensa/boards/${id}/versions`)
      return Response.json([
        {
          id: crypto.randomUUID(),
          revision: 6,
          updatedAt: '2027-03-31T12:00:00.000Z',
          title: 'Ideia anterior',
          nodeCount: 0,
          linkCount: 0,
        },
      ])
    if (path === `/api/pensa/boards/${id}/versions/6`)
      return Response.json({
        id,
        revision: 6,
        document: { ...documentData, title: 'Ideia anterior' },
        updatedAt: '2027-03-31T12:00:00.000Z',
      })
    throw Error(`Unexpected archive request: ${path}`)
  }) as typeof fetch
  const button = (label: string) => {
    const found = Array.from(host.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === label || item.getAttribute('aria-label') === label,
    )
    if (!found) throw Error(`Missing button: ${label}`)
    return found
  }
  try {
    await act(async () =>
      root.render(
        <LearningDocumentProvider scope={{ accountId, sessionId, profileId }}>
          <PensaBoardLibrary accountId={accountId} sessionId={sessionId} />
        </LearningDocumentProvider>,
      ),
    )
    expect(host.textContent).toContain('Ideias preservadas')
    expect(requests).toHaveLength(1)
    await act(async () => button('Ver mais quadros').click())
    expect(host.textContent).toContain('Outra ideia preservada')
    expect(requests).toHaveLength(2)
    expect(
      JSON.parse(new URL(requests[1]!.path, location.origin).searchParams.get('after')!),
    ).toEqual({ id, updatedAt: '2027-04-01T12:00:00.000123Z' })
    expect(button('Nova ideia').disabled).toBe(true)
    expect(host.textContent).not.toContain('Meus planos de jogos')
    await act(async () => button('Abrir quadro Ideias preservadas').click())
    expect(host.textContent).toContain('modo de visualização')
    await act(async () => button('Mais opções').click())
    await act(async () => button('Baixar quadro').click())
    expect(blobs).toHaveLength(1)
    expect(JSON.parse(await blobs[0]!.text())).toEqual(documentData)
    await act(async () => button('Versões').click())
    await act(async () => button('Versão 6').click())
    expect(host.textContent).toContain('Ideia anterior')
    expect(button('Voltar a esta versão').disabled).toBe(true)
    await act(async () => button('Fechar versões').click())
    expect(requests.every((item) => item.method === 'GET')).toBe(true)
    for (const request of requests) {
      expect(request.headers.get('x-sz-viewer')).toBe(accountId)
      expect(request.headers.get('x-sz-session')).toBe(sessionId)
      expect(request.headers.get(OWNED_LEARNING_PROFILE_HEADER)).toBe(profileId)
    }
    const before = requests.length
    document.querySelector('meta')!.setAttribute('content', crypto.randomUUID())
    await act(async () => button('Voltar aos quadros').click())
    await act(async () => button('Abrir quadro Ideias preservadas').click())
    expect(requests).toHaveLength(before)
    expect(host.textContent).toContain('Não foi possível abrir este quadro.')
  } finally {
    await act(async () => root.unmount())
    host.remove()
    document.head.replaceChildren()
    resetPageSessionIdForTests()
    globalThis.fetch = originalFetch
    blobUrl.mockRestore()
    clicks.mockRestore()
  }
})
