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
import { cenaVivaExtension } from '..'
import { CENA_STAGE_DATA_KEY } from '../areas'
import { CENA_PALETTE, cenaVivaBlocks, cenaVivaToolboxCategory } from '../blocks'
import { CENA_BLOCKS, CENA_DRAWERS, CENA_HAT_TYPES, cenaBlockType } from '../catalog'
import type { CenaScene } from '../ir'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

/** O workspace com o MESMO verificador de encaixe do editor (`BlocklyPanel`). */
function editorWorkspace(): Blockly.Workspace {
  return new Blockly.Workspace(
    new Blockly.Options({ plugins: { connectionChecker: HTMLConnectionChecker } }),
  )
}

function stack(workspace: Blockly.Workspace, hatType: string, fields: Record<string, string>) {
  const hat = workspace.newBlock(hatType)
  for (const [name, value] of Object.entries(fields)) hat.setFieldValue(value, name)
  let last: Blockly.Block = hat
  const add = (type: string, values: Record<string, string> = {}) => {
    const block = workspace.newBlock(type)
    for (const [name, value] of Object.entries(values)) block.setFieldValue(value, name)
    const connected = last.nextConnection?.connect(block.previousConnection as Blockly.Connection)
    if (!connected) throw new Error(`${type} não encaixou embaixo de ${last.type}`)
    last = block
    return block
  }
  return { hat, add }
}

function sceneOf(workspace: Blockly.Workspace): CenaScene {
  const ir = buildIRFromWorkspace(workspace)
  const scene = ir.behavior.start.find((statement) => statement.type === 'cv:scene')
  if (!scene) throw new Error('sem cena na IR')
  return scene as CenaScene
}

describe('vocabulário e gavetas', () => {
  test('32 blocos em 6 gavetas, os 7 "Quando" são chapéus', () => {
    expect(CENA_BLOCKS).toHaveLength(32)
    expect(CENA_DRAWERS.map((drawer) => drawer.name)).toEqual([
      'Quando',
      'Mover',
      'Jeito',
      'Som',
      'Repetir e decidir',
      'Cena',
    ])
    expect(CENA_HAT_TYPES).toHaveLength(7)
    for (const type of CENA_HAT_TYPES) expect(type).toMatch(/^sz_frame_cv_[a-z0-9]+$/)
    const perDrawer = CENA_DRAWERS.map((d) => CENA_BLOCKS.filter((e) => e.drawer === d.id).length)
    expect(perDrawer).toEqual([7, 4, 6, 3, 4, 8])
  })

  test('cada bloco aparece em uma gaveta só, a da cor dele (sem desvio entre catálogo e paleta)', () => {
    const toolboxTypes = cenaVivaToolboxCategory.contents.map((drawer) =>
      drawer.kind === 'category'
        ? drawer.contents.flatMap((item) => (item.kind === 'block' ? [item.type] : []))
        : [],
    )
    expect(toolboxTypes).toEqual(
      CENA_PALETTE.map((family) => [...(family.sections[0]?.types ?? [])]),
    )
    expect(toolboxTypes.flat().sort()).toEqual(CENA_BLOCKS.map(cenaBlockType).sort())
    for (const [index, drawer] of cenaVivaToolboxCategory.contents.entries())
      expect(drawer.kind === 'category' ? drawer.colour : undefined).toBe(
        CENA_DRAWERS[index]?.colour,
      )
    for (const block of cenaVivaBlocks) {
      const entry = CENA_BLOCKS.find((e) => cenaBlockType(e) === block.type)
      expect(block.colour).toBe(CENA_DRAWERS.find((d) => d.id === entry?.drawer)?.colour)
    }
  })

  test('nenhum bloco tem texto: só figuras (o rótulo do catálogo é a dica)', () => {
    for (const block of cenaVivaBlocks)
      expect(block.message0?.replace(/%\d+/g, '').trim(), block.type).toBe('')
  })
})

