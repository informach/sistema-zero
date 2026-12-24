import { afterEach, expect, mock, test } from 'bun:test'
import { DuasVersoesDoExplorador } from '@sistemazero/member-shell/components/lesson-ui/duas-versoes-explorador'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { Gamepad2 } from 'lucide-react'

afterEach(cleanup)

function abrir(
  carregar = async () => ({
    daqui: { quando: new Date(2026, 11, 20, 15, 20).getTime(), capa: null },
    outra: { quando: null, capa: 'data:image/png;base64,AAAA' },
  }),
) {
  const onTrocar = mock(() => {})
  const onFechar = mock(() => {})
  const view = render(
    <DuasVersoesDoExplorador
      titulo="Este jogo mudou em outro computador."
      icone={Gamepad2}
      carregar={carregar}
      trocando={false}
      aviso={null}
      onTrocar={onTrocar}
      onFechar={onFechar}
    />,
  )
  return { view, onTrocar, onFechar }
}

test('usar o daqui só fecha; usar o outro troca as versões de lugar', async () => {
  const { view, onTrocar, onFechar } = abrir()
  await waitFor(() => expect(view.queryByText(/às 15h20/) !== null).toBe(true))
  fireEvent.click(view.getByRole('button', { name: 'Usar este' }))
  expect([onFechar.mock.calls.length, onTrocar.mock.calls.length]).toEqual([1, 0])
  fireEvent.click(view.getByRole('button', { name: /O outro/ }))
  fireEvent.click(view.getByRole('button', { name: 'Usar este' }))
  expect([onFechar.mock.calls.length, onTrocar.mock.calls.length]).toEqual([1, 1])
})

test('sem conseguir ler a data, a escolha continua valendo', () => {
  const { view } = abrir(async () => {
    throw new Error('sem leitura')
  })
  expect(view.getByRole('button', { name: /O daqui/ }).getAttribute('aria-pressed')).toBe('true')
  expect(view.getByText(/A outra continua guardada neste computador\./) !== null).toBe(true)
})
