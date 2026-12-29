import { afterEach, beforeEach, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { Voltar } from '@sistemazero/member-shell/components/kids'
import { MeuComputador } from '@sistemazero/member-shell/components/simulador/meu-computador'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const abrir = (faixa: (typeof AGE_BANDS)[number]) =>
  render(
    <MeuComputador
      faixa={faixa}
      perfil="teste"
      voltar={<Voltar href="/criar" para="Criar" />}
      apoios={<button type="button">Apoios</button>}
    />,
  )
const pc = () => screen.getByRole('region', { name: 'Meu Computador' })

for (const faixa of AGE_BANDS)
  test(`Meu Computador · ${faixa}: fica na página, com a Digitação e a Oficina na mesa`, () => {
    abrir(faixa)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Meu Computador')
    expect(screen.getByLabelText('Voltar para Criar').getAttribute('href')).toBe('/criar')
    const alto = screen.getByRole('banner')
    expect(alto.textContent).toContain('para começar.')
    expect(within(alto).getByRole('status').textContent).toBe('')
    expect(pc().dataset.ampliado === undefined).toBe(true)

    const mesa = within(screen.getByRole('list', { name: 'Programas do computador' }))
    for (const nome of ['Digitação', 'Oficina de Ideias'])
      expect(mesa.getAllByRole('button', { name: nome }).length).toBe(1)

    // A prática abre na janela, sem tirar o alto da página.
    fireEvent.click(mesa.getByRole('button', { name: 'Oficina de Ideias' }))
    expect(pc().dataset.ampliado === undefined).toBe(true)
    expect(screen.queryAllByRole('heading', { level: 1 }).length).toBe(1)

    // Quem aumenta é o botão da barra, e o Esc volta.
    fireEvent.click(screen.getByRole('button', { name: 'Ampliar o computador' }))
    expect(pc().dataset.ampliado).toBe('true')
    expect(screen.queryByLabelText('Voltar para Criar') === null).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(pc().dataset.ampliado === undefined).toBe(true)
  })
