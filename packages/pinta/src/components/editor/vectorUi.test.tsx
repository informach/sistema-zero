import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import { clearIdbMock } from '../../testing/idbMock'
import { rightColumn, stubColumn } from '../../testing/rightColumnStub'
import { clearImageSampleCache } from '../../vector/imageSampler'
import type { VectorShape } from '../../vector/model'
import { DEFAULT_STYLE, makeRect } from '../../vector/shapes'

const { PintaApp } = await import('../PintaApp')
const { persistAsset, setPintaStorageNamespace } = await import('../../state/persistence')
const { createGalleryStore } = await import('../../state/galleryStore')

beforeEach(() => {
  clearIdbMock()
  // O cache de figuras abertas é de MÓDULO: sem limpar, um caso herdaria a
  // imagem (ou a lápide) do anterior e o `prime` nem decodificaria de novo.
  clearImageSampleCache()
  setPintaStorageNamespace('')
  // O espelho da área de transferência é o localStorage da página (o teste do
  // personagem pequeno copia): cada teste começa limpo, e nada vaza para o
  // arquivo seguinte (o bun não isola módulos e o CI enumera noutra ordem).
  localStorage.clear()
})

describe('ajustar degradê no desenho', () => {
  async function openGradientShape(type: 'linear' | 'radial', rotation = 0): Promise<HTMLElement> {
    const shape: VectorShape = {
      id: 'gradiente-teste',
      type: 'rect',
      x: 40,
      y: 40,
      w: 100,
      h: 100,
      rx: 0,
      fill: { type, from: '#ffffff', to: '#000000', angle: 0 },
      stroke: null,
      opacity: 1,
      rotation,
    }
    const stage = await openWithShapes([shape])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const rect = stage.querySelector('rect[fill^="url(#"]')
    if (!rect) throw new Error('forma com degradê esperada')
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 80, clientY: 80 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 1, clientX: 80, clientY: 80 })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientAdjust }))
    return stage
  }

  it('entra e sai do modo sem abrir outra ferramenta', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [40, 40], [140, 140])
    await waitFor(() =>
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy(),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientRadial }))
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar no desenho' }))
    expect(screen.queryByRole('dialog', { name: COPY.vector.gradient })).toBeNull()
    expect(screen.getByRole('toolbar', { name: 'Ajustando o degradê' })).toBeTruthy()
    expect(screen.queryByRole('toolbar', { name: COPY.vector.selectionBar })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(screen.queryByRole('toolbar', { name: 'Ajustando o degradê' })).toBeNull()
  })

  it('orienta a selecionar uma forma com degradê antes de ajustar', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    const adjust = screen.getByRole('button', {
      name: COPY.vector.gradientAdjust,
    }) as HTMLButtonElement
    expect(adjust.disabled).toBe(true)
    expect(screen.getByText(COPY.vector.gradientAdjustSelectOne)).toBeTruthy()
  })

  it('não entra no ajuste com duas formas selecionadas', async () => {
    const gradient = { type: 'radial' as const, from: '#ffffff', to: '#000000', angle: 0 }
    const stage = await openWithShapes([
      makeRect({ x: 40, y: 40 }, { x: 140, y: 140 }, { ...DEFAULT_STYLE, fill: gradient }),
      makeRect({ x: 170, y: 40 }, { x: 270, y: 140 }, { ...DEFAULT_STYLE, fill: gradient }),
    ])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const shapes = stage.querySelectorAll('rect[fill^="url(#"]')
    const first = shapes[0]
    const second = shapes[1]
    if (!first || !second) throw new Error('duas formas com degradê esperadas')
    fireEvent.pointerDown(first, { isPrimary: true, pointerId: 21, clientX: 80, clientY: 80 })
    fireEvent.pointerUp(stage, { pointerId: 21 })
    fireEvent.pointerDown(second, {
      isPrimary: true,
      pointerId: 22,
      clientX: 210,
      clientY: 80,
      shiftKey: true,
    })
    fireEvent.pointerUp(stage, { pointerId: 22 })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    expect(
      (screen.getByRole('button', { name: COPY.vector.gradientAdjust }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })

  it('não entra no ajuste de uma forma trancada', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [40, 40], [140, 140])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientRadial }))
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    fireEvent.click(
      screen.getByRole('button', {
        name: `${COPY.layers.lock}: ${COPY.vector.shapeNames.rect}`,
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: /^Selecionar: / }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    expect(
      (screen.getByRole('button', { name: COPY.vector.gradientAdjust }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })

  it('Esc ou troca de ferramenta encerra o modo', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [40, 40], [140, 140])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientRadial }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientAdjust }))
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.vector.gradientAdjustMode }) === null).toBe(
        true,
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientAdjust }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.brush }))
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.vector.gradientAdjustMode }) === null).toBe(
        true,
      ),
    )
  })

  it('predefinições devolvem a posição padrão do gradiente', async () => {
    const shape: VectorShape = {
      id: 'gradiente-ajustado',
      type: 'rect',
      x: 40,
      y: 40,
      w: 100,
      h: 100,
      rx: 0,
      fill: {
        type: 'linear',
        from: '#ffffff',
        to: '#000000',
        angle: 0,
        start: { x: 0.2, y: 0.2 },
        end: { x: 0.8, y: 0.8 },
      },
      stroke: null,
      opacity: 1,
      rotation: 0,
    }
    const stage = await openWithShapes([shape])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const rect = stage.querySelector('rect[fill^="url(#"]')
    if (!rect) throw new Error('forma com gradiente esperada')
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 80, clientY: 80 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 1, clientX: 80, clientY: 80 })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientH }))
    await waitFor(() => {
      const gradient = stage.querySelector('linearGradient')
      expect(gradient?.getAttribute('x1')).toBe('0')
      expect(gradient?.getAttribute('x2')).toBe('1')
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientRadial }))
    await waitFor(() => {
      const gradient = stage.querySelector('radialGradient')
      expect(gradient).toBeTruthy()
      expect(gradient?.hasAttribute('cx')).toBe(false)
    })
  })

  it('arrastar alças do degradê redondo move o brilho com um desfazer', async () => {
    const stage = await openGradientShape('radial')
    const handle = stage.querySelector('[data-gradient-handle="center"]')
    if (!handle) throw new Error('alça do brilho esperada')
    fireEvent.pointerDown(handle, {
      isPrimary: true,
      pointerId: 11,
      pointerType: 'touch',
      clientX: 90,
      clientY: 90,
    })
    fireEvent.pointerMove(stage, { pointerId: 11, pointerType: 'touch', clientX: 70, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 11, pointerType: 'touch', clientX: 70, clientY: 60 })
    await waitFor(() => {
      expect(stage.querySelector('radialGradient')?.getAttribute('cx')).toBe('0.3')
      expect(stage.querySelector('radialGradient')?.getAttribute('cy')).toBe('0.2')
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() =>
      expect(stage.querySelector('radialGradient')?.hasAttribute('cx')).toBe(false),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.redo }))
    await waitFor(() =>
      expect(stage.querySelector('radialGradient')?.getAttribute('cx')).toBe('0.3'),
    )
  })

  it('arrastar alças do degradê redondo ajusta o alcance', async () => {
    const stage = await openGradientShape('radial')
    const handle = stage.querySelector('[data-gradient-handle="radius"]')
    if (!handle) throw new Error('alça do alcance esperada')
    fireEvent.pointerDown(handle, { isPrimary: true, pointerId: 12, clientX: 140, clientY: 90 })
    fireEvent.pointerMove(stage, { pointerId: 12, clientX: 120, clientY: 90 })
    fireEvent.pointerUp(stage, { pointerId: 12, clientX: 120, clientY: 90 })
    await waitFor(() =>
      expect(stage.querySelector('radialGradient')?.getAttribute('r')).toBe('0.3'),
    )
  })

  it('alças também respondem ao teclado sem mover a forma', async () => {
    const stage = await openGradientShape('radial')
    const center = stage.querySelector('[data-gradient-handle="center"]')
    const radius = stage.querySelector('[data-gradient-handle="radius"]')
    if (!center || !radius) throw new Error('alças do degradê esperadas')
    fireEvent.keyDown(center, { key: 'ArrowRight' })
    expect(stage.querySelector('radialGradient')?.getAttribute('cx')).toBe('0.52')
    expect(stage.querySelector('rect[fill^="url(#"]')?.getAttribute('x')).toBe('40')
    fireEvent.keyDown(radius, { key: 'ArrowUp', shiftKey: true })
    expect(stage.querySelector('radialGradient')?.getAttribute('r')).toBe('0.6')
  })

  it('arrastar alças do degradê linear posiciona começo e fim', async () => {
    const stage = await openGradientShape('linear')
    const start = stage.querySelector('[data-gradient-handle="start"]')
    if (!start) throw new Error('alça inicial esperada')
    fireEvent.pointerDown(start, { isPrimary: true, pointerId: 13, clientX: 40, clientY: 90 })
    fireEvent.pointerMove(stage, { pointerId: 13, clientX: 60, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 13, clientX: 60, clientY: 60 })
    await waitFor(() => {
      expect(stage.querySelector('linearGradient')?.getAttribute('x1')).toBe('0.2')
      expect(stage.querySelector('linearGradient')?.getAttribute('y1')).toBe('0.2')
    })
    const end = stage.querySelector('[data-gradient-handle="end"]')
    if (!end) throw new Error('alça final esperada')
    fireEvent.pointerDown(end, { isPrimary: true, pointerId: 14, clientX: 140, clientY: 90 })
    fireEvent.pointerMove(stage, { pointerId: 14, clientX: 120, clientY: 120 })
    fireEvent.pointerUp(stage, { pointerId: 14, clientX: 120, clientY: 120 })
    await waitFor(() => {
      expect(stage.querySelector('linearGradient')?.getAttribute('x2')).toBe('0.8')
      expect(stage.querySelector('linearGradient')?.getAttribute('y2')).toBe('0.8')
    })
  })

  it('toque parado não grava desfazer e cancelar um arraste restaura a forma', async () => {
    const stage = await openGradientShape('radial')
    const undo = screen.getByRole('button', { name: COPY.editor.undo }) as HTMLButtonElement
    expect(undo.disabled).toBe(true)
    const handle = stage.querySelector('[data-gradient-handle="center"]')
    if (!handle) throw new Error('alça do brilho esperada')
    fireEvent.pointerDown(handle, { isPrimary: true, pointerId: 15, clientX: 90, clientY: 90 })
    fireEvent.pointerUp(stage, { pointerId: 15, clientX: 90, clientY: 90 })
    expect(undo.disabled).toBe(true)
    fireEvent.pointerDown(handle, { isPrimary: true, pointerId: 16, clientX: 90, clientY: 90 })
    fireEvent.pointerMove(stage, { pointerId: 17, clientX: 70, clientY: 60 })
    expect(stage.querySelector('radialGradient')?.hasAttribute('cx')).toBe(false)
    fireEvent.pointerMove(stage, { pointerId: 16, clientX: 70, clientY: 60 })
    await waitFor(() =>
      expect(stage.querySelector('radialGradient')?.getAttribute('cx')).toBe('0.3'),
    )
    fireEvent.pointerCancel(stage, { pointerId: 16 })
    await waitFor(() =>
      expect(stage.querySelector('radialGradient')?.hasAttribute('cx')).toBe(false),
    )
    expect(undo.disabled).toBe(true)
  })

  it('alças de uma forma girada seguem o espaço local do degradê', async () => {
    const stage = await openGradientShape('radial', 90)
    const handle = stage.querySelector('[data-gradient-handle="center"]')
    if (!handle) throw new Error('alça do brilho esperada')
    fireEvent.pointerDown(handle, { isPrimary: true, pointerId: 18, clientX: 90, clientY: 90 })
    fireEvent.pointerMove(stage, { pointerId: 18, clientX: 110, clientY: 90 })
    fireEvent.pointerUp(stage, { pointerId: 18, clientX: 110, clientY: 90 })
    await waitFor(() => {
      expect(stage.querySelector('radialGradient')?.getAttribute('cx')).toBe('0.5')
      expect(stage.querySelector('radialGradient')?.getAttribute('cy')).toBe('0.3')
    })
  })
})

// Deixa o autosave pendente do editor assentar ANTES do próximo arquivo (régua
// do `clipboardUi.test.tsx`): um autosave atrasado caía no IndexedDB do perfil
// depois do `clearIdbMock()` do arquivo seguinte.
afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 30))
})

async function openVectorEditor(
  projectPalette?: readonly string[],
  seedExtra?: (store: ReturnType<typeof createGalleryStore>) => Promise<void>,
  openName = 'livre',
): Promise<void> {
  const seed = createGalleryStore()
  await seed.getState().create({
    kind: 'vector-background',
    name: 'livre',
    width: 480,
    height: 360,
    ...(projectPalette
      ? { projectRef: { id: 'jogo', name: 'Meu jogo', palette: [...projectPalette] } }
      : {}),
  })
  if (seedExtra) await seedExtra(seed)
  render(<PintaApp />)
  const openLabel = new RegExp(`Abrir ${openName}`)
  await waitFor(() => {
    expect(screen.getByRole('button', { name: openLabel })).toBeTruthy()
  })
  fireEvent.click(screen.getByRole('button', { name: openLabel }))
  await waitFor(() => {
    expect(screen.getByText(openName)).toBeTruthy()
  })
}

/**
 * happy-dom não faz layout: dá medida REAL ao palco p/ converter cliques.
 * `scale` é o zoom que a medida finge (documento × zoom, como o `<svg>` real):
 * com ele os `clientX/Y` dos testes são px de TELA de verdade.
 */
function measureStage(scale = 1, doc = { width: 480, height: 360 }): HTMLElement {
  const stage = screen.getByRole('img', { name: 'Área de desenho' })
  const width = doc.width * scale
  const height = doc.height * scale
  ;(stage as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      width,
      height,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  return stage
}

/** A div ROLÁVEL do palco (a régua e o "soltar dentro" medem por ela), com medida real. */
function measureScroll(): HTMLElement {
  const svg = screen.getByRole('img', { name: 'Área de desenho' })
  const scroller = svg.parentElement?.parentElement as HTMLElement
  ;(scroller as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      width: 480,
      height: 360,
      right: 480,
      bottom: 360,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  return scroller
}

/**
 * Rolagem do mouse na div rolável. O `WheelEvent` do happy-dom DESCARTA deltaMode/shiftKey
 * do init, então o evento é montado à mão (o mesmo helper do `pixelSelectionUi.test.tsx`).
 */
function wheel(target: HTMLElement, deltaY: number): void {
  const event = new Event('wheel', { bubbles: true, cancelable: true })
  Object.defineProperties(event, {
    deltaY: { value: deltaY },
    deltaMode: { value: 0 },
    shiftKey: { value: false },
    clientX: { value: 0 },
    clientY: { value: 0 },
  })
  fireEvent(target, event)
}

/**
 * Abre o cenário 'livre' JÁ com formas no disco (sem entrada de undo): o
 * "Desfazer" nasce apagado, então os testes de "nenhuma entrada de undo" têm o
 * que afirmar. Devolve o palco já medido.
 */
async function openWithShapes(shapes: VectorShape[]): Promise<HTMLElement> {
  await openVectorEditor(undefined, async (store) => {
    const asset = store.getState().assets.find((a) => a.name === 'livre')
    if (asset?.kind !== 'vector-background') throw new Error('cenário vetorial esperado')
    await persistAsset({ ...asset, shapes })
  })
  return measureStage()
}

function maskFixture(over: { locked?: boolean } = {}): VectorShape[] {
  return [
    {
      id: 'vagalume',
      type: 'rect',
      x: 20,
      y: 20,
      w: 100,
      h: 100,
      rx: 0,
      fill: '#78dc52',
      stroke: null,
      opacity: 1,
      rotation: 0,
      ...(over.locked ? { locked: true } : {}),
    },
    {
      id: 'janela',
      type: 'ellipse',
      cx: 70,
      cy: 70,
      rx: 28,
      ry: 28,
      fill: '#00a0c8',
      stroke: null,
      opacity: 1,
      rotation: 0,
    },
  ]
}

function marqueeAll(stage: HTMLElement): void {
  fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 5, clientY: 5 })
  fireEvent.pointerMove(stage, { pointerId: 1, clientX: 140, clientY: 140 })
  fireEvent.pointerUp(stage, { pointerId: 1, clientX: 140, clientY: 140 })
}

describe('máscara vetorial no editor', () => {
  it('cria em um commit, desfaz, refaz e solta sem perder as formas', async () => {
    const stage = await openWithShapes(maskFixture())
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    marqueeAll(stage)
    const create = await screen.findByRole('button', { name: COPY.vector.selCreateMask })
    fireEvent.click(create)

    await waitFor(() => {
      expect(stage.querySelector('clipPath#pin-mask-janela')).toBeTruthy()
      expect(stage.querySelector('rect[clip-path="url(#pin-mask-janela)"]')).toBeTruthy()
    })
    expect(screen.getByRole('button', { name: COPY.vector.selReleaseMask })).toBeTruthy()
    expect(
      screen.getByRole('button', {
        name: `Selecionar: ${COPY.vector.shapeNames.ellipse} — ${COPY.vector.maskLayer}`,
      }),
    ).toBeTruthy()

    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    await waitFor(() => expect(stage.querySelector('clipPath')).toBeNull())
    expect(stage.querySelectorAll('rect[fill="#78dc52"]')).toHaveLength(1)
    expect(stage.querySelectorAll('ellipse[fill="#00a0c8"]')).toHaveLength(1)

    fireEvent.click(screen.getAllByRole('button', { name: /^Refazer/ })[0] as HTMLElement)
    await waitFor(() => expect(stage.querySelector('clipPath#pin-mask-janela')).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selReleaseMask }))
    await waitFor(() => expect(stage.querySelector('clipPath')).toBeNull())
    expect(stage.querySelectorAll('rect[fill="#78dc52"]')).toHaveLength(1)
    expect(stage.querySelectorAll('ellipse[fill="#00a0c8"]')).toHaveLength(1)
  })

  it('recusa misturar e apagar uma unidade mascarada com membro trancado', async () => {
    const [content, source] = maskFixture()
    if (!content || !source) throw new Error('formas esperadas')
    const stage = await openWithShapes([
      { ...content, maskId: 'janela' },
      { ...source, locked: true },
    ])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.click(
      screen.getByRole('button', {
        name: `Selecionar: ${COPY.vector.shapeNames.ellipse} — ${COPY.vector.maskLayer}`,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selEditMask }))
    await waitFor(() => expect(screen.getByText(COPY.layers.lockedShapeWarning)).toBeTruthy())
    expect(screen.queryByRole('toolbar', { name: COPY.vector.maskEditMode })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selReleaseMask }))
    await waitFor(() => expect(stage.querySelector('clipPath#pin-mask-janela')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selUnite }))
    await waitFor(() =>
      expect(screen.getByText(COPY.vector.maskReleaseBeforeGeometry)).toBeTruthy(),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selRemove }))
    await waitFor(() => expect(screen.getByText(COPY.layers.lockedShapeWarning)).toBeTruthy())
    expect(stage.querySelector('clipPath#pin-mask-janela')).toBeTruthy()

    const before = stage.querySelector('rect[clip-path="url(#pin-mask-janela)"]')?.getAttribute('x')
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 31, clientX: 70, clientY: 70 })
    fireEvent.pointerMove(stage, { pointerId: 31, clientX: 100, clientY: 70 })
    fireEvent.pointerUp(stage, { pointerId: 31, clientX: 100, clientY: 70 })
    expect(stage.querySelector('rect[clip-path="url(#pin-mask-janela)"]')?.getAttribute('x')).toBe(
      before,
    )
  })

  it('oferece criar e soltar também na barra estreita', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      const stage = await openWithShapes(maskFixture())
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
      marqueeAll(stage)
      fireEvent.click(await screen.findByRole('button', { name: COPY.vector.selCreateMask }))
      await waitFor(() => expect(stage.querySelector('clipPath#pin-mask-janela')).toBeTruthy())
      expect(screen.getByRole('button', { name: COPY.vector.selEditMask })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.selReleaseMask }))
      await waitFor(() => expect(stage.querySelector('clipPath')).toBeNull())
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      })
    }
  })
})

