import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { createStudioRuntimeAuthority } from '../../runtime/authority'
import { PYGAME_EXTENSION } from '../../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION, RAYLIB_3D_EXTENSION } from '../../runtime/python/raylib/contract'
import { pythonEnvironmentFixture } from '../../state/fixtures/pythonEnvironment'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import {
  StudioMultiplayerChildProvider,
  StudioMultiplayerLabProvider,
} from '../../studio/multiplayer-lab'
import { StudioRuntimeEnvironmentProvider } from '../../studio/runtime-environment'
import { ClassicDock } from '../layout/ClassicDock'
import { ExtensionsPanel } from './ExtensionsPanel'

afterEach(cleanup)

test('same environment updates installation availability and cancels an older pending operation', async () => {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  const initial = {
    available: true,
    pythonAuthoring: [],
    grantedExtensionIds: ['python-turtle'],
    capabilities: ['edit' as const],
    curation: null,
    releaseStatus: 'active' as const,
  }
  const authority = createStudioRuntimeAuthority(initial)
  const dynamic = {
    ...environment,
    authority: authority.authority,
    access: () => ({
      ...environment.access(project),
      grantedExtensionIds: [...authority.authority.getSnapshot().grantedExtensionIds],
    }),
  }
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.getState().setProject(project)
  const gate = Promise.withResolvers<void>()
  const entered = Promise.withResolvers<void>()
  const apply = stores.project.getState().applyPythonExtensions
  stores.project.setState({
    applyPythonExtensions: async (...args) => {
      entered.resolve()
      await gate.promise
      return apply(...args)
    },
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioRuntimeEnvironmentProvider value={dynamic}>
        <ExtensionsPanel open onClose={() => {}} />
      </StudioRuntimeEnvironmentProvider>
    </StudioStoresContext.Provider>,
  )
  const install = await screen.findByRole('button', { name: 'Instalar Turtle' })
  expect(install.hasAttribute('disabled')).toBe(false)
  fireEvent.click(install)
  await entered.promise
  await act(async () => authority.update({ ...initial, grantedExtensionIds: [] }))
  expect(screen.getByRole('button', { name: 'Instalar Turtle' }).hasAttribute('disabled')).toBe(
    true,
  )
  await act(async () => {
    gate.resolve()
    await gate.promise
  })
  expect(stores.project.getState().project).toBe(project)
  expect(project.installedExtensions).toEqual([])
  await act(async () => authority.update(initial))
  expect(screen.getByRole('button', { name: 'Instalar Turtle' }).hasAttribute('disabled')).toBe(
    false,
  )
})

for (const revoked of ['environment', 'curation'] as const)
  test(`a committed ${revoked} change during installation is checked at publication`, async () => {
    const { project, environment } = await pythonEnvironmentFixture('classic')
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().setProject(project)
    let release!: () => void
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const apply = stores.project.getState().applyPythonExtensions
    stores.project.setState({
      applyPythonExtensions: async (...args) => {
        await gate
        return apply(...args)
      },
    })
    function content(blocked: boolean) {
      const currentEnvironment =
        blocked && revoked === 'environment'
          ? {
              ...environment,
              access: () => ({ ...environment.access(project), grantedExtensionIds: [] }),
            }
          : environment
      const config = {
        ...STANDALONE_CONFIG,
        learning: {
          ...STANDALONE_CONFIG.learning,
          allowExtensions: blocked && revoked === 'curation' ? [] : undefined,
        },
      }
      return (
        <StudioStoresContext.Provider value={stores}>
          <StudioConfigProvider value={config}>
            <StudioRuntimeEnvironmentProvider value={currentEnvironment}>
              <ExtensionsPanel open onClose={() => {}} />
            </StudioRuntimeEnvironmentProvider>
          </StudioConfigProvider>
        </StudioStoresContext.Provider>
      )
    }
    const mounted = render(content(false))
    fireEvent.click(await screen.findByRole('button', { name: 'Instalar Turtle' }))
    mounted.rerender(content(true))
    await act(async () => {
      release()
      await gate
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Fechar' }).hasAttribute('disabled')).toBe(false),
    )
    expect(screen.queryByRole('alert')).toBeNull()
    expect(stores.project.getState().project).toBe(project)
    expect(project.installedExtensions).toEqual([])
  })

test('the language panel installs lazily, refuses unavailable removal analysis and routes back to JavaScript', async () => {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  const stores = createStudioStores({ persistence: 'none' })
  let analyses = 0
  environment.resolvePythonAnalysis = async () => {
    analyses++
    throw new Error('Análise indisponível')
  }
  stores.project.getState().setProject(project)
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioRuntimeEnvironmentProvider value={environment}>
        <ExtensionsPanel open onClose={() => {}} />
      </StudioRuntimeEnvironmentProvider>
    </StudioStoresContext.Provider>,
  )
  const install = await screen.findByRole('button', { name: 'Instalar Turtle' })
  expect(screen.getByText('Turtle')).toBeTruthy()
  expect(screen.queryByText('Jogo 2D')).toBeNull()
  expect(analyses).toBe(0)
  fireEvent.click(install)
  const remove = await screen.findByRole('button', { name: 'Remover Turtle' })
  expect(stores.project.getState().project?.installedExtensions[0]?.id).toBe('python-turtle')
  expect(analyses).toBe(0)
  fireEvent.click(remove)
  const confirmation = await screen.findByRole('dialog', { name: 'Remover extensão?' })
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Cancelar' }))
  expect(stores.project.getState().project?.installedExtensions).toHaveLength(1)
  fireEvent.click(remove)
  const activeConfirmation = await screen.findByRole('dialog', { name: 'Remover extensão?' })
  fireEvent.click(
    within(activeConfirmation).getByRole('button', {
      name: 'Remover',
    }),
  )
  expect((await within(activeConfirmation).findByRole('alert')).textContent).toContain(
    'análise de remoção',
  )
  expect(stores.project.getState().project?.installedExtensions).toHaveLength(1)
  expect(analyses).toBe(1)
  await act(async () => {
    stores.project.getState().setProject(createEmptyProject('javascript', 'JS'))
    // Await the actual lazy module triggered by the language switch inside React's act.
    await import('./JavaScriptExtensionsPanel')
  })
  await screen.findByText('Jogo 2D')
  expect(screen.queryByText('Turtle')).toBeNull()
})

test('a Python project without a host runtime cannot offer an unapproved installation', async () => {
  const { project } = await pythonEnvironmentFixture('pro')
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.getState().setProject(project)
  render(
    <StudioStoresContext.Provider value={stores}>
      <ExtensionsPanel open onClose={() => {}} />
    </StudioStoresContext.Provider>,
  )
  const install = await screen.findByRole('button', { name: 'Instalar Turtle' })
  expect(install.hasAttribute('disabled')).toBe(true)
  fireEvent.click(install)
  expect(stores.project.getState().project?.installedExtensions).toEqual([])
  // Turtle, Pygame Zero, Pygame-ce and both Raylib extensions explain why they cannot be installed here.
  expect(
    screen.getAllByText('O ambiente Python ainda não está disponível nesta página.'),
  ).toHaveLength(5)
})

for (const retirement of ['unmount', 'close', 'source', 'curation'] as const) {
  test(`removal parser reservation is released on ${retirement} without stale feedback or source writes`, async () => {
    const { project, environment } = await pythonEnvironmentFixture('classic')
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().setProject({
      ...project,
      installedExtensions: [{ id: 'python-turtle', version: '1.0.0', installedAt: 1 }],
    })
    const original = stores.project.getState().project
    const requested = Promise.withResolvers<AbortSignal>()
    const result = Promise.withResolvers<never>()
    environment.resolvePythonAnalysis = async (_project, signal) => {
      requested.resolve(signal)
      return result.promise
    }
    function content(open = true, blocked = false) {
      return (
        <StudioStoresContext.Provider value={stores}>
          <StudioConfigProvider
            value={{
              ...STANDALONE_CONFIG,
              learning: {
                ...STANDALONE_CONFIG.learning,
                allowExtensions: blocked ? [] : undefined,
              },
            }}
          >
            <StudioRuntimeEnvironmentProvider value={environment}>
              <ExtensionsPanel open={open} onClose={() => {}} />
            </StudioRuntimeEnvironmentProvider>
          </StudioConfigProvider>
        </StudioStoresContext.Provider>
      )
    }
    const mounted = render(content())
    fireEvent.click(await screen.findByRole('button', { name: 'Remover Turtle' }))
    fireEvent.click(
      within(await screen.findByRole('dialog', { name: 'Remover extensão?' })).getByRole('button', {
        name: 'Remover',
      }),
    )
    const signal = await requested.promise
    await act(async () => {
      if (retirement === 'unmount') mounted.unmount()
      else if (retirement === 'close') mounted.rerender(content(false))
      else if (retirement === 'curation') mounted.rerender(content(true, true))
      else stores.project.getState().setPythonFile('main.py', 'print(9)\n')
      result.reject(new Error('Old reservation failed'))
      await result.promise.catch(() => {})
    })
    expect(signal.aborted).toBe(true)
    expect(stores.project.getState().project?.installedExtensions).toHaveLength(1)
    if (retirement !== 'source') expect(stores.project.getState().project).toBe(original)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(document.querySelectorAll('iframe')).toHaveLength(0)
  })
}

test('com a Raylib 2D instalada, a Raylib 3D oferece a troca em vez de pedir para remover', async () => {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  const granted = {
    ...environment,
    access: (current: Parameters<typeof environment.access>[0]) => ({
      ...environment.access(current),
      grantedExtensionIds: [RAYLIB_2D_EXTENSION.id, RAYLIB_3D_EXTENSION.id],
    }),
  }
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.getState().setProject({
    ...project,
    installedExtensions: [{ ...RAYLIB_2D_EXTENSION, installedAt: 1 }],
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioRuntimeEnvironmentProvider value={granted}>
        <ExtensionsPanel open onClose={() => {}} />
      </StudioRuntimeEnvironmentProvider>
    </StudioStoresContext.Provider>,
  )
  const swap = await screen.findByRole('button', { name: 'Trocar para Raylib 3D' })
  expect(swap.hasAttribute('disabled')).toBe(false)
  expect(swap.textContent).toBe('Trocar para Raylib 3D')
  expect(screen.getByText('Entra no lugar da Raylib 2D, e o código continua o mesmo.')).toBeTruthy()
  // As outras extensões de tela continuam pedindo para remover antes.
  expect(screen.getByRole('button', { name: 'Instalar Turtle' }).hasAttribute('disabled')).toBe(
    true,
  )
})

describe('o Multiplayer no painel Python (MP-30)', () => {
  /** Um projeto Python com um motor e o ambiente cuja release declara o Multiplayer. */
  async function withEngine(engine: { id: string; version: string }) {
    const { project, environment } = await pythonEnvironmentFixture('classic', [], {
      multiplayer: true,
    })
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().setProject({
      ...project,
      installedExtensions: [{ ...engine, installedAt: 1 }],
    })
    return { stores, environment }
  }
  function panel(
    stores: ReturnType<typeof createStudioStores>,
    environment: Awaited<ReturnType<typeof pythonEnvironmentFixture>>['environment'],
    gate: { lab?: boolean; child?: boolean; allowExtensions?: string[] },
  ) {
    return (
      <StudioStoresContext.Provider value={stores}>
        <StudioConfigProvider
          value={{
            ...STANDALONE_CONFIG,
            learning: { ...STANDALONE_CONFIG.learning, allowExtensions: gate.allowExtensions },
          }}
        >
          <StudioMultiplayerLabProvider value={gate.lab ?? false}>
            <StudioMultiplayerChildProvider value={gate.child ?? false}>
              <StudioRuntimeEnvironmentProvider value={environment}>
                <StudioLayoutProvider value={{ width: 1440, isNarrow: false, isCompact: false }}>
                  <ExtensionsPanel open onClose={() => {}} />
                  <ClassicDock />
                </StudioLayoutProvider>
              </StudioRuntimeEnvironmentProvider>
            </StudioMultiplayerChildProvider>
          </StudioMultiplayerLabProvider>
        </StudioConfigProvider>
      </StudioStoresContext.Provider>
    )
  }
  const tabNames = () => screen.getAllByRole('tab').map((tab) => tab.textContent)

  test('sem o portão da equipe ou das salas da criança, o Multiplayer não aparece', async () => {
    const { stores, environment } = await withEngine(PYGAME_EXTENSION)
    render(panel(stores, environment, {}))
    await screen.findByRole('button', { name: 'Remover Pygame-ce' })
    expect(screen.queryByText('Multiplayer') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Instalar Multiplayer' }) === null).toBe(true)
  })

  test('numa aula ou biblioteca sem o Multiplayer na lista da tarefa, ele não aparece', async () => {
    const { stores, environment } = await withEngine(PYGAME_EXTENSION)
    render(panel(stores, environment, { child: true, allowExtensions: [PYGAME_EXTENSION.id] }))
    await screen.findByRole('button', { name: 'Remover Pygame-ce' })
    expect(screen.queryByRole('button', { name: 'Instalar Multiplayer' }) === null).toBe(true)
  })

  test('sem motor, a criança vê o Multiplayer e o motivo de não poder instalar', async () => {
    const { project, environment } = await pythonEnvironmentFixture('classic', [], {
      multiplayer: true,
    })
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().setProject(project)
    render(panel(stores, environment, { child: true }))
    const install = await screen.findByRole('button', { name: 'Instalar Multiplayer' })
    expect(install.hasAttribute('disabled')).toBe(true)
    fireEvent.click(install)
    expect(stores.project.getState().project?.installedExtensions).toEqual([])
  })

  for (const [gate, label] of [
    [{ child: true }, 'a criança'],
    [{ lab: true }, 'a equipe'],
  ] as const)
    test(`${label} põe o Multiplayer no projeto Python e a aba de jogar aparece`, async () => {
      const { stores, environment } = await withEngine(PYGAME_EXTENSION)
      render(panel(stores, environment, gate))
      expect(tabNames().some((name) => name === 'Jogar junto' || name === 'Quatro jogadores')).toBe(
        false,
      )
      fireEvent.click(await screen.findByRole('button', { name: 'Instalar Multiplayer' }))
      await screen.findByRole('button', { name: 'Remover Multiplayer' })
      expect(stores.project.getState().project?.installedExtensions.map((item) => item.id)).toEqual(
        [PYGAME_EXTENSION.id, 'multiplayer'],
      )
      await waitFor(() =>
        expect(tabNames().includes(gate.lab ? 'Quatro jogadores' : 'Jogar junto')).toBe(true),
      )
    })
})
