import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { ListaCriacoes } from '../src/components/familia/crianca/lista-criacoes'

test('troca a página sem acumular cartões e volta se a última criação for retirada', () => {
  const lista = (n: number) => (
    <ListaCriacoes titulo="Jogos" className="grid">
      {Array.from({ length: n }, (_, i) => i + 1).map((id) => (
        <li key={id}>Jogo {id}</li>
      ))}
    </ListaCriacoes>
  )
  const { rerender } = render(lista(9))
  const next = () => screen.getByRole('button', { name: 'Próxima' })
  expect(screen.getAllByRole('listitem')).toHaveLength(4)
  fireEvent.click(next())
  expect(screen.queryByText('Jogo 1')).toBeNull()
  fireEvent.click(next())
  expect(screen.getByText('Jogo 9')).toBeTruthy()
  rerender(lista(8))
  expect(screen.getByText('Página 2 de 2')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
  expect(screen.getByText('Jogo 1')).toBeTruthy()
  rerender(lista(4))
  expect(screen.queryByRole('navigation')).toBeNull()
})
