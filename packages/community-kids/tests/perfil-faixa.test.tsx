import { afterEach, expect, mock, test } from 'bun:test'
import { PALETTES } from '@sistemazero/core/palette'
import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { PlatformPreferences } from '../src/components/kids/platform-preferences'
import { PlatformSupports } from '../src/components/kids/platform-supports'

// O Meu espaço nas 7 faixas (proposta de 12/12/2026, pranchas XX-5-Perfil): "Do seu jeito" com o
// Interruptor e a Escolha, a fila de Dias no "Proteja sua sequência" e as cores em cartões.

const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({ refresh: () => {}, push: () => {} }),
}))
const { StreakProtection } = await import('../src/components/kids/streak-protection')

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

function ouvirFetch(resposta: () => Response = () => new Response('{}', { status: 200 })) {
  const pedidos: { url: string; corpo: unknown }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      pedidos.push({ url: String(input), corpo: init?.body ? JSON.parse(String(init.body)) : null })
      return resposta()
    }),
    { preconnect: originalFetch.preconnect },
  )
  return pedidos
}

test('Do seu jeito: interruptores e a escolha de "Ao abrir o Início" gravam na hora, nas 7 faixas', async () => {
  for (const band of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ] as const) {
    const pedidos = ouvirFetch()
    const view = render(
      <PlatformSupports viewerId="ana" band={band} readOnly={false}>
        <PlatformPreferences />
      </PlatformSupports>,
    )
    expect(view.queryByRole('checkbox')).toBeNull()
    expect(view.queryByRole('combobox')).toBeNull()
    fireEvent.click(view.getByRole('switch', { name: 'Menos movimento' }))
    await waitFor(() => expect(view.getByRole('status').textContent).toBe('Preferência guardada.'))
    const segunda = view.getByRole('group', { name: 'Ao abrir o Início' })
    const botoes = segunda.querySelectorAll('button')
    expect(botoes.length).toBe(2)
    expect(botoes[0]?.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(botoes[1]!)
    await waitFor(() => expect(pedidos.length).toBe(2))
    expect(pedidos.map((pedido) => pedido.corpo)).toEqual([
      { platform: { version: 1, reducedMotion: true } },
      { platform: { version: 1, goal: 'explore' } },
    ])
    // As respostas do Arquiteto viram escolhas também; nas outras faixas não aparecem.
    expect(
      view.queryByRole('group', { name: 'Mostrar minha posição na liga para a turma' }) !== null,
    ).toBe(band === 'arquiteto')
    cleanup()
  }
})

test('Proteja sua sequência: a fila de dias marca o começo e o fim e manda o período', async () => {
  const pedidos = ouvirFetch()
  const view = render(
    <PlatformSupports viewerId="ana" band="explorador" readOnly={false}>
      <StreakProtection freezesAvailable={1} onVacation={false} vacationUntil={null} />
    </PlatformSupports>,
  )
  expect(view.container.querySelector('input[type="date"]')).toBeNull()
  fireEvent.click(view.getByRole('button', { name: /Vou viajar/ }))
  const dias = view.getByRole('group', { name: 'Os próximos 14 dias' }).querySelectorAll('button')
  expect(dias.length).toBe(14)
  expect((view.getByRole('button', { name: /Ativar férias/ }) as HTMLButtonElement).disabled).toBe(
    true,
  )
  fireEvent.click(dias[2]!)
  fireEvent.click(dias[5]!)
  const de = dias[2]!.dataset.dia
  const ate = dias[5]!.dataset.dia
  expect(view.container.textContent).toContain('Modo férias: de ')
  fireEvent.click(view.getByRole('button', { name: /Ativar férias/ }))
  await waitFor(() => expect(pedidos.length).toBe(1))
  expect(pedidos[0]).toEqual({
    url: '/api/members/gamification/vacation',
    corpo: { from: de, to: ate },
  })
})

test('As cores da plataforma: cartões com o nome da paleta, a marcada em relevo', () => {
  ouvirFetch(() => new Response(JSON.stringify({ palette: 'blue' }), { status: 200 }))
  const view = render(
    <PalettePicker viewerId="ana" initial="blue" aparencia="cartoes" faixa="visionario" />,
  )
  const grupo = view.getByRole('radiogroup')
  expect(grupo.getAttribute('data-faixa')).toBe('visionario')
  expect(grupo.querySelectorAll('.sz-amostra').length).toBe(PALETTES.length)
  expect(view.getByRole('radio', { name: 'Azul' })).toBeTruthy()
  expect(grupo.querySelector('[data-ativa="true"]')?.getAttribute('data-sz-palette')).toBe('blue')
})
