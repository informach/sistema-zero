import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { buildIRFromWorkspace } from '../../../blockly/buildIR'
import { findDraftStacks } from '../../../blockly/draftDiagnostics'
import { setExtensionWorkspaceData } from '../../../blockly/extensionWorkspaceData'
import { HTMLConnectionChecker } from '../../../blockly/htmlConnectionChecker'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { buildWorkspaceStateFromIR } from '../../../blockly/workspaceState'
import { compileStatements } from '../../../generators/js'
import { behaviorStatements, normalizeSZIR, SZIRV2Schema } from '../../../ir'
import { requiredRuntimeExtensions } from '../../../ir/runtimeDependencies'
import { parseJS } from '../../../parsers/js'
import { CENA_STAGE_DATA_KEY } from '../areas'
import { cenaVivaBlocks } from '../blocks'
import { cenaChildStatements } from '../codec'
import type { CenaCommand, CenaScene } from '../ir'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

function editorWorkspace(): Blockly.Workspace {
  return new Blockly.Workspace(
    new Blockly.Options({ plugins: { connectionChecker: HTMLConnectionChecker } }),
  )
}

function makeBlock(
  workspace: Blockly.Workspace,
  type: string,
  fields: Record<string, string> = {},
): Blockly.Block {
  const block = workspace.newBlock(type)
  for (const [name, value] of Object.entries(fields)) block.setFieldValue(value, name)
  return block
}

function sequence(workspace: Blockly.Workspace, parent: Blockly.Block, input?: string) {
  let connection = input ? parent.getInput(input)?.connection : parent.nextConnection
  return (type: string, fields: Record<string, string> = {}) => {
    const block = makeBlock(workspace, type, fields)
    expect(connection?.connect(block.previousConnection as Blockly.Connection), type).toBe(true)
    connection = block.nextConnection
    return block
  }
}

function sceneOf(workspace: Blockly.Workspace): CenaScene {
  const scene = buildIRFromWorkspace(workspace).behavior.start.find(
    (statement) => statement.type === 'cv:scene',
  )
  if (!scene) throw new Error('O projeto não produziu uma Cena Viva')
  return scene as CenaScene
}

function asProject(scene: CenaScene) {
  return normalizeSZIR({
    html: [],
    css: [],
    js: [scene],
    extensions: [{ extensionId: 'cena-viva' }],
  })
}

function sourceScene(body: string, event = 'comecar', com: string[] = []): string {
  return `SZCenaViva.cena({
    palco: "2d",
    inicio: "pronta:praia",
    elenco: [],
    roteiros: [{
      quando: ${JSON.stringify(event)},
      quem: "pronta:gato",
      com: ${JSON.stringify(com)},
      fazer: function (eu) { ${body} },
    }],
  });`
}

function parsedScene(body: string, event = 'comecar', com: string[] = []): CenaScene {
  const scene = parseJS(sourceScene(body, event, com))[0]
  if (scene?.type !== 'cv:scene') throw new Error('O código não voltou como Cena Viva')
  return scene as CenaScene
}