describe('editar máscara e âncora de rotação', () => {
  it('move somente a fonte no modo de máscara, conclui e desfaz em uma entrada', async () => {
    const [content, source] = maskFixture()
    if (!content || !source) throw new Error('formas esperadas')
    const stage = await openWithShapes([{ ...content, maskId: 'janela' }, source])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.click(
      screen.getByRole('button', {
        name: `Selecionar: ${COPY.vector.shapeNames.ellipse} — ${COPY.vector.maskLayer}`,
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selEditMask }))

    expect(screen.getByRole('toolbar', { name: COPY.vector.maskEditMode })).toBeTruthy()
    expect(stage.querySelector('[data-mask-guide="janela"]')).toBeTruthy()
    const contentBefore = stage
      .querySelector('rect[clip-path="url(#pin-mask-janela)"]')
      ?.getAttribute('x')

    fireEvent.pointerDown(stage, {
      isPrimary: true,
      pointerId: 12,
      clientX: 70,
      clientY: 70,
    })
    fireEvent.pointerMove(stage, { pointerId: 12, clientX: 100, clientY: 80 })
    fireEvent.pointerUp(stage, { pointerId: 12, clientX: 100, clientY: 80 })
    await waitFor(() => {
      expect(stage.querySelector('clipPath ellipse')?.getAttribute('cx')).toBe('100')
    })
    expect(stage.querySelector('rect[clip-path="url(#pin-mask-janela)"]')?.getAttribute('x')).toBe(
      contentBefore,
    )

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.maskEditDone }))
    expect(screen.queryByRole('toolbar', { name: COPY.vector.maskEditMode })).toBeNull()
    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    await waitFor(() => {
      expect(stage.querySelector('clipPath ellipse')?.getAttribute('cx')).toBe('70')
    })
  })

  it('Esc sai da edição da máscara sem soltar a relação', async () => {
    const [content, source] = maskFixture()
    if (!content || !source) throw new Error('formas esperadas')
    const stage = await openWithShapes([{ ...content, maskId: 'janela' }, source])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.click(
      screen.getByRole('button', {
        name: `Selecionar: ${COPY.vector.shapeNames.ellipse} — ${COPY.vector.maskLayer}`,
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selEditMask }))
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('toolbar', { name: COPY.vector.maskEditMode })).toBeNull()
    })
    expect(stage.querySelector('clipPath#pin-mask-janela')).toBeTruthy()
  })

  it('uma fonte escondida continua limitando onde o conteúdo pode ser selecionado', async () => {
    const [content, source] = maskFixture()
    if (!content || !source) throw new Error('formas esperadas')
    const stage = await openWithShapes([
      { ...content, maskId: 'janela' },
      { ...source, hidden: true },
    ])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))

    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 21, clientX: 25, clientY: 25 })
    fireEvent.pointerMove(stage, { pointerId: 21, clientX: 35, clientY: 35 })
    fireEvent.pointerUp(stage, { pointerId: 21, clientX: 35, clientY: 35 })
    expect(screen.queryByRole('button', { name: COPY.vector.rotationPivot })).toBeNull()

    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 22, clientX: 70, clientY: 70 })
    fireEvent.pointerUp(stage, { pointerId: 22, clientX: 70, clientY: 70 })
    expect(await screen.findByRole('button', { name: COPY.vector.rotationPivot })).toBeTruthy()
  })

  it('arrasta a âncora para fora, cancela sem gravar e aceita teclado', async () => {
    const shape = maskFixture()[0]
    if (!shape) throw new Error('forma esperada')
    const stage = await openWithShapes([shape])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage.querySelector('rect[fill="#78dc52"]') as Element, {
      isPrimary: true,
      pointerId: 1,
      clientX: 70,
      clientY: 70,
    })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 70, clientY: 70 })
    const pivot = await screen.findByRole('button', { name: COPY.vector.rotationPivot })

    fireEvent.pointerDown(pivot, {
      isPrimary: true,
      pointerId: 7,
      pointerType: 'touch',
      clientX: 70,
      clientY: 70,
    })
    fireEvent.pointerMove(stage, {
      pointerId: 7,
      pointerType: 'touch',
      clientX: 150,
      clientY: 10,
    })
    fireEvent.pointerCancel(stage, { pointerId: 7, pointerType: 'touch' })
    await waitFor(() => expect(pivot.getAttribute('cx')).toBe('70'))
    expect(
      (screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement).disabled,
    ).toBe(true)

    fireEvent.pointerDown(pivot, {
      isPrimary: true,
      pointerId: 6,
      clientX: 70,
      clientY: 70,
    })
    fireEvent.pointerUp(stage, { pointerId: 6 })
    expect(
      (screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement).disabled,
    ).toBe(true)

    fireEvent.pointerDown(pivot, {
      isPrimary: true,
      pointerId: 8,
      clientX: 70,
      clientY: 70,
    })
    fireEvent.pointerMove(stage, { pointerId: 99, clientX: 190, clientY: 190 })
    expect(pivot.getAttribute('cx')).toBe('70')
    fireEvent.pointerMove(stage, { pointerId: 8, clientX: 150, clientY: 10 })
    fireEvent.pointerUp(stage, { pointerId: 8 })
    await waitFor(() => {
      expect(pivot.getAttribute('cx')).toBe('150')
      expect(pivot.getAttribute('cy')).toBe('10')
    })

    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    await waitFor(() => expect(pivot.getAttribute('cx')).toBe('70'))
    fireEvent.click(screen.getAllByRole('button', { name: /^Refazer/ })[0] as HTMLElement)
    await waitFor(() => expect(pivot.getAttribute('cx')).toBe('150'))

    fireEvent.keyDown(pivot, { key: 'ArrowRight', shiftKey: true })
    await waitFor(() => expect(pivot.getAttribute('cx')).toBe('160'))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selCenterPivot }))
    await waitFor(() => expect(pivot.getAttribute('cx')).toBe('70'))
  })

  it('não expõe a âncora para uma seleção trancada', async () => {
    const shape = { ...maskFixture({ locked: true })[0], locked: true } as VectorShape
    await openWithShapes([shape])
    fireEvent.click(
      screen.getByRole('button', { name: `Selecionar: ${COPY.vector.shapeNames.rect}` }),
    )
    expect(screen.queryByRole('button', { name: COPY.vector.rotationPivot })).toBeNull()
  })
})

/** Desenha um retângulo pelo gesto (a ferramenta Retângulo precisa estar ativa). */
function drawRect(stage: HTMLElement, from: [number, number], to: [number, number]): void {
  fireEvent.pointerDown(stage, {
    isPrimary: true,
    pointerId: 1,
    clientX: from[0],
    clientY: from[1],
  })
  fireEvent.pointerMove(stage, { pointerId: 1, clientX: to[0], clientY: to[1] })
  fireEvent.pointerUp(stage, { pointerId: 1, clientX: to[0], clientY: to[1] })
}

describe('UI vetorial (F5)', () => {
  it('abre com as ferramentas e os painéis de estilo', async () => {
    await openVectorEditor()
    expect(screen.getByRole('button', { name: COPY.vector.select })).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.vector.brush })).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.vector.star })).toBeTruthy()
    // Quem diz o canal são os dois quadradinhos da CAIXA (o painel de cores não
    // repete mais isso em chips).
    expect(screen.getAllByRole('button', { name: /^Preenchimento:/ }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /^Contorno:/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Área de desenho' })).toBeTruthy()
  })

  it('ferramenta de texto abre o diálogo e adiciona o shape', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(screen.getByRole('img', { name: 'Área de desenho' }), {
      isPrimary: true,
      clientX: 10,
      clientY: 10,
    })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.textPrompt)).toBeTruthy()
    })
    fireEvent.change(screen.getByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'Olá!' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => {
      // Aparece no palco E na miniatura do painel Camadas.
      expect(screen.getAllByText('Olá!').length).toBeGreaterThan(0)
    })
    // Shape criado fica SELECIONADO: a faixa de ações aparece.
    expect(screen.getByRole('button', { name: COPY.vector.selRemove })).toBeTruthy()
  })

  /** Abre o diálogo de texto pela ferramenta e escreve o conteúdo. */
  async function typeText(conteudo: string): Promise<HTMLTextAreaElement> {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(screen.getByRole('img', { name: 'Área de desenho' }), {
      isPrimary: true,
      clientX: 40,
      clientY: 40,
    })
    const campo = (await screen.findByPlaceholderText(
      COPY.vector.textPlaceholder,
    )) as HTMLTextAreaElement
    fireEvent.change(campo, { target: { value: conteudo } })
    return campo
  }

  it('texto de VÁRIAS linhas vira um tspan por linha', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await typeText('um\ndois\ntrês')
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => {
      expect(stage.querySelectorAll('text tspan').length).toBe(3)
    })
    expect(stage.querySelector('text tspan')?.getAttribute('dy')).toBe('0')
  })

  it('Enter quebra a linha (não salva); Ctrl+Enter salva', async () => {
    await openVectorEditor()
    const stage = measureStage()
    const campo = await typeText('um\ndois')
    // Enter cru: o diálogo CONTINUA aberto (happy-dom não insere o caractere,
    // então o que se afere é o não-envio).
    fireEvent.keyDown(campo, { key: 'Enter' })
    expect(screen.getByText(COPY.vector.textPrompt)).toBeTruthy()
    expect(stage.querySelectorAll('text').length).toBe(0)

    fireEvent.keyDown(campo, { key: 'Enter', ctrlKey: true })
    await waitFor(() => {
      expect(stage.querySelectorAll('text').length).toBe(1)
    })
    expect(screen.queryByText(COPY.vector.textPrompt)).toBeNull()
  })

  it('os 3 botões alinham o texto selecionado sem tirá-lo do lugar', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await typeText('abcd')
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    const alvo = await waitFor(() => {
      const found = stage.querySelector('text')
      if (!found) throw new Error('sem texto')
      return found
    })
    expect(alvo.getAttribute('text-anchor')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.textAlignCenter }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('text-anchor')).toBe('middle')
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.textAlignRight }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('text-anchor')).toBe('end')
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.textAlignLeft }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('text-anchor')).toBeNull()
    })
  })

  it('oferece as cinco fontes e aplica a escolha na criação e na seleção', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    const fontSelect = screen.getByRole('combobox', { name: COPY.vector.fontFamily })
    expect(
      Array.from((fontSelect as HTMLSelectElement).options).map((option) => option.text),
    ).toEqual(['Baloo 2', 'Nunito', 'Press Start 2P', 'Bungee', 'Fredoka One'])
    fireEvent.change(fontSelect, { target: { value: 'bungee' } })
    fireEvent.pointerDown(stage, { isPrimary: true, clientX: 40, clientY: 40 })
    fireEvent.change(await screen.findByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'Jogar' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))

    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('font-family')).toBe("'Bungee'")
    })
    fireEvent.change(screen.getByRole('combobox', { name: COPY.vector.fontFamily }), {
      target: { value: 'fredoka' },
    })
    await waitFor(() => {
      // ⚠️ ENTRE ASPAS: sem elas o navegador descarta a declaração em nomes com um
      // token que começa por dígito ("Press Start 2P", "Baloo 2"). Ver fontFamilyCss.
      expect(stage.querySelector('text')?.getAttribute('font-family')).toBe("'Fredoka One'")
    })
  })

  it('sem outro desenho, o seletor "Trazer um desenho" avisa que não há nada', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.insertAsset }))
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.insertTitle)).toBeTruthy()
    })
    expect(screen.getByText(COPY.vector.insertNothing)).toBeTruthy()
  })

  it('trazer um desenho de VETOR insere as formas agrupadas', async () => {
    await openVectorEditor(undefined, async (seed) => {
      // `importAssets` (e não `absorb`) porque só ele PERSISTE: o PintaApp
      // monta uma galeria própria e relê do disco.
      const { createVectorBackgroundAsset } = await import('../../core/project')
      const outro = createVectorBackgroundAsset({ name: 'castelo', width: 200, height: 200 })
      await seed.getState().importAssets([
        {
          ...outro,
          shapes: [
            {
              id: 'c1',
              type: 'rect',
              x: 0,
              y: 0,
              w: 50,
              h: 50,
              rx: 0,
              fill: '#ff2121',
              stroke: null,
              opacity: 1,
              rotation: 0,
            },
            {
              id: 'c2',
              type: 'rect',
              x: 100,
              y: 100,
              w: 50,
              h: 50,
              rx: 0,
              fill: '#ff2121',
              stroke: null,
              opacity: 1,
              rotation: 0,
            },
          ],
        },
      ])
    })
    const stage = measureStage()
    expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.insertAsset }))
    const card = await screen.findByRole('button', { name: /castelo/ })
    fireEvent.click(card)

    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(2)
    })
    // Entrou agrupado e já selecionado: a faixa oferece DESAGRUPAR.
    expect(screen.getByRole('button', { name: COPY.vector.selUngroup })).toBeTruthy()
    // Uma entrada de undo só.
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(0)
    })
  })

  it('o desenho ABERTO não aparece na lista (não se insere em si mesmo)', async () => {
    await openVectorEditor(undefined, async (seed) => {
      await seed.getState().create({
        kind: 'vector-background',
        name: 'castelo',
        width: 200,
        height: 200,
      })
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.insertAsset }))
    await screen.findByText(COPY.vector.insertTitle)
    expect(screen.getByRole('button', { name: /castelo/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^livre/ })).toBeNull()
  })

  it('sem canvas (happy-dom) o desenho de PIXEL recusa em vez de entrar vazio', async () => {
    await openVectorEditor(undefined, async (seed) => {
      await seed.getState().create({ kind: 'pixel-sprite', name: 'nave', frameSize: 16 })
    })
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.insertAsset }))
    const card = await screen.findByRole('button', { name: /nave/ })
    fireEvent.click(card)
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.insertFailed)).toBeTruthy()
    })
    expect(stage.querySelectorAll('image').length).toBe(0)
    expect(screen.getByText(COPY.vector.insertTitle)).toBeTruthy()
  })

  it('espessura fica em Aparência; caixa mantém ferramentas e cores', async () => {
    await openVectorEditor()
    expect(screen.queryByRole('button', { name: /^Espessura do contorno:/ })).toBeNull()
    expect(screen.getByRole('button', { name: COPY.tools.grid })).toBeTruthy()
    expect(
      screen.getAllByRole('button', { name: `${COPY.vector.fill}: verde` }).length,
    ).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('button', { name: `${COPY.vector.stroke}: preto` })).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.vector.swapFillStroke })).toBeTruthy()
  })

  it('espessura inicia em 1, edita até 10 e mantém a escolha entre ferramentas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    const slider = screen.getByLabelText(COPY.vector.strokeWidth) as HTMLInputElement
    expect(slider.value).toBe('1')
    expect(slider.min).toBe('0.5')
    expect(slider.max).toBe('10')
    expect(slider.step).toBe('0.5')
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    expect(stage.querySelector('rect[stroke-width="1"]')).toBeTruthy()

    fireEvent.change(slider, { target: { value: '0.5' } })
    expect(stage.querySelector('rect[stroke-width="0.5"]')).toBeTruthy()
    expect(slider.getAttribute('aria-valuetext')).toBe('0,5')
    expect(within(slider.closest('label') as HTMLLabelElement).getByText('0,5')).toBeTruthy()
    fireEvent.change(slider, { target: { value: '10' } })
    expect(stage.querySelector('rect[stroke-width="10"]')).toBeTruthy()
    expect(within(slider.closest('label') as HTMLLabelElement).getByText('10')).toBeTruthy()

    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    expect(stage.querySelector('rect[stroke-width="0.5"]')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /^Refazer/ })[0] as HTMLElement)
    expect(stage.querySelector('rect[stroke-width="10"]')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: COPY.tools.ellipse }))
    drawRect(stage, [100, 100], [160, 160])
    expect(stage.querySelector('ellipse[stroke-width="10"]')).toBeTruthy()
  })

  it('arrastar a espessura ou a opacidade grava UM desfazer pelo arrasto inteiro', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    const espessura = screen.getByLabelText(COPY.vector.strokeWidth) as HTMLInputElement
    fireEvent.pointerDown(espessura, { isPrimary: true, pointerId: 7 })
    for (const value of ['1.5', '4', '7.5', '10'])
      fireEvent.change(espessura, { target: { value } })
    fireEvent.pointerUp(document, { pointerId: 7 })
    expect(stage.querySelector('rect[stroke-width="10"]')).toBeTruthy()

    const opacidade = document.querySelector<HTMLInputElement>('input[name="vector-opacity"]')
    if (!opacidade) throw new Error('controle de opacidade esperado')
    fireEvent.pointerDown(opacidade, { isPrimary: true, pointerId: 8 })
    for (const value of ['90', '70', '50']) fireEvent.change(opacidade, { target: { value } })
    fireEvent.pointerUp(document, { pointerId: 8 })
    expect(stage.querySelector('rect[opacity="0.5"]')).toBeTruthy()

    const desfazer = () =>
      fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    desfazer()
    expect(stage.querySelector('rect[stroke-width="10"]:not([opacity="0.5"])')).toBeTruthy()
    desfazer()
    expect(stage.querySelector('rect[stroke-width="1"]')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /^Refazer/ })[0] as HTMLElement)
    expect(stage.querySelector('rect[stroke-width="10"]')).toBeTruthy()
  })

  it.each([8, 64])('espessura antiga de %s permanece intacta ao selecionar', async (width) => {
    const stage = await openWithShapes([
      {
        id: 'g1',
        type: 'rect',
        x: 20,
        y: 20,
        w: 80,
        h: 80,
        rx: 0,
        fill: '#ff2121',
        stroke: { color: '#000000', width },
        opacity: 1,
        rotation: 0,
      },
    ])
    const rect = stage.querySelector(`rect[stroke-width="${width}"]`)
    if (!rect) throw new Error('retângulo com espessura original esperado')
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    })
    expect(stage.querySelector(`rect[stroke-width="${width}"]`)).toBeTruthy()
    const slider = screen.getByLabelText(COPY.vector.strokeWidth) as HTMLInputElement
    expect(slider.value).toBe(String(Math.min(width, 10)))
    expect(slider.getAttribute('aria-valuetext')).toBe(String(width))
    expect(
      within(slider.closest('label') as HTMLLabelElement).getByText(String(width)),
    ).toBeTruthy()
    expect(
      (screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement).disabled,
    ).toBe(true)
  })

  it('slots de cor distinguem ÁREA preenchida de MOLDURA de contorno', async () => {
    await openVectorEditor()
    const fill = screen
      .getAllByRole('button', { name: `${COPY.vector.fill}: verde` })
      .find((button) => button.getAttribute('title') === COPY.vector.fill)
    const stroke = screen.getByRole('button', { name: `${COPY.vector.stroke}: preto` })
    if (!fill) throw new Error('slot de preenchimento esperado')

    const fillShape = fill.querySelector<HTMLElement>('[data-vector-color-shape="fill"]')
    const strokeShape = stroke.querySelector<HTMLElement>('[data-vector-color-shape="stroke"]')
    expect(fillShape).toBeTruthy()
    expect(fillShape?.children).toHaveLength(0)
    expect(strokeShape).toBeTruthy()
    expect(strokeShape?.querySelector('[data-vector-color-hole]')).toBeTruthy()
    expect(fill.parentElement?.className).toContain('w-[88px]')
    expect(fill.className).toContain('size-11')
    expect(stroke.className).toContain('size-11')
    expect(fillShape?.className).toContain('size-10')
    expect(strokeShape?.className).toContain('size-10')
    expect(fill.className).toContain('focus-visible:z-30')
    expect(stroke.className).toContain('focus-visible:z-30')
    expect(fill.getAttribute('aria-pressed')).toBe('true')
    expect(fill.className).not.toContain('ring-2')
    expect(fillShape?.className).toContain('ring-2')
    expect(fillShape?.className).toContain('ring-pin-accent')
    expect(strokeShape?.className).not.toContain('ring-2')

    fireEvent.click(stroke)
    await waitFor(() => {
      expect(stroke.getAttribute('aria-pressed')).toBe('true')
      expect(strokeShape?.className).toContain('ring-2')
      expect(strokeShape?.className).toContain('ring-pin-accent')
      expect(fillShape?.className).not.toContain('ring-2')
    })
  })

  it('trocar preenchimento e contorno inverte os slots', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.swapFillStroke }))
    await waitFor(() => {
      // O contorno herda o verde do preenchimento (rótulo único: os swatches da
      // grade seguem no canal de preenchimento).
      expect(screen.getByRole('button', { name: `${COPY.vector.stroke}: verde` })).toBeTruthy()
    })
  })

  it('o painel de cores pinta o CANAL ativo (quadradinho do contorno)', async () => {
    await openVectorEditor()
    // Escolher o quadradinho do CONTORNO na caixa muda o canal: a grade
    // re-rotula os swatches (é o controle único, sem chips no painel).
    fireEvent.click(screen.getByRole('button', { name: `${COPY.vector.stroke}: preto` }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: `${COPY.vector.stroke}: vermelho` })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: `${COPY.vector.stroke}: vermelho` }))
    await waitFor(() => {
      // Agora o SLOT do contorno também mostra vermelho (2 botões com o rótulo).
      expect(
        screen.getAllByRole('button', { name: `${COPY.vector.stroke}: vermelho` }).length,
      ).toBe(2)
    })
  })

  it('a cor livre só entra na paleta ao confirmar e cancelar não deixa rastros', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.palette.addColor }))
    const input = await screen.findByLabelText(COPY.colorPicker.hex)
    fireEvent.change(input, { target: { value: '#111111' } })
    fireEvent.change(input, { target: { value: '#222222' } })
    expect(screen.queryByRole('button', { name: `${COPY.vector.fill}: #222222` })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.gallery.cancel }))
    expect(screen.queryByRole('button', { name: `${COPY.vector.fill}: #222222` })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: COPY.palette.addColor }))
    fireEvent.change(await screen.findByLabelText(COPY.colorPicker.hex), {
      target: { value: '#222222' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.palette.add }))
    // Um é o swatch do painel; o outro é o slot ativo na caixa de ferramentas.
    expect(screen.getAllByRole('button', { name: `${COPY.vector.fill}: #222222` })).toHaveLength(2)
  })

  it('paleta do projeto não renderiza boxes nem keys duplicadas', async () => {
    await openVectorEditor(['#123456', '#123456', '#abcdef'])
    expect(screen.getAllByRole('button', { name: `${COPY.vector.fill}: #123456` })).toHaveLength(1)
  })

  it('os cards da direita abrem e fecham de forma independente quando cabem', async () => {
    // happy-dom não faz layout (scrollHeight/clientHeight = 0): a régua de
    // encaixe da coluna é inerte e tudo nasce aberto. O accordion por medida
    // tem o describe próprio, com stub na coluna.
    await openVectorEditor()
    const collapse = screen.getByRole('button', {
      name: COPY.panel.collapse(COPY.palette.title),
    })
    expect(collapse.getAttribute('aria-expanded')).toBe('true')
    // `aria-controls` aponta para o corpo MONTADO; recolhido, o corpo desmonta e o atributo some.
    const bodyId = collapse.getAttribute('aria-controls')
    expect(bodyId && document.getElementById(bodyId)).toBeTruthy()
    fireEvent.click(collapse)
    expect(screen.queryByRole('button', { name: `${COPY.vector.fill}: vermelho` })).toBeNull()
    expect(
      screen
        .getByRole('button', { name: COPY.panel.expand(COPY.palette.title) })
        .hasAttribute('aria-controls'),
    ).toBe(false)
    expect(screen.getByRole('button', { name: COPY.vector.gradient })).toBeTruthy()

    const expand = screen.getByRole('button', { name: COPY.panel.expand(COPY.palette.title) })
    expect(expand.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(expand)
    expect(screen.getByRole('button', { name: `${COPY.vector.fill}: vermelho` })).toBeTruthy()
  })

  it('a grade nasce DESLIGADA no vetor e liga/desliga pelo botão', async () => {
    await openVectorEditor()
    expect(document.querySelector('#pin-editor-grid')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.grid }))
    await waitFor(() => {
      expect(document.querySelector('#pin-editor-grid')).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.grid }))
    await waitFor(() => {
      expect(document.querySelector('#pin-editor-grid')).toBeNull()
    })
  })

  it('com a grade LIGADA, desenhar uma forma encaixa nos cruzamentos', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.grid }))
    // 480×360 → grade de 16: (30,30)→(32,32) e (93,61)→(96,64).
    drawRect(stage, [30, 30], [93, 61])
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('x')).toBe('32')
      expect(rect?.getAttribute('y')).toBe('32')
      expect(rect?.getAttribute('width')).toBe('64')
      expect(rect?.getAttribute('height')).toBe('32')
    })
  })

  it('sem a grade, o desenho fica LIVRE (sem encaixe)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [30, 30], [93, 61])
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('x')).toBe('30')
      expect(rect?.getAttribute('width')).toBe('63')
    })
  })

  it('laço seleciona 2 formas e a alça da UNIÃO redimensiona as duas juntas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    drawRect(stage, [112, 16], [176, 80])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
    // Laço com a ferramenta Selecionar, do (8,8) ao (200,100): pega as duas.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 200, clientY: 100 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      // Barra flutuante com "Agrupar a seleção" = 2+ selecionadas.
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
      expect(screen.getByRole('button', { name: COPY.vector.selGroup })).toBeTruthy()
    })
    // As 8 alças da caixa da UNIÃO (14px em zoom 1; escopo no PALCO — ícones
    // lucide também têm <rect width="14">). Arrasta a SE (índice 4):
    // âncora (16,16), fatores ×2 → A vira 64 de largura, B começa em 208.
    const handles = stage.querySelectorAll('rect[width="14"]')
    expect(handles.length).toBe(8)
    const se = handles[4] as SVGRectElement
    fireEvent.pointerDown(se, { isPrimary: true, pointerId: 2, clientX: 176, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 336, clientY: 144 })
    fireEvent.pointerUp(stage, { pointerId: 2 })
    await waitFor(() => {
      const rects = stage.querySelectorAll('rect[fill="#78dc52"]')
      expect(rects[0]?.getAttribute('width')).toBe('64')
      expect(rects[1]?.getAttribute('x')).toBe('208')
      expect(rects[1]?.getAttribute('width')).toBe('128')
    })
  })

  it('a alça de girar da UNIÃO gira as DUAS formas juntas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    // A em 0..32, B em 96..128 (mesma faixa vertical): união = 0..128 × 0..32,
    // centro (64,16). Girar 180° troca as duas de lugar.
    drawRect(stage, [0, 0], [32, 32])
    drawRect(stage, [96, 0], [128, 32])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 200, clientY: 200 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 0, clientY: 0 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selGroup })).toBeTruthy()
    })

    const rotar = stage.querySelector('circle[data-rotate]') as SVGCircleElement | null
    expect(rotar).toBeTruthy()
    if (!rotar) return
    // Começa na vertical acima do centro e termina embaixo: meia volta.
    fireEvent.pointerDown(rotar, { isPrimary: true, pointerId: 2, clientX: 64, clientY: 0 })
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 64, clientY: 200 })
    fireEvent.pointerUp(stage, { pointerId: 2 })

    await waitFor(() => {
      const rects = stage.querySelectorAll('rect[fill="#78dc52"]')
      // Trocaram de lado e cada uma carrega o giro de meia volta.
      expect(rects[0]?.getAttribute('x')).toBe('96')
      expect(rects[1]?.getAttribute('x')).toBe('0')
      expect(rects[0]?.getAttribute('transform')).toContain('rotate(180')
      expect(rects[1]?.getAttribute('transform')).toContain('rotate(180')
    })
  })

  it('girar UMA forma continua só girando (não sai do lugar)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    // Desenhar já deixa a forma selecionada.
    drawRect(stage, [40, 40], [104, 104])
    const rotar = await waitFor(() => {
      const found = stage.querySelector('circle[data-rotate]')
      if (!found) throw new Error('sem alça de girar')
      return found as SVGCircleElement
    })
    fireEvent.pointerDown(rotar, { isPrimary: true, pointerId: 2, clientX: 72, clientY: 0 })
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 72, clientY: 200 })
    fireEvent.pointerUp(stage, { pointerId: 2 })
    await waitFor(() => {
      const alvo = stage.querySelector('rect[fill="#78dc52"]')
      expect(alvo?.getAttribute('transform')).toContain('rotate(180')
      expect(alvo?.getAttribute('x')).toBe('40')
      expect(alvo?.getAttribute('y')).toBe('40')
    })
  })

  it('a faixa da seleção duplica a forma', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selDuplicate }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
  })

  it('duplicar um grupo cria outro grupo independente', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    drawRect(stage, [112, 16], [144, 48])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 20, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 20, clientX: 160, clientY: 64 })
    fireEvent.pointerUp(stage, { pointerId: 20 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selGroup })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selGroup }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selDuplicate }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(4)
    })

    // Escolher um ORIGINAL deve pegar só o grupo original. Se a duplicação
    // reutilizar o groupId, o botão Apagar levará também as duas cópias.
    const original = stage.querySelector('rect[fill="#78dc52"]')
    if (!original) throw new Error('retângulo original esperado')
    fireEvent.pointerDown(original, {
      isPrimary: true,
      pointerId: 21,
      clientX: 20,
      clientY: 20,
    })
    fireEvent.pointerUp(stage, { pointerId: 21, clientX: 20, clientY: 20 })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selRemove }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
  })

  it('⭐ ordem vale para o GRUPO: os botões ficam vivos e ele vai INTEIRO para a frente', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [0, 0], [32, 32])
    drawRect(stage, [40, 0], [72, 32])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 30, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(stage, { pointerId: 30, clientX: 0, clientY: 0 })
    fireEvent.pointerUp(stage, { pointerId: 30 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selGroup })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selGroup }))
    // A terceira nasce por CIMA das duas e FORA do grupo.
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [200, 200], [232, 232])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(3)
    })

    // Tocar num membro seleciona o GRUPO — e era exatamente isso que apagava os
    // quatro botões de ordem (2+ selecionadas => `disabled`), deixando a forma
    // agrupada sem NENHUM jeito de mudar de camada.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const membro = stage.querySelector('rect[fill="#78dc52"]')
    if (!membro) throw new Error('membro do grupo esperado')
    fireEvent.pointerDown(membro, { isPrimary: true, pointerId: 31, clientX: 8, clientY: 8 })
    fireEvent.pointerUp(stage, { pointerId: 31, clientX: 8, clientY: 8 })
    const paraFrente = await waitFor(() =>
      screen.getByRole('button', { name: COPY.vector.toFront }),
    )
    expect(paraFrente.hasAttribute('disabled')).toBe(false)
    fireEvent.click(paraFrente)
    await waitFor(() => {
      const xs = [...stage.querySelectorAll('rect[fill="#78dc52"]')].map((r) => r.getAttribute('x'))
      // As duas do grupo passaram na frente da solta, na ordem em que estavam.
      expect(xs).toEqual(['200', '0', '40'])
    })
  })

  it('alinhar: uma forma sozinha centraliza na TELA', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.alignCenterH })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.alignCenterH }))
    await waitFor(() => {
      // (480 - 32) / 2 = 224.
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('x')).toBe('224')
    })
  })

  it('distribuir: centros horizontais mantêm as pontas e um clique repetido não cria desfazer vazio', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    drawRect(stage, [112, 16], [144, 48])
    drawRect(stage, [320, 16], [352, 48])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 111, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 111, clientX: 370, clientY: 64 })
    fireEvent.pointerUp(stage, { pointerId: 111 })
    const horizontal = await screen.findByRole('button', {
      name: COPY.vector.distributeCentersH,
    })
    const vertical = screen.getByRole('button', { name: COPY.vector.distributeCentersV })
    expect((horizontal as HTMLButtonElement).disabled).toBe(false)
    expect((vertical as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(horizontal)
    await waitFor(() => {
      const xs = [...stage.querySelectorAll('rect[fill="#78dc52"]')].map((rect) =>
        rect.getAttribute('x'),
      )
      expect(xs).toEqual(['16', '168', '320'])
    })
    fireEvent.click(horizontal)
    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    await waitFor(() => {
      const xs = [...stage.querySelectorAll('rect[fill="#78dc52"]')].map((rect) =>
        rect.getAttribute('x'),
      )
      expect(xs).toEqual(['16', '112', '320'])
    })
  })

  it('distribuir: com uma forma os dois comandos ficam indisponíveis', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    const horizontal = await screen.findByRole('button', {
      name: COPY.vector.distributeCentersH,
    })
    const vertical = screen.getByRole('button', { name: COPY.vector.distributeCentersV })
    expect((horizontal as HTMLButtonElement).disabled).toBe(true)
    expect((vertical as HTMLButtonElement).disabled).toBe(true)
  })

  it('distribuir: centros verticais mantêm as pontas e a posição horizontal', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    drawRect(stage, [16, 112], [48, 144])
    drawRect(stage, [16, 320], [48, 352])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 112, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 112, clientX: 64, clientY: 370 })
    fireEvent.pointerUp(stage, { pointerId: 112 })
    const vertical = await screen.findByRole('button', { name: COPY.vector.distributeCentersV })
    fireEvent.click(vertical)
    await waitFor(() => {
      const rects = [...stage.querySelectorAll('rect[fill="#78dc52"]')]
      expect(rects.map((rect) => rect.getAttribute('y'))).toEqual(['16', '168', '320'])
      expect(rects.map((rect) => rect.getAttribute('x'))).toEqual(['16', '16', '16'])
    })
  })

  it('distribuir: os comandos aparecem na barra de seleção do toque', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      await openVectorEditor()
      const stage = measureStage()
      fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
      drawRect(stage, [16, 16], [48, 48])
      const bar = await screen.findByRole('toolbar', { name: COPY.vector.selectionBar })
      expect(bar.className).toContain('pin-float')
      expect(within(bar).getByRole('button', { name: COPY.vector.distributeCentersH })).toBeTruthy()
      expect(within(bar).getByRole('button', { name: COPY.vector.distributeCentersV })).toBeTruthy()
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      })
    }
  })

  it('slider de cantos arredondados aplica o raio no retângulo selecionado', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => {
      expect(document.querySelector('input[name="vector-rect-radius"]')).toBeTruthy()
    })
    const slider = document.querySelector('input[name="vector-rect-radius"]')
    if (!slider) throw new Error('slider esperado')
    fireEvent.change(slider, { target: { value: '8' } })
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('rx')).toBe('8')
    })
  })

  it('duplo clique no texto reabre o diálogo; salvar troca o conteúdo e o tamanho', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 40, clientY: 40 })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.textPrompt)).toBeTruthy()
    })
    fireEvent.change(screen.getByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'Oi' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.textContent).toBe('Oi')
    })
    // Duplo clique (a ferramenta já voltou p/ Selecionar) reabre para editar.
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.doubleClick(textEl)
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.editText)).toBeTruthy()
    })
    fireEvent.change(screen.getByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'Tchau' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.saveText }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.textContent).toBe('Tchau')
    })
    // Com o texto selecionado, o slider de tamanho da letra aparece e aplica.
    const slider = document.querySelector('input[name="vector-font-size"]')
    if (!slider) throw new Error('slider de tamanho esperado')
    fireEvent.change(slider, { target: { value: '48' } })
    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('font-size')).toBe('48')
    })
  })

  it('Caneta: 3 cliques + Enter viram um polígono; Esc descarta os pontos', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.pen }))
    for (const [x, y] of [
      [16, 16],
      [96, 16],
      [56, 80],
    ] as const) {
      fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: x, clientY: y })
      fireEvent.pointerUp(stage, { pointerId: 1 })
    }
    fireEvent.keyDown(window, { key: 'Enter' })
    await waitFor(() => {
      const poly = stage.querySelector('polygon[fill="#78dc52"]')
      expect(poly?.getAttribute('points')).toBe('16,16 96,16 56,80')
    })
    // Esc no meio de uma nova forma descarta os pontos pendentes.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 120, clientY: 120 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: 'Enter' })
    await waitFor(() => {
      expect(stage.querySelectorAll('polygon[fill="#78dc52"]').length).toBe(1)
    })
  })

  it('segurar ESPAÇO vira a Mão: arrastar com o pincel não desenha', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.brush }))
    fireEvent.keyDown(window, { key: ' ' })
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 30, clientY: 30 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 90, clientY: 90 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    fireEvent.keyUp(window, { key: ' ' })
    await waitFor(() => {
      expect(stage.querySelectorAll('path').length).toBe(0)
    })
  })

  it('a Mão mostra a mãozinha ABERTA, e arrastando ela FECHA', async () => {
    await openVectorEditor()
    const stage = measureStage()
    // `cursor: grab` é prefixo de `grabbing` — casar com o `;` do fim da regra.
    const cursorOf = (): string => stage.getAttribute('style') ?? ''
    expect(cursorOf()).not.toContain('cursor')

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.pan }))
    await waitFor(() => {
      expect(cursorOf()).toMatch(/cursor:\s*grab\s*;/)
    })

    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 40, clientY: 40 })
    await waitFor(() => {
      expect(cursorOf()).toContain('grabbing')
    })

    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(cursorOf()).toMatch(/cursor:\s*grab\s*;/)
    })
  })

  it('segurar ESPAÇO também fecha a mão no arrasto, com outra ferramenta', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.brush }))
    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() => {
      expect(stage.getAttribute('style') ?? '').toMatch(/cursor:\s*grab\s*;/)
    })
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 30, clientY: 30 })
    await waitFor(() => {
      expect(stage.getAttribute('style') ?? '').toContain('grabbing')
    })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    fireEvent.keyUp(window, { key: ' ' })
  })

  it('apagar a seleção remove o shape', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(screen.getByRole('img', { name: 'Área de desenho' }), {
      isPrimary: true,
    })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.textPrompt)).toBeTruthy()
    })
    fireEvent.change(screen.getByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'some' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => {
      expect(screen.getAllByText('some').length).toBeGreaterThan(0)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selRemove }))
    await waitFor(() => {
      expect(screen.queryByText('some')).toBeNull()
    })
  })

  it('a faixa da seleção só existe com algo selecionado (e traz alinhar + apagar)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    expect(screen.queryByRole('toolbar', { name: COPY.vector.selectionBar })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    })
    // Alinhar e apagar moravam no fim da coluna da direita; agora vivem na faixa.
    const bar = screen.getByRole('toolbar', { name: COPY.vector.selectionBar })
    expect(bar.contains(screen.getByRole('button', { name: COPY.vector.alignLeft }))).toBe(true)
    expect(bar.contains(screen.getByRole('button', { name: COPY.vector.selRemove }))).toBe(true)
    // Desselecionar (laço vazio com a ferramenta Selecionar) → a faixa some.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    drawRect(stage, [400, 300], [420, 320])
    await waitFor(() => {
      expect(screen.queryByRole('toolbar', { name: COPY.vector.selectionBar })).toBeNull()
    })
  })

  it('degradê fica atrás de um botão; "tirar o degradê" volta para cor sólida', async () => {
    await openVectorEditor()
    // Fechado: nenhum controle de degradê na árvore (aberto no painel, era o
    // que convertia o preenchimento em degradê sem querer).
    expect(screen.queryByRole('button', { name: COPY.vector.gradientH })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientV }))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: `${COPY.vector.fill}: ${COPY.vector.gradient}` }),
      ).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientOff }))
    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: `${COPY.vector.fill}: verde` }).length,
      ).toBeGreaterThan(0)
    })
  })

  it('editar uma ponta do degradê cria uma única entrada de undo', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientV }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientFrom }))
    const input = await screen.findByLabelText(COPY.colorPicker.hex)
    fireEvent.change(input, { target: { value: '#111111' } })
    fireEvent.change(input, { target: { value: '#222222' } })
    fireEvent.click(screen.getByRole('button', { name: COPY.colorPicker.apply }))
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))

    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientFrom }))
    const restoredInput = (await screen.findByLabelText(COPY.colorPicker.hex)) as HTMLInputElement
    await waitFor(() => {
      expect(restoredInput.value).toBe('#78dc52')
    })
  })

  it('trocar a paleta troca as cores sugeridas da grade', async () => {
    await openVectorEditor()
    // Arcade (padrão) tem vermelho; Doces não.
    expect(screen.getByRole('button', { name: `${COPY.vector.fill}: vermelho` })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: `${COPY.palette.switchPalette}: Arcade` }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: /Doces/ }))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: `${COPY.vector.fill}: vermelho` })).toBeNull()
    })
  })
})

