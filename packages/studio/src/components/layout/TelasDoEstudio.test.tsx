import { afterEach, expect, mock, test } from 'bun:test'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SectionErrorFallback } from './ErrorViews'
import { EstudioBloqueado, EstudioPreparando } from './TelasDoEstudio'

afterEach(cleanup)

test('no Kids, o projeto abrindo é a espera da plataforma', () => {
  const { container } = render(
    <PecasDoKids>
      <EstudioPreparando erro={null} />
    </PecasDoKids>,
  )
  expect(screen.getByRole('status').textContent).toContain('Abrindo o seu projeto')
  expect(container.querySelector('.kz-espera') === null).toBe(false)
})

test('o projeto que não deu para preparar diz por quê e deixa voltar', () => {
  const sair = mock(() => {})
  render(
    <PecasDoKids>
      <EstudioPreparando erro="Este projeto precisa de internet." onExit={sair} />
    </PecasDoKids>,
  )
  expect(screen.getByRole('alert').textContent).toContain('Este projeto precisa de internet.')
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
  expect(sair).toHaveBeenCalledTimes(1)
})

test('o projeto com ferramenta ainda fechada diz a mesma coisa dentro e fora do Kids', () => {
  const dentro = render(
    <PecasDoKids>
      <EstudioBloqueado />
    </PecasDoKids>,
  )
  expect(dentro.container.textContent).toContain('Este projeto usa ferramentas que você ainda')
  cleanup()
  const fora = render(<EstudioBloqueado />)
  expect(fora.container.textContent).toContain('Este projeto usa ferramentas que você ainda')
  expect(fora.container.querySelector('.kz-recado') === null).toBe(true)
})

test('uma parte que não abriu tenta de novo e guarda o texto técnico dobrado', () => {
  const tentar = mock(() => {})
  const { container } = render(
    <PecasDoKids>
      <SectionErrorFallback error={new Error('Failed to fetch')} reset={tentar} />
    </PecasDoKids>,
  )
  expect(container.querySelector('details')?.open).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(tentar).toHaveBeenCalledTimes(1)
})
