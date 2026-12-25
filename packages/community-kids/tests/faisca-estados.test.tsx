import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'

let refreshes = 0
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    refresh() {
      refreshes += 1
    },
  }),
}))
const { FaiscaPedacoNaoVeio, FaiscaVazio } = await import(
  '../src/components/kids/faisca/faisca-estados'
)

afterEach(() => {
  cleanup()
  refreshes = 0
})

describe('um pedaço não veio e vazio', () => {
  test('um pedaço não veio: um botão de verdade que relê a página', () => {
    const view = render(<FaiscaPedacoNaoVeio titulo="Uma parte não veio agora." />)
    const botao = view.getByRole('button', { name: 'Tentar de novo' })
    expect(botao.className.includes('fx-botao')).toBe(true)
    fireEvent.click(botao)
    expect(refreshes).toBe(1)
    expect(view.container.querySelector('a') === null).toBe(true)
  })

  test('vazio: o Zappy, a frase e o próximo passo', () => {
    const view = render(
      <FaiscaVazio
        frase="Ainda não tem desenho aqui."
        acao={{ href: '/pinta', rotulo: 'Desenhar', ferramenta: 'pinta' }}
      />,
    )
    expect(view.getByRole('link', { name: 'Desenhar' }).getAttribute('href')).toBe('/pinta')
    expect(view.getByText('Ainda não tem desenho aqui.')).toBeTruthy()
  })

  test('a trilha vazia chama um adulto', () => {
    const view = render(<FaiscaVazio frase="Esta trilha ainda está vazia." adulto />)
    expect(view.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
  })
})
