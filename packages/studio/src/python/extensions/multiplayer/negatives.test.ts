import { describe, expect, test } from 'bun:test'
import cooperative from '../../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import {
  compilePython,
  pythonFixtureSource,
  throughBlocks,
  visualSummary,
} from './__tests__/harness'

/**
 * Negativas da MP-30: o que não é forma aceita pelo compilador continua código preservado
 * (nunca um bloco genérico como "chamar o método"), a fonte volta igual e o compilador continua
 * recusando com a mesma mensagem.
 */
const BASE = pythonFixtureSource(cooperative)
const GENERIC = [
  'sz_py_method',
  'sz_py_method_value',
  'sz_py_run',
  'sz_py_run_value',
  'sz_py_expression',
]

async function rejected(source: string): Promise<string> {
  const result = await compilePython(source, 'python-pgzero')
  if (result.ok) throw new Error('O compilador deveria recusar este código.')
  return JSON.stringify(result.diagnostics)
}

async function preserved(source: string) {
  const result = await throughBlocks(source, 'python-pgzero')
  expect(result.same).toBe(true)
  const summary = visualSummary(result.projection)
  for (const id of GENERIC) expect(summary.codecIds, id).not.toContain(id)
  return { ...result, ...summary }
}

describe('o codec genérico não absorve chamadas Multiplayer', () => {
  for (const [label, line, message] of [
    ['import com apelido', 'import sz as x', 'sem importar nem dar outro nome'],
    ['from sz import', 'from sz import rules', 'sem importar nem dar outro nome'],
    ['import do submódulo', 'import sz.rules', 'sem importar nem dar outro nome'],
    ['nome de ação fora do catálogo', 'sz.multiplayer.send_action("collect", [7])', ''],
    ['namespace guardado em variável', 'regras = sz.rules', 'diretamente'],
    [
      'efeito de regra no código local',
      'sz.set_shared(fieldId="score", value={"kind": "literal", "value": 1})',
      'dentro de uma regra',
    ],
    ['grafia camelCase local', 'sz.requestAction("collect", [7])', null],
    ['pedido com *args', 'sz.request_action(*valores)', null],
  ] as const) {
    test(label, async () => {
      const source = `${BASE}\n${line}`
      const result = await preserved(source)
      expect(result.opaque.length).toBeGreaterThan(0)
      if (message === null) {
        // Aceito pelo compilador, mas sem bloco: continua código, exato.
        expect((await compilePython(source, 'python-pgzero')).ok).toBe(true)
        return
      }
      const diagnostics = await rejected(source)
      if (message) expect(diagnostics).toContain(message)
      // Depois dos blocos, a mesma recusa (a posição pode mudar com a formatação do texto).
      const again = await rejected(result.text)
      if (message) expect(again).toContain(message)
    })
  }

  test('regra dentro de função ou condição continua lá dentro e recusada', async () => {
    for (const wrapper of [
      'def preparar():\n    sz.rules.define_objective(id="x", target=1, initialProgress=0)',
      'if True:\n    sz.rules.define_objective(id="x", target=1, initialProgress=0)',
    ]) {
      const source = `${BASE}\n${wrapper}`
      await rejected(source)
      const result = await preserved(source)
      expect(result.text).toContain(wrapper.split('\n')[0]!)
      expect(await rejected(result.text)).toContain('nível principal')
    }
  })

  test('chave desconhecida ou forma de dicionário numa regra ficam como código e recusadas', async () => {
    for (const rule of [
      'sz.rules.action(id="x", trigger="input", allowedRoles=[], phaseIds=[], arguments=[], when={"kind": "literal", "value": True}, effects=[], extra=1)',
      'sz.rules.action({"id": "x"})',
    ]) {
      const source = `${BASE}\n${rule}`
      await rejected(source)
      const result = await preserved(source)
      // Só a regra da fixture vira bloco; a forma inválida fica como código.
      expect(
        result.codecIds.filter((id) => id === 'sz_py_multiplayer_define_action_rule').length,
      ).toBe((cooperative as { actions: unknown[] }).actions.length)
      await rejected(result.text)
    }
  })

  test('função (lambda) numa regra nunca vira regra: fica no encaixe, exata, e é recusada', async () => {
    const source = `${BASE}\nsz.rules.action(id="x", trigger="input", allowedRoles=[], phaseIds=[], arguments=[], when=lambda: True, effects=[])`
    expect(await rejected(source)).toContain('Use parâmetros estruturados')
    const result = await preserved(source)
    expect(result.text).toContain('when=lambda: True')
    expect(await rejected(result.text)).toContain('Use parâmetros estruturados')
  })

  test('jogador fora de 1 a 4 não é corrigido: volta igual e o servidor recusa', async () => {
    const source = `${BASE}\nsz.rules.action(id="passar", trigger="input", allowedRoles=["player"], phaseIds=[], arguments=[], when={"kind": "literal", "value": True}, effects=[sz.rules.pass_turn(player={"kind": "literal", "value": {"kind": "player-ref", "slot": 5}})])`
    await rejected(source)
    const result = await preserved(source)
    expect(result.text).toContain("'slot': 5")
    await rejected(result.text)
  })
})

describe('sem o complemento instalado, nada muda', () => {
  test('`sz.*` num projeto sem Multiplayer segue os blocos comuns, como antes', async () => {
    const source = 'sz.request_action("collect", [7])'
    const without = await throughBlocks(source, 'python-pygame', false)
    expect(without.same).toBe(true)
    const { codecIds } = visualSummary(without.projection)
    expect(codecIds.some((id) => id.startsWith('sz_py_multiplayer_'))).toBe(false)
    expect(codecIds).toContain('sz_py_method')
  })
})