/**
 * Edicao de PONTOS. A ferramenta ja existia (arrastar um no), mas nao tinha
 * nenhum teste de UI: escolher varios, acrescentar, apagar e fechar sao novos.
 */
describe('editar os pontos do vetor', () => {
  /** Quatro pontos exatos pela CANETA: da coordenadas previsiveis aos nos. */
  async function drawQuad(stage: HTMLElement): Promise<SVGPolygonElement> {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.pen }))
    for (const [x, y] of [
      [100, 100],
      [300, 100],
      [300, 250],
      [100, 250],
    ]) {
      fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: x, clientY: y })
    }
    fireEvent.keyDown(window, { key: 'Enter' })
    return await waitFor(() => {
      const polygon = stage.querySelector('polygon')
      if (!polygon) throw new Error('o poligono da caneta nao apareceu')
      return polygon as SVGPolygonElement
    })
  }

  /**
   * Liga a ferramenta de pontos. A caneta ja deixa a forma SELECIONADA, entao
   * basta trocar de ferramenta. Tocar no miolo dela abriria um laco de nos.
   */
  function startNodeEditing(): void {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.reshape }))
  }

  /** Toque completo num no (sem o solto, o gesto fica aberto e trava o proximo). */
  function tapNode(node: Element, pointerId: number, at: [number, number]): void {
    fireEvent.pointerDown(node, { isPrimary: true, pointerId, clientX: at[0], clientY: at[1] })
    fireEvent.pointerUp(node, { pointerId })
  }

  // ⚠️ Mirar `[data-node]`: as ALÇAS de bézier também são <circle> no palco.
  const nodeCircles = (stage: HTMLElement): SVGCircleElement[] =>
    [...stage.querySelectorAll('circle[data-node]')] as SVGCircleElement[]
  const handleCircles = (stage: HTMLElement): SVGCircleElement[] =>
    [...stage.querySelectorAll('circle[data-handle]')] as SVGCircleElement[]
  const chosenNodes = (stage: HTMLElement): SVGCircleElement[] =>
    nodeCircles(stage).filter((c) => c.getAttribute('fill') === '#00a0c8')

  it('edita os pontos de um círculo pronto e desfaz para a forma original', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.ellipse }))
    drawRect(stage, [50, 50], [150, 150])
    startNodeEditing()
    await waitFor(() => expect(nodeCircles(stage)).toHaveLength(4))
    expect(stage.querySelector('ellipse')).toBeTruthy()

    const top = nodeCircles(stage)[0]
    if (!top) throw new Error('círculo sem ponto superior')
    fireEvent.pointerDown(top, { isPrimary: true, pointerId: 44, clientX: 100, clientY: 50 })
    fireEvent.pointerMove(stage, { pointerId: 44, clientX: 100, clientY: 35 })
    fireEvent.pointerUp(stage, { pointerId: 44 })
    await waitFor(() => expect(stage.querySelector('path[d]')).toBeTruthy())
    expect(stage.querySelector('ellipse')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => expect(stage.querySelector('ellipse')).toBeTruthy())
  })

  it('mostra um no por ponto e a caixa de selecao escolhe VARIOS', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })
    expect(chosenNodes(stage).length).toBe(0)

    // Caixa de (50,50) a (320,150): pega os dois nos de CIMA, nao os de baixo.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 2, clientX: 50, clientY: 50 })
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 320, clientY: 150 })
    fireEvent.pointerUp(stage, { pointerId: 2 })

    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(2)
    })
  })

  it('tocar no traco acrescenta um ponto sem mexer no resto', async () => {
    await openVectorEditor()
    const stage = measureStage()
    const quad = await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })

    // (200,100) esta em cima do lado de cima, entre (100,100) e (300,100).
    fireEvent.pointerDown(quad, { isPrimary: true, pointerId: 3, clientX: 200, clientY: 100 })

    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(5)
    })
    // Continua sendo poligono: acrescentar ponto reto nao cria curva.
    expect(stage.querySelector('polygon')).toBeTruthy()
    // E o ponto novo ja nasce escolhido (quem criou quer arrastar).
    expect(chosenNodes(stage).length).toBe(1)
  })

  it('desfazer a insercao limpa o indice do ponto que deixou de existir', async () => {
    await openVectorEditor()
    const stage = measureStage()
    const quad = await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })

    fireEvent.pointerDown(quad, { isPrimary: true, pointerId: 30, clientX: 200, clientY: 100 })
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(5)
      expect(chosenNodes(stage).length).toBe(1)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
      expect(chosenNodes(stage).length).toBe(0)
    })

    // Sem ponto escolhido, Delete volta a apagar a forma inteira.
    fireEvent.keyDown(window, { key: 'Delete' })
    await waitFor(() => {
      expect(stage.querySelector('polygon')).toBeNull()
    })
  })

  /**
   * O caso que trava a colisao de teclado: o Delete ja estava ligado a "apagar a
   * forma inteira" num listener de window. Com NOS escolhidos ele tem que apagar
   * o PONTO; sem nenhum, a forma.
   */
  it('Delete apaga o PONTO escolhido, e sem ponto escolhido apaga a FORMA', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })

    const first = nodeCircles(stage)[0]
    if (!first) throw new Error('sem no para escolher')
    tapNode(first, 4, [100, 100])
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(1)
    })

    fireEvent.keyDown(window, { key: 'Delete' })
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(3)
    })
    // A forma continua viva.
    expect(stage.querySelector('polygon')).toBeTruthy()

    // Agora SEM no escolhido: o Delete volta a valer para a forma inteira.
    fireEvent.keyDown(window, { key: 'Delete' })
    await waitFor(() => {
      expect(stage.querySelector('polygon')).toBeNull()
    })
  })

  it('nao deixa o poligono ficar com menos de 3 pontos', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })

    // Caixa que pega os dois de cima e depois os dois de baixo = todos os 4.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 5, clientX: 40, clientY: 40 })
    fireEvent.pointerMove(stage, { pointerId: 5, clientX: 400, clientY: 300 })
    fireEvent.pointerUp(stage, { pointerId: 5 })
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(4)
    })

    fireEvent.keyDown(window, { key: 'Delete' })
    // Recusado: os 4 nos continuam la e a forma nao sumiu.
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.nodeFloor(3))).toBeTruthy()
    })
    expect(nodeCircles(stage).length).toBe(4)
  })

  it('a faixa de cima troca para as acoes de PONTO e fecha o caminho', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)

    // Com a Selecionar, a faixa e a de formas.
    expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()

    startNodeEditing()
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.nodeBar })).toBeTruthy()
    })
    expect(screen.queryByRole('toolbar', { name: COPY.vector.selectionBar })).toBeNull()
    // Poligono nasce FECHADO, entao o botao oferece ABRIR.
    const abrir = screen.getByRole('button', { name: COPY.vector.nodeOpen })

    fireEvent.click(abrir)
    await waitFor(() => {
      // Abrir converte em traco (poligono e sempre fechado) e o d nao tem Z.
      const path = stage.querySelector('path')
      expect(path?.getAttribute('d')?.includes('Z')).toBe(false)
    })
    expect(screen.getByRole('button', { name: COPY.vector.nodeClose })).toBeTruthy()
  })

  it('com um ponto escolhido, abre o caminho NAQUELE ponto', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })
    // Escolhe o 3o no (300,250) e pede a tesoura.
    const alvo = nodeCircles(stage)[2]
    if (!alvo) throw new Error('sem no 2')
    tapNode(alvo, 3, [300, 250])
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(1)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeOpenHere }))

    await waitFor(() => {
      const path = stage.querySelector('path')
      expect(path).toBeTruthy()
      // Virou traco aberto (sem Z) e comeca no ponto escolhido.
      expect(path?.getAttribute('d')?.includes('Z')).toBe(false)
      expect(path?.getAttribute('d')?.startsWith('M 300 250')).toBe(true)
    })
    // Ganhou o no da emenda e nenhuma escolha atravessou a edicao.
    expect(nodeCircles(stage).length).toBe(5)
    expect(chosenNodes(stage).length).toBe(0)
  })

  it('cortar um traco aberto no miolo vira DUAS formas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    // Abre primeiro (sem no escolhido = o interruptor de sempre).
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.nodeOpen }))
    await waitFor(() => {
      expect(stage.querySelectorAll('path').length).toBe(1)
    })
    const meio = nodeCircles(stage)[1]
    if (!meio) throw new Error('sem no do miolo')
    tapNode(meio, 4, [300, 100])
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(1)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeCut }))

    await waitFor(() => {
      // ⚠️ Escopo no PALCO: as miniaturas do painel Camadas tambem tem <path>.
      expect(stage.querySelectorAll('path').length).toBe(2)
    })
    // A metade que ficou selecionada guarda o id, entao a faixa de pontos vive.
    expect(screen.getByRole('toolbar', { name: COPY.vector.nodeBar })).toBeTruthy()
    expect(screen.getByText(COPY.vector.nodeCutDone)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelectorAll('path').length).toBe(1)
    })
  })

  it('cortar numa PONTA avisa e nao corta', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.nodeOpen }))
    await waitFor(() => {
      expect(stage.querySelectorAll('path').length).toBe(1)
    })
    const ponta = nodeCircles(stage)[0]
    if (!ponta) throw new Error('sem ponta')
    tapNode(ponta, 5, [100, 100])
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(1)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeCut }))
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.nodeCutEndpoint)).toBeTruthy()
    })
    expect(stage.querySelectorAll('path').length).toBe(1)
  })

  it('com DOIS pontos escolhidos a tesoura fica desligada', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 6, clientX: 50, clientY: 50 })
    fireEvent.pointerMove(stage, { pointerId: 6, clientX: 320, clientY: 150 })
    fireEvent.pointerUp(stage, { pointerId: 6 })
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(2)
    })
    const tesoura = screen.getByRole('button', {
      name: COPY.vector.nodeOpenHere,
    }) as HTMLButtonElement
    expect(tesoura.disabled).toBe(true)
  })

  it('as ALCAS aparecem so no no escolhido, e so quando ha curva', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })
    // Poligono e todo de quinas: nenhuma alca, mesmo escolhendo um no.
    const first = nodeCircles(stage)[0]
    if (!first) throw new Error('sem no')
    tapNode(first, 10, [100, 100])
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(1)
    })
    expect(handleCircles(stage).length).toBe(0)

    const nodeHits = [...stage.querySelectorAll('circle[data-node-hit]')]
    expect(nodeHits).toHaveLength(4)
    for (const hit of nodeHits) {
      expect(Number(hit.getAttribute('r')) * 2).toBeGreaterThanOrEqual(44)
    }

    // "Ponto suave" arredonda a quina: as duas alcas do no aparecem.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeSmooth }))
    await waitFor(() => {
      expect(handleCircles(stage).length).toBe(2)
    })
    const handleHits = [...stage.querySelectorAll('circle[data-handle-hit]')]
    expect(handleHits).toHaveLength(2)
    for (const hit of handleHits) {
      expect(Number(hit.getAttribute('r')) * 2).toBeGreaterThanOrEqual(44)
    }
    // Vira traco (poligono nao guarda curva) e continua com 4 pontos.
    expect(stage.querySelector('path')).toBeTruthy()
    expect(nodeCircles(stage).length).toBe(4)

    // "Ponto de canto" desfaz a curvatura daquele no.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeCorner }))
    await waitFor(() => {
      expect(handleCircles(stage).length).toBe(0)
    })
  })

  it('curva e reta trocam a curvatura do TRECHO entre os pontos', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })
    // Escolhe os dois de cima: o trecho entre eles e o alvo.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 11, clientX: 40, clientY: 40 })
    fireEvent.pointerMove(stage, { pointerId: 11, clientX: 320, clientY: 150 })
    fireEvent.pointerUp(stage, { pointerId: 11 })
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(2)
    })

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeToCurve }))
    await waitFor(() => {
      const path = stage.querySelector('path')
      // Um C no d = o trecho virou curva; o resto segue reto (L).
      expect(path?.getAttribute('d')?.includes('C')).toBe(true)
    })
    // A curva nasce em cima da reta, entao o desenho NAO se mexe: os controles
    // ficam em 1/3 e 2/3 do trecho de (100,100) a (300,100).
    expect(stage.querySelector('path')?.getAttribute('d')).toContain(
      'C 166.67 100 233.33 100 300 100',
    )

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeToLine }))
    await waitFor(() => {
      // Some a curvatura. ⚠️ A forma NAO volta a ser poligono: a conversao e de
      // mao unica (o caminho de volta e o Ctrl+Z), entao o que se confere e o
      // `d` sem nenhum C.
      expect(stage.querySelector('path')?.getAttribute('d')?.includes('C')).toBe(false)
    })
  })

  it('suavizar o traco pode ser apertado de novo e vai tirando pontos', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })

    // 1o toque: arredonda os 4 cantos sem tirar ponto.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeSimplify }))
    await waitFor(() => {
      expect(stage.querySelector('path')).toBeTruthy()
    })
    expect(nodeCircles(stage).length).toBe(4)

    // 2o toque: agora aperta a regua e o traco perde ponto.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeSimplify }))
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBeLessThan(4)
    })
  })

  it('com pontos escolhidos, suavizar alcanca SO eles e a escolha continua valendo', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await drawQuad(stage)
    startNodeEditing()
    await waitFor(() => {
      expect(nodeCircles(stage).length).toBe(4)
    })
    expect(handleCircles(stage).length).toBe(0)
    // Sem escolha o rotulo promete o traco INTEIRO.
    expect(screen.getByRole('button', { name: COPY.vector.nodeSimplify })).toBeTruthy()

    // Laco nos dois de cima (mesmo gesto do teste de curva/reta).
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 21, clientX: 40, clientY: 40 })
    fireEvent.pointerMove(stage, { pointerId: 21, clientX: 320, clientY: 150 })
    fireEvent.pointerUp(stage, { pointerId: 21 })
    await waitFor(() => {
      expect(chosenNodes(stage).length).toBe(2)
    })
    // Com escolha o rotulo TROCA: ele diz o alcance antes do toque.
    expect(screen.queryByRole('button', { name: COPY.vector.nodeSimplify })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.nodeSimplifyPart }))
    await waitFor(() => {
      expect(handleCircles(stage).length).toBe(4)
    })
    // Os dois nós escolhidos curvam os três trechos que encostam neles. O
    // quarto trecho continua RETO: se a UI esquecer a seleção e suavizar o
    // traço inteiro, aparecem 4 comandos C e esta prova fica vermelha.
    const d = stage.querySelector('path')?.getAttribute('d') ?? ''
    expect(d.match(/\bC\b/g)).toHaveLength(3)
    expect(d.match(/\bL\b/g)).toHaveLength(1)
    // Trecho de 2 nao tem miolo: nenhum ponto sumiu...
    expect(nodeCircles(stage).length).toBe(4)
    // ...entao a edicao nao foi ESTRUTURAL e a escolha sobrevive (o indice
    // velho continua valendo). Limpar aqui obrigaria a escolher de novo.
    expect(chosenNodes(stage).length).toBe(2)
  })

  it('na tela estreita oferece todas as acoes de pontos da faixa desktop', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      await openVectorEditor()
      const stage = measureStage()
      await drawQuad(stage)
      startNodeEditing()
      await waitFor(() => {
        expect(screen.getByRole('toolbar', { name: COPY.vector.nodeBar })).toBeTruthy()
      })
      for (const label of [
        COPY.vector.nodeOpen,
        COPY.vector.nodeRemove,
        COPY.vector.nodeToCurve,
        COPY.vector.nodeToLine,
        COPY.vector.nodeSmooth,
        COPY.vector.nodeCorner,
        COPY.vector.nodeSimplify,
      ]) {
        expect(screen.getByRole('button', { name: label })).toBeTruthy()
      }
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      })
    }
  })
})

