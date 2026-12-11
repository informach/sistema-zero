import { afterEach, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import type { PythonProjectCreationEnvironment } from '../../core/freeProjectOptions'
import { pythonEnvironmentFixture } from '../../state/fixtures/pythonEnvironment'
import { NewProjectModal } from './NewProjectModal'

// O modal é portalado — queries via `screen` (document.body).
function nameInput(): HTMLInputElement {
  return screen.getByRole('textbox') as HTMLInputElement
}

const noop = () => undefined

it('Python-only creation never offers JavaScript and blocks a revoked JavaScript selection', async () => {
  const fixture = await pythonEnvironmentFixture('classic')
  const environments: PythonProjectCreationEnvironment[] = [
    {
      kind: 'classic',
      key: fixture.project.runtime.manifestSha256,
      label: 'Python',
      context: {
        catalog: fixture.environment.catalog,
        runtime: fixture.project.runtime,
        releaseStatus: 'active',
      },
    },
  ]
  const created: unknown[] = []
  const props = {
    open: true,
    defaultName: 'Meu projeto',
    onClose: noop,
    onCreate: (_name: string, options?: unknown) => {
      created.push(options)
    },
    pythonEnvironments: environments,
  }
  const view = render(<NewProjectModal {...props} javascriptAvailable={false} />)
  expect(screen.queryByRole('radio', { name: /^JavaScript/ }) === null).toBe(true)
  await act(async () => fireEvent.click(screen.getByText('Criar e abrir')))
  expect(created).toEqual([
    { programmingLanguage: 'python', kind: 'classic', environmentKey: environments[0]!.key },
  ])
  view.unmount()
  const stale = render(<NewProjectModal {...props} javascriptAvailable />)
  stale.rerender(<NewProjectModal {...props} javascriptAvailable={false} />)
  expect((screen.getByText('Criar e abrir') as HTMLButtonElement).disabled).toBe(true)
  await act(async () => fireEvent.keyDown(nameInput(), { key: 'Enter' }))
  expect(created).toHaveLength(1)
  stale.unmount()
})

it('três estados: a linguagem começa sem escolha; JavaScript com blocos, Python com blocos e com código', async () => {
  const fixture = await pythonEnvironmentFixture('classic')
  const environments: PythonProjectCreationEnvironment[] = (['classic', 'pro'] as const).map(
    (kind) => ({
      kind,
      key: fixture.project.runtime.manifestSha256,
      label: 'Python',
      context: {
        catalog: fixture.environment.catalog,
        runtime: fixture.project.runtime,
        releaseStatus: 'active',
      },
    }),
  )
  const creations: unknown[] = []
  const props = {
    open: true,
    defaultName: 'Meu Python',
    onClose: noop,
    professionalAvailable: true,
    onCreate: (_name: string, options?: unknown) => {
      creations.push(options)
    },
  }
  const view = render(<NewProjectModal {...props} pythonEnvironments={environments} />)
  // Estado 1 (redesenho de 11/2026): nenhuma linguagem marcada e "Criar e abrir" desligado.
  expect((screen.getByRole('radio', { name: /^JavaScript/ }) as HTMLInputElement).checked).toBe(
    false,
  )
  expect((screen.getByRole('radio', { name: /^Python/ }) as HTMLInputElement).checked).toBe(false)
  expect((screen.getByText('Criar e abrir') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: /^JavaScript/ }))
  await act(async () => fireEvent.click(screen.getByText('Criar e abrir')))
  // "Em branco" é em branco mesmo: nenhuma extensão.
  expect(creations).toEqual([{ kind: 'classic', extensionIds: [] }])
  fireEvent.click(screen.getByRole('radio', { name: /^Python/ }))
  await act(async () => fireEvent.click(screen.getByText('Criar e abrir')))
  expect(creations[1]).toEqual({
    programmingLanguage: 'python',
    kind: 'classic',
    environmentKey: environments[0]!.key,
  })
  fireEvent.click(screen.getByRole('radio', { name: /^Com código/ }))
  expect(screen.queryByText('Escolha um ponto de partida')).toBeNull()
  await act(async () => fireEvent.click(screen.getByText('Criar e abrir')))
  expect(creations[2]).toEqual({
    programmingLanguage: 'python',
    kind: 'pro',
    environmentKey: environments[1]!.key,
  })
  view.rerender(<NewProjectModal {...props} pythonEnvironments={[]} />)
  expect(nameInput().value).toBe('Meu Python')
  expect((screen.getByText('Criar e abrir') as HTMLButtonElement).disabled).toBe(true)
  await act(async () => fireEvent.keyDown(nameInput(), { key: 'Enter' }))
  expect(creations.length).toBe(3)
  view.unmount()
})

