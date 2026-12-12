import { afterEach, expect, mock, test } from 'bun:test'
import { avisarApoios } from '@sistemazero/member-shell/lib/apoios-evento'
import { useMenosMovimento } from '@sistemazero/member-shell/lib/use-menos-movimento'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { ApoiosDaPagina } from '../src/components/kids/apoios-da-pagina'
import { FaiscaApoios } from '../src/components/kids/faisca/faisca-apoios'
import { PlatformSupports } from '../src/components/kids/platform-supports'

// O menu "Apoios" único (12/12/2026): as quatro opções no desenho da faixa, gravadas no perfil e
// valendo na hora, na página e nas ferramentas abertas; e o "Menos movimento" num hook só.

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  delete document.documentElement.dataset.szReducedMotion
})

function ouvirFetch(status = 200) {
  const corpos: unknown[] = []
  globalThis.fetch = Object.assign(
    mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      corpos.push(JSON.parse(String(init?.body)))
      return new Response('{}', { status })
    }),
    { preconnect: originalFetch.preconnect },
  )
  return corpos
}

function Movimento() {
  return <p>{useMenosMovimento() ? 'parado' : 'andando'}</p>
}

test('useMenosMovimento segue o atributo do perfil no <html> na hora', async () => {
  const view = render(<Movimento />)
  expect(view.getByText('andando')).toBeTruthy()
  act(() => {
    document.documentElement.dataset.szReducedMotion = 'true'
  })
  await waitFor(() => expect(view.queryByText('parado') !== null).toBe(true))
  act(() => {
    document.documentElement.dataset.szReducedMotion = 'false'
  })
  await waitFor(() => expect(view.queryByText('andando') !== null).toBe(true))
})

test('o menu tem as quatro opções com frase, abre e fecha pelo teclado, e grava na hora', async () => {
  const corpos = ouvirFetch()
  const view = render(
    <PlatformSupports viewerId="ana" band="construtor" readOnly={false}>
      <ApoiosDaPagina />
      <Movimento />
    </PlatformSupports>,
  )
  const botao = view.getByRole('button', { name: 'Apoios' })
  expect(botao.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(botao)
  expect(botao.getAttribute('aria-expanded')).toBe('true')
  for (const nome of [
    'Botões maiores',
    'Menos movimento',
    'Palavras junto aos ícones',
    'Botão para ouvir',
  ])
    expect(view.getByRole('switch', { name: nome })).toBeTruthy()
  expect(
    view.getByText('Desliga transições, animações, o mascote animado e vídeos automáticos.'),
  ).toBeTruthy()
  // O Ouvir já vem desligado no Construtor; as palavras, ligadas.
  expect(view.getByRole('switch', { name: 'Botão para ouvir' }).getAttribute('aria-checked')).toBe(
    'false',
  )
  fireEvent.click(view.getByRole('switch', { name: 'Menos movimento' }))
  await waitFor(() => expect(document.documentElement.dataset.szReducedMotion).toBe('true'))
  expect(corpos).toEqual([{ platform: { version: 1, reducedMotion: true } }])
  await waitFor(() => expect(view.queryByText('parado') !== null).toBe(true))
  expect(view.queryByText('Guardar apoios')).toBeNull()
  fireEvent.keyDown(view.getByRole('dialog', { name: 'Apoios' }), { key: 'Escape' })
  expect(botao.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement === botao).toBe(true)
})

test('Faísca: o Ouvir já vem ligado, o estado aparece escrito e a falha devolve a escolha', async () => {
  ouvirFetch(503)
  const view = render(
    <PlatformSupports viewerId="lia" band="faisca" readOnly={false}>
      <FaiscaApoios />
    </PlatformSupports>,
  )
  fireEvent.click(view.getByRole('button', { name: 'Apoios' }))
  expect(view.getByRole('switch', { name: 'Botão para ouvir' }).getAttribute('aria-checked')).toBe(
    'true',
  )
  expect(view.getAllByText('Ligado').length).toBeGreaterThan(0)
  fireEvent.click(view.getByRole('switch', { name: 'Botões maiores' }))
  await waitFor(() => expect(view.getByRole('status').textContent).toContain('Chame um adulto'))
  expect(view.getByRole('switch', { name: 'Botões maiores' }).getAttribute('aria-checked')).toBe(
    'false',
  )
  expect(document.documentElement.dataset.szLargeControls).toBe('false')
})

test('a escolha feita dentro de uma ferramenta chega à página sem recarregar', async () => {
  const view = render(
    <PlatformSupports viewerId="ana" band="inventor" readOnly={false}>
      <ApoiosDaPagina />
    </PlatformSupports>,
  )
  act(() => avisarApoios('ana', { version: 1, largeControls: true, listen: false }))
  await waitFor(() => expect(document.documentElement.dataset.szLargeControls).toBe('true'))
  expect(document.documentElement.dataset.szOuvir).toBe('false')
  fireEvent.click(view.getByRole('button', { name: 'Apoios' }))
  expect(view.getByRole('switch', { name: 'Botões maiores' }).getAttribute('aria-checked')).toBe(
    'true',
  )
  // Outro perfil na mesma página não mexe neste.
  act(() => avisarApoios('bia', { version: 1, largeControls: false }))
  expect(document.documentElement.dataset.szLargeControls).toBe('true')
})

test('somente leitura: o menu mostra os apoios mas não grava', () => {
  const corpos = ouvirFetch()
  const view = render(
    <PlatformSupports viewerId="ana" band="visionario" readOnly>
      <ApoiosDaPagina />
    </PlatformSupports>,
  )
  fireEvent.click(view.getByRole('button', { name: 'Apoios' }))
  expect((view.getByRole('switch', { name: 'Menos movimento' }) as HTMLInputElement).disabled).toBe(
    true,
  )
  expect(view.getByText('Esta sessão só permite consultar.')).toBeTruthy()
  expect(corpos).toEqual([])
})
