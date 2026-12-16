import { expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import { structuredBytes } from '../../../core/structuredBytes'
import { createDocumentEditorStore } from '../../../state/editorStore'
import { animatedScene } from '../../../testing/sceneAnimation'
import { sceneViewportProbe } from '../../../testing/sceneViewportProbe'
import { MoldaToolAccessProvider } from '../../toolAccess'
import { SceneWorkshop } from './SceneWorkshop'

for (const band of AGE_BANDS) {
  test(`${band}: apresentação conserva modelo, seleção e operações autorizadas`, async () => {
    const source = animatedScene()
    const editor = createDocumentEditorStore({
      asset: source,
      sizeOf: structuredBytes,
      persistence: { save: async () => {} },
      autosaveMs: 60_000,
    })
    const probe = sceneViewportProbe()
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', band)}>
        <SceneWorkshop editor={editor} viewportFactory={probe.factory} />
      </CreatorPresentationProvider>,
    )
    try {
      await waitFor(() => expect(probe.ports.length).toBeGreaterThan(0))
      if (band === 'faisca' || band === 'explorador')
        fireEvent.click(screen.getByRole('tab', { name: 'Peças' }))
      fireEvent.click(screen.getByRole('button', { name: 'Escolher corpo' }))
      const select = screen.getByRole('button', { name: COPY.scene.selectTool })
      expect(select.textContent).toContain(COPY.scene.selectTool)
      if (band === 'faisca') expect(select.style.minHeight).toBe('56px')
      fireEvent.click(screen.getByRole('button', { name: COPY.scene.rotate }))
      expect(
        screen.getByRole('button', { name: COPY.scene.rotate }).getAttribute('aria-pressed'),
      ).toBe('true')
      expect(editor.getState().content).toBe(source)
      expect(editor.getState().canUndo).toBe(false)
      if (band === 'faisca' || band === 'explorador') {
        expect(screen.queryByRole('button', { name: 'Aro' }) === null).toBe(true)
        fireEvent.click(screen.getByRole('button', { name: 'Mais formas' }))
        fireEvent.click(screen.getByRole('button', { name: 'Aro' }))
        expect(editor.getState().canUndo).toBe(true)
        act(() => editor.getState().undo())
        expect(editor.getState().content.nodes).toEqual(source.nodes)
      }
    } finally {
      view.unmount()
      editor.getState().dispose()
    }
  })
}

test('descobrir opções não amplia famílias negadas', async () => {
  const editor = createDocumentEditorStore({
    asset: animatedScene(),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
  })
  const probe = sceneViewportProbe()
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'faisca')}>
      <MoldaToolAccessProvider access={{ allow: [] }}>
        <SceneWorkshop editor={editor} viewportFactory={probe.factory} />
      </MoldaToolAccessProvider>
    </CreatorPresentationProvider>,
  )
  try {
    await waitFor(() => expect(probe.ports.length).toBeGreaterThan(0))
    expect(screen.queryByRole('button', { name: 'Mais formas' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.scene.rotate }) === null).toBe(true)
    expect(editor.getState().canUndo).toBe(false)
  } finally {
    view.unmount()
    editor.getState().dispose()
  }
})

test('Explorador: a peça escolhida tem Tamanho, Mover e Girar por toque, sem números, e as vistas em botões', async () => {
  const editor = createDocumentEditorStore({
    asset: animatedScene(),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'explorador')}>
      <SceneWorkshop editor={editor} viewportFactory={probe.factory} />
    </CreatorPresentationProvider>,
  )
  try {
    await waitFor(() => expect(probe.ports.length).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole('tab', { name: 'Peças' }))
    fireEvent.click(screen.getByRole('button', { name: 'Escolher corpo' }))
    const tools = ['Tamanho', 'Mover', 'Girar']
    for (const nome of tools) {
      fireEvent.click(screen.getByRole('button', { name: nome }))
      expect(screen.getByRole('tab', { name: 'Ajustar' }).getAttribute('aria-selected')).toBe(
        'true',
      )
      for (const tool of tools)
        expect(screen.queryByRole('heading', { name: tool }) !== null).toBe(tool === nome)
      expect(screen.queryByRole('spinbutton')).toBeNull()
    }
    fireEvent.click(screen.getByText(/^Vista: /))
    for (const view of ['front', 'right', 'top', 'free'] as const)
      expect(screen.getByRole('button', { name: COPY.editor.model.views[view] })).toBeTruthy()
    // "Onde está" na frase da prancha, com a casa do chão (letra e número) e sem coordenadas,
    // nomes de eixo nem botões.
    const onde = screen.getByRole('region', { name: 'Onde está' })
    expect(
      /^(Na casa [A-Z]+\d+|Da casa [A-Z]+\d+ à [A-Z]+\d+)$/.test(
        onde.querySelector('p')?.textContent ?? '',
      ),
    ).toBe(true)
    expect(onde.querySelectorAll('button, output, input').length).toBe(0)
    expect(/Coluna|Linha|Altura/.test(onde.textContent ?? '')).toBe(false)
  } finally {
    view.unmount()
    editor.getState().dispose()
  }
})