describe('blocos → IR → código → IR', () => {
  test('um programa com repetir vira uma cena e volta igual pela Ponte', () => {
    const workspace = editorWorkspace()
    try {
      const { add } = stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' })
      add('sz_cv_andar', { SETA: 'direita', CASAS: '2' })
      const repeat = add('sz_cv_repetir', { VEZES: '3' })
      const inner = workspace.newBlock('sz_cv_som')
      inner.setFieldValue('palma', 'SOM')
      expect(
        repeat
          .getInput('FAZER')
          ?.connection?.connect(inner.previousConnection as Blockly.Connection),
      ).toBe(true)
      add('sz_cv_fim')

      const scene = sceneOf(workspace)
      expect(scene.scripts).toHaveLength(1)
      expect(scene.scripts[0]?.quem).toBe('pronta:gato')
      expect(scene.stage.elenco.map((m) => m.quem)).toEqual(['pronta:gato'])
      const code = compileStatements([scene], 0)
      expect(code).toContain('SZCenaViva.cena({')
      expect(code).toContain('eu.andar("direita", 2);')
      expect(code).toContain('eu.repetir(3, function () {')
      expect(code).toContain('eu.som("palma");')
      expect(code).toContain('eu.fim();')

      const back = parseJS(code)
      expect(JSON.stringify(back)).not.toContain('rawJS')
      expect(compileStatements(back, 0)).toBe(code)
      expect(requiredRuntimeExtensions({ start: back })).toEqual(['cena-viva'])
    } finally {
      workspace.dispose()
    }
  })

  test('vários "Quando" valem juntos, na ordem do canvas, com os campos do chapéu', () => {
    const workspace = editorWorkspace()
    try {
      const first = stack(workspace, 'sz_frame_cv_tocar', { QUEM: 'pronta:gato' })
      first.hat.moveBy(0, 0)
      first.add('sz_cv_pular')
      const second = stack(workspace, 'sz_frame_cv_encostar', {
        QUEM: 'pronta:estrela',
        EM: 'pronta:gato',
      })
      second.hat.moveBy(0, 400)
      second.add('sz_cv_estrela')
      const third = stack(workspace, 'sz_frame_cv_juntar', { QUEM: 'pronta:gato', N: '3' })
      third.hat.moveBy(400, 400)
      third.add('sz_cv_fim')
      const scene = sceneOf(workspace)
      expect(scene.scripts.map((s) => [s.quando, s.quem, s.com])).toEqual([
        ['tocar', 'pronta:gato', []],
        ['encostar', 'pronta:estrela', ['pronta:gato']],
        ['juntar', 'pronta:gato', ['3']],
      ])
      // Os chapéus são raízes: nenhum é rascunho, e os comandos embaixo também não.
      expect(findDraftStacks(workspace)).toHaveLength(0)
    } finally {
      workspace.dispose()
    }
  })

  test('comando solto é rascunho e não entra no programa', () => {
    const workspace = editorWorkspace()
    try {
      workspace.newBlock('sz_cv_pular')
      expect(findDraftStacks(workspace).map((b) => b.type)).toEqual(['sz_cv_pular'])
      expect(buildIRFromWorkspace(workspace).behavior.start).toEqual([])
    } finally {
      workspace.dispose()
    }
  })

  test('o Fim não aceita nada embaixo; o chapéu não aceita nada em cima', () => {
    const workspace = editorWorkspace()
    try {
      const end = workspace.newBlock('sz_cv_fim')
      expect(end.nextConnection).toBeNull()
      const hat = workspace.newBlock('sz_frame_cv_comecar')
      expect(hat.previousConnection).toBeNull()
      // Um bloco de outra extensão não encaixa embaixo de um chapéu.
      expect(hat.nextConnection?.getCheck()).toEqual(['CVCommand'])
    } finally {
      workspace.dispose()
    }
  })

  test('os dados do palco viajam no estado salvo e na IR', () => {
    const workspace = editorWorkspace()
    try {
      stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' }).add('sz_cv_pular')
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
        palco: '3d',
        inicio: 'pronta:noite',
        casas: [{ quem: 'pronta:gato', coluna: 5, linha: 0 }],
      })
      const saved = Blockly.serialization.workspaces.save(workspace) as Record<string, unknown>
      expect(saved[CENA_STAGE_DATA_KEY]).toEqual({
        palco: '3d',
        inicio: 'pronta:noite',
        casas: [{ quem: 'pronta:gato', coluna: 5, linha: 0 }],
      })
      const scene = sceneOf(workspace)
      expect(scene.stage).toEqual({
        palco: '3d',
        inicio: 'pronta:noite',
        elenco: [{ quem: 'pronta:gato', coluna: 5, linha: 0 }],
      })
      // E voltam do estado salvo para outro workspace.
      const other = editorWorkspace()
      Blockly.serialization.workspaces.load(saved, other)
      expect(sceneOf(other).stage.palco).toBe('3d')
      other.dispose()
    } finally {
      workspace.dispose()
    }
  })

  test('quem os blocos citam entra em cena numa casa livre', () => {
    const workspace = editorWorkspace()
    try {
      const { add } = stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' })
      add('sz_cv_ir_ate', { ATE: 'pronta:peixe' })
      const scene = sceneOf(workspace)
      // Os dois entraram sozinhos (nenhum foi posto no palco pela criança): a marca `auto`.
      expect(scene.stage.elenco).toEqual([
        { quem: 'pronta:gato', coluna: 1, linha: 2, auto: true },
        { quem: 'pronta:peixe', coluna: 4, linha: 1, auto: true },
      ])
    } finally {
      workspace.dispose()
    }
  })
})

