import { beforeAll, describe, expect, it } from 'bun:test'
import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import {
  attachLockIcons,
  isBlockLocked,
  LOCK_ICON_TYPE,
  LockIcon,
  setBlockLocked,
  shouldShowLock,
  syncLockIcons,
} from '../lockIcon'
import { ensureBlocklyInitialized } from '../setup'

/**
 * Travas da atividade guiada: o bloco travado ganha um cadeado de verdade (ícone do Blockly 12),
 * posto e tirado conforme a trava, sem ir para o projeto salvo. Espaço headless: o desenho do
 * ícone é conferido montando a vista num `<g>` de SVG do happy-dom.
 */
beforeAll(() => ensureBlocklyInitialized())

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

/** "se" com um comando dentro, um número no soquete e um comando depois. */
function program(workspace: Blockly.Workspace, locked: { movable?: boolean } = {}) {
  Blockly.serialization.workspaces.load(
    {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'controls_if',
            id: 'se',
            ...(locked.movable === false
              ? { movable: false, deletable: false, editable: false }
              : {}),
            inputs: {
              IF0: { block: { type: 'logic_boolean', id: 'cond', fields: { BOOL: 'TRUE' } } },
              DO0: { block: { type: 'text_print', id: 'dentro' } },
            },
            next: { block: { type: 'text_print', id: 'depois' } },
          },
        ],
      },
    },
    workspace,
  )
}

describe('cadeado do bloco travado', () => {
  it('o ícone segue a API pública de ícones do Blockly 12', () => {
    const workspace = new Blockly.Workspace()
    const block = workspace.newBlock('text_print')
    const icon = new LockIcon(block)
    expect(icon.getType()).toBe(LOCK_ICON_TYPE)
    expect(icon.getType().toString()).toBe('sz_lock')
    expect(icon.getSize().width).toBe(16)
    expect(icon.getSize().height).toBe(16)
    expect(icon.getWeight()).toBe(0)
    expect(icon.isShownWhenCollapsed()).toBe(true)
    expect(icon.canBeFocused()).toBe(false)
    expect(String(icon.getTooltip())).toContain('travado')
    // Não é serializável: o cadeado nunca vai para o projeto salvo.
    expect('saveState' in icon).toBe(false)
    workspace.dispose()
  })

  it('desenha um cadeado branco (corpo arredondado + alça) com opacidade 0,92', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    const fakeBlock = { getSvgRoot: () => svg } as unknown as Blockly.Block
    const icon = new LockIcon(fakeBlock)
    icon.initView(() => {})
    const root = svg.querySelector('g.sz-lock-icon') as SVGGElement | null
    expect(root !== null).toBe(true)
    expect(root?.style.opacity).toBe('0.92')
    const body = root?.querySelector('rect.sz-lock-body')
    const shackle = root?.querySelector('path.sz-lock-shackle')
    expect(body?.getAttribute('fill')).toBe('#ffffff')
    expect(body?.getAttribute('rx')).toBe('2')
    expect(shackle?.getAttribute('stroke')).toBe('#ffffff')
    expect(shackle?.getAttribute('fill')).toBe('none')
    // initView de novo não duplica o desenho.
    icon.initView(() => {})
    expect(svg.querySelectorAll('rect.sz-lock-body').length).toBe(1)
  })

  it('travar pega o bloco, os de dentro e os encaixados, mas não a pilha de depois', () => {
    const workspace = new Blockly.Workspace()
    program(workspace)
    const se = workspace.getBlockById('se') as Blockly.Block
    setBlockLocked(se, true)
    for (const id of ['se', 'cond', 'dentro']) {
      const block = workspace.getBlockById(id) as Blockly.Block
      expect(block.isOwnMovable(), id).toBe(false)
      expect(block.isOwnDeletable(), id).toBe(false)
      expect(block.isOwnEditable(), id).toBe(false)
    }
    expect(isBlockLocked(workspace.getBlockById('depois') as Blockly.Block)).toBe(false)

    // Um cadeado só para a região travada: o de fora.
    syncLockIcons(workspace)
    expect(se.hasIcon(LOCK_ICON_TYPE)).toBe(true)
    expect(workspace.getBlockById('dentro')?.hasIcon(LOCK_ICON_TYPE)).toBe(false)
    expect(workspace.getBlockById('cond')?.hasIcon(LOCK_ICON_TYPE)).toBe(false)
    expect(workspace.getBlockById('depois')?.hasIcon(LOCK_ICON_TYPE)).toBe(false)

    setBlockLocked(se, false)
    syncLockIcons(workspace)
    expect(se.hasIcon(LOCK_ICON_TYPE)).toBe(false)
    expect(isBlockLocked(workspace.getBlockById('dentro') as Blockly.Block)).toBe(false)

    // Comando travado sozinho dentro de um "se" livre: o cadeado vai nele.
    setBlockLocked(workspace.getBlockById('dentro') as Blockly.Block, true)
    syncLockIcons(workspace)
    expect(workspace.getBlockById('dentro')?.hasIcon(LOCK_ICON_TYPE)).toBe(true)
    workspace.dispose()
  })

  it('sombra nunca ganha cadeado', () => {
    const workspace = new Blockly.Workspace()
    const shadow = workspace.newBlock('logic_boolean')
    shadow.setShadow(true)
    shadow.setMovable(false)
    expect(shouldShowLock(shadow)).toBe(false)
    workspace.dispose()
  })

  it('o observador põe o cadeado ao carregar um projeto salvo travado e no bloco criado depois', async () => {
    const workspace = new Blockly.Workspace()
    const detach = attachLockIcons(workspace)
    try {
      program(workspace, { movable: false })
      await tick()
      expect(workspace.getBlockById('se')?.hasIcon(LOCK_ICON_TYPE)).toBe(true)
      expect(workspace.getBlockById('depois')?.hasIcon(LOCK_ICON_TYPE)).toBe(false)

      // Um bloco travado que chega depois (colar, desfazer, Ponte) também.
      Blockly.serialization.blocks.append(
        { type: 'text_print', id: 'novo', movable: false },
        workspace,
      )
      await tick()
      expect(workspace.getBlockById('novo')?.hasIcon(LOCK_ICON_TYPE)).toBe(true)

      // E o salvo não carrega o ícone: a trava é a fonte da verdade.
      const saved = Blockly.serialization.workspaces.save(workspace)
      expect(JSON.stringify(saved)).not.toContain('sz_lock')
      expect(JSON.stringify(saved)).toContain('"movable":false')
    } finally {
      detach()
      workspace.dispose()
    }
  })
})
