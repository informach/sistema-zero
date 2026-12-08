import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityPiecesState,
  createActivityPiecesState,
} from '@sistemazero/core/activity-pieces'
import {
  ACTIVITY_PIECES_CATALOG,
  createActivityPiecesInteraction,
} from '@sistemazero/core/activity-pieces/editorial'
import { renderToStaticMarkup } from 'react-dom/server'
import { ActivityPiecesFields } from '../src/components/activity-library/pieces/activity-pieces-fields'
import {
  piecePointOnTable,
  piecesSceneGeometry,
  projectPiecePoint,
} from '../src/components/activity-library/pieces/pieces-scene-geometry'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

async function mount(challengeId: string, disabled = false) {
  const definition = createActivityPiecesInteraction(challengeId)
  let state: ActivityPiecesState = createActivityPiecesState(definition.config)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <ActivityPiecesFields
        id="pieces"
        config={definition.config}
        state={state}
        disabled={disabled}
        onChange={(next) => {
          state = next
          render()
        }}
      />,
    )
  await act(async () => render())
  return {
    container,
    definition,
    state: () => state,
    button(text: string) {
      const button = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
        (element) => element.textContent === text,
      )
      if (!button) throw new Error(`Botão ausente: ${text}`)
      return button
    },
    async close() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('as 15 mesas mostram peças, alvo e controles sem renderizar a referência privada', () => {
  for (const item of ACTIVITY_PIECES_CATALOG) {
    const definition = createActivityPiecesInteraction(item.id)
    const html = renderToStaticMarkup(
      <ActivityPiecesFields
        id={item.id}
        config={definition.config}
        state={createActivityPiecesState(definition.config)}
        disabled={false}
        onChange={() => {}}
      />,
    )
    expect(html.includes('NaN')).toBe(false)
    expect(html.includes('Infinity')).toBe(false)
    expect(html.includes('type="submit"')).toBe(false)
    expect(html).toContain('Mesa de peças:')
    expect(html).toContain('Voltar à posição inicial')
    expect(html).not.toContain(definition.solution.explanation)
    expect(html).not.toContain('referenceArrangement')
    const scene = piecesSceneGeometry(
      definition.config.challenge,
      definition.config.initialArrangement,
    )
    expect(scene.pieces.length).toBe(definition.config.challenge.pecas.length)
    expect(scene.target.length).toBeGreaterThan(0)
    for (const piece of scene.pieces) expect(piece.faces.length).toBeGreaterThan(0)
  }
})

test('as vistas e a inversa do arrasto usam a altura da peça', () => {
  for (const view of ['top', 'isometric'] as const)
    for (const point of [
      [2, 3, 0],
      [-4, 1, 2],
      [0.5, -2.5, 4],
    ] as const) {
      const screen = projectPiecePoint(point, view)
      const restored = piecePointOnTable(screen, view, point[2])
      expect(restored?.[0]).toBeCloseTo(point[0], 8)
      expect(restored?.[1]).toBeCloseTo(point[1], 8)
    }
  expect(piecePointOnTable([1, 2], 'front', 1)).toBeNull()
  expect(piecePointOnTable([1, 2], 'side', 1)).toBeNull()
})

test('teclado e botões editam o mesmo estado controlado, inclusive com o foco no desenho', async () => {
  const ui = await mount('katamino-5x3')
  try {
    const piece = ui.definition.config.challenge.pecas[0]
    if (!piece) throw new Error('Peça ausente')
    const initial = structuredClone(ui.state())
    await act(async () => ui.button(piece.nome).click())
    await act(async () => ui.button('Direita').click())
    expect(ui.state().arrangement.poses[piece.id]?.x).toBe(
      (initial.arrangement.poses[piece.id]?.x ?? 0) + 1,
    )
    await act(async () => {
      ui.button(piece.nome).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }),
      )
    })
    expect(ui.state()).toEqual(initial)
    const graphic = ui.container.querySelector<SVGGElement>(
      `g[aria-label="Selecionar ${piece.nome}"]`,
    )
    if (!graphic) throw new Error('Peça não desenhada')
    await act(async () => {
      graphic.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
      )
    })
    expect(ui.state().arrangement.poses[piece.id]?.x).toBe(
      (initial.arrangement.poses[piece.id]?.x ?? 0) + 1,
    )
    await act(async () => ui.button('Girar à direita').click())
    expect(ui.state()).not.toEqual(initial)
    await act(async () => ui.button('Voltar à posição inicial').click())
    expect(ui.state()).toEqual(initial)
  } finally {
    await ui.close()
  }
})

