import { beforeAll, describe, expect, it } from 'bun:test'
import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import { createHighlightStore, ZAPPY_SUGGESTION_WINDOW_MS } from '../../state/highlightStore'
import { sanitizeStoredBlocksState } from '../../state/projectValidation'
import { ensureBlocklyInitialized } from '../setup'
import {
  attachZappyMarks,
  blocksStateHasZappyMark,
  isZappyMarked,
  markFromZappy,
  setZappyMark,
  ZAPPY_ICON_TYPE,
  ZAPPY_UNMARK_MENU_ID,
  ZappyIcon,
  zappyMarksEnabled,
} from '../zappyMark'

/**
 * A marca "veio do Zappy" (faixa Construtor): o bloco tirado da paleta depois de tocar na sugestão
 * do Zappy guarda `{"szZappy": true}` no `data`, ganha o selo (ícone não serializado) e perde a
 * marca quando a criança escolhe "Tirar a marca do Zappy". Espaço headless, como o do cadeado.
 */
beforeAll(() => ensureBlocklyInitialized())

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('marca "veio do Zappy"', () => {
  it('guarda a marca no data do bloco sem apagar o que já estava lá', () => {
    const workspace = new Blockly.Workspace()
    const block = workspace.newBlock('text_print')
    block.data = JSON.stringify({ szAssembler: ['TEXT'] })
    expect(setZappyMark(block, true)).toBe(true)
    expect(JSON.parse(block.data ?? '{}')).toEqual({ szAssembler: ['TEXT'], szZappy: true })
    expect(isZappyMarked(block)).toBe(true)
    expect(setZappyMark(block, false)).toBe(true)
    expect(JSON.parse(block.data ?? '{}')).toEqual({ szAssembler: ['TEXT'] })
    // Sem mais nada no data, o campo volta a não existir (o salvo fica igual ao de antes).
    const plain = workspace.newBlock('text_print')
    setZappyMark(plain, true)
    setZappyMark(plain, false)
    expect(plain.data).toBeNull()
    // Texto livre de outra ferramenta no data: não mexe.
    const livre = workspace.newBlock('text_print')
    livre.data = 'nota da professora'
    expect(setZappyMark(livre, true)).toBe(false)
    expect(livre.data).toBe('nota da professora')
    workspace.dispose()
  })

  it('o selo é um ícone do Blockly que não vai para o projeto salvo', () => {
    const workspace = new Blockly.Workspace()
    const icon = new ZappyIcon(workspace.newBlock('text_print'))
    expect(icon.getType()).toBe(ZAPPY_ICON_TYPE)
    expect(icon.getType().toString()).toBe('sz_zappy')
    expect(icon.canBeFocused()).toBe(false)
    expect(String(icon.getTooltip())).toContain('Tirar a marca do Zappy')
    expect('saveState' in icon).toBe(false)
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    const desenho = new ZappyIcon({ getSvgRoot: () => svg } as unknown as Blockly.Block)
    desenho.initView(() => {})
    expect(svg.querySelector('g.sz-zappy-selo text')?.textContent).toBe('Zappy')
    workspace.dispose()
  })

  it('marca o bloco que a criança põe depois de tocar na sugestão; os outros não', async () => {
    const workspace = new Blockly.Workspace()
    const highlight = createHighlightStore()
    const detach = attachZappyMarks(workspace, {
      takeSuggestion: (type) => highlight.getState().takeZappySuggestion(type),
    })
    try {
      expect(zappyMarksEnabled(workspace)).toBe(true)
      highlight.getState().armZappySuggestion('text_print')
      // Outro tipo não consome a sugestão.
      Blockly.serialization.blocks.append({ type: 'logic_boolean', id: 'outro' }, workspace, {
        recordUndo: true,
      })
      Blockly.serialization.blocks.append({ type: 'text_print', id: 'sugerido' }, workspace, {
        recordUndo: true,
      })
      await tick()
      expect(isZappyMarked(workspace.getBlockById('outro') as Blockly.Block)).toBe(false)
      const sugerido = workspace.getBlockById('sugerido') as Blockly.Block
      expect(isZappyMarked(sugerido)).toBe(true)
      expect(sugerido.hasIcon(ZAPPY_ICON_TYPE)).toBe(true)
      // A sugestão vale para um bloco só.
      Blockly.serialization.blocks.append({ type: 'text_print', id: 'segundo' }, workspace, {
        recordUndo: true,
      })
      await tick()
      expect(isZappyMarked(workspace.getBlockById('segundo') as Blockly.Block)).toBe(false)

      // A marca viaja no estado salvo; o selo não.
      const saved = Blockly.serialization.workspaces.save(workspace)
      expect(blocksStateHasZappyMark(saved)).toBe(true)
      expect(JSON.stringify(saved)).not.toContain('sz_zappy')
    } finally {
      detach()
      workspace.dispose()
    }
    expect(zappyMarksEnabled(workspace)).toBe(false)
  })

  it('a marca passa pelo saneamento do projeto salvo (o mesmo da conta e da publicação)', () => {
    const state = {
      szBehaviorAreasVersion: 7,
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'sz_frame_events',
            id: 'area-eventos',
            x: 40,
            y: 40,
            inputs: {
              CHILDREN: {
                block: {
                  type: 'sz_js_on_click_anywhere',
                  id: 'evento-clique',
                  data: '{"szZappy":true}',
                },
              },
            },
          },
        ],
      },
    }
    expect(blocksStateHasZappyMark(sanitizeStoredBlocksState(state, []))).toBe(true)
    expect(blocksStateHasZappyMark({ ...state, blocks: { languageVersion: 0, blocks: [] } })).toBe(
      false,
    )
  })

  it('a carga do projeto não marca nada, mesmo com a sugestão armada', async () => {
    const workspace = new Blockly.Workspace()
    const highlight = createHighlightStore()
    highlight.getState().armZappySuggestion('text_print')
    const detach = attachZappyMarks(workspace, {
      takeSuggestion: (type) => highlight.getState().takeZappySuggestion(type),
    })
    try {
      Blockly.serialization.workspaces.load(
        { blocks: { languageVersion: 0, blocks: [{ type: 'text_print', id: 'antigo' }] } },
        workspace,
      )
      await tick()
      const antigo = workspace.getBlockById('antigo') as Blockly.Block
      expect(isZappyMarked(antigo)).toBe(false)
      expect(antigo.hasIcon(ZAPPY_ICON_TYPE)).toBe(false)
      // Projeto antigo (sem marca) salva igual: nenhum data inventado.
      expect(JSON.stringify(Blockly.serialization.workspaces.save(workspace))).not.toContain(
        '"data"',
      )
    } finally {
      detach()
      workspace.dispose()
    }
  })

  it('o projeto salvo com a marca reabre com o selo; tirar a marca desfaz com Ctrl+Z', async () => {
    const workspace = new Blockly.Workspace()
    const detach = attachZappyMarks(workspace, { takeSuggestion: () => false })
    try {
      Blockly.serialization.workspaces.load(
        {
          blocks: {
            languageVersion: 0,
            blocks: [{ type: 'text_print', id: 'marcado', data: '{"szZappy":true}' }],
          },
        },
        workspace,
      )
      await tick()
      const marcado = workspace.getBlockById('marcado') as Blockly.Block
      expect(marcado.hasIcon(ZAPPY_ICON_TYPE)).toBe(true)

      markFromZappy(marcado, false)
      await tick()
      expect(isZappyMarked(marcado)).toBe(false)
      expect(marcado.hasIcon(ZAPPY_ICON_TYPE)).toBe(false)
      expect(marcado.data).toBeNull()

      workspace.undo(false)
      await tick()
      expect(isZappyMarked(marcado)).toBe(true)
      expect(marcado.hasIcon(ZAPPY_ICON_TYPE)).toBe(true)
    } finally {
      detach()
      workspace.dispose()
    }
  })

  it('o menu "Tirar a marca do Zappy" aparece só no bloco marcado do editor ligado', () => {
    const workspace = new Blockly.Workspace()
    const detach = attachZappyMarks(workspace, { takeSuggestion: () => false })
    try {
      const item = Blockly.ContextMenuRegistry.registry.getItem(ZAPPY_UNMARK_MENU_ID)
      expect(item !== null).toBe(true)
      const block = workspace.newBlock('text_print')
      const precondition = (
        item as unknown as { preconditionFn: (scope: { block: Blockly.Block }) => string }
      ).preconditionFn
      expect(precondition({ block })).toBe('hidden')
      setZappyMark(block, true)
      expect(precondition({ block })).toBe('enabled')
      detach()
      // Fora do editor do Construtor a marca fica guardada, sem o menu.
      expect(precondition({ block })).toBe('hidden')
    } finally {
      detach()
      workspace.dispose()
    }
  })

  it('a sugestão espera o bloco por um tempo e depois some', () => {
    const highlight = createHighlightStore()
    highlight.getState().armZappySuggestion('text_print')
    const armada = highlight.getState().zappySuggestion?.at ?? 0
    expect(
      highlight
        .getState()
        .takeZappySuggestion('text_print', armada + ZAPPY_SUGGESTION_WINDOW_MS + 1),
    ).toBe(false)
    expect(highlight.getState().zappySuggestion).toBeNull()
    highlight.getState().armZappySuggestion('text_print')
    highlight.getState().reset()
    expect(highlight.getState().takeZappySuggestion('text_print')).toBe(false)
  })
})
