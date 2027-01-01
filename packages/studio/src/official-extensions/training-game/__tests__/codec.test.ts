import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { buildIRFromWorkspace } from '../../../blockly/buildIR'
import { HTMLConnectionChecker } from '../../../blockly/htmlConnectionChecker'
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
  // O mesmo verificador de encaixe do editor de verdade (BlocklyPanel).
  const workspace = new Blockly.Workspace(
    new Blockly.Options({ plugins: { connectionChecker: HTMLConnectionChecker } }),
  )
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

  test('Cena conserva as duas formas entre código e blocos', () => {
    for (const suffix of [
      '',
      ', { cara: "medo", junto: "pronta:coruja" }',
      ', { cara: "auto", junto: "minha-imagem" }',
      ', { cara: "calma", junto: "ninguem" }',
    ]) {
      const scene = 'SZTreino.cena("1", "O passeio"' + suffix + ');'
      const { rebuilt, saved } = roundTrip(
        'SZTreino.jogo({ regra: function () { ' + scene + ' } });',
      )
      expect(JSON.stringify(saved)).toContain('sz_jt_scene_step')
      expect(compileStatements(behaviorStatements(rebuilt), 0)).toContain(scene)
    }
  })
  test('código → blocos → código é estável', () => {
    const { ir, rebuilt } = roundTrip(GROUPS_GAME)
    const before = compileStatements(behaviorStatements(ir), 0)
    const after = compileStatements(behaviorStatements(rebuilt), 0)
    expect(after).toBe(before)
    expect(compileStatements(parseJS(after), 0)).toBe(after)
    expect(rebuilt.extensions.map((e) => e.extensionId)).toContain('jogo-de-treino')
  })

  test('juntar mantém valores e texto autoral separados na ida e volta pelos blocos', () => {
    const { rebuilt } = roundTrip(
      GROUPS_GAME.replace(
        '"Quantas maçãs ao todo?"',
        '`R$ 1.500 e ${SZTreino.conta("grupos", "/", "itens")}`',
      ),
    )
    const code = compileStatements(behaviorStatements(rebuilt), 0)
    expect(code).toContain('SZTreino.juntar(')
    expect(code).toContain('R$ 1.500 e ')
    expect(compileStatements(parseJS(code), 0)).toBe(code)
    expect(JSON.stringify(parseJS(code))).not.toContain('rawJS')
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
      const fields = entry.method === 'cena' ? entry.args.slice(0, 2) : entry.args
      const args = fields.map((arg) => JSON.stringify(arg.value))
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

  const code = (ir: Parameters<typeof behaviorStatements>[0]) =>
    compileStatements(behaviorStatements(ir), 0)

  test('na regra, os comandos comuns e os do jogo se encaixam e voltam iguais', () => {
    for (const source of [
      'SZTreino.jogo({ regra: function () { let x = 3; SZTreino.certa(x); } });',
      'SZTreino.jogo({ regra: function () { SZTreino.sortear("a", 1, 5); if (SZTreino.valor("a") > 2) { SZTreino.certa(1); } else { SZTreino.certa(2); } } });',
    ]) {
      const { ir, rebuilt, tops } = roundTrip(source)
      expect(code(rebuilt)).toBe(code(ir))
      expect(tops.every((type) => type.startsWith('sz_frame_'))).toBe(true)
    }
  })

  test('comando do jogo fora da área dele vira código avançado, sem sumir', () => {
    for (const [source, kept] of [
      ['SZTreino.dizer("oi");', 'SZTreino.dizer("oi")'],
      [
        'SZTreino.jogo({ regra: function () { SZTreino.cenario("pronta:mar"); SZTreino.certa(1); } });',
        'SZTreino.cenario("pronta:mar")',
      ],
      [
        'document.addEventListener("click", function () { SZTreino.jogo({ regra: function () { SZTreino.certa(1); } }); });',
        'SZTreino.jogo(',
      ],
    ] as const) {
      const { rebuilt, tops } = roundTrip(source)
      expect(code(rebuilt)).toContain(kept)
      expect(tops.every((type) => type.startsWith('sz_frame_'))).toBe(true)
    }
  })

  test('um segundo jogo fica como código, e as três áreas só aparecem uma vez', () => {
    const { rebuilt, tops } = roundTrip(
      'SZTreino.jogo({ regra: function () { SZTreino.certa(1); } }); SZTreino.jogo({ regra: function () { SZTreino.certa(2); } });',
    )
    expect(tops.filter((type) => type.startsWith('sz_frame_jt_'))).toHaveLength(3)
    const text = code(rebuilt)
    expect(text).toContain('SZTreino.certa(1)')
    expect(text).toContain('SZTreino.certa(2)')
  })

  test('a volta para blocos preserva a ordem e qual jogo fica ativo', () => {
    for (const source of [
      'SZTreino.jogo({ regra: function () { SZTreino.certa(1); } }); SZTreino.jogo({ regra: function () { SZTreino.certa(2); } });',
      'SZTreino.jogo({ regra: function () { SZTreino.certa(1); } }); console.log("depois");',
    ]) {
      const { ir, rebuilt } = roundTrip(source)
      expect(code(rebuilt)).toBe(code(ir))
    }
  })
})
