import { afterEach, expect, mock, test } from 'bun:test'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { type Ref, useImperativeHandle, useState } from 'react'

// O desenho como resposta do "Conte o que você mudou" (Explorador, prancha P7, 11/12/2026). O
// happy-dom não tem `getContext` nem `toBlob`: o quadro do Pinta entra como um dublê que risca
// (avisa que não está vazio) e entrega um PNG; o pixel de verdade é conferido no navegador.

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
mock.module('@sistemazero/pinta/quadro', () => ({
  QuadroDeDesenho({
    rotulo,
    onMudar,
    handleRef,
  }: {
    rotulo: string
    onMudar?: (vazio: boolean) => void
    handleRef?: Ref<{ png(): Promise<Blob | null>; limpar(): void } | null>
  }) {
    useImperativeHandle(handleRef, () => ({
      png: async () => new Blob([PNG], { type: 'image/png' }),
      limpar: () => {},
    }))
    return (
      <button type="button" aria-label={rotulo} onClick={() => onMudar?.(false)}>
        Riscar
      </button>
    )
  },
}))

const { Conte } = await import('../src/components/kids/aula/conte')
const { DesenhoNoFim } = await import('../src/components/kids/desenho-da-crianca')
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')

const AULA = '33333333-3333-4333-8333-333333333333'
const URL_CURTA = 'https://r2.example/desenho.png?assinado=1'
const visto = (url = URL_CURTA) => ({
  kind: 'reflexao',
  url,
  width: 640,
  height: 400,
  updatedAt: '2026-12-11T12:00:00.000Z',
})

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

/** Quem abre e fecha o quadro é o botão Desenhar do cartão. */
function Cartao() {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAberto(true)}>
        Desenhar
      </button>
      <DesenhoNoFim lessonId={AULA} viewerId="v" aberto={aberto} onAberto={setAberto} />
    </>
  )
}

type Chamada = { url: string; method: string; headers: Headers; body: unknown }
function servidor(responder: (chamada: Chamada) => Response) {
  const chamadas: Chamada[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const chamada = {
      url: String(input),
      method: init?.method ?? 'GET',
      headers: new Headers(init?.headers),
      body: init?.body,
    }
    chamadas.push(chamada)
    return responder(chamada)
  }) as unknown as typeof fetch
  return chamadas
}

test('desenhar e guardar: o PNG vai para a conta e o desenho guardado aparece', async () => {
  const chamadas = servidor((chamada) =>
    Response.json({
      lessonId: AULA,
      drawing: chamada.method === 'PUT' ? visto() : null,
    }),
  )
  const view = render(<Cartao />)
  await waitFor(() => expect(chamadas).toHaveLength(1))
  expect(chamadas[0]?.url).toBe(`/api/members/lessons/${AULA}/learner-drawing`)
  expect(chamadas[0]?.headers.get('x-sz-viewer')).toBe('v')

  fireEvent.click(view.getByRole('button', { name: 'Desenhar' }))
  const guardar = view.getByRole('button', { name: 'Guardar desenho' }) as HTMLButtonElement
  expect(guardar.disabled).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Seu desenho' }))
  expect(guardar.disabled).toBe(false)
  fireEvent.click(guardar)

  await waitFor(() => expect(view.getByRole('status').textContent).toBe('Desenho guardado.'))
  const envio = chamadas[1]
  expect(envio?.method).toBe('PUT')
  expect(envio?.url).toBe(`/api/members/lessons/${AULA}/learner-drawing`)
  expect(envio?.headers.get('content-type')).toBe('image/png')
  expect(envio?.headers.get('x-sz-viewer')).toBe('v')
  expect(envio?.body instanceof Blob).toBe(true)
  expect(new Uint8Array(await (envio?.body as Blob).arrayBuffer())).toEqual(PNG)
  const imagem = view.getByRole('img', { name: 'Seu desenho guardado' })
  expect(imagem.getAttribute('src')).toBe(URL_CURTA)
})

test('o desenho que já está na conta aparece ao abrir', async () => {
  servidor(() => Response.json({ lessonId: AULA, drawing: visto() }))
  const view = render(<Cartao />)
  await waitFor(() =>
    expect(view.queryByRole('img', { name: 'Seu desenho guardado' }) !== null).toBe(true),
  )
})

test('sem a conta: a tela diz e o quadro continua aberto para tentar de novo', async () => {
  servidor((chamada) =>
    chamada.method === 'PUT'
      ? new Response('{}', { status: 503 })
      : Response.json({ lessonId: AULA, drawing: null }),
  )
  const view = render(<Cartao />)
  fireEvent.click(view.getByRole('button', { name: 'Desenhar' }))
  fireEvent.click(view.getByRole('button', { name: 'Seu desenho' }))
  fireEvent.click(view.getByRole('button', { name: 'Guardar desenho' }))
  await waitFor(() =>
    expect(view.getByRole('status').textContent).toContain('Não deu para guardar o desenho'),
  )
  expect(view.getByRole('button', { name: 'Guardar desenho' })).toBeTruthy()
  expect(view.queryByRole('img', { name: 'Seu desenho guardado' }) === null).toBe(true)
})

test('o "Conte o que você mudou" abre o desenho no próprio cartão', () => {
  servidor(() => Response.json({ lessonId: AULA, drawing: null }))
  const comDesenho = render(
    <FaixaDaAula band="explorador">
      <Conte
        lessonId={AULA}
        viewerId="v"
        contexto="Aula"
        voz={false}
        textoDe={() => ''}
        aoGuardar={() => {}}
      />
    </FaixaDaAula>,
  )
  const desenhar = comDesenho.getByRole('button', { name: 'Desenhar' })
  expect(comDesenho.queryByRole('button', { name: 'Seu desenho' }) === null).toBe(true)
  fireEvent.click(desenhar)
  expect(desenhar.getAttribute('aria-expanded')).toBe('true')
  expect(comDesenho.getByRole('button', { name: 'Seu desenho' })).toBeTruthy()
  expect(comDesenho.getByLabelText('Conte com as suas palavras')).toBeTruthy()
})
