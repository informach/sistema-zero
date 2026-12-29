import { describe, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { EXPLORADOR_SCENE_COPY, FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { structuredBytes } from '../../../../core/structuredBytes'
import { sceneBounds } from '../../../../scene/bounds'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { SCENE_STACK_STEP } from '../../../../scene/placement'
import { createDocumentEditorStore, type EditorStore } from '../../../../state/editorStore'
import { sceneViewportProbe } from '../../../../testing/sceneViewportProbe'
import { MoldaToolAccessProvider } from '../../../toolAccess'
import { FaiscaSceneWorkshop } from './FaiscaSceneWorkshop'
import { MoldaFaixaNaAulaProvider } from './faixaNaAula'

const copy = FAISCA_SCENE_COPY
const xcopy = EXPLORADOR_SCENE_COPY

function mount() {
  const editor = createDocumentEditorStore({
    asset: createSceneProject({ kind: 'empty', name: 'Ponte do rio' }),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'explorador')}>
      <FaiscaSceneWorkshop band="explorador" editor={editor} viewportFactory={probe.factory} />
    </CreatorPresentationProvider>,
  )
  return {
    editor,
    probe,
    close: () => {
      view.unmount()
      editor.getState().dispose()
    },
  }
}

const doc = (editor: EditorStore<MoldaSceneDocument>) => editor.getState().content
const meshes = (editor: EditorStore<MoldaSceneDocument>) =>
  doc(editor).nodes.filter((node) => node.kind === 'mesh')
const boundsOf = (editor: EditorStore<MoldaSceneDocument>, id: string) =>
  sceneBounds(indexSceneDocument(doc(editor)), { nodeIds: new Set([id]), includeMirrors: false })!
const size = (editor: EditorStore<MoldaSceneDocument>, id: string, axis: 0 | 1 | 2) => {
  const b = boundsOf(editor, id)
  return b.max[axis] - b.min[axis]
}
const button = (name: string) => screen.getByRole('button', { name })
const phrase = () => document.querySelector('.kz-balao__texto > p')?.textContent ?? ''
const onde = () => document.querySelector('.mld-peca__onde')?.textContent ?? ''
const undoCount = (editor: EditorStore<MoldaSceneDocument>) => {
  let count = 0
  while (editor.getState().canUndo) {
    act(() => editor.getState().undo())
    count++
  }
  for (let i = 0; i < count; i++) act(() => editor.getState().redo())
  return count
}
async function addPiece(name: string) {
  fireEvent.click(
    within(screen.getByRole('navigation', { name: copy.rail })).getByRole('button', { name }),
  )
  await waitFor(() => expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(name))
}
const geometryOf = (editor: EditorStore<MoldaSceneDocument>, index: number) => {
  const node = meshes(editor)[index] as { geometryId: string }
  return doc(editor).geometries.find((g) => g.id === node.geometryId)
}

describe('Molda do Explorador: a oficina da prancha 3', () => {
  test('barra com Desfazer e Refazer; trilho com sete peças, Rampa e Anel um desfazer cada', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBeGreaterThan(0))
      expect(
        document.querySelector('[data-mld-faixa="explorador"].mld-fx--explorador') !== null,
      ).toBe(true)
      expect(document.querySelector('[data-mld-faixa="faisca"]') === null).toBe(true)
      expect(button('Desfazer') !== null).toBe(true)
      expect(button(xcopy.redo).hasAttribute('disabled')).toBe(true)
      const rail = screen.getByRole('navigation', { name: copy.rail })
      expect(
        within(rail)
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Bloco', 'Bola', 'Tubo', 'Cone', 'Telhado', 'Rampa', 'Anel'])
      await addPiece('Rampa')
      expect(geometryOf(f.editor, 0)?.kind).toBe('wedge')
      expect(boundsOf(f.editor, meshes(f.editor)[0]!.id).min[1]).toBeCloseTo(0, 9)
      await addPiece('Anel')
      expect(geometryOf(f.editor, 1)?.kind).toBe('torus')
      // O anel pousou em cima da rampa escolhida.
      expect(boundsOf(f.editor, meshes(f.editor)[1]!.id).min[1]).toBeGreaterThan(0)
      expect(undoCount(f.editor)).toBe(2)
      fireEvent.click(button('Desfazer'))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(1))
      expect(phrase()).toBe(xcopy.say.undone)
      fireEvent.click(button(xcopy.redo))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(2))
      expect(phrase()).toBe(xcopy.say.redone)
    } finally {
      f.close()
    }
  })

  test('Mexer e Olhar: as vistas chamam a parada e o setView; no Olhar as peças ficam paradas', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports[0]?.turntable).toEqual([0]))
      const port = f.probe.ports[0]!
      // As casas da mesa ligadas no Explorador.
      expect(port.groundLabels).toBe(true)
      expect(phrase()).toBe(xcopy.say.hint)
      await addPiece('Bloco')
      const id = meshes(f.editor)[0]!.id
      expect(button(xcopy.look.move).getAttribute('aria-pressed')).toBe('true')
      expect(screen.queryByRole('group', { name: xcopy.look.views }) === null).toBe(true)

      fireEvent.click(button(xcopy.look.look))
      expect(phrase()).toBe(xcopy.say.toLook)
      const views = screen.getByRole('group', { name: xcopy.look.views })
      expect(
        within(views)
          .getAllByRole('button')
          .map((b) => b.textContent || b.getAttribute('aria-label')),
      ).toEqual(['Mesa', 'Frente', 'Lado', 'Cima', xcopy.look.turn])
      // Peças paradas: a coluna e o trilho desligados, o toque e o arrasto não pegam.
      expect(button(xcopy.move.right).hasAttribute('disabled')).toBe(true)
      expect(button('Bloco').hasAttribute('disabled')).toBe(true)
      expect(document.querySelector('.kz-lado-da-ferramenta[data-locked]') !== null).toBe(true)
      act(() => port.callbacks.select(null, false))
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Bloco')
      let began = true
      act(() => {
        began = port.callbacks.transform!.begin()
      })
      expect(began).toBe(false)

      fireEvent.click(button('Frente'))
      fireEvent.click(button('Lado'))
      fireEvent.click(button('Cima'))
      await waitFor(() => expect(port.views).toEqual(['front', 'right', 'top']))
      expect(phrase()).toBe(xcopy.say.view)
      // O Girar a mesa só aparece na vista Mesa.
      expect(screen.queryByRole('button', { name: xcopy.look.turn }) === null).toBe(true)
      fireEvent.click(button('Mesa'))
      await waitFor(() => expect(port.turntable).toEqual([0, 0]))
      fireEvent.click(button(xcopy.look.turn))
      await waitFor(() => expect(port.turntable).toEqual([0, 0, 1]))
      expect(phrase()).toBe(xcopy.say.turned)

      fireEvent.click(button('Cima'))
      await waitFor(() => expect(port.views.at(-1)).toBe('top'))
      // Mexer: a mesa parada de novo (na mesma parada) e as peças soltas.
      fireEvent.click(button(xcopy.look.move))
      await waitFor(() => expect(port.turntable).toEqual([0, 0, 1, 1]))
      expect(phrase()).toBe(xcopy.say.toMove)
      expect(button(xcopy.move.right).hasAttribute('disabled')).toBe(false)
      act(() => {
        began = port.callbacks.transform!.begin()
      })
      expect(began).toBe(true)
      act(() => port.callbacks.transform!.end(false))
      // Olhar não muda a criação: só o Bloco no desfazer.
      expect(undoCount(f.editor)).toBe(1)
      expect(meshes(f.editor)[0]!.id).toBe(id)
    } finally {
      f.close()
    }
  })

  test('Ver de 3 jeitos: a carta com frente, lado e cima, uma figura por peça', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      await addPiece('Bola')
      expect(screen.queryByRole('region', { name: xcopy.three.region }) === null).toBe(true)
      fireEvent.click(button(xcopy.three.button))
      const card = screen.getByRole('region', { name: xcopy.three.region })
      expect([...card.querySelectorAll('figcaption')].map((c) => c.textContent)).toEqual([
        'Frente',
        'Lado',
        'Cima',
      ])
      for (const figure of card.querySelectorAll('figure')) {
        expect(figure.querySelectorAll('[data-peca]').length).toBe(2)
        // A bola é um círculo nas três.
        expect(figure.querySelectorAll('ellipse[data-peca]').length).toBe(1)
      }
      expect(button(xcopy.three.button).getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button(xcopy.three.button))
      expect(screen.queryByRole('region', { name: xcopy.three.region }) === null).toBe(true)
      // Ver de 3 jeitos não muda a criação.
      expect(undoCount(f.editor)).toBe(2)
    } finally {
      f.close()
    }
  })

  test('Mover: setas de uma casa, a casa no meio e o Zappy com o "em cima de", assentando', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      expect(onde()).toBe('Na casa C3, no chão')
      expect(document.querySelector('.mld-fx-pad__casa')?.textContent).toBe('C3')
      await addPiece('Bola')
      const [block, ball] = meshes(f.editor).map((node) => node.id) as [string, string]
      expect(onde()).toBe('Na casa C3, em cima do bloco')
      fireEvent.click(button(xcopy.move.left))
      await waitFor(() => expect(phrase()).toBe('Foi para a casa B3 e desceu até o chão.'))
      expect(boundsOf(f.editor, ball).min[1]).toBeCloseTo(0, 9)
      expect(onde()).toBe('Na casa B3, no chão')
      fireEvent.click(button(xcopy.move.back))
      await waitFor(() => expect(phrase()).toBe('Foi para a casa B2.'))
      fireEvent.click(button(xcopy.move.front))
      fireEvent.click(button(xcopy.move.right))
      await waitFor(() => expect(phrase()).toBe('Foi para a casa C3, em cima do bloco.'))
      expect(boundsOf(f.editor, ball).min[1]).toBeCloseTo(boundsOf(f.editor, block).max[1], 9)
      // Bloco, Bola e quatro setas.
      expect(undoCount(f.editor)).toBe(6)
      // Tocar numa peça: o Zappy diz onde ela está.
      act(() => f.probe.ports[0]!.callbacks.select(block, false))
      await waitFor(() => expect(phrase()).toBe('O bloco está na casa C3, no chão.'))
    } finally {
      f.close()
    }
  })

  test('Tamanho: Maior, Menor e uma direção por vez, com a base no lugar, um desfazer cada', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      const id = meshes(f.editor)[0]!.id
      fireEvent.click(button(xcopy.ways.size))
      expect(phrase()).toBe(xcopy.say.size)
      const minX = boundsOf(f.editor, id).min[0]
      fireEvent.click(button(xcopy.size.longer))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(2 * SCENE_STACK_STEP, 9))
      expect(boundsOf(f.editor, id).min[0]).toBeCloseTo(minX, 9)
      expect(size(f.editor, id, 2)).toBeCloseTo(SCENE_STACK_STEP, 9)
      expect(phrase()).toBe('Ficou mais comprido.')
      expect(onde()).toBe('Nas casas C3 a D3, no chão')
      const tall = size(f.editor, id, 1)
      fireEvent.click(button(xcopy.size.thicker))
      await waitFor(() => expect(size(f.editor, id, 1)).toBeCloseTo(tall * 1.25, 9))
      expect(boundsOf(f.editor, id).min[1]).toBeCloseTo(0, 9)
      expect(size(f.editor, id, 0)).toBeCloseTo(2 * SCENE_STACK_STEP, 9)
      expect(phrase()).toBe('Ficou mais grosso.')
      fireEvent.click(button(xcopy.size.thinner))
      await waitFor(() => expect(size(f.editor, id, 1)).toBeCloseTo(tall, 9))
      fireEvent.click(button(xcopy.size.shorter))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(SCENE_STACK_STEP, 9))
      expect(phrase()).toBe('Ficou mais curto.')
      fireEvent.click(button(xcopy.size.bigger))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(SCENE_STACK_STEP * 1.25, 9))
      expect(phrase()).toBe(xcopy.say.bigger)
      expect(boundsOf(f.editor, id).min[1]).toBeCloseTo(0, 9)
      fireEvent.click(button(xcopy.size.smaller))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(SCENE_STACK_STEP, 9))
      // Bloco e seis tamanhos.
      expect(undoCount(f.editor)).toBe(7)
    } finally {
      f.close()
    }
  })

  test('Girar: um quarto de volta e Deitar/Levantar, assentados, um desfazer cada', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      const id = meshes(f.editor)[0]!.id
      fireEvent.click(button(xcopy.ways.size))
      fireEvent.click(button(xcopy.size.longer))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(4, 9))
      fireEvent.click(button(xcopy.ways.turn))
      expect(phrase()).toBe(xcopy.say.turn)
      fireEvent.click(button(xcopy.turn.here))
      await waitFor(() => expect(size(f.editor, id, 2)).toBeCloseTo(4, 9))
      expect(size(f.editor, id, 0)).toBeCloseTo(2, 9)
      expect(phrase()).toBe(xcopy.say.quarter)
      fireEvent.click(button(xcopy.turn.lay))
      // Deitar em x: o comprimento em z vira a altura, e a base volta ao chão.
      await waitFor(() => expect(size(f.editor, id, 1)).toBeCloseTo(4, 9))
      expect(boundsOf(f.editor, id).min[1]).toBeCloseTo(0, 9)
      expect(phrase()).toBe(xcopy.say.laid)
      fireEvent.click(button(xcopy.turn.stand))
      await waitFor(() => expect(size(f.editor, id, 1)).toBeCloseTo(2, 9))
      expect(boundsOf(f.editor, id).min[1]).toBeCloseTo(0, 9)
      expect(phrase()).toBe(xcopy.say.stood)
      fireEvent.click(button(xcopy.turn.there))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(4, 9))
      // Bloco, comprida e quatro giros.
      expect(undoCount(f.editor)).toBe(6)
    } finally {
      f.close()
    }
  })

  test('Copiar, Tirar e as oito cores, com as frases do canvas', async () => {
    const f = mount()
    try {
      const cores = screen.getByRole('group', { name: copy.colors })
      expect(
        within(cores)
          .getAllByRole('button')
          .map((b) => b.getAttribute('aria-label')),
      ).toEqual(['Verde-água', 'Azul', 'Vermelho', 'Amarelo', 'Verde', 'Roxo', 'Marrom', 'Branco'])
      await addPiece('Bloco')
      expect(button('Azul').getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button('Verde-água'))
      await waitFor(() => expect(button('Verde-água').getAttribute('aria-pressed')).toBe('true'))
      expect(phrase()).toBe('Pintou o bloco.')
      fireEvent.click(button(copy.piece.copy))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(2))
      expect(/^A cópia foi para a casa [A-Z]\d, no chão\.$/.test(phrase())).toBe(true)
      fireEvent.click(button(copy.piece.remove))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(1))
      expect(phrase()).toBe(xcopy.say.removed)
      expect(undoCount(f.editor)).toBe(4)
    } finally {
      f.close()
    }
  })
})