describe('Ponte: os cenários tirados da fileira (`fora`, 17/12/2026)', () => {
  test('blocos → código → blocos preserva a lista; sem ela, o código é o de antes', () => {
    const workspace = editorWorkspace()
    const reopened = editorWorkspace()
    const plain = editorWorkspace()
    try {
      const data = {
        palco: '2d',
        inicio: 'pronta:praia',
        casas: [{ quem: 'pronta:gato', coluna: 5, linha: 0 }],
      }
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
        ...data,
        fora: ['pronta:noite', 'pronta:lagoa'],
      })
      stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' })
      const code = compileStatements([sceneOf(workspace)], 0)
      expect(code).toContain('fora: ["pronta:noite", "pronta:lagoa"],')
      const back = parseJS(code)
      expect(JSON.stringify(back)).not.toContain('rawJS')
      expect(compileStatements(back, 0)).toBe(code)
      const ir = SZIRV2Schema.parse(
        normalizeSZIR({ html: [], css: [], js: back, extensions: [{ extensionId: 'cena-viva' }] }),
      )
      Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(ir), reopened)
      const saved = Blockly.serialization.workspaces.save(reopened) as Record<string, unknown>
      expect((saved[CENA_STAGE_DATA_KEY] as { fora?: string[] }).fora).toEqual([
        'pronta:noite',
        'pronta:lagoa',
      ])

      setExtensionWorkspaceData(plain, CENA_STAGE_DATA_KEY, data)
      stack(plain, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' })
      expect(compileStatements([sceneOf(plain)], 0)).not.toContain('fora')
    } finally {
      workspace.dispose()
      reopened.dispose()
      plain.dispose()
    }
  })

  test('uma lista torta deixa a cena como código avançado', () => {
    const scene = (fora: string) =>
      JSON.stringify(
        parseJS(
          `SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", fora: ${fora}, elenco: [], roteiros: [] });`,
        ),
      )
    expect(scene('["pronta:noite"]')).toContain('"cv:scene"')
    for (const fora of [
      '[]',
      '["pronta:praia"]',
      '["pronta:noite", "pronta:noite"]',
      '[x]',
      '"pronta:noite"',
    ])
      expect(scene(fora), fora).not.toContain('"cv:scene"')
  })
})

