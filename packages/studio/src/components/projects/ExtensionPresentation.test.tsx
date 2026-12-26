import { afterEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { useProjectStore } from '../../state/projectStore'
import { resolveLearning, STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import type { StudioExtensionPresentation } from '../../studio/extension-presentation'
import { JavaScriptExtensionsPanel } from '../extensions/JavaScriptExtensionsPanel'
import { type NewProjectCreateOptions, NewProjectModal } from './NewProjectModal'

const noop = () => undefined
const emptyOffer: StudioExtensionPresentation = {
  offeredIds: [],
  initialIds: [],
  detail: 'initial',
}
const entry: StudioExtensionPresentation = {
  offeredIds: ['game-2d', 'game-2d-advanced'],
  initialIds: ['game-2d'],
  detail: 'initial',
}
const proTemplate = {
  id: 'vanilla-js',
  name: 'JavaScript',
  description: 'Página',
  engine: 'web',
  devScript: 'dev',
} as const

function createButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: 'Criar e abrir' }) as HTMLButtonElement
}

afterEach(() => {
  cleanup()
  useProjectStore.setState({ project: null, isDirty: false, saveError: null })
})

describe('new creation presentation', () => {
  it('offers at most two engines first and creates only the engine chosen under Mais criações', async () => {
    const created: NewProjectCreateOptions[] = []
    render(
      <NewProjectModal
        open
        defaultName="Meu jogo"
        onClose={noop}
        onCreate={(_name, options) => {
          if (options) created.push(options)
        }}
        javascriptStartingExtensions={['cena-viva', 'game-2d', 'game-2d-advanced', 'game-3d']}
        extensionPresentation={{
          offeredIds: ['cena-viva', 'game-2d', 'game-2d-advanced'],
          initialIds: ['cena-viva', 'game-2d', 'game-2d-advanced'],
          detail: 'initial',
        }}
      />,
    )
    expect(screen.getByRole('button', { name: /^Cena Viva/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Jogo 2D Já/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Jogo 2D Avançado/ }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: /^Jogo 3D/ }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mais criações' }))
    fireEvent.click(screen.getByRole('button', { name: /^Jogo 2D Avançado/ }))
    await act(async () => {
      fireEvent.click(createButton())
    })
    expect(created).toEqual([{ kind: 'classic', extensionIds: ['game-2d-advanced'] }])
  })

  it('an explicit empty offer does not restore authorized engines or old defaults', async () => {
    const created: NewProjectCreateOptions[] = []
    render(
      <NewProjectModal
        open
        defaultName="Começo vazio"
        onClose={noop}
        onCreate={(_name, options) => {
          if (options) created.push(options)
        }}
        javascriptStartingExtensions={['game-2d', 'game-3d']}
        defaultStartingExtensions={['game-3d']}
        extensionPresentation={emptyOffer}
      />,
    )
    expect(screen.queryByRole('button', { name: /^Jogo 2D/ }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: /^Jogo 3D/ }) === null).toBe(true)
    await act(async () => {
      fireEvent.click(createButton())
    })
    expect(created).toEqual([{ kind: 'classic', extensionIds: [] }])
  })

  it('a withdrawn block choice cannot submit as an invisible blank even with Pro available', async () => {
    const created = mock((_name: string, _options?: NewProjectCreateOptions) => undefined)
    const props = {
      open: true,
      defaultName: 'Meu jogo',
      onClose: noop,
      onCreate: created,
      professionalAvailable: true,
      templates: [proTemplate],
      javascriptStartingExtensions: ['game-2d', 'game-2d-advanced'],
    }
    const view = render(<NewProjectModal {...props} extensionPresentation={entry} />)
    expect(createButton().disabled).toBe(false)
    view.rerender(<NewProjectModal {...props} extensionPresentation={emptyOffer} />)
    expect(createButton().disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('deixou de ser oferecida')
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    })
    expect(created).not.toHaveBeenCalled()
  })

  for (const previous of ['game-2d', 'blank'] as const) {
    it(`keeps ${previous} visible and selected when a confirmed preset arrives after opening`, async () => {
      const created: NewProjectCreateOptions[] = []
      const props = {
        open: true,
        defaultName: 'Meu jogo',
        onClose: noop,
        onCreate: (_name: string, options?: NewProjectCreateOptions) => {
          if (options) created.push(options)
        },
        javascriptStartingExtensions: ['game-2d', 'game-2d-advanced'],
        defaultStartingExtensions: previous === 'blank' ? [] : ['game-2d'],
      }
      const view = render(<NewProjectModal {...props} />)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Nome que inventei' } })
      view.rerender(
        <NewProjectModal
          {...props}
          extensionPresentation={{
            ...entry,
            initialIds: ['game-2d-advanced'],
          }}
        />,
      )
      const selected = screen.getByRole('button', {
        name: previous === 'blank' ? /^Em branco/ : /^Jogo 2D Já/,
      })
      expect(selected.getAttribute('aria-pressed')).toBe('true')
      expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('Nome que inventei')
      await act(async () => {
        fireEvent.click(createButton())
      })
      expect(created).toEqual([
        { kind: 'classic', extensionIds: previous === 'blank' ? [] : ['game-2d'] },
      ])
    })
  }

  it('expanded detail shows alternatives without selecting a different engine', () => {
    render(
      <NewProjectModal
        open
        defaultName="Meu jogo"
        onClose={noop}
        onCreate={noop}
        javascriptStartingExtensions={['game-2d', 'game-2d-advanced']}
        defaultStartingExtensions={['game-2d-advanced']}
        extensionPresentation={{ ...entry, detail: 'expanded' }}
      />,
    )
    const marcado = (nome: RegExp) =>
      screen.getByRole('button', { name: nome }).getAttribute('aria-pressed')
    expect(marcado(/^Jogo 2D Já/)).toBe('true')
    expect(marcado(/^Jogo 2D Avançado/)).toBe('false')
  })
})

describe('existing projects', () => {
  const config = {
    ...STANDALONE_CONFIG,
    learning: resolveLearning({
      level: 'avancado-3d',
      allowExtensions: ['game-3d', 'game-2d'],
      extensionPresentation: emptyOffer,
    }),
  }

  it('keeps an authorized installed engine visible outside the offer, preserving the project', () => {
    const project = createEmptyProject('old-project', 'Minha criação antiga')
    project.installedExtensions = [{ id: 'game-3d', version: '1.0.0', installedAt: 1 }]
    project.files['script.js'] = 'console.log("Meu projeto continua aqui")'
    useProjectStore.setState({ project, isDirty: false })
    const before = JSON.stringify(project)
    render(
      <StudioConfigProvider value={config}>
        <JavaScriptExtensionsPanel open onClose={noop} />
      </StudioConfigProvider>,
    )
    expect(screen.getByText('Jogo 3D')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Tirar do jogo$/ })).toBeTruthy()
    expect(screen.queryByText('Jogo 2D') === null).toBe(true)
    expect(screen.queryByRole('button', { name: /^Pôr no meu jogo$/ }) === null).toBe(true)
    expect(JSON.stringify(useProjectStore.getState().project)).toBe(before)
  })
})
