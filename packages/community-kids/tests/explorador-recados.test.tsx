import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, waitFor } from '@testing-library/react'
import type { TeacherThreadSummaryView } from '../src/lib/types'
import { type Chamada, EU } from './support/convivio-explorador'
import { renderNoExplorador as render } from './support/no-explorador'

// Os Recados próprios do Explorador (proposta de 24/12/2026, página "14"): a lista com a figura de
// cada recado, responder com um toque, pedir ajuda pelo assunto e contar o que incomodou.

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }),
}))
const {
  ExploradorMeIncomodou,
  ExploradorPedirAjuda,
  ExploradorRecadoAberto,
  ExploradorRecados,
  textoDoPedido,
} = await import('../src/components/kids/explorador/convivio-recados')

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

function servidor(responder: (chamada: Chamada) => Response | Promise<Response>) {
  const chamadas: Chamada[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const chamada: Chamada = {
        metodo: init?.method ?? 'GET',
        caminho: String(input),
        corpo: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      chamadas.push(chamada)
      return responder(chamada)
    },
    { preconnect: originalFetch.preconnect },
  )
  return chamadas
}
const semPedidos = () => servidor(() => Response.json({ requests: [] }))

const recado = (extra: Record<string, unknown> = {}) =>
  ({
    id: 't1',
    title: 'O robô e o foguete',
    contextType: 'mural_publication',
    contextRef: 'peixe',
    courseId: null,
    lessonId: null,
    unread: true,
    lastMessagePreview: 'Adorei o **caminho**!',
    lastMessageRole: 'teacher',
    lastMessageAt: '2026-12-24T10:00:00Z',
    ...extra,
  }) as unknown as TeacherThreadSummaryView

test('a lista: os dois caminhos de ajuda, a figura, o "Novo" e a frase sem marcação', async () => {
  semPedidos()
  const view = render(
    <ExploradorRecados
      recados={[recado(), recado({ id: 't2', title: null, unread: false, contextType: 'general' })]}
      proxima={null}
      figuras={{ t1: { capa: '/capa.png', jogar: null } }}
    />,
  )
  expect(view.getByRole('link', { name: 'Preciso de ajuda' }).getAttribute('href')).toBe(
    '/recados/pedir-ajuda',
  )
  expect(view.getByRole('link', { name: 'Algo me incomodou' }).getAttribute('href')).toBe(
    '/recados/me-incomodou',
  )
  const novo = view.getByRole('link', { name: /O robô e o foguete/ })
  expect(novo.textContent).toContain('Seu jogo')
  expect(novo.textContent).toContain('Novo')
  expect(novo.textContent).toContain('Adorei o caminho !')
  expect(novo.querySelector('img')?.getAttribute('src')).toBe('/capa.png')
  const lido = view.getByRole('link', { name: /Conversa com a equipe/ })
  expect(lido.textContent).not.toContain('Novo')
})

test('sem recado e sem resposta: cada um com a sua frase, e o pedir ajuda continua', () => {
  semPedidos()
  const vazio = render(<ExploradorRecados recados={[]} proxima={null} figuras={{}} />)
  expect(vazio.getByText('Tudo tranquilo por aqui.')).toBeTruthy()
  cleanup()
  const falhou = render(<ExploradorRecados recados={null} proxima={null} figuras={{}} />)
  expect(falhou.getByText('Os recados não vieram agora.')).toBeTruthy()
  expect(falhou.getByRole('link', { name: 'Preciso de ajuda' })).toBeTruthy()
})

