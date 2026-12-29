import { describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { createEmptyProject } from '../../core/project'
import { isOfferedInExtensionStore } from '../../extensions/storeVisibility'
import { buildPermissionGuardRuntime } from '../../preview/permissionGuard'
import { createProjectStore } from '../../state/projectStore'
import { findExtension } from '../index'
import {
  connectStatement,
  fixtureSource,
  frame,
  generateScript,
  irFromWorkspace,
  parseScript,
  withComposition,
  withWorkspaceAsync,
  workspaceStateOf,
} from './__tests__/harness'
import { multiplayerRuntimeSource } from './runtime'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('instalar e remover o complemento', () => {
  test('instala só junto de um motor e na versão exata do catálogo', () => {
    const store = createProjectStore()
    store.getState().setProject(createEmptyProject('mp-instalar', 'Partida'))
    const before = store.getState().project
    expect(() => store.getState().installExtension('multiplayer', '1.0.0')).toThrow()
    expect(store.getState().project).toBe(before)
    const primary = findExtension('game-2d')
    if (!primary) throw new Error('Catálogo sem Jogo 2D')
    store.getState().installExtension('game-2d', primary.manifest.version)
    expect(() => store.getState().installExtension('multiplayer', '0.9.0')).toThrow('preservado')
    store.getState().installExtension('multiplayer', '1.0.0')
    expect(store.getState().project?.installedExtensions.map((entry) => entry.id)).toEqual([
      'game-2d',
      'multiplayer',
    ])
  })

  test('remover exige resolver os blocos em uso e não apaga nada sozinho', () => {
    const parsed = withComposition(parseScript(fixtureSource(cooperative)), 'game-2d')
    const blocksState = workspaceStateOf(parsed)
    const store = createProjectStore()
    const project = {
      ...createEmptyProject('mp-remover', 'Partida'),
      installedExtensions: [
        {
          id: 'game-2d',
          version: findExtension('game-2d')?.manifest.version ?? '',
          installedAt: 1,
        },
        { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
      ],
      blocksState,
    }
    store.getState().setProject(project)
    expect(() => store.getState().removeExtension('multiplayer')).toThrow('referências')
    expect(store.getState().project).toBe(project)
    expect(store.getState().project?.blocksState).toBe(blocksState)
  })

  test('a loja não oferece o complemento oculto, mas mostra quando o projeto já o tem', () => {
    const extension = findExtension('multiplayer')
    if (!extension) throw new Error('Multiplayer fora do catálogo')
    expect(
      isOfferedInExtensionStore(extension, { installed: false, allowedForProfile: true }),
    ).toBe(false)
    expect(
      isOfferedInExtensionStore(extension, { installed: true, allowedForProfile: false }),
    ).toBe(true)
    // Laboratório da equipe (decisão de 06/12): só com o host liberando e o perfil permitindo.
    expect(
      isOfferedInExtensionStore(extension, {
        installed: false,
        allowedForProfile: true,
        unlistedAllowed: true,
      }),
    ).toBe(true)
    expect(
      isOfferedInExtensionStore(extension, {
        installed: false,
        allowedForProfile: false,
        unlistedAllowed: true,
      }),
    ).toBe(false)
    const primary = findExtension('game-2d')
    if (!primary) throw new Error('Catálogo sem Jogo 2D')
    expect(isOfferedInExtensionStore(primary, { installed: false, allowedForProfile: true })).toBe(
      true,
    )
  })
})

describe('desfazer e refazer com blocos de regra', () => {
  test('apagar a configuração e desfazer devolve o mesmo código; refazer apaga de novo', async () => {
    const source = fixtureSource(cooperative)
    const parsed = withComposition(parseScript(source), 'game-2d')
    const state = workspaceStateOf(parsed)
    await withWorkspaceAsync(async (workspace) => {
      Blockly.serialization.workspaces.load(state, workspace)
      workspace.clearUndo()
      const original = generateScript(irFromWorkspace(workspace, 'game-2d'))
      const configure = workspace
        .getAllBlocks(false)
        .find((b) => b.type === 'multiplayer_configure')
      const rule = workspace
        .getAllBlocks(false)
        .find((b) => b.type === 'multiplayer_define_action_rule')
      if (!configure || !rule) throw new Error('blocos da regra ausentes')
      // Cada exclusão é UMA ação da criança: a interface agrupa os eventos dela assim.
      const asOneAction = (action: () => void) => {
        Blockly.Events.setGroup(true)
        try {
          action()
        } finally {
          Blockly.Events.setGroup(false)
        }
      }
      asOneAction(() => configure.dispose(true))
      await tick()
      asOneAction(() => rule.getInputTargetBlock('EFFECTS')?.dispose(true))
      await tick()
      const edited = generateScript(irFromWorkspace(workspace, 'game-2d'))
      expect(edited).not.toBe(original)
      expect(edited).not.toContain('mp.rules.configure(')

      workspace.undo(false)
      await tick()
      workspace.undo(false)
      await tick()
      expect(generateScript(irFromWorkspace(workspace, 'game-2d'))).toBe(original)

      workspace.undo(true)
      await tick()
      workspace.undo(true)
      await tick()
      expect(generateScript(irFromWorkspace(workspace, 'game-2d'))).toBe(edited)
    })
  })

  test('mudar um campo de regra e desfazer volta ao valor anterior', async () => {
    await withWorkspaceAsync(async (workspace) => {
      const rule = connectStatement(
        frame(workspace, 'molds'),
        'CHILDREN',
        workspace.newBlock('multiplayer_define_action_rule'),
      )
      await tick()
      workspace.clearUndo()
      const before = generateScript(irFromWorkspace(workspace, 'game-2d'))
      rule.setFieldValue('pular', 'ID')
      await tick()
      expect(generateScript(irFromWorkspace(workspace, 'game-2d'))).toContain('id: "pular"')
      workspace.undo(false)
      await tick()
      expect(generateScript(irFromWorkspace(workspace, 'game-2d'))).toBe(before)
    })
  })
})

describe('runtime provisório: fecha com aviso, sem rede e sem fingir partida', () => {
  function evaluateRuntime() {
    const warnings: string[] = []
    const win = {} as Record<string, unknown>
    new Function('window', 'console', multiplayerRuntimeSource)(win, {
      warn: (message: string) => warnings.push(message),
    })
    return { win, warnings }
  }

  test('cumpre o ciclo de vida e recusa qualquer chamada mp.* com mensagem para a criança', () => {
    const { win, warnings } = evaluateRuntime()
    const companion = win.SZMultiplayer as { attachRun(context: unknown): unknown }
    const context = { id: 'execucao' }
    expect(companion.attachRun(context)).toBe(context)
    expect(warnings).toEqual([
      'O jogo online ainda não está pronto. Seus blocos e o seu código continuam guardados.',
    ])
    const api = win.mp as Record<string, (...args: unknown[]) => unknown> & {
      rules: Record<string, (...args: unknown[]) => unknown>
    }
    expect(() => api.requestAction?.('pegar', [])).toThrow('O jogo online ainda não está pronto')
    expect(() => api.rules.action?.({})).toThrow('O jogo online ainda não está pronto')
    expect(() => {
      win.mp = {}
    }).toThrow()
    expect(warnings).toHaveLength(1)
  })

  test('o complemento não abre a rede da prévia', () => {
    const guard = buildPermissionGuardRuntime({
      granted: [
        ...(findExtension('game-2d')?.manifest.permissions ?? []),
        ...(findExtension('multiplayer')?.manifest.permissions ?? []),
      ],
    })
    expect(guard).toContain('Acesso à rede bloqueado')
  })
})
