import { beforeAll, describe, expect, it } from 'bun:test'
import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import { trainingGameBlocks } from '../../official-extensions/training-game/blocks'
import { assemblerMarkedFields } from '../assembler'
import {
  AUTHORING_MENU_IDS,
  notifyBlockMetadataChange,
  onBlockMetadataChange,
  type StudioAuthoringHandlers,
  setWorkspaceAuthoring,
  toggleAssembler,
  toggleBlockLock,
} from '../authoring'
import { registerExtensionBlocks } from '../blocks'
import { GAP_BLOCK_TYPE } from '../blocks/gap'
import { isBlockLocked, LOCK_ICON_TYPE } from '../lockIcon'
import { ensureBlocklyInitialized } from '../setup'

/**
 * Menu de autoria (botão direito num bloco): só aparece no espaço de blocos cujo Estúdio ligou a
 * autoria, e cada item faz o que diz. Espaço headless, itens chamados pelo registro do Blockly.
 */
beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(trainingGameBlocks)
})

type Action = Exclude<Blockly.ContextMenuRegistry.RegistryItem, { separator: true }>
const registry = Blockly.ContextMenuRegistry.registry
const item = (id: string) => registry.getItem(id) as Action
const scopeOf = (block: Blockly.Block) =>
  ({ block }) as unknown as Blockly.ContextMenuRegistry.Scope
const state = (id: string, block: Blockly.Block) =>
  item(id).preconditionFn?.(scopeOf(block), undefined as never)
const text = (id: string, block: Blockly.Block) => {
  const display = item(id).displayText
  return typeof display === 'function' ? display(scopeOf(block)) : display
}
const run = (id: string, block: Blockly.Block) =>
  item(id).callback?.(scopeOf(block), undefined as never, undefined as never, undefined as never)

/** Uma regra do Jogo de Treino: "a resposta certa é a conta". */
function workspaceWithRule(data?: string) {
  const workspace = new Blockly.Workspace()
  Blockly.serialization.workspaces.load(
    {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'sz_jt_answer',
            id: 'certa',
            inputs: {
              VALUE: {
                block: {
                  type: 'sz_jt_calc',
                  id: 'conta',
                  ...(data ? { data } : {}),
                  fields: { A: 'grupos', OP: '*', B: 'itens' },
                },
              },
            },
          },
        ],
      },
    },
    workspace,
  )
  return workspace
}

