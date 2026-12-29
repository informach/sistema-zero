import { afterEach, expect, mock, test } from 'bun:test'
import { Suspenso } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Copy } from 'lucide-react'

afterEach(cleanup)

/** Um "⋯" na altura pedida: no happy-dom nada tem lugar na tela. */
function botaoEm(alto: { valor: number }) {
  const botao = document.createElement('button')
  botao.getBoundingClientRect = () => new DOMRect(300, alto.valor, 44, 44)
  return botao
}

test('o aviso de rolagem que chega depois do toque não fecha; o botão sair do lugar fecha', () => {
  const alto = { valor: 200 }
  const fechou = mock()
  const de = botaoEm(alto)
  render(
    <Suspenso
      rotulo="Mais opções de Dragão"
      de={de}
      opcoes={[{ id: 'copia', icone: Copy, nome: 'Fazer uma cópia', aoEscolher: () => {} }]}
      onFechar={fechou}
    />,
  )
  fireEvent.scroll(window)
  expect(fechou).toHaveBeenCalledTimes(0)
  alto.valor = 120
  fireEvent.scroll(window)
  expect(fechou).toHaveBeenCalledTimes(1)
})
