import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { buildIRFromWorkspace } from '../../../blockly/buildIR'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { buildWorkspaceStateFromIR } from '../../../blockly/workspaceState'
import { compileStatements } from '../../../generators/js'
import { behaviorStatements, normalizeSZIR, SZIRV2Schema } from '../../../ir'
import { parseJS } from '../../../parsers/js'
import { TRAINING_AREA_FRAMES } from '../areas'
import { trainingGameBlocks } from '../blocks'
import { TRAINING_METHODS } from '../catalog'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(trainingGameBlocks)
})

/** O jogo "Grupos iguais" inteiro, como a Ponte o escreve. */
const GROUPS_GAME = `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:feira");
    SZTreino.personagem("pronta:zappy");
    SZTreino.nome("Fábrica de grupos");
  },
  regra: function () {
    SZTreino.sortear("grupos", 2, 5);
    SZTreino.sortear("itens", 2, 6);
    SZTreino.mostrar("grupos", SZTreino.valor("grupos"), SZTreino.valor("itens"));
    SZTreino.perguntar("Quantas maçãs ao todo?");
    SZTreino.certa(SZTreino.conta("grupos", "*", "itens"));
  },
  rodadas: function () {
    SZTreino.responder("tocar", 4);
    SZTreino.rodadas(10);
    SZTreino.quandoAcertar(function () {
      SZTreino.dizer("Muito bem!");
    });
  },
});`

function roundTrip(code: string) {
  const js = parseJS(code)
  const ir = SZIRV2Schema.parse(
    normalizeSZIR({ html: [], css: [], js, extensions: [{ extensionId: 'jogo-de-treino' }] }),
  )
  const workspace = new Blockly.Workspace()
  try {
    Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(ir), workspace)
    const saved = Blockly.serialization.workspaces.save(workspace)
    workspace.clear()
    Blockly.serialization.workspaces.load(saved, workspace)
    const tops = workspace.getTopBlocks(true).map((block) => block.type)
    const rebuilt = buildIRFromWorkspace(workspace)
    return { ir, tops, rebuilt, saved }
  } finally {
    workspace.dispose()
  }
}

describe('Jogo de Treino: código, IR e blocos', () => {
  test('o jogo inteiro lê como jt:game, sem código avançado', () => {
    const js = parseJS(GROUPS_GAME)
    const text = JSON.stringify(js)
    expect(text).toContain('"jt:game"')
    expect(text).not.toContain('rawJS')
  })

  test('as três partes voltam para as três áreas próprias, não para o Ao iniciar', () => {
    const { tops } = roundTrip(GROUPS_GAME)
    expect(tops).toContain(TRAINING_AREA_FRAMES.look)
    expect(tops).toContain(TRAINING_AREA_FRAMES.rule)
    expect(tops).toContain(TRAINING_AREA_FRAMES.rounds)
    expect(tops).not.toContain('sz_frame_start')
  })

  test('código → blocos → código é estável', () => {
    const { ir, rebuilt } = roundTrip(GROUPS_GAME)
    const before = compileStatements(behaviorStatements(ir), 0)
    const after = compileStatements(behaviorStatements(rebuilt), 0)
    expect(after).toBe(before)
    expect(compileStatements(parseJS(after), 0)).toBe(after)
    expect(rebuilt.extensions.map((e) => e.extensionId)).toContain('jogo-de-treino')
  })

  test('as áreas vazias continuam no projeto (são a forma do jogo)', () => {
    const { tops } = roundTrip(
      'SZTreino.jogo({ visual: function () {}, regra: function () {}, rodadas: function () {} });',
    )
    expect(tops.filter((type) => type.startsWith('sz_frame_jt_'))).toHaveLength(3)
  })

  test('um projeto sem o Jogo de Treino continua igual', () => {
    const { tops } = roundTrip('let pontos = 0;')
    expect(tops).toEqual(['sz_frame_start'])
  })

  test('cada comando do catálogo volta ao mesmo código', () => {
    for (const entry of TRAINING_METHODS) {
      if (entry.value || entry.event) continue
      const args = entry.args.map((arg) => JSON.stringify(arg.value))
      const area = entry.area === 'look' ? 'visual' : entry.area === 'rounds' ? 'rodadas' : 'regra'
      const code = `SZTreino.jogo({ ${area}: function () { SZTreino.${entry.method}(${args.join(', ')}); } });`
      const { ir, rebuilt } = roundTrip(code)
      expect(JSON.stringify(ir), entry.method).not.toContain('rawJS')
      expect(compileStatements(behaviorStatements(rebuilt), 0), entry.method).toBe(
        compileStatements(behaviorStatements(ir), 0),
      )
    }
  })

  test('chamada inválida fica como código, sem virar bloco errado', () => {
    const js = parseJS('SZTreino.responder("voar", 4);')
    expect(JSON.stringify(js)).not.toContain('jt:command')
  })
})
