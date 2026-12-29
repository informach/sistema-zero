import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { FALHOU, lido } from '../src/lib/home-data'

// O "Tentar de novo" lê a página de novo pelo roteador (o registro de módulos do Bun é um só:
// o resto do módulo fica o de verdade).
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
}))
const { TrilhaDasCriancas } = await import('../src/components/familia/learn/children-band-cards')

const THEO = '22222222-2222-4222-8222-222222222222'
const SOFIA = '33333333-3333-4333-8333-333333333333'

afterEach(() => cleanup())

/** "Para fazer juntos no Kids" do Aprender (Mesa da família, lote 4). */
describe('a trilha das crianças', () => {
  test('cada criança com a faixa e o guia da faixa, quando há guia publicado', () => {
    render(
      <TrilhaDasCriancas
        criancas={lido([
          {
            id: THEO,
            name: 'Theo',
            band: 'explorador',
            guia: { slug: 'guia-explorador', title: 'Guia Explorador' },
          },
          { id: SOFIA, name: 'Sofia', band: 'inventor', guia: null },
        ])}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Para fazer juntos no Kids' })).toBeTruthy()
    expect(screen.getByText(/· Faixa Explorador/)).toBeTruthy()
    expect(screen.getByText(/· Faixa Inventor/)).toBeTruthy()
    const guia = screen.getByRole('link', { name: 'Abrir o guia da faixa de Theo' })
    expect(guia.getAttribute('href')).toBe('/cursos/guia-explorador')
    expect(
      screen.getByRole('link', { name: 'Ver atividades para Sofia' }).getAttribute('href'),
    ).toBe(`/aprender/bibliotecas?crianca=${SOFIA}`)
    // Sem guia publicado, sem botão (a tela não inventa um destino).
    expect(screen.queryByRole('link', { name: 'Abrir o guia da faixa de Sofia' }) === null).toBe(
      true,
    )
  })

  test('sem faixa conhecida, só o nome', () => {
    render(
      <TrilhaDasCriancas criancas={lido([{ id: THEO, name: 'Theo', band: null, guia: null }])} />,
    )
    expect(screen.getByText('Theo')).toBeTruthy()
    expect(screen.queryByText(/Faixa/) === null).toBe(true)
  })

  test('a leitura que falhou diz que falhou, sem lista vazia', () => {
    render(<TrilhaDasCriancas criancas={FALHOU} />)
    expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })
})
