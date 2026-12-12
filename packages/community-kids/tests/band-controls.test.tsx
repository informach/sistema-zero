import { expect, test } from 'bun:test'
import { Dias, Escolha, LinhaInterruptor } from '@sistemazero/ui/band-controls'
import { fireEvent, render } from '@testing-library/react'
import { Hand } from 'lucide-react'
import { useState } from 'react'

// Os controles da faixa (proposta de 12/12/2026) com o DOM de verdade: o teclado, o clique na linha
// inteira e a lista que abre por baixo.

function LinhaComEstado() {
  const [ligado, setLigado] = useState(false)
  return (
    <LinhaInterruptor
      icone={<Hand />}
      cor="#1b5cf3"
      titulo="Botões maiores"
      frase="Os botões ficam maiores."
      ligado={ligado}
      onMudar={setLigado}
      faixa="faisca"
    />
  )
}

test('o interruptor muda tocando na linha inteira e é lido como switch com nome e frase', () => {
  const view = render(<LinhaComEstado />)
  const chave = view.getByRole('switch', { name: 'Botões maiores' })
  expect(chave.getAttribute('aria-checked')).toBe('false')
  expect(view.getByText('Desligado')).toBeTruthy()
  fireEvent.click(view.getByText('Os botões ficam maiores.'))
  expect(view.getByRole('switch', { name: 'Botões maiores' }).getAttribute('aria-checked')).toBe(
    'true',
  )
  expect(view.getByText('Ligado')).toBeTruthy()
})

function EscolhaComEstado({ opcoes }: { opcoes: { valor: string; rotulo: string }[] }) {
  const [valor, setValor] = useState(opcoes[0]?.valor ?? '')
  return (
    <>
      <Escolha rotulo="Ao abrir o Início" opcoes={opcoes} valor={valor} onMudar={setValor} />
      <output>{valor}</output>
    </>
  )
}

test('até 4 opções: um toque marca a opção e desmarca a outra', () => {
  const view = render(
    <EscolhaComEstado
      opcoes={[
        { valor: 'guided', rotulo: 'Ver uma proposta guiada' },
        { valor: 'explore', rotulo: 'Retomar minhas criações livres' },
      ]}
    />,
  )
  const grupo = view.getByRole('group', { name: 'Ao abrir o Início' })
  expect(grupo).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Retomar minhas criações livres' }))
  expect(
    view
      .getByRole('button', { name: 'Retomar minhas criações livres' })
      .getAttribute('aria-pressed'),
  ).toBe('true')
  expect(
    view.getByRole('button', { name: 'Ver uma proposta guiada' }).getAttribute('aria-pressed'),
  ).toBe('false')
  expect(view.container.querySelector('output')?.textContent).toBe('explore')
})

test('mais de 4 opções: a lista abre por baixo, anda pelas setas, escolhe com Enter e fecha com Esc', () => {
  const opcoes = ['Azul', 'Turquesa', 'Verde', 'Laranja', 'Rosa', 'Roxo'].map((rotulo) => ({
    valor: rotulo.toLowerCase(),
    rotulo,
  }))
  const view = render(<EscolhaComEstado opcoes={opcoes} />)
  const botao = view.getByRole('button', { name: /Ao abrir o Início/ })
  expect(botao.getAttribute('aria-expanded')).toBe('false')
  fireEvent.keyDown(botao, { key: 'ArrowDown' })
  expect(botao.getAttribute('aria-expanded')).toBe('true')
  const lista = view.getByRole('listbox')
  expect(document.activeElement === lista).toBe(true)
  fireEvent.keyDown(lista, { key: 'ArrowDown' })
  fireEvent.keyDown(lista, { key: 'ArrowDown' })
  const ativa = lista.getAttribute('aria-activedescendant')
  expect(document.getElementById(ativa ?? '')?.textContent).toBe('Verde')
  fireEvent.keyDown(lista, { key: 'Enter' })
  expect(view.container.querySelector('output')?.textContent).toBe('verde')
  expect(botao.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement === botao).toBe(true)
  // Esc fecha sem escolher.
  fireEvent.click(botao)
  fireEvent.keyDown(view.getByRole('listbox'), { key: 'End' })
  fireEvent.keyDown(view.getByRole('listbox'), { key: 'Escape' })
  expect(view.container.querySelector('output')?.textContent).toBe('verde')
  expect(botao.getAttribute('aria-expanded')).toBe('false')
})

function DiasComEstado() {
  const [periodo, setPeriodo] = useState<{ inicio: string | null; fim: string | null }>({
    inicio: null,
    fim: null,
  })
  return (
    <Dias
      rotulo="Próximos 14 dias"
      hoje={new Date(2027, 2, 11)}
      periodo={periodo}
      onMudar={setPeriodo}
    />
  )
}

test('os Dias marcam o começo e o fim com dois toques', () => {
  const view = render(<DiasComEstado />)
  fireEvent.click(view.getByRole('button', { name: 'sábado, 13 de março' }))
  fireEvent.click(view.getByRole('button', { name: 'terça-feira, 16 de março' }))
  const marcados = view
    .getAllByRole('button')
    .filter((dia) => dia.getAttribute('aria-pressed') === 'true')
    .map((dia) => dia.getAttribute('aria-label'))
  expect(marcados).toEqual([
    'sábado, 13 de março',
    'domingo, 14 de março',
    'segunda-feira, 15 de março',
    'terça-feira, 16 de março',
  ])
})
