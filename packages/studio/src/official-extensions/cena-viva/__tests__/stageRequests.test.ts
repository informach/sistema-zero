import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import {
  extensionWorkspaceData,
  setExtensionWorkspaceData,
} from '../../../blockly/extensionWorkspaceData'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { buildInputBridgeRuntime } from '../../../preview/inputBridge'
import { CENA_STAGE_DATA_KEY } from '../areas'
import { cenaVivaBlocks } from '../blocks'
import { applyCenaStageRequest, moveCenaLayer, readCenaStageMessage } from '../stageRequests'
import { applyCenaStageRequestToWorkspace } from '../stageWorkspace'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

describe('a mensagem do palco', () => {
  test('só pedidos exatos passam (o código da criança pode mandar qualquer coisa)', () => {
    const ok = (value: unknown) => readCenaStageMessage(value)?.request ?? null
    const casa = (coluna: unknown, quem: unknown = 'pronta:gato') =>
      ok({ type: 'sz:cena-viva', projectId: 'p', acao: 'casa', quem, coluna, linha: 0 })
    expect(casa(5)).toEqual({ acao: 'casa', quem: 'pronta:gato', coluna: 5, linha: 0 })
    expect(casa(6)).toBeNull()
    expect(casa(1.5)).toBeNull()
    expect(casa(1, '<b>')).toBeNull()
    expect(ok({ type: 'sz:cena-viva', acao: 'inicio', cena: 'pronta:noite' })).toEqual({
      acao: 'inicio',
      cena: 'pronta:noite',
    })
    expect(ok({ type: 'sz:cena-viva', acao: 'rodar' })).toEqual({ acao: 'rodar' })
    expect(ok({ type: 'sz:cena-viva', acao: 'parar' })).toEqual({ acao: 'parar' })
    expect(ok({ type: 'sz:cena-viva', acao: 'apagar-tudo' })).toBeNull()
    expect(ok({ type: 'outra', acao: 'rodar' })).toBeNull()
    // Trazer arte e a arrumação do painel (pôr e tirar) nunca vêm do documento do jogo.
    expect(ok({ type: 'sz:cena-viva', acao: 'trazer' })).toBeNull()
    expect(ok({ type: 'sz:cena-viva', acao: 'colocar', quem: 'pronta:peixe' })).toBeNull()
    expect(ok({ type: 'sz:cena-viva', acao: 'tirar', quem: 'pronta:gato' })).toBeNull()
    const noProject = readCenaStageMessage({ type: 'sz:cena-viva', acao: 'rodar', projectId: 7 })
    expect(noProject?.projectId).toBeNull()
  })
})