test('sólidos oferecem elevação, giros em três eixos e quatro vistas; desabilitado preserva o estado', async () => {
  for (const disabled of [false, true]) {
    const ui = await mount('piramide-de-duas', disabled)
    try {
      const piece = ui.definition.config.challenge.pecas[0]
      if (!piece) throw new Error('Peça ausente')
      const initial = structuredClone(ui.state())
      await act(async () => ui.button(piece.nome).click())
      await act(async () => ui.button('Elevar').click())
      const before = initial.arrangement.poses[piece.id]
      const after = ui.state().arrangement.poses[piece.id]
      expect(after && 'z' in after ? after.z : undefined).toBe(
        before && 'z' in before ? before.z + (disabled ? 0 : 0.5) : undefined,
      )
      for (const label of [
        'Em perspectiva',
        'De cima',
        'De frente',
        'De lado',
        'Tombar para frente',
        'Tombar para o lado',
      ])
        expect(ui.button(label) !== null).toBe(true)
      if (disabled) expect(ui.state()).toEqual(initial)
    } finally {
      await ui.close()
    }
  }
})

test('o arrasto com toque mantém a posição até soltar e usa a mesma montagem persistível', async () => {
  const ui = await mount('katamino-5x3')
  try {
    const piece = ui.definition.config.challenge.pecas[0]
    if (!piece) throw new Error('Peça ausente')
    const svg = ui.container.querySelector('svg')
    const graphic = ui.container.querySelector<SVGGElement>(
      `g[aria-label="Selecionar ${piece.nome}"]`,
    )
    if (!svg || !graphic) throw new Error('Mesa ausente')
    // O DOM não dispõe de viewport SVG: aqui a matriz identidade representa a tela.
    Object.defineProperty(svg, 'getScreenCTM', {
      value: () => ({ inverse: () => ({}) }),
      configurable: true,
    })
    Object.defineProperty(svg, 'createSVGPoint', {
      value: () => ({
        x: 0,
        y: 0,
        matrixTransform() {
          return this
        },
      }),
      configurable: true,
    })
    Object.defineProperty(graphic, 'ownerSVGElement', { value: svg, configurable: true })
    const captured = new Set<number>()
    Object.defineProperties(svg, {
      setPointerCapture: { value: (pointer: number) => captured.add(pointer), configurable: true },
      hasPointerCapture: { value: (pointer: number) => captured.has(pointer), configurable: true },
      releasePointerCapture: {
        value: (pointer: number) => captured.delete(pointer),
        configurable: true,
      },
    })
    const before = structuredClone(ui.state())
    await act(async () => {
      graphic.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 7,
          pointerType: 'touch',
          button: 0,
          clientX: 10,
          clientY: 10,
          bubbles: true,
        }),
      )
    })
    expect(captured.has(7)).toBe(true)
    await act(async () => {
      svg.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 7,
          pointerType: 'touch',
          clientX: 12,
          clientY: 9,
          bubbles: true,
        }),
      )
    })
    expect(ui.state().arrangement.poses[piece.id]?.x).toBe(
      (before.arrangement.poses[piece.id]?.x ?? 0) + 2,
    )
    expect(ui.state().arrangement.poses[piece.id]?.y).toBe(
      (before.arrangement.poses[piece.id]?.y ?? 0) + 1,
    )
    await act(async () => {
      svg.dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true }),
      )
    })
    expect(captured.has(7)).toBe(false)
  } finally {
    await ui.close()
  }
})

test('o bundle infantil de peças não inclui catálogo, referência ou conferência do servidor', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      resolve(import.meta.dirname, 'fixtures/activity-public-bundle.ts'),
      'pieces',
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 12_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out).toContain('activity-bundle-pieces: ok')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 15_000)