it('Python discovery can be retried inside the dialog while preserving the chosen name', async () => {
  let retries = 0
  const props = { open: true, defaultName: 'Meu jogo', onClose: noop, onCreate: noop }
  const retry = () => {
    retries++
  }
  const view = render(
    <NewProjectModal
      {...props}
      pythonDiscovery={{
        loading: false,
        unavailable: false,
        error: 'Não foi possível consultar Python.',
        retry,
      }}
    />,
  )
  fireEvent.change(nameInput(), { target: { value: 'Nome inventado' } })
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  expect(retries).toBe(1)
  view.rerender(
    <NewProjectModal {...props} pythonDiscovery={{ loading: true, unavailable: false, retry }} />,
  )
  expect(nameInput().value).toBe('Nome inventado')
  expect(screen.getByRole('status').textContent).toContain('Consultando')
  const fixture = await pythonEnvironmentFixture('classic')
  view.rerender(
    <NewProjectModal
      {...props}
      pythonDiscovery={{ loading: false, unavailable: false, retry }}
      pythonEnvironments={[
        {
          key: fixture.project.runtime.manifestSha256,
          label: 'Python',
          kind: 'classic',
          context: {
            catalog: fixture.environment.catalog,
            runtime: fixture.project.runtime,
            releaseStatus: 'active',
          },
        },
      ]}
    />,
  )
  expect(nameInput().value).toBe('Nome inventado')
  expect(screen.getByRole('radio', { name: /^Python/ })).toBeTruthy()
  view.unmount()
})