describe('Misturar formas (pathfinder)', () => {
  /** Duas formas SOBREPOSTAS e o laço que pega as duas. */
  async function duasSobrepostas(stage: HTMLElement): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    drawRect(stage, [48, 48], [112, 112])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 140, clientY: 140 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selGroup })).toBeTruthy()
    })
  }

  const QUATRO = [
    COPY.vector.selUnite,
    COPY.vector.selMinusFront,
    COPY.vector.selIntersect,
    COPY.vector.selExclude,
  ]

  it('o bloco só existe com DUAS formas escolhidas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    // Com UMA selecionada (o desenho já deixa a nova escolhida) não há mistura.
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    })
    expect(screen.queryByRole('button', { name: COPY.vector.selUnite })).toBeNull()

    drawRect(stage, [48, 48], [112, 112])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 140, clientY: 140 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      for (const nome of QUATRO) {
        expect(screen.getByRole('button', { name: nome })).toBeTruthy()
      }
    })
  })

  it('⭐⭐ unir troca duas por uma, a faixa SOBREVIVE, e UM desfazer devolve as duas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await duasSobrepostas(stage)

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selUnite }))
    await waitFor(() => {
      // ⚠️ Escopo no PALCO: as miniaturas do painel Camadas também têm path.
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(0)
      expect(stage.querySelectorAll('path[fill="#78dc52"]').length).toBe(1)
    })
    // ⭐ A faixa NÃO desmontou: o resultado herdou o id do de trás, então a
    // seleção não ficou órfã. Ela voltou a ser a de UMA forma selecionada.
    expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.vector.selRemove })).toBeTruthy()
    expect(screen.queryByRole('button', { name: COPY.vector.selUnite })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      // ⚠️ ANTI-VÁCUO do "um commit só": com DOIS commits (tirar, depois pôr)
      // um desfazer devolveria uma forma, não duas.
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
  })

  it('⭐ "tirar a da frente" abre um FURO (o traço fica com dois sub-caminhos)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [128, 128])
    drawRect(stage, [48, 48], [96, 96])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 160, clientY: 160 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selMinusFront })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selMinusFront }))
    await waitFor(() => {
      expect(stage.querySelectorAll('path[fill="#78dc52"]').length).toBe(1)
    })
    const d = stage.querySelector('path[fill="#78dc52"]')?.getAttribute('d') ?? ''
    // Dois M = contorno de fora + a parede do buraco.
    expect(d.match(/M /g)).toHaveLength(2)
  })

  it('recusa com LINHA na seleção, e o desenho fica intacto', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    drawRect(stage, [24, 24], [72, 72])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 140, clientY: 140 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selUnite })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selUnite }))
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.pathfinderSkips)).toBeTruthy()
    })
    expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
    expect(stage.querySelectorAll('line:not([pointer-events])').length).toBe(1)
  })

  it('recusa quando as formas NÃO se encostam', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [48, 48])
    drawRect(stage, [200, 200], [240, 240])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 300, clientY: 300 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selUnite })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selUnite }))
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.pathfinderApart)).toBeTruthy()
    })
    expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
  })

  it('⭐ a faixa dos pontos explica por que texto não tem nós', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(stage, { isPrimary: true, clientX: 40, clientY: 40 })
    fireEvent.change(await screen.findByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'Olá!' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.reshape }))
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.nodeBar })).toBeTruthy()
    })
    expect(screen.getByText(COPY.vector.nodeUneditable)).toBeTruthy()
  })

  it('no TOQUE só o Unir aparece na barra flutuante', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      await openVectorEditor()
      const stage = measureStage()
      await duasSobrepostas(stage)
      expect(screen.getByRole('button', { name: COPY.vector.selUnite })).toBeTruthy()
      expect(screen.queryByRole('button', { name: COPY.vector.selIntersect })).toBeNull()
      expect(screen.queryByRole('button', { name: COPY.vector.selMinusFront })).toBeNull()
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      })
    }
  })
})

/**
 * Conta-gotas da JANELINHA de cor do degradê (modo de captura): as duas janelas
 * fecham, ela toca numa forma, a cor entra na ponta e a janela do Degradê volta.
 */
