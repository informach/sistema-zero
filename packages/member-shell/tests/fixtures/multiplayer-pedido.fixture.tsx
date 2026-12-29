import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

// As janelas da criança acompanhando o pedido de verdade (num DOM próprio: este arquivo roda num
// processo à parte, chamado por `tests/multiplayer-pedido.test.tsx`).
GlobalRegistrator.register()
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { PedidoDeJogoDaCrianca } = await import('../../src/components/multiplayer-pedido')
type BuscarPedido = import('../../src/components/multiplayer-pedido').BuscarPedido

const PEDIDO = '22222222-2222-4222-8222-222222222222'
const SALA = '33333333-3333-4333-8333-333333333333'

type Resposta = { status: string; room?: { roomId: string; generation: number } } | 'falha'

/**
 * Um `fetch` falso que devolve a sequência de situações, uma por leitura (a última se repete). O
 * cancelamento (`POST …/cancelar`) responde `cancelar` (ou `cancelled`) e fica em `cancelamentos`.
 */
function sequencia(respostas: Resposta[], cancelar: Resposta = { status: 'cancelled' }) {
  const urls: string[] = []
  const cancelamentos: string[] = []
  const buscar = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === 'POST') {
      cancelamentos.push(String(input))
      if (cancelar === 'falha') return Response.json({}, { status: 503 })
      return Response.json({
        request: { id: PEDIDO, status: cancelar.status, room: cancelar.room ?? null },
      })
    }
    urls.push(String(input))
    const resposta = respostas[Math.min(urls.length - 1, respostas.length - 1)] ?? 'falha'
    if (resposta === 'falha') return Response.json({}, { status: 503 })
    return Response.json({
      request: { id: PEDIDO, status: resposta.status, room: resposta.room ?? null },
    })
  }) as BuscarPedido
  return { buscar, urls, cancelamentos }
}

let root: ReturnType<typeof createRoot> | null = null
afterEach(() => {
  act(() => root?.unmount())
  root = null
  document.body.innerHTML = ''
})

async function montar(
  props: Partial<Parameters<typeof PedidoDeJogoDaCrianca>[0]> & {
    buscar: BuscarPedido
  },
) {
  const host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  const eventos: string[] = []
  await act(async () => {
    root?.render(
      <PedidoDeJogoDaCrianca
        requestId={PEDIDO}
        intervaloMs={5}
        onAprovado={(room) => eventos.push(`aprovado:${room.roomId}:${room.generation}`)}
        onCancelar={() => eventos.push('cancelar')}
        onVoltar={() => eventos.push('voltar')}
        {...props}
      />,
    )
  })
  return eventos
}

const espera = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
const titulo = () => document.querySelector('[role="dialog"] h2')?.textContent ?? null

test('esperando o responsável, depois a sala, depois o jogo começa', async () => {
  const { buscar, urls } = sequencia([
    { status: 'guardian_pending' },
    { status: 'pending' },
    { status: 'approved', room: { roomId: SALA, generation: 2 } },
  ])
  const eventos = await montar({ buscar })
  expect(titulo()).toBe('Pedido enviado')
  expect(document.body.textContent?.includes('Quem cuida de você na sua conta')).toBe(true)
  for (let i = 0; i < 20 && titulo() === 'Pedido enviado'; i++) await espera(5)
  expect(titulo()).toBe('Seu responsável deixou')
  for (let i = 0; i < 20 && titulo() !== null; i++) await espera(5)
  expect(titulo()).toBe(null)
  expect(eventos).toEqual([`aprovado:${SALA}:2`])
  expect(urls.every((url) => url === `/api/multiplayer/pedidos/${PEDIDO}`)).toBe(true)
  // Aprovado é o fim: não lê mais.
  const lidas = urls.length
  await espera(30)
  expect(urls.length).toBe(lidas)
})

test('a leitura que falha guarda a janela de agora e tenta de novo', async () => {
  const { buscar, urls } = sequencia(['falha', 'falha', { status: 'pending' }])
  await montar({ buscar })
  expect(titulo()).toBe('Pedido enviado')
  for (let i = 0; i < 20 && titulo() === 'Pedido enviado'; i++) await espera(5)
  expect(titulo()).toBe('Seu responsável deixou')
  expect(urls.length >= 3).toBe(true)
})

test('recusado: "Desta vez não deu", sem dizer quem recusou, e a leitura para', async () => {
  const { buscar, urls } = sequencia([{ status: 'denied' }])
  const eventos = await montar({ buscar })
  for (let i = 0; i < 20 && titulo() !== 'Desta vez não deu'; i++) await espera(5)
  expect(titulo()).toBe('Desta vez não deu')
  expect(document.body.textContent?.includes('quem abriu a sala')).toBe(false)
  const lidas = urls.length
  await espera(30)
  expect(urls.length).toBe(lidas)
  const botao = [...document.querySelectorAll('button')].find(
    (item) => item.textContent === 'Voltar para o meu jogo',
  )
  act(() => botao?.click())
  expect(eventos).toEqual(['voltar'])
})

test('vencido e pedido que sumiu (404) também viram "Desta vez não deu"', async () => {
  const sumiu = (async () => Response.json({}, { status: 404 })) as BuscarPedido
  await montar({ buscar: sumiu })
  for (let i = 0; i < 20 && titulo() !== 'Desta vez não deu'; i++) await espera(5)
  expect(titulo()).toBe('Desta vez não deu')
})

const botaoCancelar = () =>
  [...document.querySelectorAll('button')].find((item) => item.textContent === 'Cancelar o pedido')

test('"Cancelar o pedido" cancela no servidor (MP-45), para a leitura e avisa quem monta', async () => {
  const { buscar, urls, cancelamentos } = sequencia([{ status: 'guardian_pending' }])
  const eventos = await montar({ buscar })
  await act(async () => botaoCancelar()?.click())
  for (let i = 0; i < 20 && eventos.length === 0; i++) await espera(5)
  expect(cancelamentos).toEqual([`/api/multiplayer/pedidos/${PEDIDO}/cancelar`])
  expect(eventos).toEqual(['cancelar'])
  const lidas = urls.length
  await espera(30)
  expect(urls.length).toBe(lidas)
})

test('o cancelamento que falha mantém a janela, para tentar de novo', async () => {
  const { buscar, cancelamentos } = sequencia([{ status: 'pending' }], 'falha')
  const eventos = await montar({ buscar })
  await act(async () => botaoCancelar()?.click())
  for (let i = 0; i < 10; i++) await espera(5)
  expect(cancelamentos.length).toBe(1)
  expect(eventos).toEqual([])
  expect(botaoCancelar()?.disabled).toBe(false)
})

test('o pedido aprovado no meio do cancelamento: a criança desistiu, a janela fecha sem entrar', async () => {
  const { buscar } = sequencia([{ status: 'pending' }], {
    status: 'approved',
    room: { roomId: SALA, generation: 1 },
  })
  const eventos = await montar({ buscar })
  await act(async () => botaoCancelar()?.click())
  for (let i = 0; i < 20 && eventos.length === 0; i++) await espera(5)
  expect(eventos).toEqual(['cancelar'])
})
