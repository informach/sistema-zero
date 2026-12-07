import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { extensionWorkspaceData } from '../../../blockly/extensionWorkspaceData'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { buildInputBridgeRuntime } from '../../../preview/inputBridge'
import { CENA_STAGE_DATA_KEY } from '../areas'
import { cenaVivaBlocks } from '../blocks'
import { applyCenaStageRequest, readCenaStageMessage } from '../stageRequests'
import { applyCenaStageRequestToWorkspace } from '../stageWorkspace'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

describe('a mensagem do palco', () => {
  test('só pedidos exatos passam (o código da criança pode mandar qualquer coisa)', () => {
    const ok = (value: unknown) => readCenaStageMessage(value)?.request ?? null
    expect(
      ok({
        type: 'sz:cena-viva',
        projectId: 'p',
        acao: 'casa',
        quem: 'pronta:gato',
        coluna: 5,
        linha: 3,
      }),
    ).toEqual({ acao: 'casa', quem: 'pronta:gato', coluna: 5, linha: 3 })
    expect(
      ok({ type: 'sz:cena-viva', acao: 'casa', quem: 'pronta:gato', coluna: 6, linha: 0 }),
    ).toBeNull()
    expect(
      ok({ type: 'sz:cena-viva', acao: 'casa', quem: 'pronta:gato', coluna: 1.5, linha: 0 }),
    ).toBeNull()
    expect(ok({ type: 'sz:cena-viva', acao: 'casa', quem: '<b>', coluna: 1, linha: 0 })).toBeNull()
    expect(ok({ type: 'sz:cena-viva', acao: 'inicio', cena: 'pronta:noite' })).toEqual({
      acao: 'inicio',
      cena: 'pronta:noite',
    })
    expect(ok({ type: 'sz:cena-viva', acao: 'apagar-tudo' })).toBeNull()
    expect(ok({ type: 'outra', acao: 'trazer' })).toBeNull()
    expect(
      readCenaStageMessage({ type: 'sz:cena-viva', acao: 'trazer', projectId: 7 })?.projectId,
    ).toBeNull()
  })
})

describe('o pedido muda o palco arrumado', () => {
  test('a casa nova vale; casa ocupada por outro é recusada', () => {
    const start = {
      palco: '2d',
      inicio: 'pronta:praia',
      casas: [{ quem: 'pronta:gato', coluna: 1, linha: 2 }],
    }
    const moved = applyCenaStageRequest(start, {
      acao: 'casa',
      quem: 'pronta:gato',
      coluna: 3,
      linha: 0,
    })
    expect(moved.casas).toEqual([{ quem: 'pronta:gato', coluna: 3, linha: 0 }])
    const added = applyCenaStageRequest(moved, {
      acao: 'casa',
      quem: 'pronta:peixe',
      coluna: 4,
      linha: 1,
    })
    expect(added.casas.map((m) => m.quem)).toEqual(['pronta:gato', 'pronta:peixe'])
    const refused = applyCenaStageRequest(added, {
      acao: 'casa',
      quem: 'pronta:peixe',
      coluna: 3,
      linha: 0,
    })
    expect(refused).toEqual(added)
  })

  test('o escolhido e a cena do começo', () => {
    const chosen = applyCenaStageRequest(undefined, { acao: 'escolhido', quem: 'pronta:peixe' })
    expect(chosen.escolhido).toBe('pronta:peixe')
    expect(applyCenaStageRequest(chosen, { acao: 'inicio', cena: 'pronta:noite' }).inicio).toBe(
      'pronta:noite',
    )
  })

  test('no workspace, o pedido grava pelo serializador da extensão', () => {
    const workspace = new Blockly.Workspace()
    try {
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
    const sent: unknown[] = []
    const win = {
      addEventListener() {},
      parent: { postMessage: (message: unknown) => sent.push(message) },
      document: { querySelector: () => null, querySelectorAll: () => [] },
      navigator: { getGamepads: () => [] },
    } as unknown as Record<string, unknown>
    new Function('window', 'document', buildInputBridgeRuntime(origin, 'projeto-1'))(
      win,
      win.document,
    )
    return { report: win.__szCenaVivaReport as (info: unknown) => void, sent }
  }

  test('manda só o que é válido, carimbado com o projeto, e só com quem hospeda', () => {
    const host = bridge('https://kids.test')
    host.report({ acao: 'casa', quem: 'pronta:gato', coluna: 2, linha: 3, extra: 'x' })
    host.report({ acao: 'casa', quem: 'pronta:gato', coluna: 7, linha: 0 })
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
      { type: 'sz:cena-viva', projectId: 'projeto-1', acao: 'trazer' },
    ])
    const alone = bridge()
    alone.report({ acao: 'trazer' })
    expect(alone.sent).toEqual([])
  })
})