describe('pegar uma cor do desenho (conta-gotas na janelinha do degradê)', () => {
  /** B verde em (100..160) e A vermelho em (16..64); A fica selecionado. */
  async function drawTwoRects(): Promise<HTMLElement> {
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [100, 100], [160, 160])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
    })
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(2)
    })
    // A (recém-desenhado, selecionado) vira vermelho pelo swatch da paleta.
    fireEvent.click(screen.getByRole('button', { name: `${COPY.vector.fill}: vermelho` }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
    })
    return stage
  }

  /** Abre Degradê → a ponta pedida → o botão do conta-gotas. */
  async function startPicking(end: 'from' | 'to'): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: end === 'from' ? COPY.vector.gradientFrom : COPY.vector.gradientTo,
      }),
    )
    fireEvent.click(await screen.findByRole('button', { name: COPY.colorPicker.pickFromDrawing }))
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.pickColorHint)).toBeTruthy()
    })
  }

  function pressed(name: string): string | null {
    return screen.getByRole('button', { name }).getAttribute('aria-pressed')
  }

  it('o botão fecha as DUAS janelas e entra na captura: mira, dica, sem alças', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    // Com A selecionado, as 8 alças estão no palco (os testes de cima contam 8).
    expect(stage.querySelectorAll('rect[width="14"]').length).toBe(8)
    await startPicking('from')

    expect(document.querySelector('[data-pinta-dialog]')).toBeNull()
    expect(screen.queryByLabelText(COPY.colorPicker.hex)).toBeNull()
    expect(pressed(COPY.tools.picker)).toBe('true')
    expect(stage.getAttribute('style') ?? '').toContain('crosshair')
    expect(stage.querySelectorAll('rect[width="14"]').length).toBe(0)
  })

  it('tocar numa forma leva a cor DELA para a ponta, devolve a ferramenta e reabre o Degradê em um desfazer', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('from')

    // O toque cai NO retângulo B (verde) e borbulha até o palco.
    const alvo = stage.querySelector('rect[fill="#78dc52"]')
    if (!alvo) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })

    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    expect(screen.queryByText(COPY.vector.pickColorHint)).toBeNull()
    expect(pressed(COPY.tools.rect)).toBe('true')
    await waitFor(() => {
      // A (selecionado) ganhou o degradê que COMEÇA na cor de B.
      const stops = stage.querySelectorAll('linearGradient stop')
      expect(stops[0]?.getAttribute('stop-color')).toBe('#78dc52')
      expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(1)
    })
    // A cor pega também vira "recente" na janelinha.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradientFrom }))
    expect(await screen.findByRole('button', { name: '#78dc52' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: COPY.gallery.cancel }))
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))

    // UM desfazer devolve A ao vermelho sólido; B continua verde.
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
      expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(0)
    })
  })

  it('a ponta do FIM também pega', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('to')
    const alvo = stage.querySelector('rect[fill="#78dc52"]')
    if (!alvo) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    await waitFor(() => {
      const stops = stage.querySelectorAll('linearGradient stop')
      expect(stops[1]?.getAttribute('stop-color')).toBe('#78dc52')
    })
  })

  it('tocar no vazio não sai da captura; o X volta ao Degradê sem mudar nada', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('from')

    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 300, clientY: 300 })
    expect(screen.getByText(COPY.vector.pickColorHint)).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.pickColorCancel }))
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    expect(screen.queryByText(COPY.vector.pickColorHint)).toBeNull()
    expect(pressed(COPY.tools.rect)).toBe('true')
    expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
    expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(0)
  })

  it('Esc cancela, reabre o Degradê e NÃO solta a seleção', async () => {
    await openVectorEditor()
    await drawTwoRects()
    await startPicking('from')

    fireEvent.keyDown(document.body, { key: 'Escape' })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    expect(screen.queryByText(COPY.vector.pickColorHint)).toBeNull()
    // O Esc foi consumido em captura: o "soltar a seleção" dos atalhos não rodou.
    expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
  })

  it('escolher outra ferramenta cancela SEM reabrir o Degradê', async () => {
    await openVectorEditor()
    await drawTwoRects()
    await startPicking('from')

    fireEvent.click(screen.getByRole('button', { name: COPY.vector.brush }))
    await waitFor(() => {
      expect(screen.queryByText(COPY.vector.pickColorHint)).toBeNull()
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pressed(COPY.vector.brush)).toBe('true')
  })

  it('na tela estreita a barra flutuante da seleção dá lugar à faixinha e volta ao cancelar', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      await openVectorEditor()
      // Na tela estreita a paleta (e a Aparência) moram no disclosure: abre antes.
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.panelsTitle }))
      await drawTwoRects()
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
      await startPicking('from')
      expect(screen.queryByRole('toolbar', { name: COPY.vector.selectionBar })).toBeNull()
      expect(screen.getByRole('toolbar', { name: COPY.vector.pickColorBar })).toBeTruthy()

      fireEvent.click(screen.getByRole('button', { name: COPY.vector.pickColorCancel }))
      await screen.findByRole('dialog', { name: COPY.vector.gradient })
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    } finally {
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia })
    }
  })

  it('o conta-gotas COMUM segue adotando o estilo da forma tocada', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
    const alvo = stage.querySelector('rect[fill="#78dc52"]')
    if (!alvo) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await waitFor(() => {
      const slot = screen
        .getAllByRole('button', { name: `${COPY.vector.fill}: verde` })
        .find((button) => button.getAttribute('title') === COPY.vector.fill)
      expect(slot).toBeTruthy()
    })
    // Adotar NÃO re-estiliza a seleção: A continua vermelho.
    expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
  })

  const FIGURA_SRC =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

  /** Abre um cenário com UMA figura (pixel art trazida para dentro do vetor) em 200..300. */
  async function openComFigura(): Promise<void> {
    await openVectorEditor(
      undefined,
      async (seed) => {
        const { createVectorBackgroundAsset } = await import('../../core/project')
        const figura = createVectorBackgroundAsset({ name: 'figura', width: 480, height: 360 })
        await seed.getState().importAssets([
          {
            ...figura,
            shapes: [
              {
                id: 'img1',
                type: 'image',
                x: 200,
                y: 200,
                w: 100,
                h: 100,
                src: FIGURA_SRC,
                fill: 'none',
                stroke: null,
                opacity: 1,
                rotation: 0,
              },
            ],
          },
        ])
      },
      'figura',
    )
  }

  /**
   * Dubla `createImageBitmap` e o canvas 2D (happy-dom não tem nenhum dos dois),
   * então o `imageSampler` de produção roda inteiro. O contexto é um Proxy com
   * no-op no que não é usado: nada mais do editor pode quebrar por causa daqui.
   */
  function installImageStub(pixel: [number, number, number, number]): {
    decodes: () => number
    restore: () => void
  } {
    const contextDescriptor = Object.getOwnPropertyDescriptor(
      HTMLCanvasElement.prototype,
      'getContext',
    )
    const bitmapDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
    let decodes = 0
    const base: Record<string, unknown> = {
      imageSmoothingEnabled: true,
      clearRect: () => {},
      drawImage: () => {},
      getImageData: () => ({ data: Uint8ClampedArray.from(pixel) }),
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(Math.max(0, w) * Math.max(0, h) * 4),
        width: w,
        height: h,
      }),
    }
    const context = new Proxy(base, {
      get: (target, prop: string) => (prop in target ? target[prop] : () => undefined),
      set: (target, prop: string, value) => {
        target[prop] = value
        return true
      },
    })
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => context,
    })
    Object.defineProperty(globalThis, 'createImageBitmap', {
      configurable: true,
      value: async () => {
        decodes += 1
        return { width: 4, height: 4, close: () => {} } as unknown as ImageBitmap
      },
    })
    return {
      decodes: () => decodes,
      restore: () => {
        if (contextDescriptor) {
          Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', contextDescriptor)
        } else Reflect.deleteProperty(HTMLCanvasElement.prototype, 'getContext')
        if (bitmapDescriptor) {
          Object.defineProperty(globalThis, 'createImageBitmap', bitmapDescriptor)
        } else Reflect.deleteProperty(globalThis, 'createImageBitmap')
      },
    }
  }

  function figuraNoPalco(stage: HTMLElement): Element {
    const el = stage.querySelector('image')
    if (!el) throw new Error('figura esperada')
    return el
  }

  /** O quadradinho do canal na caixa (o `title` o distingue dos swatches da paleta). */
  function slotName(channel: string, name: string): HTMLElement | undefined {
    return screen
      .queryAllByRole('button', { name: `${channel}: ${name}` })
      .find((button) => button.getAttribute('title') === channel)
  }

  it('a figura que não abre neste ambiente avisa e CONTINUA na captura', async () => {
    // ⚠️ O nome NÃO é "sem canvas": em happy-dom o `getContext('2d')` é null, mas
    // quem barra antes é o `createImageBitmap`, que LANÇA com um Blob. O caminho
    // exercitado aqui é a LÁPIDE.
    await openComFigura()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
    })
    await startPicking('from')
    fireEvent.pointerDown(figuraNoPalco(stage), {
      isPrimary: true,
      pointerId: 1,
      clientX: 250,
      clientY: 250,
    })
    expect(await screen.findByText(COPY.vector.pickColorFigureFailed)).toBeTruthy()
    expect(screen.getByText(COPY.vector.pickColorHint)).toBeTruthy()
    expect(pressed(COPY.tools.picker)).toBe('true')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a mesma figura com a ferramenta solta também avisa (e não apaga a cor)', async () => {
    await openComFigura()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
    await waitFor(() => {
      expect(pressed(COPY.tools.picker)).toBe('true')
    })
    fireEvent.pointerDown(figuraNoPalco(stage), {
      isPrimary: true,
      pointerId: 1,
      clientX: 250,
      clientY: 250,
    })
    expect(await screen.findByText(COPY.vector.pickColorFigureFailed)).toBeTruthy()
    // O quadradinho fica como estava: figura que não abre não apaga cor nenhuma.
    expect(slotName(COPY.vector.fill, COPY.vector.none)).toBeUndefined()
  })

  it('a captura pega a COR DO PIXEL da figura e monta o degradê com ela', async () => {
    const stub = installImageStub([255, 146, 33, 255])
    try {
      await openComFigura()
      const stage = measureStage()
      fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
      drawRect(stage, [16, 16], [64, 64])
      await waitFor(() => {
        expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
      })
      await startPicking('from')
      // A pré-carga é do EFEITO do palco, disparada ao ligar o conta-gotas.
      await waitFor(() => {
        expect(stub.decodes()).toBe(1)
      })
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 1,
        clientX: 250,
        clientY: 250,
      })
      await waitFor(() => {
        expect(document.querySelectorAll('stop[stop-color="#ff9221"]').length).toBeGreaterThan(0)
      })
      expect(screen.queryByText(COPY.vector.pickColorFigureLoading)).toBeNull()
    } finally {
      stub.restore()
    }
  })

  it('o conta-gotas comum leva a cor do pixel para o CANAL ativo (e não apaga mais a cor)', async () => {
    const stub = installImageStub([255, 146, 33, 255])
    try {
      await openComFigura()
      const stage = measureStage()
      fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
      await waitFor(() => {
        expect(stub.decodes()).toBe(1)
      })
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 1,
        clientX: 250,
        clientY: 250,
      })
      // Antes deste lote a figura adotava o estilo dela (`fill: 'none'`) e o
      // quadradinho virava "sem cor" em silêncio: era o "não está funcionando".
      await waitFor(() => {
        expect(slotName(COPY.vector.fill, '#ff9221')).toBeTruthy()
      })
      expect(slotName(COPY.vector.fill, COPY.vector.none)).toBeUndefined()
      // ⚠️ Anti-vácuo do defeito ORIGINAL: o `adoptStyle` antigo levava junto o
      // `stroke: null` da figura e zerava o contorno. Ele fica intacto.
      expect(slotName(COPY.vector.stroke, 'preto')).toBeTruthy()
      // Leitor de tela: o sucesso era mudo, e o hex seria lido letra a letra.
      expect(
        screen.getByText(
          COPY.vector.pickedColorAnnounce(COPY.vector.fill, COPY.vector.colorApprox('laranja')),
        ),
      ).toBeTruthy()
    } finally {
      stub.restore()
    }
  })

  it('⭐ com o CONTORNO ativo, a cor do pixel vai para o contorno', async () => {
    const stub = installImageStub([255, 146, 33, 255])
    try {
      await openComFigura()
      const stage = measureStage()
      // Troca o canal ativo ANTES de pegar (sem isso, uma implementação que
      // sempre escreve no preenchimento passaria no teste de cima).
      const contorno = slotName(COPY.vector.stroke, 'preto')
      if (!contorno) throw new Error('slot de contorno esperado')
      fireEvent.click(contorno)
      fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
      await waitFor(() => {
        expect(stub.decodes()).toBe(1)
      })
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 1,
        clientX: 250,
        clientY: 250,
      })
      await waitFor(() => {
        expect(slotName(COPY.vector.stroke, '#ff9221')).toBeTruthy()
      })
      // O preenchimento não se mexeu.
      expect(slotName(COPY.vector.fill, 'verde')).toBeTruthy()
    } finally {
      stub.restore()
    }
  })

  it('pixel transparente da figura arma o "sem cor" E avisa (e na captura não vale)', async () => {
    const stub = installImageStub([10, 20, 30, 0])
    try {
      await openComFigura()
      const stage = measureStage()
      fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
      await waitFor(() => {
        expect(stub.decodes()).toBe(1)
      })
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 1,
        clientX: 250,
        clientY: 250,
      })
      await waitFor(() => {
        expect(slotName(COPY.vector.fill, COPY.vector.none)).toBeTruthy()
      })
      // Calado, "sem cor" seria indistinguível do defeito antigo.
      expect(screen.getByText(COPY.vector.pickColorFigureHole)).toBeTruthy()
      // Na captura, uma ponta de degradê precisa de cor: recado PRÓPRIO.
      await startPicking('from')
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 2,
        clientX: 250,
        clientY: 250,
      })
      expect(await screen.findByText(COPY.vector.pickColorFigureHoleTake)).toBeTruthy()
      expect(pressed(COPY.tools.picker)).toBe('true')
    } finally {
      stub.restore()
    }
  })

  it('⭐ mexer na figura DEPOIS de pegar a cor não zera o quadradinho', async () => {
    const stub = installImageStub([255, 146, 33, 255])
    try {
      await openComFigura()
      const stage = measureStage()
      // Seleciona a FIGURA: é ela que vira a fonte do efeito que sincroniza o
      // estilo — e uma figura não tem estilo nenhum para oferecer.
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 1,
        clientX: 250,
        clientY: 250,
      })
      fireEvent.pointerUp(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 1,
        clientX: 250,
        clientY: 250,
      })
      fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
      await waitFor(() => {
        expect(stub.decodes()).toBe(1)
      })
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 2,
        clientX: 250,
        clientY: 250,
      })
      await waitFor(() => {
        expect(slotName(COPY.vector.fill, '#ff9221')).toBeTruthy()
      })
      // Arrastar a figura COMMITA: o `styleSource` vira um objeto novo e o efeito
      // de sincronização rodava, copiando o "nada" da figura por cima da cor.
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
      fireEvent.pointerDown(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 3,
        clientX: 250,
        clientY: 250,
      })
      fireEvent.pointerMove(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 3,
        clientX: 262,
        clientY: 262,
      })
      fireEvent.pointerUp(figuraNoPalco(stage), {
        isPrimary: true,
        pointerId: 3,
        clientX: 262,
        clientY: 262,
      })
      await waitFor(() => {
        expect(stage.querySelector('image')?.getAttribute('x')).not.toBe('200')
      })
      expect(slotName(COPY.vector.fill, '#ff9221')).toBeTruthy()
      expect(slotName(COPY.vector.stroke, 'preto')).toBeTruthy()
    } finally {
      stub.restore()
    }
  })

  it('conta-gotas no VAZIO do palco avisa em vez de ficar mudo (nos dois modos)', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
    await waitFor(() => {
      expect(pressed(COPY.tools.picker)).toBe('true')
    })
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 400, clientY: 330 })
    expect(await screen.findByText(COPY.vector.pickColorMiss)).toBeTruthy()
  })

  it('reabrir o Degradê no meio da captura e pedir a OUTRA ponta: a última pedida vence', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('to')
    // Com a faixinha na tela, o botão "Degradê" do painel continua vivo.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientFrom }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.colorPicker.pickFromDrawing }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    const alvo = stage.querySelector('rect[fill="#78dc52"]')
    if (!alvo) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    await waitFor(() => {
      // A cor foi para o COMEÇO (a última pedida), e o fim ficou o branco de fábrica.
      const stops = stage.querySelectorAll('linearGradient stop')
      expect(stops[0]?.getAttribute('stop-color')).toBe('#78dc52')
      expect(stops[1]?.getAttribute('stop-color')).toBe('#ffffff')
    })
    expect(pressed(COPY.tools.rect)).toBe('true')
  })

  it('ao fechar o Degradê reaberto pela captura, o foco volta ao botão "Degradê"', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('from')
    const alvo = stage.querySelector('rect[fill="#78dc52"]')
    if (!alvo) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: COPY.vector.gradient }),
      )
    })
  })

  it('pegar a mesma cor que já está na ponta não grava um desfazer vazio', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    const alvo = stage.querySelector('rect[fill="#78dc52"]')
    if (!alvo) throw new Error('retângulo verde esperado')
    // 1ª captura: A ganha o degradê que começa no verde de B (uma entrada de desfazer).
    await startPicking('from')
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    // 2ª captura da MESMA cor para a MESMA ponta: nada muda, nada entra no histórico.
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientFrom }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.colorPicker.pickFromDrawing }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // UM desfazer devolve o vermelho sólido: se a 2ª captura tivesse gravado, A
    // ainda estaria em degradê.
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
      expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(0)
    })
  })

  it('na tela estreita, recolher "Cores e camadas" no meio da captura não perde a volta do Degradê', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      await openVectorEditor()
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.panelsTitle }))
      await drawTwoRects()
      await startPicking('from')
      // Recolher o disclosure DESMONTA o painel de Aparência (o botão some)...
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.panelsTitle }))
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: COPY.vector.gradient })).toBeNull()
      })
      // ...mas a janela vive no palco: o X devolve o Degradê mesmo assim.
      fireEvent.click(screen.getByRole('button', { name: COPY.vector.pickColorCancel }))
      await screen.findByRole('dialog', { name: COPY.vector.gradient })
    } finally {
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia })
    }
  })

  /** A cor de uma amostra (`style.backgroundColor`), em hex minúsculo. */
  function swatchHex(el: HTMLElement): string {
    const value = el.style.backgroundColor.trim()
    const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(value)
    if (!m) return value.toLowerCase()
    return `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`
  }

  const azul = () => `${COPY.vector.fill}: ${COPY.colorNames['#003fad']}`
  /** Rótulo de um quadradinho da paleta ENQUANTO a captura está ligada. */
  const naCaptura = (hex: string) => `${COPY.vector.pickColorTake}: ${COPY.colorNames[hex]}`

  /** As paradas de todos os degradês do palco, na ordem do documento (de baixo para cima). */
  function gradientes(stage: HTMLElement): (string | null)[][] {
    return [...stage.querySelectorAll('linearGradient')].map((g) =>
      [...g.querySelectorAll('stop')].map((s) => s.getAttribute('stop-color')),
    )
  }

  /** Laço com a Selecionar que pega B e A (não uma eventual C em 200..260). */
  async function lacoAB(stage: HTMLElement): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 170, clientY: 170 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      const marcadas = screen
        .getAllByRole('button', { name: /^Selecionar: / })
        .filter((b) => b.getAttribute('aria-pressed') === 'true')
      expect(marcadas.length).toBe(2)
    })
  }

  /** A (vermelha, selecionada) ganha vermelho→verde pela captura do fim em B; a janela fecha. */
  async function aComDegrade(stage: HTMLElement): Promise<void> {
    await startPicking('to')
    const b = stage.querySelector('rect[fill="#78dc52"]')
    if (!b) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(b, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([['#ff2121', '#78dc52']])
    })
  }

  it('seleção com VÁRIAS formas: a janela inspeciona a primeira forma, e cada uma guarda o PRÓPRIO começo', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    // C azul: o estilo vigente vira azul (C fica selecionado ao nascer).
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [200, 200], [260, 260])
    // C nasce com o estilo vigente (vermelho, herdado de A) e é a selecionada.
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(2)
    })
    fireEvent.click(screen.getByRole('button', { name: azul() }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#003fad"]').length).toBe(1)
    })
    // Laço com a Selecionar pega B e A (não C): seleção MÚLTIPLA, `single` nulo.
    await lacoAB(stage)
    // A janela mostra o preenchimento da PRIMEIRA forma selecionada (B, verde)...
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    const fromSwatch = await screen.findByRole('button', { name: COPY.vector.gradientFrom })
    expect(swatchHex(fromSwatch)).toBe('#78dc52')
    // ...e o slot da CAIXA concorda (o estilo sincroniza da inspecionada; antes
    // ficava no azul de C, e a criança via duas cores para a mesma seleção).
    const slotVerde = screen
      .getAllByRole('button', { name: `${COPY.vector.fill}: ${COPY.colorNames['#78dc52']}` })
      .some((b) => b.querySelector('[data-vector-color-shape="fill"]'))
    expect(slotVerde).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // Pegar a cor do FIM em C: cada forma guarda o PRÓPRIO começo (B verde, A
    // vermelha), na ordem do documento. Antes as duas recebiam o começo do estilo.
    await startPicking('to')
    const c = stage.querySelector('rect[fill="#003fad"]')
    if (!c) throw new Error('retângulo azul esperado')
    fireEvent.pointerDown(c, { isPrimary: true, pointerId: 1, clientX: 230, clientY: 230 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([
        ['#78dc52', '#003fad'],
        ['#ff2121', '#003fad'],
      ])
    })
    expect(swatchHex(screen.getByRole('button', { name: COPY.vector.gradientTo }))).toBe('#003fad')
  })

  it('o conta-gotas da CAIXA não faz a janela esquecer o degradê da forma selecionada', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    // C azul (fonte para o conta-gotas da caixa); depois A volta a ser a selecionada.
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [200, 200], [260, 260])
    // C nasce com o estilo vigente (vermelho, herdado de A) e é a selecionada.
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(2)
    })
    fireEvent.click(screen.getByRole('button', { name: azul() }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#003fad"]').length).toBe(1)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const a = stage.querySelector('rect[fill="#ff2121"]')
    if (!a) throw new Error('retângulo vermelho esperado')
    fireEvent.pointerDown(a, { isPrimary: true, pointerId: 1, clientX: 40, clientY: 40 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    // A ganha degradê verde→branco pela captura do começo em B.
    await startPicking('from')
    const b = stage.querySelector('rect[fill="#78dc52"]')
    if (!b) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(b, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // Conta-gotas da CAIXA em C: o estilo vira azul; A continua selecionada com o degradê.
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.picker }))
    const c = stage.querySelector('rect[fill="#003fad"]')
    if (!c) throw new Error('retângulo azul esperado')
    fireEvent.pointerDown(c, { isPrimary: true, pointerId: 1, clientX: 230, clientY: 230 })
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: azul() }).length).toBeGreaterThanOrEqual(2)
    })
    // A janela mostra o degradê DE A (começo verde), não o azul adotado...
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    const fromSwatch = await screen.findByRole('button', { name: COPY.vector.gradientFrom })
    expect(swatchHex(fromSwatch)).toBe('#78dc52')
    // ...e pegar a cor do FIM preserva esse começo.
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientTo }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.colorPicker.pickFromDrawing }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    fireEvent.pointerDown(c, { isPrimary: true, pointerId: 1, clientX: 230, clientY: 230 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    await waitFor(() => {
      const stops = [...stage.querySelectorAll('linearGradient stop')].map((s) =>
        s.getAttribute('stop-color'),
      )
      expect(stops).toEqual(['#78dc52', '#003fad'])
    })
  })

  it('linha selecionada: pegar cor não grava desfazer vazio e o degradê fica no estilo', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    drawRect(stage, [200, 200], [260, 260])
    await waitFor(() => {
      expect(stage.querySelector('line')).toBeTruthy()
    })
    await startPicking('from')
    const b = stage.querySelector('rect[fill="#78dc52"]')
    if (!b) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(b, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    // A linha não tem preenchimento: nada muda no palco, e a janela guarda o
    // degradê no estilo (a amostra do começo mostra o verde pego).
    expect(stage.querySelectorAll('[fill^="url(#"]').length).toBe(0)
    expect(swatchHex(screen.getByRole('button', { name: COPY.vector.gradientFrom }))).toBe(
      '#78dc52',
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // UM desfazer tira a LINHA (o último commit de verdade): não houve desfazer
    // vazio no meio.
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelector('line')).toBeNull()
    })
    // O próximo retângulo nasce com o degradê que ficou no estilo.
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [300, 100], [360, 160])
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(1)
    })
  })

  it('forma trancada: a janela não mente e o toast do cadeado avisa', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    // A (a de cima no painel Camadas) é trancada pelo cadeado e continua selecionada.
    fireEvent.click(
      screen.getAllByRole('button', {
        name: `${COPY.layers.lock}: ${COPY.vector.shapeNames.rect}`,
      })[0] as HTMLElement,
    )
    // O cadeado pode largar a seleção: o painel Camadas seleciona trancada de propósito.
    fireEvent.click(screen.getAllByRole('button', { name: /^Selecionar: / })[0] as HTMLElement)
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[width="14"]').length).toBe(8)
    })
    await startPicking('from')
    const b = stage.querySelector('rect[fill="#78dc52"]')
    if (!b) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(b, { isPrimary: true, pointerId: 1, clientX: 130, clientY: 130 })
    expect(await screen.findByText(COPY.layers.lockedShapeWarning)).toBeTruthy()
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    // A continua vermelha e sólida; a amostra do começo mostra o vermelho DELA.
    expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
    expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(0)
    expect(swatchHex(screen.getByRole('button', { name: COPY.vector.gradientFrom }))).toBe(
      '#ff2121',
    )
  })

  it('personagem pequeno: colar e duplicar nascem DENTRO do papel, com a mesma régua', async () => {
    await openVectorEditor(
      undefined,
      async (seed) => {
        const { createVectorSpriteAsset } = await import('../../core/project')
        const heroi = createVectorSpriteAsset({ name: 'heroi', frameSize: 32 })
        const parado = heroi.animations[0]
        if (!parado) throw new Error('animação esperada')
        await seed.getState().importAssets([
          {
            ...heroi,
            animations: [
              {
                ...parado,
                frames: [
                  [
                    {
                      id: 'olho',
                      type: 'rect',
                      x: 20,
                      y: 20,
                      w: 8,
                      h: 8,
                      rx: 0,
                      fill: '#ff2121',
                      stroke: null,
                      opacity: 1,
                      rotation: 0,
                    },
                  ],
                ],
              },
            ],
          },
        ])
      },
      'heroi',
    )
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const olho = stage.querySelector('rect[fill="#ff2121"]')
    if (!olho) throw new Error('olho esperado')
    fireEvent.pointerDown(olho, { isPrimary: true, pointerId: 1, clientX: 300, clientY: 300 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    fireEvent.keyDown(window, { key: 'c', ctrlKey: true })
    fireEvent.keyDown(window, { key: 'v', ctrlKey: true })
    const xs = () =>
      [...stage.querySelectorAll('rect[fill="#ff2121"]')].map((r) => Number(r.getAttribute('x')))
    // 20 + 8 + 12 passa dos 32 do papel: a cópia vai para o outro lado, em 8 (dentro).
    // (O toque acima seleciona pelo ELEMENTO tocado: o `measureStage` de 480×360
    // é o do cenário, e a coordenada 300 nem existe num papel de 32.)
    await waitFor(() => {
      expect(xs()).toEqual([20, 8])
    })
    // Duplicar a cópia (selecionada, em 8): +12 cairia EM CIMA do original em 20,
    // então a cópia vai para o próximo lugar livre (a folga de trás, 0). Mesma régua.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selDuplicate }))
    await waitFor(() => {
      expect(xs()).toEqual([20, 8, 0])
    })
  })

  it('na captura, uma cor da PALETA também serve de fonte (e "Sem cor" avisa)', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('to')
    // Os quadradinhos dizem o que fazem na captura ("Pegar esta cor", sem o canal
    // e sem `aria-pressed`, que é do estilo e não da captura).
    expect(screen.queryByRole('button', { name: azul() })).toBeNull()
    const azulNaCaptura = screen.getByRole('button', { name: naCaptura('#003fad') })
    expect(azulNaCaptura.hasAttribute('aria-pressed')).toBe(false)
    // "Sem cor" não é uma cor: avisa, a captura continua e A não muda.
    fireEvent.click(
      screen.getByRole('button', { name: `${COPY.vector.pickColorTake}: ${COPY.vector.none}` }),
    )
    expect(await screen.findByText(COPY.vector.pickColorNone)).toBeTruthy()
    expect(screen.getByText(COPY.vector.pickColorHint)).toBeTruthy()
    expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
    // Um swatch da paleta: a cor vai para a ponta pedida, sem apagar o degradê
    // (antes a paleta aplicava a cor SÓLIDA na forma e a captura seguia aberta).
    fireEvent.click(azulNaCaptura)
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    expect(screen.queryByText(COPY.vector.pickColorHint)).toBeNull()
    expect(pressed(COPY.tools.rect)).toBe('true')
    await waitFor(() => {
      const stops = [...stage.querySelectorAll('linearGradient stop')].map((s) =>
        s.getAttribute('stop-color'),
      )
      expect(stops).toEqual(['#ff2121', '#003fad'])
    })
    expect(swatchHex(screen.getByRole('button', { name: COPY.vector.gradientTo }))).toBe('#003fad')
  })

  it('a mesma cor numa ponta não engole a cor nas OUTRAS formas da seleção', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await aComDegrade(stage)
    await lacoAB(stage)
    // "Cor do fim" = verde, que A JÁ tem na ponta: A sai igual (sem desfazer
    // vazio) e B, sólida, vira verde→verde. Antes o guard olhava só a
    // inspecionada e B não recebia nada.
    await startPicking('to')
    fireEvent.click(screen.getByRole('button', { name: naCaptura('#78dc52') }))
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([
        ['#78dc52', '#78dc52'],
        ['#ff2121', '#78dc52'],
      ])
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // UM desfazer devolve B ao verde sólido; o degradê de A fica.
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
      expect(gradientes(stage)).toEqual([['#ff2121', '#78dc52']])
    })
  })

  it('"Tirar o degradê" com várias: vivo se ALGUMA tem, e cada uma volta para o PRÓPRIO começo', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    // Sem degradê em ninguém, o botão fica desligado (não há o que tirar).
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    const morto = await screen.findByRole('button', { name: COPY.vector.gradientOff })
    expect(morto.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    await aComDegrade(stage)
    await lacoAB(stage)
    // A inspecionada (B, a de baixo) é sólida, mas A tem degradê: o botão está VIVO.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    const vivo = await screen.findByRole('button', { name: COPY.vector.gradientOff })
    expect(vivo.hasAttribute('disabled')).toBe(false)
    fireEvent.click(vivo)
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(0)
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([['#ff2121', '#78dc52']])
    })
  })

  it('trancada + livre na seleção: a janela inspeciona a LIVRE, e a cor vai para ela', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    // Tranca A pelo cadeado, seleciona A pela linha (trancada, de propósito) e
    // soma B com Shift no palco: seleção mista [A trancada, B livre].
    fireEvent.click(
      screen.getAllByRole('button', {
        name: `${COPY.layers.lock}: ${COPY.vector.shapeNames.rect}`,
      })[0] as HTMLElement,
    )
    fireEvent.click(screen.getAllByRole('button', { name: /^Selecionar: / })[0] as HTMLElement)
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[width="14"]').length).toBe(8)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const b = stage.querySelector('rect[fill="#78dc52"]')
    if (!b) throw new Error('retângulo verde esperado')
    fireEvent.pointerDown(b, {
      isPrimary: true,
      pointerId: 1,
      clientX: 130,
      clientY: 130,
      shiftKey: true,
    })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      const marcadas = screen
        .getAllByRole('button', { name: /^Selecionar: / })
        .filter((row) => row.getAttribute('aria-pressed') === 'true')
      expect(marcadas.length).toBe(2)
    })
    // A janela mostra o verde de B (quem ela PODE editar), não o vermelho da trancada.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    expect(swatchHex(await screen.findByRole('button', { name: COPY.vector.gradientFrom }))).toBe(
      '#78dc52',
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // Pegar a cor do fim na paleta: B vira verde→azul escuro; A segue vermelha e sólida.
    await startPicking('to')
    fireEvent.click(screen.getByRole('button', { name: naCaptura('#003fad') }))
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([['#78dc52', '#003fad']])
      expect(stage.querySelectorAll('rect[fill="#ff2121"]').length).toBe(1)
    })
  })

  it('a cor livre do "+" na captura vai para a ponta, e ao fechar o Degradê o foco volta ao botão "Degradê"', async () => {
    await openVectorEditor()
    const stage = await drawTwoRects()
    await startPicking('to')
    fireEvent.click(screen.getByRole('button', { name: COPY.palette.addColor }))
    const hex = await screen.findByLabelText(COPY.colorPicker.hex)
    fireEvent.change(hex, { target: { value: '#123456' } })
    fireEvent.click(screen.getByRole('button', { name: COPY.palette.add }))
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    expect(screen.queryByText(COPY.vector.pickColorHint)).toBeNull()
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([['#ff2121', '#123456']])
    })
    // O "+" fechou no MESMO commit em que o Degradê abriu e devolveu o foco ao
    // seu botão; sem o `returnFocusTo`, o Degradê guardaria o "+" como acionador.
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: COPY.vector.gradient }),
      )
    })
  })

  it('figura selecionada: o estilo guarda o degradê montado, e a paleta não grava desfazer vazio nela', async () => {
    await openVectorEditor(
      undefined,
      async (seed) => {
        const { createVectorBackgroundAsset } = await import('../../core/projectConfig')
        const fundo = createVectorBackgroundAsset({ name: 'figura', width: 480, height: 360 })
        await seed.getState().importAssets([
          {
            ...fundo,
            shapes: [
              {
                id: 'quadro',
                type: 'rect',
                x: 16,
                y: 16,
                w: 48,
                h: 48,
                rx: 0,
                fill: '#78dc52',
                stroke: null,
                opacity: 1,
                rotation: 0,
              },
              {
                id: 'foto',
                type: 'image',
                x: 200,
                y: 200,
                w: 40,
                h: 40,
                src: 'data:image/png;base64,iVBORw0KGgo=',
                fill: 'none',
                stroke: null,
                opacity: 1,
                rotation: 0,
              },
            ],
          },
        ])
      },
      'figura',
    )
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const quadro = stage.querySelector('rect[fill="#78dc52"]')
    if (!quadro) throw new Error('quadro esperado')
    fireEvent.pointerDown(quadro, { isPrimary: true, pointerId: 1, clientX: 40, clientY: 40 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    // O quadro ganha verde→azul escuro pela paleta na captura.
    await startPicking('to')
    fireEvent.click(screen.getByRole('button', { name: naCaptura('#003fad') }))
    await screen.findByRole('dialog', { name: COPY.vector.gradient })
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    await waitFor(() => {
      expect(gradientes(stage)).toEqual([['#78dc52', '#003fad']])
    })
    // Seleciona a FIGURA: ela não tem preenchimento que valha como inspetor, então
    // a janela continua mostrando o degradê montado (antes o `fill: 'none'` dela
    // apagava o estilo e a janela voltava ao verde de fábrica).
    const foto = stage.querySelector('image')
    if (!foto) throw new Error('figura esperada')
    fireEvent.pointerDown(foto, { isPrimary: true, pointerId: 1, clientX: 220, clientY: 220 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[width="14"]').length).toBe(8)
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    expect(swatchHex(await screen.findByRole('button', { name: COPY.vector.gradientTo }))).toBe(
      '#003fad',
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.a11y.close }))
    // Uma cor da paleta com a figura selecionada: nada a pintar nela, nenhum
    // desfazer gravado. UM desfazer volta ao commit anterior (o degradê do quadro).
    fireEvent.click(
      screen.getByRole('button', { name: `${COPY.vector.fill}: ${COPY.colorNames['#ff2121']}` }),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    await waitFor(() => {
      expect(stage.querySelectorAll('rect[fill="#78dc52"]').length).toBe(1)
      expect(stage.querySelectorAll('rect[fill^="url(#"]').length).toBe(0)
    })
  })
})

/**
 * Accordion POR MEDIDA da coluna direita: happy-dom não faz layout, então a
 * coluna recebe um stub VIVO — aberto = 250px, recolhido = 50px, vãos de 8 — e
 * um `clientHeight` fixo, para a régua ter o que medir.
 */
describe('a coluna da direita cabe na tela (accordion por medida)', () => {
  const collapseBtn = (title: string): HTMLElement | null =>
    screen.queryByRole('button', { name: COPY.panel.collapse(title) })
  const expandBtn = (title: string): HTMLElement | null =>
    screen.queryByRole('button', { name: COPY.panel.expand(title) })

  it('abrir um painel que não cabe fecha os menos recentes, nunca o recém-aberto', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(collapseBtn(COPY.layers.title)).toBeTruthy()
    })
    stubColumn(rightColumn(), 500)

    // Recolher à mão NÃO cascateia, mesmo com 566 > 500.
    fireEvent.click(
      screen.getByRole('button', { name: COPY.panel.collapse(COPY.vector.appearance) }),
    )
    expect(collapseBtn(COPY.layers.title)).toBeTruthy()
    expect(collapseBtn(COPY.palette.title)).toBeTruthy()

    // Reabrir arma a régua: 766 → fecha Camadas (566) → fecha Cores (366) → cabe.
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.expand(COPY.vector.appearance) }))
    expect(expandBtn(COPY.layers.title)).toBeTruthy()
    expect(expandBtn(COPY.palette.title)).toBeTruthy()
    expect(collapseBtn(COPY.vector.appearance)).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.vector.gradient })).toBeTruthy()
    // O leitor de tela ouve quem a régua recolheu (o mount é mudo).
    expect(
      screen.getByText(COPY.panel.autoCollapsed(`${COPY.layers.title} e ${COPY.palette.title}`)),
    ).toBeTruthy()
  })

  it('um painel ausente não conta como vítima e nasce ABERTO quando aparece', async () => {
    await openVectorEditor()
    stubColumn(rightColumn(), 300)
    // Sem forma não há Camadas: só Cores e Aparência na tela.
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.collapse(COPY.palette.title) }))
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.expand(COPY.palette.title) }))
    // 508 > 301 → fecha Aparência (a menos recente); 308 > 301, mas só Cores sobrou: para.
    expect(expandBtn(COPY.vector.appearance)).toBeTruthy()
    expect(collapseBtn(COPY.palette.title)).toBeTruthy()

    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(collapseBtn(COPY.layers.title)).toBeTruthy()
    })
    // Crescer não fecha nada: Cores segue aberta (a coluna rola).
    expect(collapseBtn(COPY.palette.title)).toBeTruthy()
  })

  it('desenhar (o conteúdo crescer) nunca fecha um painel', async () => {
    await openVectorEditor()
    Object.defineProperties(rightColumn(), {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 9999 },
    })
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    drawRect(stage, [100, 100], [160, 160])
    await waitFor(() => {
      expect(collapseBtn(COPY.layers.title)).toBeTruthy()
    })
    expect(collapseBtn(COPY.palette.title)).toBeTruthy()
    expect(collapseBtn(COPY.vector.appearance)).toBeTruthy()
  })
  it('o recém-aberto sobrevive a TRÊS passadas, mesmo sendo o último da ordem de sacrifício', async () => {
    // Personagem com uma forma: os QUATRO painéis na tela.
    await openVectorEditor(
      undefined,
      async (store) => {
        await store.getState().create({ kind: 'vector-sprite', name: 'heroi', frameSize: 64 })
      },
      'heroi',
    )
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(collapseBtn(COPY.layers.title)).toBeTruthy()
    })
    stubColumn(rightColumn(), 300)
    // Recolher e reabrir a Prévia: 1024 → Aparência (824) → Camadas (624) → Cores (424)
    // → sobrou só a Prévia, a recém-aberta: para. Cores morre porque o recém-aberto é intocável.
    fireEvent.click(
      screen.getByRole('button', { name: COPY.panel.collapse(COPY.animation.preview) }),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.expand(COPY.animation.preview) }))
    expect(collapseBtn(COPY.animation.preview)).toBeTruthy()
    expect(expandBtn(COPY.vector.appearance)).toBeTruthy()
    expect(expandBtn(COPY.layers.title)).toBeTruthy()
    expect(expandBtn(COPY.palette.title)).toBeTruthy()
    expect(
      screen.getByText(
        COPY.panel.autoCollapsed(
          `${COPY.vector.appearance}, ${COPY.layers.title} e ${COPY.palette.title}`,
        ),
      ),
    ).toBeTruthy()
    // Recolhida, a Prévia continua VIVA no cabeçalho (miniatura) e sem os botões.
    fireEvent.click(
      screen.getByRole('button', { name: COPY.panel.collapse(COPY.animation.preview) }),
    )
    const preview = rightColumn().querySelector(`section[aria-label="${COPY.animation.preview}"]`)
    expect(preview?.querySelector('svg')).toBeTruthy()
    expect(screen.queryByRole('button', { name: COPY.animation.reproduce })).toBeNull()
  })

  it('redimensionar a janela não fecha nada (a coluna rola)', async () => {
    await openVectorEditor()
    stubColumn(rightColumn(), 100) // 508 > 101
    fireEvent(window, new Event('resize'))
    expect(collapseBtn(COPY.palette.title)).toBeTruthy()
    expect(collapseBtn(COPY.vector.appearance)).toBeTruthy()
  })

  it('a faixa do título abre e recolhe; recolhida, a paleta esconde a lixeira e o "+" e diz "Cores"', async () => {
    await openVectorEditor()
    // O título inteiro é o botão (alvo grande), com o nome do painel.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.appearance }))
    expect(screen.queryByRole('button', { name: COPY.vector.gradient })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.appearance }))
    expect(screen.getByRole('button', { name: COPY.vector.gradient })).toBeTruthy()
    // Cores recolhida: sem menu da paleta, sem "+", sem lixeira (agiam num corpo desmontado).
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.collapse(COPY.palette.title) }))
    expect(screen.queryByRole('button', { name: COPY.palette.addColor })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Trocar paleta:/ })).toBeNull()
    const cores = screen.getByRole('button', { name: COPY.palette.title })
    expect(cores.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(cores)
    expect(screen.getByRole('button', { name: /^Trocar paleta:/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: COPY.palette.addColor })).toBeTruthy()
  })

  it('em captura de cor, a Aparência e as Cores nunca são vítimas', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [64, 64])
    await waitFor(() => {
      expect(collapseBtn(COPY.layers.title)).toBeTruthy()
    })
    // Entra na captura pela janelinha do Degradê ("Cor do fim").
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.gradient }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.vector.gradientTo }))
    fireEvent.click(await screen.findByRole('button', { name: COPY.colorPicker.pickFromDrawing }))
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.pickColorHint)).toBeTruthy()
    })
    stubColumn(rightColumn(), 300)
    // Reabrir Camadas com 766 > 301: as duas do fluxo ficam de fora, sobra só a recém-aberta: para.
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.collapse(COPY.layers.title) }))
    fireEvent.click(screen.getByRole('button', { name: COPY.panel.expand(COPY.layers.title) }))
    expect(collapseBtn(COPY.vector.appearance)).toBeTruthy()
    expect(collapseBtn(COPY.palette.title)).toBeTruthy()
    expect(collapseBtn(COPY.layers.title)).toBeTruthy()
  })
})