test('Construtor: "Onde está" em casas da mesa, com − e +, e as medidas exatas recolhidas', async () => {
  const editor = createDocumentEditorStore({
    asset: animatedScene(),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'construtor')}>
      <SceneWorkshop editor={editor} viewportFactory={probe.factory} />
    </CreatorPresentationProvider>,
  )
  try {
    await waitFor(() => expect(probe.ports.length).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole('button', { name: 'Escolher corpo' }))
    const onde = screen.getByRole('region', { name: 'Onde está' })
    const coluna = () => Number(onde.querySelectorAll('output')[0]?.textContent)
    // A linha em letra, como nas bordas do chão; a coluna em número.
    expect(/^[A-Z]+$/.test(onde.querySelectorAll('output')[1]?.textContent ?? '')).toBe(true)
    const antes = coluna()
    fireEvent.click(screen.getByRole('button', { name: 'Coluna mais um' }))
    await waitFor(() => expect(coluna()).toBe(antes + 1))
    expect(editor.getState().canUndo).toBe(true)
    expect(screen.getByText('Medidas exatas').closest('details')?.open).toBe(false)
  } finally {
    view.unmount()
    editor.getState().dispose()
  }
})

for (const [band, esperado] of [
  ['explorador', true],
  ['construtor', true],
  ['faisca', false],
  // O Inventor recebe o jeito de projeto do Construtor (creatorBandDeProjeto).
  ['inventor', true],
] as const) {
  test(`${band}: casas da mesa nas bordas do chão ${esperado ? 'ligadas' : 'desligadas'}`, async () => {
    const editor = createDocumentEditorStore({
      asset: animatedScene(),
      sizeOf: structuredBytes,
      persistence: { save: async () => {} },
      autosaveMs: 60_000,
    })
    const probe = sceneViewportProbe()
    const pedidos: boolean[] = []
    const factory: typeof probe.factory = (canvas, callbacks, reducedMotion) => ({
      ...probe.factory(canvas, callbacks, reducedMotion),
      setGroundLabels: (visible: boolean) => {
        pedidos.push(visible)
      },
    })
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', band)}>
        <SceneWorkshop editor={editor} viewportFactory={factory} />
      </CreatorPresentationProvider>,
    )
    try {
      await waitFor(() => expect(pedidos.length).toBeGreaterThan(0))
      expect(pedidos.at(-1)).toBe(esperado)
    } finally {
      view.unmount()
      editor.getState().dispose()
    }
  })
}

for (const band of ['construtor', 'inventor'] as const) {
  // O Inventor recebe o jeito de projeto do Construtor, com o giro em oitavos.
  test(`${band}: girar também em oitavos de volta`, async () => {
    const editor = createDocumentEditorStore({
      asset: animatedScene(),
      sizeOf: structuredBytes,
      persistence: { save: async () => {} },
      autosaveMs: 60_000,
    })
    const probe = sceneViewportProbe()
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', band)}>
        <SceneWorkshop editor={editor} viewportFactory={probe.factory} />
      </CreatorPresentationProvider>,
    )
    try {
      await waitFor(() => expect(probe.ports.length).toBeGreaterThan(0))
      fireEvent.click(screen.getByRole('button', { name: 'Escolher corpo' }))
      fireEvent.click(screen.getByRole('button', { name: COPY.scene.rotate }))
      fireEvent.click(screen.getByText('Ajustar por cliques'))
      const quarto = screen.getByRole('button', { name: 'Girar Lado · X mais' })
      const oitavo = screen.queryByRole('button', { name: 'Girar Lado · X mais um oitavo' })
      expect(oitavo !== null).toBe(true)
      expect(quarto.textContent).toBe('+¼')
      expect(oitavo?.textContent).toBe('+⅛')
      const corpo = () =>
        JSON.stringify(editor.getState().content.nodes.find((node) => node.name === 'corpo'))
      const antes = corpo()
      // Dois oitavos dão o mesmo giro que um quarto.
      fireEvent.click(oitavo as HTMLElement)
      await waitFor(() => expect(corpo() !== antes).toBe(true))
      const umOitavo = corpo()
      fireEvent.click(oitavo as HTMLElement)
      await waitFor(() => expect(corpo() !== umOitavo).toBe(true))
      const doisOitavos = JSON.parse(corpo()).transform
      act(() => editor.getState().undo())
      act(() => editor.getState().undo())
      await waitFor(() => expect(corpo()).toBe(antes))
      fireEvent.click(quarto)
      await waitFor(() => expect(corpo() !== antes).toBe(true))
      const umQuarto = JSON.parse(corpo()).transform
      for (const [i, value] of (umQuarto.rotation as number[]).entries())
        expect(Math.abs(value - doisOitavos.rotation[i])).toBeLessThan(1e-6)
    } finally {
      view.unmount()
      editor.getState().dispose()
    }
  })
}

test('Inventor: frente, lado e cima juntas e o tamanho comparado com outra peça', async () => {
  const editor = createDocumentEditorStore({
    asset: animatedScene(),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const fotos: [number, number, number | undefined][] = []
  const factory: typeof probe.factory = (canvas, callbacks, reducedMotion) => ({
    ...probe.factory(canvas, callbacks, reducedMotion),
    captureImage: (size: number, angle: number, elevation?: number) => {
      fotos.push([size, angle, elevation])
      return 'data:image/png;base64,AAAA'
    },
  })
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'inventor')}>
      <SceneWorkshop editor={editor} viewportFactory={factory} />
    </CreatorPresentationProvider>,
  )
  try {
    await waitFor(() => expect(probe.ports.length).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole('button', { name: 'Escolher corpo' }))
    const painel = screen.getByRole('region', { name: 'Vistas e tamanho' })
    expect(painel.textContent?.includes('Tamanho de corpo')).toBe(true)
    const ver = screen.getByRole('button', { name: 'Ver frente, lado e cima' })
    await waitFor(() => expect((ver as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(ver)
    expect(fotos.length).toBe(3)
    expect(screen.getAllByRole('img', { name: /A criação vista de/ }).length).toBe(3)
  } finally {
    view.unmount()
    editor.getState().dispose()
  }
})