describe('Ponte: quem entrou sozinho no palco (`auto`)', () => {
  /** O gato foi posto pela criança na casa (5, 0); o peixe só é citado pelo "ir até". */
  function sceneWithChosenAndAuto(workspace: Blockly.Workspace) {
    setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
      palco: '2d',
      inicio: 'pronta:praia',
      casas: [{ quem: 'pronta:gato', coluna: 5, linha: 0 }],
    })
    stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' }).add('sz_cv_ir_ate', {
      ATE: 'pronta:peixe',
    })
  }

  test('blocos → código → blocos preserva quem entrou sozinho e quem a criança escolheu', () => {
    const workspace = editorWorkspace()
    const reopened = editorWorkspace()
    try {
      sceneWithChosenAndAuto(workspace)
      const scene = sceneOf(workspace)
      expect(scene.stage.elenco).toEqual([
        { quem: 'pronta:gato', coluna: 5, linha: 0 },
        { quem: 'pronta:peixe', coluna: 1, linha: 2, auto: true },
      ])
      const code = compileStatements([scene], 0)
      expect(code).toContain('{ quem: "pronta:gato", coluna: 5, linha: 0 },')
      expect(code).toContain('{ quem: "pronta:peixe", coluna: 1, linha: 2, auto: true },')

      // A Ponte: o código volta à IR igual (a marca passa pelo esquema da IR) e aos blocos.
      const back = parseJS(code)
      expect(JSON.stringify(back)).not.toContain('rawJS')
      expect(compileStatements(back, 0)).toBe(code)
      const ir = SZIRV2Schema.parse(
        normalizeSZIR({ html: [], css: [], js: back, extensions: [{ extensionId: 'cena-viva' }] }),
      )
      expect(JSON.stringify(ir)).toContain('"auto":true')
      Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(ir), reopened)
      const saved = Blockly.serialization.workspaces.save(reopened) as Record<string, unknown>
      expect(saved[CENA_STAGE_DATA_KEY]).toEqual({
        palco: '2d',
        inicio: 'pronta:praia',
        casas: [
          { quem: 'pronta:gato', coluna: 5, linha: 0 },
          { quem: 'pronta:peixe', coluna: 1, linha: 2, auto: true },
        ],
      })
      expect(compileStatements(behaviorStatements(buildIRFromWorkspace(reopened)), 0)).toContain(
        code,
      )

      // Depois da Ponte, o peixe continua sendo de quem entrou sozinho: sai da cena quando sai dos
      // blocos. O gato, escolhido pela criança, fica mesmo sem bloco.
      for (const block of reopened.getAllBlocks(false))
        if (block.type === 'sz_cv_ir_ate') block.dispose(true)
      expect(sceneOf(reopened).stage.elenco).toEqual([{ quem: 'pronta:gato', coluna: 5, linha: 0 }])
    } finally {
      workspace.dispose()
      reopened.dispose()
    }
  })

  test('a marca só entra escrita `auto: true`; outra forma deixa a cena como código avançado', () => {
    const scene = (member: string) =>
      JSON.stringify(
        parseJS(
          `SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", elenco: [${member}], roteiros: [] });`,
        ),
      )
    expect(scene('{ quem: "pronta:gato", coluna: 1, linha: 2, auto: true }')).toContain(
      '"auto":true',
    )
    for (const member of [
      '{ quem: "pronta:gato", coluna: 1, linha: 2, auto: false }',
      '{ quem: "pronta:gato", coluna: 1, linha: 2, auto: "sim" }',
      '{ quem: "pronta:gato", coluna: 1, linha: 2, auto: true, extra: 1 }',
    ])
      expect(scene(member), member).not.toContain('"cv:scene"')
  })
})

describe('o palco assentado', () => {
  test('reorganizar o canvas não troca ninguém de casa; quem sai dos blocos sai da cena', () => {
    const workspace = editorWorkspace()
    try {
      const cat = stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' })
      cat.add('sz_cv_pular')
      cat.hat.moveBy(0, 300)
      const where = () =>
        Object.fromEntries(
          sceneOf(workspace).stage.elenco.map((m) => [m.quem, [m.coluna, m.linha]]),
        )
      expect(where()).toEqual({ 'pronta:gato': [1, 2] })
      // Um chapéu do peixe ACIMA do gato no canvas: o gato continua na casa dele.
      const fish = stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:peixe' })
      fish.add('sz_cv_pular')
      expect(where()).toEqual({ 'pronta:gato': [1, 2], 'pronta:peixe': [4, 1] })
      // O peixe sai de todos os blocos: sai da cena (entrou sozinho).
      fish.hat.dispose(true)
      expect(where()).toEqual({ 'pronta:gato': [1, 2] })
    } finally {
      workspace.dispose()
    }
  })

  test('quem a criança pôs no palco fica, mesmo sem bloco', () => {
    const workspace = editorWorkspace()
    try {
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
        palco: '2d',
        inicio: 'pronta:praia',
        casas: [{ quem: 'pronta:lampada', coluna: 5, linha: 0 }],
      })
      stack(workspace, 'sz_frame_cv_comecar', { QUEM: 'pronta:gato' }).add('sz_cv_pular')
      expect(sceneOf(workspace).stage.elenco.map((m) => m.quem)).toEqual([
        'pronta:lampada',
        'pronta:gato',
      ])
    } finally {
      workspace.dispose()
    }
  })
})