describe('arrastar formas: sem laço acidental e sem palco preso (06/09/2026)', () => {
  const RECT = 'rect[fill="#78dc52"]'

  /** Um retângulo (20..120) + um texto ao lado: o cenário do relato dela. */
  async function rectAndText(): Promise<{ stage: HTMLElement; rect: SVGRectElement }> {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [20, 20], [120, 120])
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 200, clientY: 60 })
    const campo = await screen.findByPlaceholderText(COPY.vector.textPlaceholder)
    fireEvent.change(campo, { target: { value: 'Olá!' } })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => expect(screen.getAllByText('Olá!').length).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const rect = stage.querySelector(RECT) as SVGRectElement
    return { stage, rect }
  }

  it('arrastar o retângulo MOVE só ele: o texto do lado não entra na seleção', async () => {
    const { stage, rect } = await rectAndText()
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    // Só o retângulo está selecionado: apagar leva ele e deixa o texto.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selRemove }))
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(0))
    expect(screen.getAllByText('Olá!').length).toBeGreaterThan(0)
  })

  it('um novo pointerdown com o mesmo id recupera um gesto cuja captura se perdeu', async () => {
    const { stage, rect } = await rectAndText()
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))

    // O pointerup/lostpointercapture anterior se perdeu. O navegador pode reutilizar
    // o mesmo pointerId no gesto seguinte, mas já não existe captura legítima.
    ;(stage as unknown as { hasPointerCapture: (id: number) => boolean }).hasPointerCapture = () =>
      false
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 150, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 160, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })

    await waitFor(() => expect(rect.getAttribute('x')).toBe('80'))
  })

  it('o palco que muda de lugar NO MEIO do gesto não teleporta a forma (delta em tela)', async () => {
    const { stage, rect } = await rectAndText()
    // Depois do 1º evento o palco "desce" 52px (a faixa da seleção nascendo).
    let calls = 0
    ;(stage as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () => {
      calls += 1
      const top = calls > 1 ? 52 : 0
      return {
        left: 0,
        top,
        width: 480,
        height: 360,
        right: 480,
        bottom: 360 + top,
        x: 0,
        y: top,
        toJSON: () => ({}),
      } as DOMRect
    }
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    expect(rect.getAttribute('y')).toBe('20')
  })

  it('arrasto que começa no FUNDO, mas dentro da caixa da forma, move a forma (não é laço)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [20, 20], [120, 120])
    drawRect(stage, [300, 20], [400, 120])
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(2))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 160, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      const rects = stage.querySelectorAll(RECT)
      expect(rects[0]?.getAttribute('x')).toBe('120')
      expect(rects[1]?.getAttribute('x')).toBe('300')
    })
    // A segunda NÃO foi laçada: apagar a seleção deixa ela no palco.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.selRemove }))
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(1))
  })

  it('o gesto termina mesmo soltando FORA do palco, com UMA entrada de undo', async () => {
    const { stage, rect } = await rectAndText()
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    // Soltou em cima de outro elemento (fora do <svg>): o `document` ouve.
    fireEvent.pointerUp(document, { pointerId: 1 })
    // Sem gesto vivo, mexer o mouse não arrasta mais nada. O `fireEvent` já
    // roda dentro de `act`, então um `replace` indevido estaria no DOM ao
    // voltar; os dois microtasks só drenam o que um efeito deixasse pendente.
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 200, clientY: 60 })
    await Promise.resolve()
    await Promise.resolve()
    expect(rect.getAttribute('x')).toBe('70')
    // E o gesto fechou com UMA entrada de undo.
    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    await waitFor(() => expect(rect.getAttribute('x')).toBe('20'))
  })

  it('um risco FINO no fundo é toque (limpa a seleção), não laço', async () => {
    const { stage, rect } = await rectAndText()
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(screen.getByRole('button', { name: COPY.vector.selRemove })))
    // Risco horizontal de altura zero atravessando o retângulo (fora da folga do hit-test).
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 0, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 300, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: COPY.vector.selRemove }) === null).toBe(true),
    )
  })
})

/**
 * Revisão do lote de 06/09/2026: o hit-test que decide mover × laço olha a
 * GEOMETRIA, a régua do toque é em px de tela, zoom e troca de quadro fecham o
 * gesto vivo, delta zero não grava desfazer e o `document` alimenta o gesto sem
 * capture.
 */
describe('arrastar formas: a revisão do lote (06/09/2026)', () => {
  const RECT = 'rect[fill="#78dc52"]'
  const STROKE = 'path[stroke="#000000"]'

  /** Retângulo (20..120) já no disco, como o `rectAndText` desenha. */
  const greenRect = (): VectorShape => makeRect({ x: 20, y: 20 }, { x: 120, y: 120 }, DEFAULT_STYLE)

  /** Traço vazado (o que o pincel cria): só contorno, de (20,20) a (120,120) e de volta a (220,20). */
  const ZIGZAG: VectorShape = {
    id: 'zig',
    type: 'path',
    d: 'M 20 20 L 120 120 L 220 20',
    fill: 'none',
    stroke: { color: '#000000', width: 4 },
    opacity: 1,
    rotation: 0,
  }

  function undoButton(): HTMLButtonElement {
    return screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement
  }

  function selectTool(): void {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
  }

  it('pressionar no miolo VAZIO de um traço vazado abre o laço: o traço não anda', async () => {
    const stage = await openWithShapes([ZIGZAG])
    selectTool()
    const path = stage.querySelector(STROKE) as SVGPathElement
    expect(path).toBeTruthy()
    // (120,30) está dentro da caixa (20..220 x 20..120), a ~63 dos dois trechos.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 120, clientY: 30 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 200, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    // Foi laço: o traço entrou na seleção (a caixa dele cruza o laço)...
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selRemove })).toBeTruthy()
    })
    // ...e ficou onde estava, sem entrada de undo.
    expect(path.getAttribute('d')).toBe('M 20 20 L 120 120 L 220 20')
    expect(undoButton().disabled).toBe(true)
  })

  it('pressionar EM CIMA do fio (dentro da folga do toque) move o traço', async () => {
    const stage = await openWithShapes([ZIGZAG])
    selectTool()
    const path = stage.querySelector(STROKE) as SVGPathElement
    // (70,72) fica a 1,4 do trecho (20,20)-(120,120): cabe na folga de 4 + metade do contorno.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 70, clientY: 72 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 120, clientY: 72 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(path.getAttribute('d')).toBe('M 70 20 L 170 120 L 270 20'))
    expect(undoButton().disabled).toBe(false)
  })

  it('traço vazado TRANCADO por cima não bloqueia: a forma livre embaixo move', async () => {
    const tampa: VectorShape = {
      id: 'tampa',
      type: 'path',
      d: 'M 0 60 L 200 60',
      fill: 'none',
      stroke: { color: '#000000', width: 6 },
      opacity: 1,
      rotation: 0,
      locked: true,
    }
    const stage = await openWithShapes([greenRect(), tampa])
    selectTool()
    const rect = stage.querySelector(RECT) as SVGRectElement
    // (60,60) está em cima do traço trancado E dentro do retângulo livre.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    // A trancada ficou plantada.
    expect(stage.querySelector(STROKE)?.getAttribute('d')).toBe('M 0 60 L 200 60')
  })

  it('em zoom alto um laço FINO (230x30 px de tela) ainda seleciona: a régua do toque é em px de tela', async () => {
    await openWithShapes([greenRect()])
    // 1 -> 2 -> 4 -> 8 -> 12 -> 16, pelos degraus da sessão (VECTOR_ZOOM_LEVELS).
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: COPY.editor.zoomIn }))
    }
    const stage = measureStage(16)
    await waitFor(() => expect(stage.getAttribute('width')).toBe(String(480 * 16)))
    selectTool()
    // De (250,500) a (480,530) na tela = 14,4 x 1,9 unidades do documento, cruzando
    // o retângulo. Em unidades do documento a altura era "toque" (< 2) e a
    // seleção sumia; em px de tela são 30, um laço legítimo.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 250, clientY: 500 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 480, clientY: 530 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.vector.selRemove })).toBeTruthy()
    })
  })

  it('zoom no MEIO do arrasto fecha o gesto: a forma não foge do mouse e o que andou tem UM undo', async () => {
    const stage = await openWithShapes([greenRect()])
    selectTool()
    const rect = stage.querySelector(RECT) as SVGRectElement
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    // O zoom da sessão muda (o mesmo `zoomIn` da rolagem do mouse) com o ponteiro
    // ainda pressionado: o `docPerPx` capturado no pointerdown já não vale.
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.zoomIn }))
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 200, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await Promise.resolve()
    await Promise.resolve()
    expect(rect.getAttribute('x')).toBe('70')
    // O trecho já arrastado ficou, com a entrada de undo dele (e só ela).
    expect(undoButton().disabled).toBe(false)
    fireEvent.click(undoButton())
    await waitFor(() => expect(rect.getAttribute('x')).toBe('20'))
    expect(undoButton().disabled).toBe(true)
  })

  it('com a grade ligada, um arrasto de 3px (delta encaixado em zero) não grava desfazer', async () => {
    const stage = await openWithShapes([greenRect()])
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.grid }))
    selectTool()
    const rect = stage.querySelector(RECT) as SVGRectElement
    expect(undoButton().disabled).toBe(true)
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 63, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await Promise.resolve()
    await Promise.resolve()
    expect(rect.getAttribute('x')).toBe('20')
    expect(undoButton().disabled).toBe(true)
  })

  it('trocar de quadro no MEIO do arrasto commita o que andou (UM undo) e o palco aceita o próximo gesto', async () => {
    await openVectorEditor(
      undefined,
      async (seed) => {
        await seed.getState().create({ kind: 'vector-sprite', name: 'heroi-v', frameSize: 64 })
      },
      'heroi-v',
    )
    // Quadro de 64 em zoom 8: os clientX/Y abaixo são px de tela (documento x 8).
    const stage = measureStage(8, { width: 64, height: 64 })
    // O quadro 2 nasce ANTES do gesto; o desenho é feito no 1.
    fireEvent.click(screen.getByRole('button', { name: COPY.animation.addFrame }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'parado: quadro 2' })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: 'parado: quadro 1' }))
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [80, 80], [320, 320])
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(1))
    selectTool()
    const rect = stage.querySelector(RECT) as SVGRectElement
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 160, clientY: 160 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 240, clientY: 160 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('20'))
    // Troca de quadro pela sessão com o ponteiro ainda pressionado.
    fireEvent.click(screen.getByRole('button', { name: 'parado: quadro 2' }))
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(0))
    // O palco aceita um gesto novo no quadro 2...
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [80, 80], [160, 160])
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(1))
    // ...e o histórico ficou [quadro novo, retângulo 1, MOVER, retângulo 2]: dois
    // desfazeres devolvem o retângulo 1 ao lugar de origem (sem o commit do mover,
    // o segundo desfazer apagaria o retângulo 1 inteiro).
    fireEvent.click(undoButton())
    await waitFor(() => expect(stage.querySelectorAll(RECT).length).toBe(0))
    fireEvent.click(undoButton())
    fireEvent.click(screen.getByRole('button', { name: 'parado: quadro 1' }))
    await waitFor(() => expect(stage.querySelector(RECT)?.getAttribute('x')).toBe('10'))
  })

  it('sem capture do ponteiro, o movimento no `document` continua alimentando o gesto', async () => {
    const stage = await openWithShapes([greenRect()])
    selectTool()
    // O navegador não dá capture (happy-dom, ou o `setPointerCapture` recusou).
    Object.defineProperty(stage, 'setPointerCapture', { configurable: true, value: undefined })
    const rect = stage.querySelector(RECT) as SVGRectElement
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    // O ponteiro saiu do <svg>: só o document vê o movimento.
    fireEvent.pointerMove(document, { pointerId: 1, clientX: 110, clientY: 60 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    fireEvent.pointerUp(document, { pointerId: 1 })
    expect(undoButton().disabled).toBe(false)
    fireEvent.click(undoButton())
    await waitFor(() => expect(rect.getAttribute('x')).toBe('20'))
    expect(undoButton().disabled).toBe(true)
  })

  it('um segundo pointerdown com o gesto ainda CAPTURADO não encerra o arrasto', async () => {
    const stage = await openWithShapes([greenRect()])
    selectTool()
    Object.defineProperty(stage, 'setPointerCapture', {
      configurable: true,
      value: () => undefined,
    })
    Object.defineProperty(stage, 'hasPointerCapture', { configurable: true, value: () => true })
    const rect = stage.querySelector(RECT) as SVGRectElement
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 110, clientY: 60 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('70'))
    // Um pointerdown "primário" no fundo (palma, ou o navegador reaproveitando o
    // id) com a captura de pé: o gesto vivo vale, e nada de laço no lugar dele.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 300, clientY: 300 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 160, clientY: 60 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(rect.getAttribute('x')).toBe('120'))
    // UM undo para o arrasto inteiro.
    fireEvent.click(undoButton())
    await waitFor(() => expect(rect.getAttribute('x')).toBe('20'))
    expect(undoButton().disabled).toBe(true)
  })
})

