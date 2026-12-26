import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { FirstStepsTour } from './FirstStepsTour'

/**
 * O passeio de primeiros passos (D6, 11/2026): só com `firstStepsTour` (o Estúdio livre; a aula
 * nunca), no jogo de blocos, e uma vez por perfil — "Pular" lembra.
 */
function mount(tour: boolean, explorador = false, kids = false) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({
    project: {
      ...createEmptyProject('01J0000000000000000000TOUR', 'Meu jogo'),
      ...(explorador
        ? { installedExtensions: [{ id: 'cena-viva', version: '0.1.0', installedAt: 1 }] }
        : {}),
    },
    editingAccess: 'author',
  } as never)
  const wrap = (node: ReactElement) => (
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, firstStepsTour: tour, explorador }}>
        {node}
      </StudioConfigProvider>
    </StudioStoresContext.Provider>
  )
  const passeio = <FirstStepsTour />
  return {
    ...render(wrap(kids ? <PecasDoKids>{passeio}</PecasDoKids> : passeio)),
    ui: stores.ui,
  }
}

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)))

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('FirstStepsTour', () => {
  it('sem a opção (a aula) não aparece', async () => {
    mount(false)
    await wait(1400)
    expect(screen.queryByRole('dialog', { name: 'Primeiros passos' })).toBeNull()
  })

  it('no Explorador são dois balões: as gavetas e o Rodar', async () => {
    mount(true, true)
    await wait(1400)
    expect(screen.getByRole('dialog').textContent).toContain('1 de 2')
    expect(screen.getByRole('dialog').textContent).toContain('Abra uma gaveta colorida')
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
    expect(screen.getByRole('dialog').textContent).toContain('Rodar')
    expect(screen.queryByRole('button', { name: 'Próximo' })).toBeNull()
  })

  it('no Kids, o mesmo passeio com os botões do design system', async () => {
    mount(true, true, true)
    await wait(1400)
    const botoes = () => screen.getAllByRole('button').map((botao) => botao.textContent)
    expect(botoes()).toEqual(['Próximo', 'Pular'])
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
    expect(botoes()).toEqual(['Começar!'])
    fireEvent.click(screen.getByRole('button', { name: 'Começar!' }))
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  it('com um painel aberto o balão espera, e volta no mesmo passo quando ele fecha', async () => {
    const { ui } = mount(true, true, true)
    act(() => ui.setState({ maisOpcoes: true }))
    await wait(1400)
    const balao = () => screen.queryByRole('dialog', { name: 'Primeiros passos' })
    expect(balao() === null).toBe(true)
    act(() => ui.setState({ maisOpcoes: false }))
    expect(balao()?.textContent).toContain('1 de 2')
  })

  it('na mesa vazia do Explorador, o balão fica embaixo do "Começar" tracejado', async () => {
    const box = (element: Element, rect: DOMRect) => {
      element.getBoundingClientRect = () => rect
      document.body.append(element)
    }
    const palette = Object.assign(document.createElement('div'), { className: 'blocklyToolbox' })
    const starter = Object.assign(document.createElement('div'), { className: 'sz-cv-fantasma' })
    box(palette, new DOMRect(0, 80, 156, 700))
    box(starter, new DOMRect(178, 103, 299, 86))
    try {
      mount(true, true)
      await wait(1400)
      expect(screen.getByRole('dialog').style.top).toBe('201px')
    } finally {
      palette.remove()
      starter.remove()
    }
  })

  it('quatro balões; "Pular" encerra e não volta mais neste perfil', async () => {
    const first = mount(true)
    await wait(1400)
    const balao = screen.getByRole('dialog', { name: 'Primeiros passos' })
    expect(balao.textContent).toContain('1 de 4')
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
    expect(screen.getByRole('dialog').textContent).toContain('2 de 4')
    fireEvent.click(screen.getByRole('button', { name: 'Pular' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    first.unmount()
    mount(true)
    await wait(1400)
    expect(screen.queryByRole('dialog', { name: 'Primeiros passos' })).toBeNull()
  })
})