test('o pedido guardado: enviar de novo leva a versão, e o que foi sai da lista', async () => {
  let foi = false
  const chamadas = servidor((chamada) => {
    if (chamada.caminho.endsWith('/retry')) {
      foi = true
      return Response.json({ state: 'delivered', requestId: 'p1', conversationId: 'c1' })
    }
    return Response.json({
      requests: foi
        ? []
        : [
            {
              id: 'p1',
              title: 'Dúvida',
              state: 'route_pending',
              body: 'Meu robô não anda',
              version: 4,
            },
            { id: 'p2', title: 'Antigo', state: 'canceled', body: 'Outro', version: 1 },
          ],
    })
  })
  const view = render(<ExploradorRecados recados={[]} proxima={null} figuras={{}} />)
  await view.findByText('Meu robô não anda')
  expect(view.getByText('Não foi ainda. Ficou guardado aqui.')).toBeTruthy()
  expect(view.queryByText('Outro') === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Enviar de novo' }))
  await view.findByText(/Seu pedido foi!/)
  expect(chamadas.find((item) => item.metodo === 'POST')).toEqual({
    metodo: 'POST',
    caminho: '/api/members/help-requests/p1/retry',
    corpo: { expectedVersion: 4 },
  })
  await waitFor(() => expect(view.queryByText('Meu robô não anda') === null).toBe(true))
})

const mensagem = (id: string, authorRole: 'teacher' | 'student', body: string) => ({
  id,
  threadId: 't1',
  authorRole,
  authorId: null,
  authorName: null,
  body,
  spoken: false,
  createdAt: '2026-12-24T10:00:00Z',
})

test('um recado aberto: ouvir, abrir o jogo e responder com um toque; a falha repete a operação', async () => {
  let cai = true
  const base = {
    ...recado(),
    nextCursor: null,
    messages: [mensagem('m1', 'teacher', 'Testou com 4 passos?')],
  }
  const chamadas = servidor((chamada) => {
    if (chamada.caminho.endsWith('/messages')) {
      if (cai) return new Response('{}', { status: 503 })
      return Response.json({
        ...base,
        messages: [...base.messages, mensagem('m2', 'student', 'Vou testar!')],
      })
    }
    return Response.json(chamada.metodo === 'POST' ? { ok: true } : base)
  })
  const view = render(
    <ExploradorRecadoAberto
      threadId="t1"
      viewerId={EU}
      voz={false}
      figura={{ capa: '/capa.png', jogar: '/jogar/j1' }}
      foto={null}
    />,
  )
  await view.findByText('Testou com 4 passos?')
  expect(view.getByRole('link', { name: 'Abrir o jogo' }).getAttribute('href')).toBe('/jogar/j1')
  await waitFor(() => expect(chamadas.some((item) => item.caminho.endsWith('/t1/read'))).toBe(true))
  expect(view.queryAllByRole('textbox')).toHaveLength(0)
  fireEvent.click(view.getByRole('button', { name: 'Vou testar!' }))
  await view.findByRole('alert')
  cai = false
  fireEvent.click(view.getByRole('button', { name: 'Vou testar!' }))
  await waitFor(() => expect(view.queryAllByText('Vou testar!').length).toBe(2))
  const envios = chamadas.filter((item) => item.caminho.endsWith('/messages'))
  expect(envios).toHaveLength(2)
  expect((envios[0]?.corpo as { id: string }).id).toBe((envios[1]?.corpo as { id: string }).id)
  fireEvent.click(view.getByRole('button', { name: 'Escrever' }))
  expect(view.getByLabelText('Sua resposta')).toBeTruthy()
})

test('o recado que não existe mais leva de volta aos Recados', async () => {
  servidor(() => Response.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 }))
  const view = render(
    <ExploradorRecadoAberto threadId="t1" viewerId={EU} voz={false} figura={null} foto={null} />,
  )
  await view.findByText('Este recado não está mais aqui.')
  expect(view.getByRole('link', { name: 'Ver os Recados' }).getAttribute('href')).toBe('/recados')
})

test('pedir ajuda: só o assunto já vale; o pedido entregue leva à conversa', async () => {
  const chamadas = servidor(() =>
    Response.json({ state: 'delivered', requestId: 'p1', conversationId: 'c1' }),
  )
  const view = render(<ExploradorPedirAjuda viewerId={EU} voz={false} />)
  const enviar = view.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement
  expect(enviar.disabled).toBe(true)
  fireEvent.click(view.getByRole('radio', { name: 'Meu jogo' }))
  fireEvent.click(enviar)
  await view.findByText('Seu pedido foi!')
  expect(chamadas[0]?.corpo).toMatchObject({
    purpose: 'general_help',
    origin: { kind: 'general' },
    body: 'Preciso de ajuda. Assunto: Meu jogo',
  })
  expect(view.getByRole('link', { name: 'Ver nos Recados' }).getAttribute('href')).toBe(
    '/recados/c1',
  )
  expect(textoDoPedido('aula', ' Não achei ')).toBe('Não achei\n\nAssunto: Minha aula')
  expect(textoDoPedido(null, 'Oi')).toBe('Oi')
  expect(textoDoPedido(null, '  ')).toBe('')
})

test('o pedido que ficou guardado não diz que foi', async () => {
  servidor(() => Response.json({ state: 'route_pending', requestId: 'p1', version: 1 }))
  const view = render(<ExploradorPedirAjuda viewerId={EU} voz={false} />)
  fireEvent.change(view.getByLabelText('Conte o que aconteceu'), { target: { value: 'Travou' } })
  fireEvent.click(view.getByRole('button', { name: 'Enviar' }))
  await view.findByText('Seu pedido ficou guardado.')
  expect(view.queryByText('Seu pedido foi!') === null).toBe(true)
})

test('contar o que incomodou: basta tocar quem foi; a falha guarda o texto e repete a chave', async () => {
  let cai = true
  const chamadas = servidor(() =>
    cai ? new Response('{}', { status: 503 }) : Response.json({ received: true }, { status: 201 }),
  )
  const view = render(<ExploradorMeIncomodou viewerId={EU} voz={false} />)
  const contar = view.getByRole('button', { name: 'Contar para a equipe' }) as HTMLButtonElement
  expect(contar.disabled).toBe(true)
  fireEvent.click(view.getByRole('radio', { name: 'Algo que vi aqui' }))
  fireEvent.click(contar)
  await view.findByRole('alert')
  cai = false
  fireEvent.click(view.getByRole('button', { name: 'Contar para a equipe' }))
  await view.findByText('Obrigado por contar.')
  const [primeira, segunda] = chamadas.map((item) => item.corpo as Record<string, string>)
  expect(primeira).toMatchObject({ about: 'content', body: 'Algo que vi aqui' })
  expect(segunda?.idempotencyKey).toBe(primeira?.idempotencyKey as string)
})