describe('menu de autoria', () => {
  it('desfazer e refazer restauram travas e campos do montador sem apagar outros metadados', async () => {
    const workspace = workspaceWithRule(JSON.stringify({ periodicKey: 'k1' }))
    try {
      await new Promise((resolve) => setTimeout(resolve, 10))
      workspace.clearUndo()
      const parent = workspace.getBlockById('certa')
      const child = workspace.getBlockById('conta')
      if (!parent || !child) throw Error('Blocos ausentes')
      toggleBlockLock(parent)
      await new Promise((resolve) => setTimeout(resolve, 10))
      workspace.undo(false)
      expect(isBlockLocked(parent)).toBe(false)
      expect(isBlockLocked(child)).toBe(false)
      workspace.undo(true)
      expect(isBlockLocked(parent)).toBe(true)
      expect(isBlockLocked(child)).toBe(true)
      toggleAssembler(child)
      await new Promise((resolve) => setTimeout(resolve, 10))
      workspace.undo(false)
      expect(assemblerMarkedFields(child)).toEqual([])
      expect(JSON.parse(child.data ?? '{}')).toEqual({ periodicKey: 'k1' })
      workspace.undo(true)
      expect(assemblerMarkedFields(child)).toEqual(['OP'])
    } finally {
      workspace.dispose()
    }
  })
  it('os tipos usados no teste existem no catálogo do Jogo de Treino', () => {
    expect(Blockly.Blocks.sz_jt_answer).toBeDefined()
    expect(Blockly.Blocks.sz_jt_calc).toBeDefined()
  })

  it('some sem autoria e aparece só no espaço que a ligou (por workspace)', () => {
    const comAutoria = workspaceWithRule()
    const semAutoria = workspaceWithRule()
    setWorkspaceAuthoring(comAutoria, {})
    const ids = Object.values(AUTHORING_MENU_IDS)
    for (const id of ids) {
      expect(state(id, semAutoria.getBlockById('conta') as Blockly.Block), id).toBe('hidden')
    }
    const conta = comAutoria.getBlockById('conta') as Blockly.Block
    expect(state(AUTHORING_MENU_IDS.lock, conta)).toBe('enabled')
    expect(state(AUTHORING_MENU_IDS.gap, conta)).toBe('enabled')
    // Sem os callbacks do host, os dois itens deles somem.
    expect(state(AUTHORING_MENU_IDS.offer, conta)).toBe('hidden')
    expect(state(AUTHORING_MENU_IDS.objective, conta)).toBe('hidden')
    setWorkspaceAuthoring(comAutoria, null)
    expect(state(AUTHORING_MENU_IDS.lock, conta)).toBe('hidden')
    comAutoria.dispose()
    semAutoria.dispose()
  })

  it('"Travar/Destravar este bloco" troca a trava, o cadeado e avisa para gravar', () => {
    const workspace = workspaceWithRule()
    setWorkspaceAuthoring(workspace, {})
    let avisos = 0
    const stop = onBlockMetadataChange(workspace, () => avisos++)
    const certa = workspace.getBlockById('certa') as Blockly.Block
    expect(text(AUTHORING_MENU_IDS.lock, certa)).toBe('Travar este bloco')
    run(AUTHORING_MENU_IDS.lock, certa)
    expect(isBlockLocked(certa)).toBe(true)
    expect(isBlockLocked(workspace.getBlockById('conta') as Blockly.Block)).toBe(true)
    expect(certa.hasIcon(LOCK_ICON_TYPE)).toBe(true)
    expect(text(AUTHORING_MENU_IDS.lock, certa)).toBe('Destravar este bloco')
    run(AUTHORING_MENU_IDS.lock, certa)
    expect(isBlockLocked(certa)).toBe(false)
    expect(certa.hasIcon(LOCK_ICON_TYPE)).toBe(false)
    expect(avisos).toBe(2)
    stop()
    notifyBlockMetadataChange(workspace)
    expect(avisos).toBe(2)
    workspace.dispose()
  })

  it('"Virar lacuna" tira o bloco e deixa a sombra "?", que volta quando a criança tira o dela', () => {
    const workspace = workspaceWithRule()
    setWorkspaceAuthoring(workspace, {})
    const certa = workspace.getBlockById('certa') as Blockly.Block
    // O bloco de fora não está num soquete: não vira lacuna.
    expect(state(AUTHORING_MENU_IDS.gap, certa)).toBe('hidden')
    run(AUTHORING_MENU_IDS.gap, workspace.getBlockById('conta') as Blockly.Block)
    expect(workspace.getBlockById('conta')).toBeNull()
    const gap = certa.getInputTargetBlock('VALUE')
    expect(gap?.type).toBe(GAP_BLOCK_TYPE)
    expect(gap?.isShadow()).toBe(true)

    // A criança encaixa um número por cima e depois tira: o "?" volta.
    const numero = workspace.newBlock('sz_val_number')
    certa.getInput('VALUE')?.connection?.connect(numero.outputConnection as Blockly.Connection)
    expect(certa.getInputTargetBlock('VALUE')?.type).toBe('sz_val_number')
    numero.unplug()
    expect(certa.getInputTargetBlock('VALUE')?.type).toBe(GAP_BLOCK_TYPE)

    // A lacuna fica salva como sombra do soquete.
    const saved = JSON.stringify(Blockly.serialization.workspaces.save(workspace))
    expect(saved).toContain(`"shadow":{"type":"${GAP_BLOCK_TYPE}"`)
    workspace.dispose()
  })

  it('"Oferecer na paleta" e "Criar objetivo" chamam os callbacks do host', () => {
    const workspace = workspaceWithRule()
    const ofertas: string[] = []
    const objetivos: Parameters<NonNullable<StudioAuthoringHandlers['onCreateObjective']>>[0][] = []
    setWorkspaceAuthoring(workspace, {
      onOfferInPalette: (type) => ofertas.push(type),
      onCreateObjective: (input) => objetivos.push(input),
    })
    const conta = workspace.getBlockById('conta') as Blockly.Block
    expect(text(AUTHORING_MENU_IDS.offer, conta)).toBe('Oferecer este bloco na paleta')
    expect(text(AUTHORING_MENU_IDS.objective, conta)).toBe('Criar objetivo a partir deste bloco')
    run(AUTHORING_MENU_IDS.offer, conta)
    run(AUTHORING_MENU_IDS.objective, conta)
    expect(ofertas).toEqual(['sz_jt_calc'])
    expect(objetivos).toEqual([
      { blockType: 'sz_jt_calc', fields: { A: 'grupos', OP: '*', B: 'itens' } },
    ])
    workspace.dispose()
  })

  it('"Mostrar no montador" marca os campos no data e preserva os outros dados', () => {
    const workspace = workspaceWithRule(JSON.stringify({ periodicKey: 'k1' }))
    setWorkspaceAuthoring(workspace, {})
    const conta = workspace.getBlockById('conta') as Blockly.Block
    expect(state(AUTHORING_MENU_IDS.assembler, conta)).toBe('enabled')
    expect(text(AUTHORING_MENU_IDS.assembler, conta)).toBe('Mostrar no montador')
    run(AUTHORING_MENU_IDS.assembler, conta)
    expect(JSON.parse(conta.data ?? '{}')).toEqual({
      periodicKey: 'k1',
      szAssembler: ['OP'],
    })
    expect(assemblerMarkedFields(conta)).toEqual(['OP'])
    expect(text(AUTHORING_MENU_IDS.assembler, conta)).toBe('Tirar do montador')
    run(AUTHORING_MENU_IDS.assembler, conta)
    expect(JSON.parse(conta.data ?? '{}')).toEqual({ periodicKey: 'k1' })

    // Um data que não é JSON de objeto não é tocado: o item some.
    conta.data = 'texto livre'
    expect(state(AUTHORING_MENU_IDS.assembler, conta)).toBe('hidden')
    workspace.dispose()
  })
})