/**
 * A faixa da seleção mede o MESMO em todos os ramos (53px: `py-1` + `border-b`
 * na moldura, `min-h-11` no miolo). O ramo dos pontos tinha o `min-h-11` no
 * contêiner (44px com border-box) e o palco pulava 10px ao escolher uma forma
 * sem pontos editáveis.
 */
describe('a faixa da seleção: uma moldura só (06/09/2026)', () => {
  function frame(): { outer: HTMLElement; inner: HTMLElement } {
    const outer = document.querySelector<HTMLElement>('[data-pin-selection-bar]')
    if (!outer) throw new Error('faixa da seleção esperada')
    const inner = outer.firstElementChild as HTMLElement | null
    if (!inner) throw new Error('miolo da faixa esperado')
    return { outer, inner }
  }

  /** A altura mora no MIOLO; a moldura só soma o respiro e a borda. */
  function expectSameFrame(): void {
    const { outer, inner } = frame()
    expect(outer.classList.contains('py-1')).toBe(true)
    expect(outer.classList.contains('border-b')).toBe(true)
    expect(outer.classList.contains('min-h-11')).toBe(false)
    expect(inner.classList.contains('min-h-11')).toBe(true)
    expect(inner.classList.contains('flex')).toBe(true)
    expect(inner.classList.contains('items-center')).toBe(true)
    expect(document.querySelectorAll('[data-pin-selection-bar]').length).toBe(1)
  }

  it('sem seleção: a dica de como usar, na moldura', async () => {
    await openVectorEditor()
    expect(screen.getByText(COPY.vector.selectionBarEmpty)).toBeTruthy()
    expect(screen.queryByRole('toolbar', { name: COPY.vector.selectionBar })).toBeNull()
    expectSameFrame()
  })

  it('ferramenta de pontos sem alvo: a dica dos pontos, na mesma moldura', async () => {
    await openVectorEditor()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.reshape }))
    await waitFor(() => expect(screen.getByText(COPY.vector.nodeBarEmpty)).toBeTruthy())
    expect(screen.queryByRole('toolbar', { name: COPY.vector.nodeBar })).toBeNull()
    expectSameFrame()
  })

  it('com seleção: a toolbar, na mesma moldura, com pontos no retângulo', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.selectionBar })).toBeTruthy()
    })
    expectSameFrame()
    // Ferramenta de pontos com um retângulo escolhido: a faixa e os nós aparecem.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.reshape }))
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.vector.nodeBar })).toBeTruthy()
    })
    expect(stage.querySelectorAll('circle[data-node]')).toHaveLength(4)
    expect(screen.queryByText(COPY.vector.nodeUneditable)).toBeNull()
    expectSameFrame()
  })
})

/**
 * 18/09/2026 — "não estou conseguindo editar um texto, quando seleciono para editar ele apaga".
 * Eram DOIS caminhos com o mesmo sintoma: a ferramenta Texto atravessava o texto e abria a
 * janela vazia (nascendo um segundo texto por cima), e o duplo clique num texto pequeno morria
 * nas alças, que ainda o encolhiam com a tremida do segundo clique.
 */
describe('editar um texto no vetor', () => {
  // ⚠ A alça é `rect[width="14"]` (14px de tela em zoom 1), NUNCA `rect[stroke="#00a0c8"]`:
  // esse seletor casa PRIMEIRO com a moldura tracejada da seleção, que é `pointerEvents: none`
  // e deixa o toque descer ao palco — virava um laço, e o solto limpava a seleção.
  async function criarTexto(stage: HTMLElement, conteudo: string): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 120, clientY: 120 })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.textPrompt)).toBeTruthy()
    })
    fireEvent.change(screen.getByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: conteudo },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.textContent).toBe(conteudo)
    })
  }

  it('a ferramenta Texto sobre um texto que já existe EDITA aquele texto, com o conteúdo dentro', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage, 'Oi')
    // O gesto intuitivo: pegar a ferramenta de escrever e tocar na palavra.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 2, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.editText)).toBeTruthy()
    })
    // ⚠️ O anti-vácuo desta feature: antes a janela abria com o campo VAZIO.
    const campo = screen.getByPlaceholderText(COPY.vector.textPlaceholder) as HTMLTextAreaElement
    expect(campo.value).toBe('Oi')
    fireEvent.change(campo, { target: { value: 'Olá' } })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.saveText }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.textContent).toBe('Olá')
    })
    // E não nasceu um segundo texto por cima do primeiro.
    expect(stage.querySelectorAll('text').length).toBe(1)
  })

  it('o duplo clique vale mesmo quando a ALÇA rouba o segundo clique', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage, 'Oi')
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    // 1º clique: seleciona (e é isso que faz nascerem as alças por cima do glifo).
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 3, clientX: 122, clientY: 122 })
    fireEvent.pointerUp(textEl, { isPrimary: true, pointerId: 3, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(stage.querySelector('rect[width="14"]')).toBeTruthy()
    })
    // O navegador dispara o `dblclick` no ancestral comum quando os dois cliques têm alvos
    // diferentes — ou seja, no `<svg>`, e não no `<text>`.
    fireEvent.doubleClick(stage, { clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.editText)).toBeTruthy()
    })
    const campo = screen.getByPlaceholderText(COPY.vector.textPlaceholder) as HTMLTextAreaElement
    expect(campo.value).toBe('Oi')
  })

  it('duplo clique LONGE do texto selecionado não abre a janela', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage, 'Oi')
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 4, clientX: 122, clientY: 122 })
    fireEvent.pointerUp(textEl, { isPrimary: true, pointerId: 4, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(stage.querySelector('rect[width="14"]')).toBeTruthy()
    })
    fireEvent.doubleClick(stage, { clientX: 420, clientY: 330 })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByText(COPY.vector.editText)).toBeNull()
  })

  it('tremida de 2px numa alça NÃO encolhe o texto: alça pede arrasto de verdade', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage, 'Oi')
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 5, clientX: 122, clientY: 122 })
    fireEvent.pointerUp(textEl, { isPrimary: true, pointerId: 5, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(stage.querySelector('rect[width="14"]')).toBeTruthy()
    })
    const antes = stage.querySelector('text')?.getAttribute('font-size')
    const alca = stage.querySelector('rect[width="14"]')
    if (!alca) throw new Error('alça esperada')
    fireEvent.pointerDown(alca, { isPrimary: true, pointerId: 6, clientX: 140, clientY: 140 })
    fireEvent.pointerMove(stage, { isPrimary: true, pointerId: 6, clientX: 142, clientY: 141 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 6, clientX: 142, clientY: 141 })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(stage.querySelector('text')?.getAttribute('font-size')).toBe(antes ?? null)
    // ⚠ Sonda: o texto segue selecionado e a alça segue na tela (a tremida não é um "toque"
    // que desfaz a seleção — se fosse, o anti-vácuo abaixo passaria por não achar a alça).
    expect(stage.querySelector('rect[width="14"]')).toBeTruthy()
  })

  it('e um arrasto DE VERDADE na mesma alça continua redimensionando (anti-vácuo)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage, 'Oi')
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 8, clientX: 122, clientY: 122 })
    fireEvent.pointerUp(textEl, { isPrimary: true, pointerId: 8, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(stage.querySelector('rect[width="14"]')).toBeTruthy()
    })
    const antes = stage.querySelector('text')?.getAttribute('font-size')
    const alca = stage.querySelector('rect[width="14"]')
    if (!alca) throw new Error('alça esperada')
    fireEvent.pointerDown(alca, { isPrimary: true, pointerId: 9, clientX: 140, clientY: 140 })
    fireEvent.pointerMove(stage, { isPrimary: true, pointerId: 9, clientX: 200, clientY: 200 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 9, clientX: 200, clientY: 200 })
    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('font-size')).not.toBe(antes ?? null)
    })
  })
})

/**
 * Achados do full review de 18/09/2026 sobre a edição de texto no vetor.
 */
describe('editar um texto no vetor: os consertos do full review', () => {
  async function criarTexto(stage: HTMLElement): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 20, clientX: 200, clientY: 200 })
    await waitFor(() => {
      expect(screen.getByText(COPY.vector.textPrompt)).toBeTruthy()
    })
    fireEvent.change(screen.getByPlaceholderText(COPY.vector.textPlaceholder), {
      target: { value: 'Oi' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.add }))
    await waitFor(() => {
      expect(stage.querySelector('text')?.textContent).toBe('Oi')
    })
  }

  it('texto TRANCADO com a ferramenta Texto avisa, e NÃO cria outro por cima', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage)
    // Tranca pelo painel Camadas (o caminho da criança).
    fireEvent.click(screen.getByRole('button', { name: /^Trancar: Texto/ }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.text }))
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 22, clientX: 202, clientY: 202 })
    await waitFor(() => {
      expect(screen.getByText(COPY.layers.lockedShapeWarning)).toBeTruthy()
    })
    // ⚠️ O anti-vácuo: sem a guarda o clique ATRAVESSAVA e nascia um segundo texto por cima.
    expect(screen.queryByText(COPY.vector.textPrompt)).toBeNull()
    expect(stage.querySelectorAll('text').length).toBe(1)
  })

  it('e a alça de GIRAR tem o mesmo limiar: tremida não gira a forma', async () => {
    // ⚠ O latch é lido nos DOIS ramos (redimensionar e girar), e só o primeiro tinha teste
    // (achado do full review de 18/09/2026): tirar a linha do `rotate` era mutante sobrevivente.
    // E a alça de girar é ainda menor que as de redimensionar.
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage)
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 30, clientX: 122, clientY: 122 })
    fireEvent.pointerUp(textEl, { isPrimary: true, pointerId: 30, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(stage.querySelector('circle[data-rotate]')).toBeTruthy()
    })
    const antes = stage.querySelector('text')?.getAttribute('transform') ?? null
    const girar = stage.querySelector('circle[data-rotate]')
    if (!girar) throw new Error('alça de girar esperada')
    fireEvent.pointerDown(girar, { isPrimary: true, pointerId: 31, clientX: 140, clientY: 100 })
    fireEvent.pointerMove(stage, { isPrimary: true, pointerId: 31, clientX: 142, clientY: 101 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 31, clientX: 142, clientY: 101 })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(stage.querySelector('text')?.getAttribute('transform') ?? null).toBe(antes)
  })

  it('e um giro DE VERDADE continua girando (anti-vácuo)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    await criarTexto(stage)
    const textEl = stage.querySelector('text')
    if (!textEl) throw new Error('texto esperado')
    fireEvent.pointerDown(textEl, { isPrimary: true, pointerId: 32, clientX: 122, clientY: 122 })
    fireEvent.pointerUp(textEl, { isPrimary: true, pointerId: 32, clientX: 122, clientY: 122 })
    await waitFor(() => {
      expect(stage.querySelector('circle[data-rotate]')).toBeTruthy()
    })
    const antes = stage.querySelector('text')?.getAttribute('transform') ?? null
    const girar = stage.querySelector('circle[data-rotate]')
    if (!girar) throw new Error('alça de girar esperada')
    fireEvent.pointerDown(girar, { isPrimary: true, pointerId: 33, clientX: 140, clientY: 100 })
    fireEvent.pointerMove(stage, { isPrimary: true, pointerId: 33, clientX: 260, clientY: 260 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 33, clientX: 260, clientY: 260 })
    await waitFor(() => {
      expect(stage.querySelector('text')?.getAttribute('transform') ?? null).not.toBe(antes)
    })
  })
})

describe('desenhar formas pequenas: a régua é em px de tela', () => {
  function undoButton(): HTMLButtonElement {
    return screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement
  }

  async function openSprite64(): Promise<HTMLElement> {
    await openVectorEditor(
      undefined,
      async (seed) => {
        await seed.getState().create({ kind: 'vector-sprite', name: 'heroi-v', frameSize: 64 })
      },
      'heroi-v',
    )
    // Quadro de 64 medido como se estivesse em zoom 8: os clientX/Y são px de TELA.
    return measureStage(8, { width: 64, height: 64 })
  }

  it('uma linha de 12 px de tela nasce num quadro de 64 em zoom 8 (antes o corte era 16 px)', async () => {
    const stage = await openSprite64()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    // Um ÚNICO move e o solto no mesmo turno: a forma sai do gesto, não do render.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 80, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 92, clientY: 80 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 92, clientY: 80 })
    await waitFor(() => {
      const line = stage.querySelector('line[x1="10"]')
      expect(line?.getAttribute('x2')).toBe('11.5')
      expect(line?.getAttribute('y2')).toBe('10')
    })
    expect(undoButton().disabled).toBe(false)
  })

  it('toque parado com a Linha não cria nada (nem entrada de undo)', async () => {
    const stage = await openSprite64()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    const antes = stage.querySelectorAll('line').length
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 80, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 81, clientY: 80 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 81, clientY: 80 })
    await Promise.resolve()
    expect(stage.querySelectorAll('line').length).toBe(antes)
    expect(undoButton().disabled).toBe(true)
  })

  it('um retângulo de 2 x 40 px de tela nasce (a caixa fina não é toque)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [30, 30], [32, 70])
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('width')).toBe('2')
      expect(rect?.getAttribute('height')).toBe('40')
    })
  })

  it('o polígono no toque parado não nasce degenerado', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.polygon }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await Promise.resolve()
    expect(stage.querySelector('polygon')).toBeNull()
    expect(undoButton().disabled).toBe(true)
  })

  it('com a grade ligada, um arrasto menor que meio espaçamento não colapsa a linha', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.grid }))
    // 480×360 → grade de 16: (30,30) encaixa em (32,32) e (34,30) TAMBÉM em (32,32).
    // O começo fica na grade; o fim escapa dela, porque a mão andou.
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 30, clientY: 30 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 34, clientY: 30 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 34, clientY: 30 })
    await waitFor(() => {
      const line = stage.querySelector('line[x1="32"]')
      expect(line?.getAttribute('y1')).toBe('32')
      expect(line?.getAttribute('x2')).toBe('34')
      expect(line?.getAttribute('y2')).toBe('30')
    })
  })

  it('em zoom 16 um move de 4 px atualiza a prévia: a decimação é só do pincel', async () => {
    await openVectorEditor()
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: COPY.editor.zoomIn }))
    }
    const stage = measureStage(16)
    await waitFor(() => expect(stage.getAttribute('width')).toBe(String(480 * 16)))
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 104, clientY: 100 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 104, clientY: 100 })
    await waitFor(() => {
      const line = stage.querySelector('line[x1="6.25"]')
      expect(line?.getAttribute('x2')).toBe('6.5')
    })
  })

  it('a linha pequena recém-criada não ganha alças: o próximo toque ao lado desenha OUTRA linha', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 112, clientY: 100 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 112, clientY: 100 })
    await waitFor(() => expect(stage.querySelectorAll('line[x1="100"]').length).toBe(1))
    // Selecionada (moldura) mas sem as oito alças nem a de girar: 12 px é menor que 40.
    expect(stage.querySelectorAll('[data-handle]').length).toBe(0)
    expect(stage.querySelector('[data-rotate]')).toBeNull()
    // O segundo gesto começa onde uma alça estaria (5 px abaixo do meio da linha).
    fireEvent.pointerDown(stage, { isPrimary: true, pointerId: 1, clientX: 106, clientY: 105 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 118, clientY: 105 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 118, clientY: 105 })
    await waitFor(() => expect(stage.querySelectorAll('line[y1="105"]').length).toBe(1))
    expect(stage.querySelectorAll('line[x1="100"]').length).toBe(1)
  })

  it('uma forma grande recém-desenhada continua com as alças (ajuste na hora)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [30, 30], [130, 130])
    await waitFor(() => expect(stage.querySelectorAll('[data-handle]').length).toBe(8))
    expect(stage.querySelector('[data-rotate]')).toBeTruthy()
  })
})

describe('régua do palco (só no vetor)', () => {
  function rulerX(): Element | null {
    return document.querySelector('[data-stage-ruler="x"]')
  }

  function labelsOf(axis: 'x' | 'y'): string[] {
    return Array.from(
      document.querySelectorAll(`[data-stage-ruler="${axis}"] [data-ruler-label]`),
    ).map((node) => node.getAttribute('data-ruler-label') ?? '')
  }

  it('nasce ligada, decorativa, com um rótulo a cada 64 no cenário de 480 em zoom 1', async () => {
    await openVectorEditor()
    const x = rulerX()
    expect(x?.getAttribute('aria-hidden')).toBe('true')
    expect(document.querySelector('[data-stage-ruler="y"]')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(labelsOf('x')).toEqual(['0', '64', '128', '192', '256', '320', '384', '448'])
    expect(labelsOf('y')).toEqual(['0', '64', '128', '192', '256', '320'])
  })

  it('o botão "Régua" esconde e mostra; Shift+R faz o mesmo', async () => {
    await openVectorEditor()
    expect(rulerX()).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rulers }))
    await waitFor(() => expect(rulerX()).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rulers }))
    await waitFor(() => expect(rulerX()).toBeTruthy())
    fireEvent.keyDown(document.body, { key: 'R', shiftKey: true })
    await waitFor(() => expect(rulerX()).toBeNull())
    fireEvent.keyDown(document.body, { key: 'R', shiftKey: true })
    await waitFor(() => expect(rulerX()).toBeTruthy())
  })

  it('aproximar troca os rótulos (o passo acompanha o zoom)', async () => {
    await openVectorEditor()
    expect(labelsOf('x')).not.toContain('4')
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: COPY.editor.zoomIn }))
    }
    await waitFor(() => expect(labelsOf('x').slice(0, 3)).toEqual(['0', '4', '8']))
  })

  it('a div rolável do palco mora na célula das réguas (as barras flutuantes nascem abaixo da régua)', async () => {
    await openVectorEditor()
    const svg = screen.getByRole('img', { name: 'Área de desenho' })
    const scroller = svg.parentElement?.parentElement
    expect(scroller?.className).toContain('overflow-auto')
    expect(scroller?.parentElement?.parentElement?.className).toContain('pin-rulers')
  })

  it('na tela estreita não há régua, mesmo ligada', async () => {
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      }),
    })
    try {
      await openVectorEditor()
      expect(rulerX()).toBeNull()
      expect(document.querySelector('.pin-rulers')).toBeNull()
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      })
    }
  })
})

