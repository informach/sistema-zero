import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

/**
 * E-7, a ajuda das oficinas no Escola (happy-dom): a lista dos pedidos, a conversa e a resposta da
 * educadora pelo BFF. O fetch é dublê.
 */
const refreshes: number[] = []
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh: () => refreshes.push(1), push() {}, replace() {} }),
  usePathname: () => '/oficinas/ajuda',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const posts: Array<{ url: string; body: unknown }> = []
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  posts.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null })
  return Response.json({ state: 'recorded' }, { status: 200 })
}) as typeof fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const { HelpListView, HelpConversationView } = await import(
  '../src/components/screens/oficinas-ajuda-screen'
)
const { helpSummary, helpStatusText } = await import('../src/lib/school-workshop-help')
afterEach(() => cleanup())
const ID = '00000000-0000-4000-8000-000000000001'
const item = (over: Record<string, unknown> = {}) => ({
  id: ID,
  title: 'Oficina · Jogos do 5º ano',
  workshopTitle: 'Jogos do 5º ano',
  learnerName: 'Bia',
  workflowStatus: 'waiting_teacher',
  lastMessageAt: '2027-03-10T16:20:00.000Z',
  unread: true,
  ...over,
})

describe('E-7: a ajuda das oficinas no app Escola', () => {
  test('a lista diz quantos pedidos esperam e leva à conversa', () => {
    render(
      <HelpListView
        items={[
          item(),
          item({
            id: ID.replace(/1$/, '2'),
            unread: false,
            workflowStatus: 'waiting_student',
            learnerName: 'Caio',
          }),
        ]}
      />,
    )
    expect(screen.getByText('1 pedido novo de ajuda.')).toBeTruthy()
    expect(screen.getByText('Pedido novo da criança')).toBeTruthy()
    expect(screen.getByText('Respondido')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Bia' }).getAttribute('href')).toBe(
      `/oficinas/ajuda/${ID}`,
    )
  })

  test('sem pedidos e com a leitura caída, o texto certo', () => {
    const { unmount } = render(<HelpListView items={[]} />)
    expect(screen.getByText('Nenhum pedido de ajuda')).toBeTruthy()
    unmount()
    render(<HelpListView items={null} />)
    expect(screen.getByText('Os pedidos de ajuda não carregaram agora.')).toBeTruthy()
  })

  test('a conversa marca como lida, e a resposta vai ao BFF com o id do recado', async () => {
    posts.length = 0
    render(
      <HelpConversationView
        id={ID}
        data={{
          conversation: item(),
          messages: [
            {
              id: 'm1',
              authorRole: 'student',
              authorName: null,
              mine: false,
              body: 'Não consigo fazer o pulo.',
              spoken: true,
              createdAt: '2027-03-10T16:20:00.000Z',
            },
          ],
          nextCursor: null,
        }}
      />,
    )
    expect(screen.getByText('Bia (falou)')).toBeTruthy()
    expect(screen.getByText('Não consigo fazer o pulo.')).toBeTruthy()
    await act(async () => {})
    expect(posts.map((post) => post.url)).toEqual([`/api/oficinas/ajuda/${ID}/lida`])
    // Sem texto, não envia.
    await act(async () => {
      fireEvent.click(screen.getByText('Enviar resposta'))
    })
    expect(screen.getByText('Escreva a resposta antes de enviar.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Sua resposta'), {
      target: { value: 'Tente segurar a tecla por mais tempo.' },
    })
    await act(async () => {
      fireEvent.click(screen.getByText('Enviar resposta'))
    })
    const reply = posts.at(-1)
    expect(reply?.url).toBe(`/api/oficinas/ajuda/${ID}/responder`)
    expect(reply?.body).toMatchObject({ body: 'Tente segurar a tecla por mais tempo.' })
    expect(typeof (reply?.body as { id?: unknown })?.id).toBe('string')
    expect(screen.getByText('Resposta enviada. A criança vê nos Recados.')).toBeTruthy()
    expect(refreshes.length).toBeGreaterThan(0)
  })

  test('as frases puras', () => {
    expect(helpSummary([])).toBe('Nenhum pedido de ajuda das crianças nas suas oficinas.')
    expect(helpSummary([item({ unread: false })])).toBe('1 conversa, nenhuma esperando você.')
    expect(helpStatusText({ workflowStatus: 'resolved', unread: false })).toBe('Resolvido')
  })
})