describe('Ponte: o que não é da Cena Viva continua igual', () => {
  test('eu.pular() fora de um programa é um método qualquer, não liga a extensão', () => {
    const ir = parseJS('const eu = { pular() {} };\neu.pular();')
    expect(JSON.stringify(ir)).not.toContain('cv:')
    expect(requiredRuntimeExtensions({ start: ir })).not.toContain('cena-viva')
  })

  test('código comum dentro de um programa deixa a cena como código avançado', () => {
    for (const inside of [
      'console.log("oi");',
      'if (true) { eu.pular(); }',
      'eu.repetir(2, function () { console.log(1); });',
    ]) {
      const ir = parseJS(
        `SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", elenco: [], roteiros: [{ quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { ${inside} } }] });`,
      )
      expect(JSON.stringify(ir), inside).not.toContain('"cv:scene"')
    }
  })

  test('a Ponte não reescreve uma casa que não é literal', () => {
    const ir = parseJS(
      'SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", elenco: [{ quem: "pronta:gato", coluna: x, linha: 0 }], roteiros: [] });',
    )
    expect(JSON.stringify(ir)).not.toContain('"cv:scene"')
  })

  test('a gravação é sempre fala-<n>: "fala-nova" (a opção de gravar) não entra por código', () => {
    const scene = (fala: string) =>
      parseJS(
        `SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", elenco: [], roteiros: [{ quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.falar("${fala}"); } }] });`,
      )
    expect(JSON.stringify(scene('fala-3'))).toContain('"cv:scene"')
    expect(JSON.stringify(scene('fala-nova'))).not.toContain('"cv:scene"')
  })

  test('uma cena com campo mal formado fica como código avançado (nada se perde)', () => {
    const ir = parseJS(
      'SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", elenco: [], roteiros: [{ quando: "voar", quem: "pronta:gato", com: [], fazer: function (eu) {} }] });',
    )
    expect(JSON.stringify(ir)).not.toContain('"cv:scene"')
  })
})

describe('exemplos', () => {
  test('a contagem declarada bate com a lista carregada', async () => {
    const loaded = await cenaVivaExtension.examples.load()
    expect(loaded).toHaveLength(cenaVivaExtension.examples.count)
  })

  test('cada exemplo lê sem código avançado, abre nos chapéus e volta igual', async () => {
    for (const example of await cenaVivaExtension.examples.load()) {
      const text = JSON.stringify(example.ir)
      expect(text, example.name).not.toContain('rawJS')
      expect(text, example.name).toContain('"cv:scene"')
      const workspace = editorWorkspace()
      try {
        Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(example.ir), workspace)
        const tops = workspace.getTopBlocks(true).map((block) => block.type)
        expect(tops.length, example.name).toBeGreaterThan(0)
        expect(
          tops.every((type) => type.startsWith('sz_frame_cv_')),
          example.name,
        ).toBe(true)
        expect(findDraftStacks(workspace), example.name).toHaveLength(0)
        const rebuilt = buildIRFromWorkspace(workspace)
        expect(compileStatements(behaviorStatements(rebuilt), 0), example.name).toBe(
          compileStatements(behaviorStatements(example.ir), 0),
        )
      } finally {
        workspace.dispose()
      }
    }
  })
})