describe('NewProjectModal — nome do projeto', () => {
  afterEach(() => {
    cleanup()
  })

  // BUG (07/2026): `templates` (default `[]`) e `defaultName` eram refs novas a
  // cada render do pai e estavam nas deps do reset — o efeito re-disparava e
  // devolvia o campo ao padrão enquanto a criança digitava. O reset agora só
  // acontece na transição fechado→aberto.
  it('preserva a digitação quando o pai re-renderiza com refs novas', () => {
    const { rerender } = render(
      <NewProjectModal open defaultName="Meu projeto 2" onClose={noop} onCreate={noop} />,
    )

    act(() => {
      fireEvent.change(nameInput(), { target: { value: 'Nave do Zappy' } })
    })
    expect(nameInput().value).toBe('Nave do Zappy')

    // Pai re-renderiza (lista recarregada): defaultName novo + templates ref nova.
    rerender(
      <NewProjectModal
        open
        defaultName="Meu projeto 3"
        onClose={noop}
        onCreate={noop}
        templates={[]}
      />,
    )
    expect(nameInput().value).toBe('Nave do Zappy')
  })

  it('nome duplicado mostra aviso e desabilita o Criar (inclusive via Enter)', () => {
    let created = ''
    render(
      <NewProjectModal
        open
        defaultName="Meu projeto 2"
        onClose={noop}
        onCreate={(name) => {
          created = name
        }}
        existingNames={['Nave do Zappy', 'Meu projeto']}
      />,
    )

    act(() => {
      fireEvent.change(nameInput(), { target: { value: 'Nave do Zappy' } })
    })
    expect(screen.getByRole('status').textContent).toContain('Já existe um projeto')

    const create = screen.getByText('Criar e abrir') as HTMLButtonElement
    expect(create.disabled).toBe(true)

    // Enter no input chama submit() direto — o guard interno também segura.
    act(() => {
      fireEvent.keyDown(nameInput(), { key: 'Enter' })
    })
    expect(created).toBe('')

    // Corrigindo o nome, o aviso some e o Criar volta.
    act(() => {
      fireEvent.change(nameInput(), { target: { value: 'Nave do Zappy 2' } })
    })
    expect(screen.queryByRole('status')).toBeNull()
    expect(create.disabled).toBe(false)
  })

  it('reabrir o modal reseta para o nome padrão atual', () => {
    const { rerender } = render(
      <NewProjectModal open defaultName="Meu projeto 2" onClose={noop} onCreate={noop} />,
    )
    act(() => {
      fireEvent.change(nameInput(), { target: { value: 'Rascunho' } })
    })

    rerender(
      <NewProjectModal open={false} defaultName="Meu projeto 2" onClose={noop} onCreate={noop} />,
    )
    rerender(<NewProjectModal open defaultName="Meu projeto 5" onClose={noop} onCreate={noop} />)

    expect(nameInput().value).toBe('Meu projeto 5')
  })
  it('falha ao carregar um kit mantém nome e escolha para tentar novamente', async () => {
    let attempts = 0
    render(
      <NewProjectModal
        open
        defaultName="Meu jogo"
        onClose={noop}
        onCreate={async () => {
          if (++attempts === 1) throw new Error('chunk offline')
        }}
      />,
    )
    await act(async () => {
      fireEvent.click(screen.getByText('Criar e abrir'))
    })
    expect(screen.getByRole('alert').textContent).toContain('tente novamente')
    expect(nameInput().value).toBe('Meu jogo')
    await act(async () => {
      fireEvent.click(screen.getByText('Criar e abrir'))
    })
    expect(attempts).toBe(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

it('revoking a selected template preserves the name, explains the change and rejects Enter', async () => {
  const kit = {
    id: 'canvas-survival',
    name: 'Arena',
    description: '2D',
    devScript: 'dev',
    engine: 'canvas',
  } as const
  let creations = 0
  const props = {
    open: true,
    defaultName: 'Minha arena',
    professionalAvailable: true,
    onClose: noop,
    onCreate: () => {
      creations++
    },
  }
  const view = render(<NewProjectModal {...props} templates={[kit]} />)
  fireEvent.click(screen.getByRole('radio', { name: /^Com código/ }))
  view.rerender(<NewProjectModal {...props} templates={[]} />)
  expect(nameInput().value).toBe('Minha arena')
  expect(screen.getByRole('status').textContent).toContain('deixou de estar disponível')
  expect((screen.getByText('Criar e abrir') as HTMLButtonElement).disabled).toBe(true)
  await act(async () => fireEvent.keyDown(nameInput(), { key: 'Enter' }))
  expect(creations).toBe(0)
  view.unmount()
})

it('ponto de partida (D5): só instala a extensão; o padrão do host vem marcado', async () => {
  const fixture = await pythonEnvironmentFixture('classic')
  const creations: unknown[] = []
  const view = render(
    <NewProjectModal
      open
      defaultName="Meu jogo"
      onClose={noop}
      onCreate={(_name, options) => {
        creations.push(options)
      }}
      javascriptStartingExtensions={['game-2d', 'game-3d']}
      defaultStartingExtensions={['game-2d']}
      pythonEnvironments={[
        {
          kind: 'classic',
          key: fixture.project.runtime.manifestSha256,
          label: 'Python',
          context: {
            catalog: fixture.environment.catalog,
            runtime: fixture.project.runtime,
            releaseStatus: 'active',
          },
        },
      ]}
    />,
  )
  fireEvent.click(screen.getByRole('radio', { name: /^JavaScript/ }))
  expect(screen.getByRole('radio', { name: /^Jogo 3D/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('radio', { name: /^Jogo 2D/ }))
  await act(async () => fireEvent.click(screen.getByText('Criar e abrir')))
  expect(creations[0]).toEqual({ kind: 'classic', extensionIds: ['game-2d'] })
  fireEvent.click(screen.getByRole('radio', { name: /^Python/ }))
  fireEvent.click(screen.getByRole('radio', { name: /^Desenho com a tartaruga/ }))
  await act(async () => fireEvent.click(screen.getByText('Criar e abrir')))
  expect(creations[1]).toMatchObject({
    programmingLanguage: 'python',
    kind: 'classic',
    startingExtensionId: 'python-turtle',
  })
  view.unmount()
})

it('Python só oferece o ponto de partida da extensão liberada no nível', async () => {
  const fixture = await pythonEnvironmentFixture('classic')
  const view = render(
    <NewProjectModal
      open
      defaultName="Meu jogo"
      onClose={noop}
      onCreate={noop}
      javascriptAvailable={false}
      pythonEnvironments={[
        {
          kind: 'classic',
          key: fixture.project.runtime.manifestSha256,
          label: 'Python',
          context: {
            catalog: fixture.environment.catalog,
            runtime: fixture.project.runtime,
            releaseStatus: 'active',
            grantedExtensionIds: ['python-turtle'],
          },
        },
      ]}
    />,
  )
  expect(screen.getByRole('radio', { name: /^Em branco/ })).toBeTruthy()
  expect(screen.getByRole('radio', { name: /^Desenho com a tartaruga/ })).toBeTruthy()
  expect(screen.queryByRole('radio', { name: /^Jogo com Pygame Zero/ })).toBeNull()
  view.unmount()
})

it('com uma linguagem só, a janela já abre nela e mostra o padrão do host', () => {
  const view = render(
    <NewProjectModal
      open
      defaultName="Meu jogo"
      onClose={noop}
      onCreate={noop}
      javascriptStartingExtensions={['game-2d']}
      defaultStartingExtensions={['game-2d']}
    />,
  )
  expect(screen.queryByRole('radio', { name: /^JavaScript/ })).toBeNull()
  expect((screen.getByRole('radio', { name: /^Jogo 2D/ }) as HTMLInputElement).checked).toBe(true)
  expect((screen.getByText('Criar e abrir') as HTMLButtonElement).disabled).toBe(false)
  view.unmount()
})

it('o primeiro quadro da janela já está na linguagem única, antes de qualquer efeito', () => {
  // Na lista, a janela chega por `lazy` e aparece fora do `act`: entre o quadro que mostra a janela e
  // os efeitos, a criança (e o `findByRole` do teste) via a escolha de linguagem que logo sumia.
  // A sonda lê a página no quadro em que a janela aparece (efeito de layout, antes dos passivos;
  // `hidden: true` porque o `<dialog>` só abre no efeito do `Modal`).
  const seen: { code: boolean; javascript: boolean }[] = []
  function FirstFrameProbe() {
    useLayoutEffect(() => {
      seen.push({
        code: screen.queryByRole('radio', { name: /^Com código/, hidden: true }) !== null,
        javascript: screen.queryByRole('radio', { name: /^JavaScript/, hidden: true }) !== null,
      })
    }, [])
    return null
  }
  const kit = {
    id: 'canvas-survival',
    name: 'Arena',
    description: '2D',
    devScript: 'dev',
    engine: 'canvas',
  } as const
  const view = render(
    <>
      <NewProjectModal
        open
        defaultName="Meu jogo"
        professionalAvailable
        templates={[kit]}
        onClose={noop}
        onCreate={noop}
      />
      <FirstFrameProbe />
    </>,
  )
  expect(seen).toEqual([{ code: true, javascript: false }])
  view.unmount()
})

it('no Arquiteto os passos numerados acompanham as escolhas; nas outras faixas não aparecem', async () => {
  const { CreatorPresentationProvider } = await import('@sistemazero/ui/creator-presentation')
  const fixture = await pythonEnvironmentFixture('classic')
  const environments: PythonProjectCreationEnvironment[] = [
    {
      kind: 'classic',
      key: fixture.project.runtime.manifestSha256,
      label: 'Python',
      context: {
        catalog: fixture.environment.catalog,
        runtime: fixture.project.runtime,
        releaseStatus: 'active',
      },
    },
  ]
  const modal = (
    <NewProjectModal
      open
      defaultName="Meu jogo"
      onClose={noop}
      onCreate={noop}
      pythonEnvironments={environments}
    />
  )
  const view = render(
    <CreatorPresentationProvider value={{ band: 'arquiteto' } as never}>
      {modal}
    </CreatorPresentationProvider>,
  )
  const passos = () => screen.getByRole('list', { name: 'Passos para criar' })
  const atual = () => passos().querySelector('[aria-current="step"]')?.textContent
  expect(atual()).toBe('1 Em que linguagem?')
  fireEvent.click(screen.getByRole('radio', { name: /^JavaScript/ }))
  expect(atual()).toBe('2 Ponto de partida')
  view.unmount()
  const outra = render(
    <CreatorPresentationProvider value={{ band: 'inventor' } as never}>
      {modal}
    </CreatorPresentationProvider>,
  )
  expect(screen.queryByRole('list', { name: 'Passos para criar' }) === null).toBe(true)
  outra.unmount()
})