describe('o pedido muda o palco arrumado', () => {
  const stage = {
    palco: '2d',
    inicio: 'pronta:praia',
    casas: [
      { quem: 'pronta:gato', coluna: 1, linha: 2 },
      { quem: 'pronta:peixe', coluna: 4, linha: 1, auto: true },
    ],
  }

  test('a mesma casa pode receber mais de um desenho só no palco 2D', () => {
    const moved = applyCenaStageRequest(stage, {
      acao: 'casa',
      quem: 'pronta:gato',
      coluna: 3,
      linha: 0,
    })
    expect(moved.casas[0]).toEqual({ quem: 'pronta:gato', coluna: 3, linha: 0 })
    const shared = applyCenaStageRequest(moved, {
      acao: 'casa',
      quem: 'pronta:peixe',
      coluna: 3,
      linha: 0,
    })
    expect(shared.casas).toEqual([
      { quem: 'pronta:gato', coluna: 3, linha: 0 },
      { quem: 'pronta:peixe', coluna: 3, linha: 0 },
    ])
    const table = { ...moved, palco: '3d' as const }
    expect(
      applyCenaStageRequest(table, { acao: 'casa', quem: 'pronta:peixe', coluna: 3, linha: 0 }),
    ).toEqual(table)
  })

  test('o último a chegar cobre os outros e só as figuras da mesma casa mudam de ordem', () => {
    const extras = ['lua', 'moita'].map((quem) => ({ quem, coluna: 4, linha: 1 }))
    const stacked = applyCenaStageRequest(
      { ...stage, casas: [...stage.casas, { quem: 'sol', coluna: 2, linha: 2 }, ...extras] },
      { acao: 'casa', quem: 'pronta:gato', coluna: 4, linha: 1 },
    )
    expect(stacked.casas.map((m) => m.quem)).toEqual([
      'pronta:peixe',
      'lua',
      'sol',
      'moita',
      'pronta:gato',
    ])
    const back = moveCenaLayer(stacked, 'pronta:gato', 'tras')
    expect(back.casas.map((m) => m.quem)).toEqual([
      'pronta:gato',
      'pronta:peixe',
      'sol',
      'lua',
      'moita',
    ])
    expect(moveCenaLayer(back, 'pronta:gato', 'frente')).toEqual(stacked)
    const table = { ...stacked, palco: '3d' as const }
    expect(moveCenaLayer(table, 'pronta:gato', 'tras')).toEqual(table)
  })

  test('arrastar quem entrou sozinho grava a casa como escolha da criança', () => {
    const placed = applyCenaStageRequest(stage, {
      acao: 'casa',
      quem: 'pronta:peixe',
      coluna: 2,
      linha: 2,
    })
    expect(placed.casas[1]).toEqual({ quem: 'pronta:peixe', coluna: 2, linha: 2 })
  })

  test('quem não está em cena não muda de casa nem vira o escolhido', () => {
    expect(
      applyCenaStageRequest(stage, { acao: 'casa', quem: 'pronta:lampada', coluna: 5, linha: 3 }),
    ).toEqual(applyCenaStageRequest(stage, { acao: 'rodar' }))
    expect(
      applyCenaStageRequest(stage, { acao: 'escolhido', quem: 'pronta:lampada' }).escolhido,
    ).toBeUndefined()
  })

  test('o escolhido e a cena do começo', () => {
    const chosen = applyCenaStageRequest(stage, { acao: 'escolhido', quem: 'pronta:peixe' })
    expect(chosen.escolhido).toBe('pronta:peixe')
    expect(applyCenaStageRequest(chosen, { acao: 'inicio', cena: 'pronta:noite' }).inicio).toBe(
      'pronta:noite',
    )
  })

  test('no workspace: sem palco nada é criado; com palco, grava pelo serializador', () => {
    const workspace = new Blockly.Workspace()
    try {
      applyCenaStageRequestToWorkspace(workspace, { acao: 'escolhido', quem: 'pronta:gato' })
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toBeUndefined()
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
        palco: '2d',
        inicio: 'pronta:praia',
        casas: [{ quem: 'pronta:gato', coluna: 1, linha: 2, auto: true }],
      })
      applyCenaStageRequestToWorkspace(workspace, {
        acao: 'casa',
        quem: 'pronta:gato',
        coluna: 2,
        linha: 1,
      })
      applyCenaStageRequestToWorkspace(workspace, { acao: 'escolhido', quem: 'pronta:gato' })
      // Um pedido forjado não passa nem aqui.
      applyCenaStageRequestToWorkspace(workspace, {
        acao: 'casa',
        quem: 'pronta:gato',
        coluna: 9,
        linha: 1,
      })
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual({
        palco: '2d',
        inicio: 'pronta:praia',
        casas: [{ quem: 'pronta:gato', coluna: 2, linha: 1 }],
        escolhido: 'pronta:gato',
      })
      const saved = Blockly.serialization.workspaces.save(workspace) as Record<string, unknown>
      expect(saved[CENA_STAGE_DATA_KEY]).toBeDefined()
    } finally {
      workspace.dispose()
    }
  })
})

describe('o aviso da prévia (__szCenaVivaReport)', () => {
  function bridge(origin?: string) {
    const all: unknown[] = []
    const listeners: Record<string, ((event: unknown) => void)[]> = {}
    const win = {
      addEventListener(name: string, fn: (event: unknown) => void) {
        listeners[name] ??= []
        listeners[name].push(fn)
      },
      parent: { postMessage: (message: unknown) => all.push(message) },
      document: { querySelector: () => null, querySelectorAll: () => [] },
      navigator: { getGamepads: () => [] },
    } as unknown as Record<string, unknown>
    new Function('window', 'document', buildInputBridgeRuntime(origin, 'projeto-1'))(
      win,
      win.document,
    )
    const touch = (isTrusted: boolean) => {
      for (const fn of listeners.pointerdown ?? []) fn({ isTrusted })
    }
    // Só as mensagens da Cena Viva (o toque real também avisa a interação do jogo, como sempre).
    return {
      report: win.__szCenaVivaReport as (info: unknown) => void,
      touch,
      get sent() {
        return all.filter((m) => (m as { type?: string }).type === 'sz:cena-viva')
      },
    }
  }

  test('só depois de um toque REAL, só o que é válido, carimbado com o projeto', () => {
    const host = bridge('https://kids.test')
    // O código do projeto não forja isTrusted: sem um toque real da criança, nada passa.
    host.report({ acao: 'rodar' })
    host.touch(false)
    host.report({ acao: 'rodar' })
    expect(host.sent).toEqual([])
    host.touch(true)
    host.report({ acao: 'casa', quem: 'pronta:gato', coluna: 2, linha: 3, extra: 'x' })
    host.report({ acao: 'casa', quem: 'pronta:gato', coluna: 7, linha: 0 })
    host.report({ acao: 'rodar' })
    host.report({ acao: 'parar' })
    host.report({ acao: 'trazer' })
    host.report({ acao: 'apagar' })
    expect(host.sent).toEqual([
      {
        type: 'sz:cena-viva',
        projectId: 'projeto-1',
        acao: 'casa',
        quem: 'pronta:gato',
        coluna: 2,
        linha: 3,
      },
      { type: 'sz:cena-viva', projectId: 'projeto-1', acao: 'rodar' },
      { type: 'sz:cena-viva', projectId: 'projeto-1', acao: 'parar' },
    ])
  })

  test('sem quem hospede (player, site exportado), o aviso não manda nada', () => {
    const alone = bridge()
    alone.touch(true)
    alone.report({ acao: 'rodar' })
    expect(alone.sent).toEqual([])
  })
})