describe('Cena Viva: estados visuais na Ponte e no projeto salvo', () => {
  for (const palco of ['2d', '3d'] as const) {
    test(`${palco}: condições, repetição, estrelas e sinais voltam aos mesmos blocos`, () => {
      const workspace = editorWorkspace()
      const reopened = editorWorkspace()
      const fromDisk = editorWorkspace()
      try {
        setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
          palco,
          inicio: 'pronta:praia',
          casas: [{ quem: 'pronta:gato', coluna: 5, linha: 0 }],
        })
        const hat = makeBlock(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' })
        const add = sequence(workspace, hat)
        add('sz_cv_iniciar_estrelas', { N: '2' })
        const decision = add('sz_cv_se', { COND: 'luz-apagada' })
        sequence(workspace, decision, 'FAZER')('sz_cv_luz', { LUZ: 'acender' })
        const repeat = add('sz_cv_repetir_ate', { COND: 'estrelas-3' })
        sequence(workspace, repeat, 'FAZER')('sz_cv_acrescentar_estrelas', { N: '1' })
        add('sz_cv_retirar_estrelas', { N: '1' })
        add('sz_cv_reiniciar_estrelas')
        for (const [index, signal] of ['sol', 'lua', 'coracao'].entries()) {
          add('sz_cv_enviar_sinal', { SINAL: signal })
          const signalHat = makeBlock(workspace, 'sz_frame_cv_sinal', {
            QUEM: 'pronta:gato',
            SINAL: signal,
          })
          signalHat.moveBy(0, 400 + index * 400)
          const whenSignal = sequence(workspace, signalHat)('sz_cv_se', { COND: 'luz-acesa' })
          sequence(workspace, whenSignal, 'FAZER')('sz_cv_ir_ate', { ATE: 'pronta:peixe' })
        }

        const scene = sceneOf(workspace)
        expect(scene.stage.palco).toBe(palco)
        // O alvo só aparece dentro de Se; também precisa entrar e sair do elenco automático.
        expect(scene.stage.elenco).toEqual([
          { quem: 'pronta:gato', coluna: 5, linha: 0 },
          { quem: 'pronta:peixe', coluna: 1, linha: 2, auto: true },
        ])
        expect(scene.scripts.slice(1).map((script) => [script.quando, script.com])).toEqual([
          ['sinal', ['sol']],
          ['sinal', ['lua']],
          ['sinal', ['coracao']],
        ])
        const code = compileStatements([scene], 0)
        expect(code).toContain('eu.iniciarEstrelas(2);')
        expect(code).toContain('eu.se("luz-apagada", function () {')
        expect(code).toContain('eu.repetirAte("estrelas-3", function () {')
        expect(code).toContain('eu.acrescentarEstrelas(1);')
        expect(code).toContain('eu.retirarEstrelas(1);')
        expect(code).toContain('eu.reiniciarEstrelas();')
        expect(code).toContain('eu.enviarSinal("coracao");')

        const back = parseJS(code)
        expect(JSON.stringify(back)).not.toContain('rawJS')
        expect(compileStatements(back, 0)).toBe(code)
        const imported = SZIRV2Schema.parse(
          normalizeSZIR({
            html: [],
            css: [],
            js: back,
            extensions: [{ extensionId: 'cena-viva' }],
          }),
        )
        Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(imported), reopened)
        const saved = JSON.parse(JSON.stringify(Blockly.serialization.workspaces.save(reopened)))
        Blockly.serialization.workspaces.load(saved, fromDisk)
        expect(findDraftStacks(fromDisk)).toHaveLength(0)
        expect(compileStatements(behaviorStatements(buildIRFromWorkspace(fromDisk)), 0)).toBe(code)
        expect(requiredRuntimeExtensions(buildIRFromWorkspace(fromDisk).behavior)).toEqual([
          'cena-viva',
        ])
        for (const block of fromDisk.getAllBlocks(false)) {
          if (block.type === 'sz_cv_ir_ate') block.dispose(true)
        }
        expect(sceneOf(fromDisk).stage.elenco).toEqual([
          { quem: 'pronta:gato', coluna: 5, linha: 0 },
        ])
      } finally {
        workspace.dispose()
        reopened.dispose()
        fromDisk.dispose()
      }
    })
  }

  test('condições fechadas e corpos vazios sobrevivem à validação e à Ponte', () => {
    for (const condition of [
      'luz-acesa',
      'luz-apagada',
      'estrelas-0',
      'estrelas-1',
      'estrelas-2',
      'estrelas-3',
    ]) {
      for (const method of ['se', 'repetirAte']) {
        const scene = parsedScene(`eu.${method}(${JSON.stringify(condition)}, function () {});`)
        expect(SZIRV2Schema.safeParse(asProject(scene)).success).toBe(true)
        expect(scene.scripts[0]?.body).toEqual([
          { type: 'cv:command', method, args: [condition], body: [] },
        ])
        const code = compileStatements([scene], 0)
        expect(compileStatements(parseJS(code), 0)).toBe(code)
      }
    }
  })

  test('controle aninhado mantém o corpo inteiro e os argumentos literais', () => {
    const scene = parsedScene(`
      eu.se("luz-acesa", function () {
        eu.repetirAte("estrelas-3", function () {
          eu.repetir(2, function () { eu.acrescentarEstrelas(1); });
        });
      });
    `)
    const decision = scene.scripts[0]?.body[0] as CenaCommand
    const repeat = decision.body?.[0] as CenaCommand
    expect(cenaChildStatements(decision)).toEqual([repeat])
    expect(cenaChildStatements(repeat)?.[0]).toMatchObject({
      method: 'repetir',
      args: ['2'],
    })
    expect(SZIRV2Schema.safeParse(asProject(scene)).success).toBe(true)
    const code = compileStatements([scene], 0)
    expect(compileStatements(parseJS(code), 0)).toBe(code)
  })

  test('iniciar aceita zero; acrescentar e retirar mantêm as quantidades fechadas', () => {
    for (const amount of [0, 1, 2, 3]) {
      const scene = parsedScene(`eu.iniciarEstrelas(${amount});`)
      expect(scene.scripts[0]?.body[0]).toEqual({
        type: 'cv:command',
        method: 'iniciarEstrelas',
        args: [String(amount)],
      })
    }
    for (const method of ['acrescentarEstrelas', 'retirarEstrelas']) {
      for (const amount of [1, 2, 3]) {
        expect(parsedScene(`eu.${method}(${amount});`).scripts[0]?.body[0]).toEqual({
          type: 'cv:command',
          method,
          args: [String(amount)],
        })
      }
    }
  })

  test('os comandos antigos conservam forma e código ao coexistir com os novos', () => {
    const scene = parsedScene(`
      eu.estrela();
      eu.repetir(2, function () { eu.luz("apagar"); });
      eu.se("luz-apagada", function () { eu.reiniciarEstrelas(); });
    `)
    expect(scene.scripts[0]?.body[0]).toEqual({ type: 'cv:command', method: 'estrela', args: [] })
    expect(scene.scripts[0]?.body[1]).toEqual({
      type: 'cv:command',
      method: 'repetir',
      args: ['2'],
      body: [{ type: 'cv:command', method: 'luz', args: ['apagar'] }],
    })
    const code = compileStatements([scene], 0)
    expect(code).toContain('eu.estrela();')
    expect(compileStatements(parseJS(code), 0)).toBe(code)
  })
})