describe('guias: nascem da régua, valem só na sessão e não encaixam nada', () => {
  function undoButton(): HTMLButtonElement {
    return screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement
  }

  /** Puxa uma guia HORIZONTAL da régua de cima até `y` px de tela. */
  function pullGuideFromTop(y: number, pointerId = 1): void {
    const ruler = document.querySelector('[data-stage-ruler="x"]') as Element
    fireEvent.pointerDown(ruler, { isPrimary: true, pointerId, clientX: 100, clientY: 0 })
    fireEvent.pointerMove(document, { pointerId, clientX: 100, clientY: y })
    fireEvent.pointerUp(document, { pointerId, clientX: 100, clientY: y })
  }

  function guideLine(guide: Element): SVGLineElement {
    return guide.querySelector('line[stroke="#d946ef"]') as SVGLineElement
  }

  async function openWithGuide(): Promise<HTMLElement> {
    await openVectorEditor()
    const stage = measureStage()
    measureScroll()
    pullGuideFromTop(80)
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeTruthy())
    return stage
  }

  it('arrastar da régua de cima cria uma guia horizontal, sem entrada de undo', async () => {
    const stage = await openWithGuide()
    const guide = stage.querySelector('[data-guide]') as Element
    expect(guide.getAttribute('data-guide-axis')).toBe('y')
    expect(guideLine(guide).getAttribute('y1')).toBe('80')
    expect(guideLine(guide).getAttribute('x2')).toBe('480')
    expect(undoButton().disabled).toBe(true)
    // A fantasma some ao soltar.
    expect(stage.querySelector('[data-guide-ghost]')).toBeNull()
  })

  it('a régua da esquerda cria uma guia vertical', async () => {
    await openVectorEditor()
    const stage = measureStage()
    measureScroll()
    const ruler = document.querySelector('[data-stage-ruler="y"]') as Element
    fireEvent.pointerDown(ruler, { isPrimary: true, pointerId: 1, clientX: 0, clientY: 100 })
    fireEvent.pointerMove(document, { pointerId: 1, clientX: 60, clientY: 100 })
    fireEvent.pointerUp(document, { pointerId: 1, clientX: 60, clientY: 100 })
    await waitFor(() => expect(stage.querySelector('[data-guide-axis="x"]')).toBeTruthy())
    const guide = stage.querySelector('[data-guide-axis="x"]') as Element
    expect(guideLine(guide).getAttribute('x1')).toBe('60')
  })

  it('soltar fora do palco cancela (nada nasce)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    measureScroll()
    const ruler = document.querySelector('[data-stage-ruler="x"]') as Element
    fireEvent.pointerDown(ruler, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 0 })
    fireEvent.pointerMove(document, { pointerId: 1, clientX: 100, clientY: 80 })
    await waitFor(() => expect(stage.querySelector('[data-guide-ghost]')).toBeTruthy())
    fireEvent.pointerUp(document, { pointerId: 1, clientX: -50, clientY: 80 })
    await waitFor(() => expect(stage.querySelector('[data-guide-ghost]')).toBeNull())
    expect(stage.querySelector('[data-guide]')).toBeNull()
  })

  it('com a Selecionar a guia se move; com o Pincel o traço passa por cima dela', async () => {
    const stage = await openWithGuide()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const guide = stage.querySelector('[data-guide]') as Element
    fireEvent.pointerDown(guide, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: 110 })
    await waitFor(() => expect(guideLine(guide).getAttribute('y1')).toBe('110'))
    fireEvent.pointerUp(stage, { pointerId: 1 })
    expect(stage.querySelector('[data-guide]')).toBeTruthy()
    expect(undoButton().disabled).toBe(true)
    // Pincel: as guias deixam de receber o ponteiro (`pointer-events: none`) e o toque QUE
    // COMEÇA NA GUIA desce ao palco: um traço nasce em cima dela, e ela não sai do lugar.
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.brush }))
    await waitFor(() =>
      expect(stage.querySelector('[data-guides]')?.getAttribute('pointer-events')).toBe('none'),
    )
    fireEvent.pointerDown(guide, { isPrimary: true, pointerId: 2, clientX: 40, clientY: 110 })
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 200, clientY: 140 })
    fireEvent.pointerUp(stage, { pointerId: 2 })
    await waitFor(() => expect(stage.querySelector('path[d]')).toBeTruthy())
    expect(guideLine(guide).getAttribute('y1')).toBe('110')
  })

  it('arrastar a guia para cima da régua apaga a guia', async () => {
    const stage = await openWithGuide()
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const guide = stage.querySelector('[data-guide]') as Element
    fireEvent.pointerDown(guide, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: -10 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeNull())
  })

  it('travar as guias impede o arrasto; limpar apaga todas (e o botão nasce desligado)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    measureScroll()
    const clear = screen.getByRole('button', { name: COPY.tools.guidesClear }) as HTMLButtonElement
    expect(clear.disabled).toBe(true)
    pullGuideFromTop(80, 1)
    pullGuideFromTop(120, 2)
    await waitFor(() => expect(stage.querySelectorAll('[data-guide]').length).toBe(2))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.guidesLock }))
    await waitFor(() =>
      expect(stage.querySelector('[data-guides]')?.getAttribute('pointer-events')).toBe('none'),
    )
    // Rótulo FIXO; o estado é só o `aria-pressed` (sem "Destravar as guias, pressionado").
    expect(
      screen.getByRole('button', { name: COPY.tools.guidesLock }).getAttribute('aria-pressed'),
    ).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.guidesClear }))
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeNull())
    expect(
      (screen.getByRole('button', { name: COPY.tools.guidesClear }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })

  it('o botão "Guias" e o Ctrl+; escondem e mostram', async () => {
    const stage = await openWithGuide()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.guides }))
    await waitFor(() => expect(stage.querySelector('[data-guides]')).toBeNull())
    fireEvent.keyDown(document.body, { key: ';', ctrlKey: true })
    await waitFor(() => expect(stage.querySelector('[data-guides]')).toBeTruthy())
  })

  it('as guias sobrevivem à troca de quadro (valem para o desenho inteiro)', async () => {
    await openVectorEditor(
      undefined,
      async (seed) => {
        await seed.getState().create({ kind: 'vector-sprite', name: 'heroi-v', frameSize: 64 })
      },
      'heroi-v',
    )
    const stage = measureStage(8, { width: 64, height: 64 })
    measureScroll()
    pullGuideFromTop(80)
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: COPY.animation.addFrame }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'parado: quadro 2' })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: 'parado: quadro 2' }))
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeTruthy())
  })

  it('a guia NÃO encaixa a forma: é só visual', async () => {
    const stage = await openWithGuide()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    // O retângulo acaba em 78, a 2 px da guia em 80: com encaixe viraria 80.
    drawRect(stage, [30, 30], [93, 78])
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('height')).toBe('48')
    })
  })
})

describe('régua e guias: os consertos do full review (26/09/2026)', () => {
  function guideLine(guide: Element): SVGLineElement {
    return guide.querySelector('line[stroke="#d946ef"]') as SVGLineElement
  }

  function pullGuideFromTop(y: number, pointerId = 1): void {
    const ruler = document.querySelector('[data-stage-ruler="x"]') as Element
    fireEvent.pointerDown(ruler, { isPrimary: true, pointerId, clientX: 100, clientY: 0 })
    fireEvent.pointerMove(document, { pointerId, clientX: 100, clientY: y })
    fireEvent.pointerUp(document, { pointerId, clientX: 100, clientY: y })
  }

  async function openWithGuide(): Promise<HTMLElement> {
    await openVectorEditor()
    const stage = measureStage()
    measureScroll()
    pullGuideFromTop(80)
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    return stage
  }

  it('ligar e desligar a régua não remonta a div rolável: o zoom pela rolagem sobrevive', async () => {
    await openVectorEditor()
    const stage = measureStage()
    const scroller = measureScroll()
    const scrollerNow = (): HTMLElement | null | undefined =>
      screen.getByRole('img', { name: 'Área de desenho' }).parentElement?.parentElement
    // (Booleano, e não `toBe(nó)`: numa reprovação o bun imprimiria o DOM inteiro duas vezes.)
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rulers }))
    await waitFor(() => expect(document.querySelector('[data-stage-ruler="x"]')).toBeNull())
    expect(scrollerNow() === scroller).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rulers }))
    await waitFor(() => expect(document.querySelector('[data-stage-ruler="x"]')).toBeTruthy())
    expect(scrollerNow() === scroller).toBe(true)
    // O `wheel` foi pendurado UMA vez, na div de sempre: continua dando zoom.
    expect(stage.getAttribute('width')).toBe('480')
    wheel(scroller, -100)
    await waitFor(() => expect(stage.getAttribute('width')).toBe('960'))
  })

  it('com a ferramenta de forma e VÁRIAS selecionadas, as alças respondem (o toque nelas não desenha)', async () => {
    const stage = await openWithShapes(maskFixture())
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    marqueeAll(stage)
    await waitFor(() => expect(stage.querySelectorAll('[data-handle]').length).toBe(8))
    // Trocar de ferramenta não limpa a seleção: as alças da união seguem na tela.
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    await waitFor(() => expect(stage.querySelectorAll('[data-handle]').length).toBe(8))
    expect(stage.querySelector('[data-rotate]')).toBeTruthy()
    const se = stage.querySelector('[data-handle="se"]') as Element
    fireEvent.pointerDown(se, { isPrimary: true, pointerId: 1, clientX: 120, clientY: 120 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 160, clientY: 160 })
    fireEvent.pointerUp(stage, { pointerId: 1 })
    // Nenhum retângulo novo; o de sempre cresceu.
    await waitFor(() => {
      const rects = stage.querySelectorAll('rect[fill="#78dc52"]')
      expect(rects.length).toBe(1)
      expect(Number(rects[0]?.getAttribute('width'))).toBeGreaterThan(100)
    })
  })

  it('puxar uma guia com as guias ESCONDIDAS as mostra de novo (nada nasce invisível)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    measureScroll()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.guides }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: COPY.tools.guides }).getAttribute('aria-pressed'),
      ).toBe('false'),
    )
    pullGuideFromTop(80)
    await waitFor(() => expect(stage.querySelector('[data-guide]')).toBeTruthy())
    expect(
      screen.getByRole('button', { name: COPY.tools.guides }).getAttribute('aria-pressed'),
    ).toBe('true')
  })

  it('segurar ESPAÇO em cima de uma guia faz o pan, não move a guia', async () => {
    const stage = await openWithGuide()
    const guide = stage.querySelector('[data-guide]') as Element
    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() =>
      expect(stage.querySelector('[data-guides]')?.getAttribute('pointer-events')).toBe('none'),
    )
    fireEvent.pointerDown(guide, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: 120 })
    // A mão fechou (o pan começou) e a guia ficou onde estava.
    await waitFor(() => expect(stage.getAttribute('style') ?? '').toContain('grabbing'))
    expect(guideLine(guide).getAttribute('y1')).toBe('80')
    fireEvent.pointerUp(stage, { pointerId: 1 })
    fireEvent.keyUp(window, { key: ' ' })
    expect(guideLine(guide).getAttribute('y1')).toBe('80')
  })

  it('arrastar a guia para fora avisa (tracejada) e voltar para dentro desfaz o aviso', async () => {
    const stage = await openWithGuide()
    const guide = stage.querySelector('[data-guide]') as Element
    fireEvent.pointerDown(guide, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: -10 })
    await waitFor(() => expect(guide.getAttribute('data-guide-leaving')).toBe('1'))
    expect(guideLine(guide).getAttribute('stroke-dasharray')).toBeTruthy()
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: 120 })
    await waitFor(() => expect(guide.getAttribute('data-guide-leaving')).toBeNull())
    expect(guideLine(guide).getAttribute('stroke-dasharray')).toBeNull()
    fireEvent.pointerUp(stage, { pointerId: 1 })
    expect(stage.querySelector('[data-guide]')).toBeTruthy()
  })

  it('pointercancel com o ponteiro fora NÃO apaga: a guia volta para onde estava', async () => {
    const stage = await openWithGuide()
    const guide = stage.querySelector('[data-guide]') as Element
    fireEvent.pointerDown(guide, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 80 })
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: 120 })
    await waitFor(() => expect(guideLine(guide).getAttribute('y1')).toBe('120'))
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: -10 })
    fireEvent.pointerCancel(stage, { pointerId: 1 })
    await waitFor(() => expect(guideLine(guide).getAttribute('y1')).toBe('80'))
    expect(stage.querySelector('[data-guide]')).toBeTruthy()
    expect(guide.getAttribute('data-guide-leaving')).toBeNull()
  })

  it('o alvo do toque da guia tem 16 px de tela (o traço visível segue com 1)', async () => {
    const stage = await openWithGuide()
    const guide = stage.querySelector('[data-guide]') as Element
    const hit = guide.querySelector('line[stroke="transparent"]')
    expect(hit?.getAttribute('stroke-width')).toBe('16')
    expect(guideLine(guide).getAttribute('stroke-width')).toBe('1')
  })
})

describe('Shift redimensiona sem esticar (30/09/2026)', () => {
  it('alça de canto com Shift mantém a proporção; soltar o Shift no meio volta ao livre', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => expect(stage.querySelector('rect[data-handle="se"]')).toBeTruthy())
    const se = stage.querySelector('rect[data-handle="se"]') as SVGRectElement
    fireEvent.pointerDown(se, { isPrimary: true, pointerId: 2, clientX: 80, clientY: 80 })
    // Âncora (16,16), início (80,80), ponteiro (144,96): a projeção na diagonal dá 1,625, ou
    // seja 64 × 1,625 = 104 nos DOIS eixos (o livre daria 128 × 80).
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 144, clientY: 96, shiftKey: true })
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('width')).toBe('104')
      expect(rect?.getAttribute('height')).toBe('104')
    })
    // O Shift é lido VIVO: o próximo movimento sem ele volta a escalar cada eixo pelo seu.
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 144, clientY: 96 })
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('width')).toBe('128')
      expect(rect?.getAttribute('height')).toBe('80')
    })
    fireEvent.pointerUp(stage, { pointerId: 2 })
  })

  it('alça de lado com Shift leva o mesmo fator aos dois eixos, em torno do lado oposto', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => expect(stage.querySelector('rect[data-handle="e"]')).toBeTruthy())
    const east = stage.querySelector('rect[data-handle="e"]') as SVGRectElement
    fireEvent.pointerDown(east, { isPrimary: true, pointerId: 2, clientX: 80, clientY: 48 })
    // Âncora (16,48): fx = (144 − 16) / (80 − 16) = 2 → largura E altura dobram.
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 144, clientY: 60, shiftKey: true })
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect?.getAttribute('width')).toBe('128')
      expect(rect?.getAttribute('height')).toBe('128')
      expect(rect?.getAttribute('y')).toBe('-16')
    })
    fireEvent.pointerUp(stage, { pointerId: 2 })
  })
})

describe('quais cantos ficam redondos (30/09/2026)', () => {
  const curvas = (d: string | null | undefined): number => (d?.match(/ C /g) ?? []).length
  const slider = (): HTMLInputElement =>
    document.querySelector('input[name="vector-rect-radius"]') as HTMLInputElement

  it('desligar um canto vira <path> com três cúbicas; religar volta ao <rect rx>; um toque = UM desfazer', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => expect(slider()).toBeTruthy())
    fireEvent.change(slider(), { target: { value: '8' } })
    await waitFor(() =>
      expect(stage.querySelector('rect[fill="#78dc52"]')?.getAttribute('rx')).toBe('8'),
    )
    const bl = screen.getByRole('button', { name: COPY.vector.cornerBottomLeft })
    expect(bl.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(bl)
    await waitFor(() => {
      const path = stage.querySelector('path[fill="#78dc52"]')
      expect(path).toBeTruthy()
      expect(curvas(path?.getAttribute('d'))).toBe(3)
    })
    expect(stage.querySelector('rect[fill="#78dc52"]')).toBeNull()
    expect(
      screen
        .getByRole('button', { name: COPY.vector.cornerBottomLeft })
        .getAttribute('aria-pressed'),
    ).toBe('false')
    // Os outros três seguem ligados.
    expect(
      screen.getByRole('button', { name: COPY.vector.cornerTopRight }).getAttribute('aria-pressed'),
    ).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.cornerBottomLeft }))
    await waitFor(() =>
      expect(stage.querySelector('rect[fill="#78dc52"]')?.getAttribute('rx')).toBe('8'),
    )
    // Um toque = uma entrada: UM desfazer devolve o caminho de três cúbicas.
    fireEvent.click(screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLElement)
    await waitFor(() =>
      expect(curvas(stage.querySelector('path[fill="#78dc52"]')?.getAttribute('d'))).toBe(3),
    )
  })

  it('retângulo todo reto selecionado: o toque só ARMA a grade (sem desfazer vazio) e o slider aplica nos ligados', async () => {
    const stage = await openWithShapes([
      {
        id: 'reto',
        type: 'rect',
        x: 40,
        y: 40,
        w: 100,
        h: 100,
        rx: 0,
        fill: '#78dc52',
        stroke: null,
        opacity: 1,
        rotation: 0,
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const rect = stage.querySelector('rect[fill="#78dc52"]') as Element
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 90, clientY: 90 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 1, clientX: 90, clientY: 90 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: COPY.vector.cornerTopRight })).toBeTruthy(),
    )
    const undo = screen.getAllByRole('button', { name: /^Desfazer/ })[0] as HTMLButtonElement
    expect(undo.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.cornerTopRight }))
    await waitFor(() =>
      expect(
        screen
          .getByRole('button', { name: COPY.vector.cornerTopRight })
          .getAttribute('aria-pressed'),
      ).toBe('false'),
    )
    expect(undo.disabled).toBe(true)
    expect(stage.querySelector('rect[fill="#78dc52"]')?.getAttribute('rx')).toBeNull()
    fireEvent.change(slider(), { target: { value: '12' } })
    await waitFor(() =>
      expect(curvas(stage.querySelector('path[fill="#78dc52"]')?.getAttribute('d'))).toBe(3),
    )
    expect(undo.disabled).toBe(false)
  })

  it('com os quatro cantos desligados, mexer no slider religa os quatro (o slider nunca fica morto)', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => expect(slider()).toBeTruthy())
    fireEvent.change(slider(), { target: { value: '8' } })
    await waitFor(() =>
      expect(stage.querySelector('rect[fill="#78dc52"]')?.getAttribute('rx')).toBe('8'),
    )
    for (const label of [
      COPY.vector.cornerTopLeft,
      COPY.vector.cornerTopRight,
      COPY.vector.cornerBottomLeft,
      COPY.vector.cornerBottomRight,
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }))
      await waitFor(() =>
        expect(screen.getByRole('button', { name: label }).getAttribute('aria-pressed')).toBe(
          'false',
        ),
      )
    }
    // Os quatro retos: volta a ser um <rect> sem raio, e o slider mostra 0.
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect).toBeTruthy()
      expect(rect?.getAttribute('rx')).toBeNull()
    })
    expect(slider().value).toBe('0')
    fireEvent.change(slider(), { target: { value: '6' } })
    await waitFor(() =>
      expect(stage.querySelector('rect[fill="#78dc52"]')?.getAttribute('rx')).toBe('6'),
    )
    expect(
      screen.getByRole('button', { name: COPY.vector.cornerTopLeft }).getAttribute('aria-pressed'),
    ).toBe('true')
    expect(
      screen
        .getByRole('button', { name: COPY.vector.cornerBottomRight })
        .getAttribute('aria-pressed'),
    ).toBe('true')
  })

  it('retângulo TRANCADO: o toque só leva ao toast do cadeado e não arma a máscara do próximo', async () => {
    const stage = await openWithShapes([
      {
        id: 'trancado',
        type: 'rect',
        x: 40,
        y: 40,
        w: 100,
        h: 100,
        rx: 8,
        fill: '#78dc52',
        stroke: null,
        opacity: 1,
        rotation: 0,
        locked: true,
      },
    ])
    // A trancada só é selecionável pela linha do painel Camadas (o palco a atravessa).
    fireEvent.click(
      screen.getByRole('button', { name: `Selecionar: ${COPY.vector.shapeNames.rect}` }),
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: COPY.vector.cornerBottomLeft })).toBeTruthy(),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.cornerBottomLeft }))
    await waitFor(() => expect(screen.getByText(COPY.layers.lockedShapeWarning)).toBeTruthy())
    expect(
      screen
        .getByRole('button', { name: COPY.vector.cornerBottomLeft })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(stage.querySelector('rect[fill="#78dc52"]')?.getAttribute('rx')).toBe('8')
    // Soltar a seleção e desenhar outro: os QUATRO cantos redondos, porque a máscara não armou.
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    await waitFor(() => expect(slider()).toBeTruthy())
    fireEvent.change(slider(), { target: { value: '8' } })
    drawRect(stage, [200, 200], [280, 280])
    await waitFor(() => {
      const rects = stage.querySelectorAll('rect[fill="#78dc52"]')
      expect(rects.length).toBe(2)
      expect(rects[1]?.getAttribute('rx')).toBe('8')
    })
    expect(stage.querySelector('path[fill="#78dc52"]')).toBeNull()
  })

  it('passar o slider por zero e voltar devolve o MESMO padrão de cantos (o escopo guarda a máscara da forma)', async () => {
    const stage = await openWithShapes([
      {
        id: 'dois-cantos',
        type: 'rect',
        x: 40,
        y: 40,
        w: 100,
        h: 100,
        rx: 12,
        corners: [12, 0, 12, 0],
        fill: '#78dc52',
        stroke: null,
        opacity: 1,
        rotation: 0,
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const path = stage.querySelector('path[fill="#78dc52"]') as Element
    fireEvent.pointerDown(path, { isPrimary: true, pointerId: 1, clientX: 90, clientY: 90 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 1, clientX: 90, clientY: 90 })
    await waitFor(() => expect(slider()).toBeTruthy())
    expect(
      screen.getByRole('button', { name: COPY.vector.cornerTopRight }).getAttribute('aria-pressed'),
    ).toBe('false')
    fireEvent.change(slider(), { target: { value: '0' } })
    await waitFor(() => {
      const rect = stage.querySelector('rect[fill="#78dc52"]')
      expect(rect).toBeTruthy()
      expect(rect?.getAttribute('rx')).toBeNull()
    })
    // Com tudo reto a grade lê o escopo, que ficou com a máscara da forma: tr segue desligado.
    expect(
      screen.getByRole('button', { name: COPY.vector.cornerTopRight }).getAttribute('aria-pressed'),
    ).toBe('false')
    fireEvent.change(slider(), { target: { value: '1' } })
    await waitFor(() =>
      expect(curvas(stage.querySelector('path[fill="#78dc52"]')?.getAttribute('d'))).toBe(2),
    )
    // Anti-vácuo: sem o escopo armado pela forma, voltar a 1 daria os QUATRO redondos (<rect rx>).
    expect(stage.querySelector('rect[fill="#78dc52"]')).toBeNull()
  })

  it('num retângulo todo reto, religar um canto usa o raio já armado no slider (a grade e a forma batem)', async () => {
    const stage = await openWithShapes([
      {
        id: 'reto',
        type: 'rect',
        x: 40,
        y: 40,
        w: 100,
        h: 100,
        rx: 0,
        fill: '#78dc52',
        stroke: null,
        opacity: 1,
        rotation: 0,
      },
    ])
    // Arma o raio 8 sem seleção (ferramenta Retângulo), depois seleciona o retângulo reto.
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    await waitFor(() => expect(slider()).toBeTruthy())
    fireEvent.change(slider(), { target: { value: '8' } })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.select }))
    const rect = stage.querySelector('rect[fill="#78dc52"]') as Element
    fireEvent.pointerDown(rect, { isPrimary: true, pointerId: 1, clientX: 90, clientY: 90 })
    fireEvent.pointerUp(stage, { isPrimary: true, pointerId: 1, clientX: 90, clientY: 90 })
    await waitFor(() => expect(slider().value).toBe('0'))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.cornerBottomLeft }))
    await waitFor(() =>
      expect(curvas(stage.querySelector('path[fill="#78dc52"]')?.getAttribute('d'))).toBe(3),
    )
    expect(slider().value).toBe('8')
  })

  it('a escolha vale para o PRÓXIMO retângulo: dois cantos desligados nascem retos', async () => {
    await openVectorEditor()
    const stage = measureStage()
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.rect }))
    await waitFor(() => expect(slider()).toBeTruthy())
    // Sem seleção, o slider e a grade armam o próximo retângulo.
    fireEvent.change(slider(), { target: { value: '8' } })
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.cornerBottomLeft }))
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.cornerBottomRight }))
    await waitFor(() =>
      expect(
        screen
          .getByRole('button', { name: COPY.vector.cornerBottomRight })
          .getAttribute('aria-pressed'),
      ).toBe('false'),
    )
    drawRect(stage, [16, 16], [80, 80])
    await waitFor(() => {
      const path = stage.querySelector('path[fill="#78dc52"]')
      expect(path).toBeTruthy()
      expect(curvas(path?.getAttribute('d'))).toBe(2)
      // Começa na saída do canto de cima-esquerda (redondo, raio 8).
      expect(path?.getAttribute('d')?.startsWith('M 24 16 ')).toBe(true)
    })
  })
})