describe('Molda do Explorador no bloco de aula: o que não foi liberado some da coluna', () => {
  function mountAula(allow: readonly string[]) {
    const editor = createDocumentEditorStore({
      asset: createSceneProject({ kind: 'empty', name: 'Ponte do rio' }),
      sizeOf: structuredBytes,
      persistence: { save: async () => {} },
      autosaveMs: 60_000,
    })
    const probe = sceneViewportProbe()
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'explorador')}>
        <MoldaToolAccessProvider access={{ allow }}>
          <MoldaFaixaNaAulaProvider aoTerminar={async () => true}>
            <FaiscaSceneWorkshop
              band="explorador"
              editor={editor}
              viewportFactory={probe.factory}
            />
          </MoldaFaixaNaAulaProvider>
        </MoldaToolAccessProvider>
      </CreatorPresentationProvider>,
    )
    return () => {
      view.unmount()
      editor.getState().dispose()
    }
  }

  test('sem peças: sem trilho, sem Mover/Tamanho/Girar, Copiar e Tirar; as cores ficam', () => {
    const close = mountAula(['model.finish'])
    try {
      expect(screen.queryByRole('navigation', { name: copy.rail })).toBeNull()
      expect(screen.queryByRole('group', { name: xcopy.ways.group })).toBeNull()
      expect(screen.queryByRole('button', { name: copy.piece.remove })).toBeNull()
      expect(screen.queryByRole('group', { name: copy.colors }) !== null).toBe(true)
    } finally {
      close()
    }
  })

  test('sem cor: os jeitos ficam e as cores somem', () => {
    const close = mountAula(['model.pieces'])
    try {
      expect(screen.queryByRole('group', { name: xcopy.ways.group }) !== null).toBe(true)
      expect(screen.queryByRole('group', { name: copy.colors })).toBeNull()
    } finally {
      close()
    }
  })
})