describe('Cena Viva: entradas fora do vocabulário ficam preservadas como código', () => {
  for (const body of [
    'eu.se("luz-acesa-e-estrelas-3", function () {});',
    'eu.se("estrelas-4", function () {});',
    'eu.se(condicao, function () {});',
    'eu.se(function () { return true; }, function () {});',
    'eu.se("luz-acesa");',
    'eu.se("luz-acesa", function (valor) {});',
    'eu.se("luz-acesa", function () {}, function () {});',
    'eu.se("luz-acesa", function () { console.log("não apagar"); });',
    'eu.repetirAte("estrelas-3", function () { eu.repetirAte("livre", function () {}); });',
    'eu.iniciarEstrelas(4);',
    'eu.iniciarEstrelas(-1);',
    'eu.iniciarEstrelas(1.5);',
    'eu.acrescentarEstrelas(0);',
    'eu.retirarEstrelas(0);',
    'eu.reiniciarEstrelas(0);',
    'eu.enviarSinal("mensagem-livre");',
  ]) {
    test(body, () => {
      const parsed = parseJS(sourceScene(body))
      expect(JSON.stringify(parsed)).not.toContain('"cv:scene"')
      expect(compileStatements(parsed, 0)).toContain(body)
    })
  }

  test('o sinal do chapéu também é fechado e não aceita argumentos adicionais', () => {
    for (const com of [['mensagem-livre'], ['sol', 'lua'], []]) {
      const parsed = parseJS(sourceScene('eu.pular();', 'sinal', com))
      expect(JSON.stringify(parsed)).not.toContain('"cv:scene"')
      expect(compileStatements(parsed, 0)).toContain('eu.pular();')
    }
  })

  test('a importação recusa escolhas e corpos fora do contrato da IR', () => {
    const invalid: CenaCommand[] = [
      { type: 'cv:command', method: 'se', args: ['qualquer'], body: [] },
      { type: 'cv:command', method: 'se', args: ['luz-acesa'] },
      { type: 'cv:command', method: 'repetirAte', args: ['estrelas-3'] },
      { type: 'cv:command', method: 'iniciarEstrelas', args: ['0'], body: [] },
      { type: 'cv:command', method: 'reiniciarEstrelas', args: ['0'] },
      { type: 'cv:command', method: 'enviarSinal', args: ['qualquer'] },
      {
        type: 'cv:command',
        method: 'se',
        args: ['luz-acesa'],
        body: [{ type: 'cv:command', method: 'iniciarEstrelas', args: ['999'] }],
      },
    ]
    for (const command of invalid) {
      const scene = parsedScene('eu.pular();')
      scene.scripts[0]!.body = [command]
      expect(SZIRV2Schema.safeParse(asProject(scene)).success, JSON.stringify(command)).toBe(false)
    }
  })

  test('um método se fora do chapéu continua código comum e não instala a extensão', () => {
    const parsed = parseJS('const eu = { se() {} }; eu.se("luz-acesa", function () {});')
    expect(JSON.stringify(parsed)).not.toContain('"cv:command"')
    expect(requiredRuntimeExtensions({ start: parsed })).not.toContain('cena-viva')
  })
})
