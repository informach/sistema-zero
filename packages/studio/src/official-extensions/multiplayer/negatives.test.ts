import { describe, expect, test } from 'bun:test'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { lifecycleContractForExtensions } from '../../extensions/lifecycle'
import { generateProjectFiles } from '../../generators/project'
import { hasBlockingParseDiagnostics, parseProjectFilesFromParts } from '../../parsers/project'
import {
  compileScript,
  connectStatement,
  fixtureConfiguration,
  fixtureSource,
  frame,
  generateScript,
  irFromWorkspace,
  irThroughBlocks,
  parseScript,
  statementsOf,
  withComposition,
  withWorkspace,
} from './__tests__/harness'

/**
 * Negativas da MP-29: o que não é regra continua não sendo, a fonte nunca some e o
 * compilador do servidor continua sendo quem recusa (com a mesma mensagem de sempre).
 */
const CONFIGURE = `mp.rules.configure(${JSON.stringify(fixtureConfiguration(cooperative))});`
const RULE = `{ id: "pegar", trigger: "input", allowedRoles: ["player"], phaseIds: [], arguments: [], when: { kind: "literal", value: true }, effects: [] }`

async function diagnosticsOf(source: string): Promise<string> {
  const result = await compileScript(source, 'game-2d')
  if (result.ok) throw new Error('O compilador deveria recusar este código.')
  return JSON.stringify(result.diagnostics)
}

/** Código → Ponte → Blocos → Ponte mantém o texto (o que não vira bloco volta igual). */
function preservedThroughBlocks(source: string): string {
  const parsed = withComposition(parseScript(source), 'game-2d')
  const bridge = generateScript(parsed)
  const back = generateScript(irThroughBlocks(parsed, 'game-2d'))
  expect(back).toBe(bridge)
  return bridge
}

describe('o que não é regra continua não sendo', () => {
  test('declaração dentro de função não é içada e o compilador continua recusando', async () => {
    const source = `${CONFIGURE}\nfunction preparar() {\n  mp.rules.action(${RULE});\n}`
    expect(await diagnosticsOf(source)).toContain('nível principal')
    const statements = statementsOf(withComposition(parseScript(source), 'game-2d'))
    expect(statements.filter((statement) => statement.type === 'mp:declaration')).toHaveLength(1)
    const bridge = preservedThroughBlocks(source)
    expect(bridge).toMatch(/function preparar\(\) \{\s+mp\.rules\.action\(/)
    expect(await diagnosticsOf(bridge)).toContain('nível principal')
  })

  test('efeito de regra no código local fica como código e o compilador explica onde ele cabe', async () => {
    const source = `${CONFIGURE}\nmp.setShared({ fieldId: "score", value: { kind: "literal", value: 1 } });`
    expect(await diagnosticsOf(source)).toContain('dentro de uma regra')
    const statements = statementsOf(withComposition(parseScript(source), 'game-2d'))
    expect(statements.some((statement) => statement.type === 'rawJS')).toBe(true)
    const bridge = preservedThroughBlocks(source)
    expect(bridge).toContain('mp.setShared({ fieldId: "score"')
    expect(await diagnosticsOf(bridge)).toContain('dentro de uma regra')
  })

  test('função arbitrária numa regra nunca vira regra do servidor', async () => {
    const source = `${CONFIGURE}\nmp.rules.action({ id: "pegar", trigger: "input", allowedRoles: [], phaseIds: [], arguments: [], when: { kind: "literal", value: true }, effects: [() => { pontos += 1 }] });`
    await diagnosticsOf(source)
    const bridge = preservedThroughBlocks(source)
    expect(bridge).toContain('() => {')
    await diagnosticsOf(bridge)
  })

  test('apelido do namespace e chamada dinâmica continuam recusados e preservados', async () => {
    // A Ponte não aceita `mp` como valor: o texto fica no modo Código, com diagnóstico.
    const alias = `${CONFIGURE}\nconst rede = mp;`
    await diagnosticsOf(alias)
    const result = parseProjectFilesFromParts({ html: [], cssSource: '', jsSource: alias })
    expect(hasBlockingParseDiagnostics(result.diagnostics)).toBe(true)
    // Acesso calculado e chamada opcional: viram código preservado e continuam recusados.
    for (const line of ['mp["requestAction"]("pegar", [])', 'mp.requestAction?.("pegar", [])']) {
      const source = `${CONFIGURE}\n${line};`
      await diagnosticsOf(source)
      const bridge = preservedThroughBlocks(source)
      expect(bridge).toContain(line)
      expect(JSON.stringify(statementsOf(parseScript(source)))).not.toContain('"mp:call"')
      await diagnosticsOf(bridge)
    }
  })

  test('duas configurações não viram uma só', async () => {
    const source = `${CONFIGURE}\n${CONFIGURE}`
    await diagnosticsOf(source)
    const statements = statementsOf(withComposition(parseScript(source), 'game-2d'))
    expect(statements.filter((statement) => statement.type === 'mp:declaration')).toHaveLength(2)
    await diagnosticsOf(preservedThroughBlocks(source))
  })

  test('jogador fora de 1 a 4 não é corrigido: volta igual e o servidor recusa', async () => {
    const source = `${CONFIGURE}\nmp.rules.action({ id: "passar", trigger: "input", allowedRoles: ["player"], phaseIds: [], arguments: [], when: { kind: "literal", value: true }, effects: [mp.rules.passTurn({ player: { kind: "literal", value: { kind: "player-ref", slot: 5 } } })] });`
    await diagnosticsOf(source)
    const bridge = preservedThroughBlocks(source)
    expect(bridge).toContain('slot: 5')
    await diagnosticsOf(bridge)
  })

  test('declaração com dois argumentos, espalhamento ou ?. fica como código', async () => {
    for (const call of [
      `mp.rules.action(${RULE}, 1);`,
      `mp.rules.action(...regras);`,
      `mp.rules.action?.(${RULE});`,
    ]) {
      const statements = statementsOf(
        withComposition(parseScript(`${CONFIGURE}\n${call}`), 'game-2d'),
      )
      expect(statements.filter((statement) => statement.type === 'mp:declaration')).toHaveLength(1)
      expect(statements.some((statement) => statement.type === 'rawJS')).toBe(true)
    }
  })
})

describe('o parser genérico não absorve chamadas do Multiplayer', () => {
  test('pedidos e consultas viram nós mp:, não chamadas de método genéricas', () => {
    const source = [
      CONFIGURE,
      'let heroi = 0;',
      'mp.whenStarted(() => {',
      '  mp.requestAction("pegar", [mp.myPlayer(), 2]);',
      '  mp.followPlayer(heroi);',
      '  if (mp.isMyTurn()) {',
      '    console.log(mp.sharedValue("score"));',
      '  }',
      '});',
    ].join('\n')
    const json = JSON.stringify(statementsOf(withComposition(parseScript(source), 'game-2d')))
    expect(json).not.toContain('memberCall')
    expect(json).toContain('"type":"mp:on"')
    expect(json).toContain('"op":"request_action"')
    expect(json).toContain('"op":"follow_player"')
    expect(json).toContain('"op":"is_my_turn"')
    expect(json).toContain('"op":"shared_value"')
  })

  test('nome de ação dinâmico fica como código, sem virar um pedido com outro nome', () => {
    const source = `${CONFIGURE}\nmp.requestAction(nomeDaAcao, [1]);`
    const statements = statementsOf(withComposition(parseScript(source), 'game-2d'))
    expect(statements.some((statement) => statement.type === 'mp:call')).toBe(false)
    expect(generateScript(withComposition(parseScript(source), 'game-2d'))).toContain(
      'mp.requestAction(nomeDaAcao, [1])',
    )
  })

  test('o nome digitado pela criança é guardado como está, sem troca silenciosa', () => {
    const ir = withWorkspace((workspace) => {
      const request = connectStatement(
        frame(workspace, 'start'),
        'CHILDREN',
        workspace.newBlock('multiplayer_request_action'),
      )
      request.setFieldValue('Pegar Tudo', 'ACTION')
      return irFromWorkspace(workspace, 'game-2d')
    })
    expect(generateScript(ir)).toContain('mp.requestAction("Pegar Tudo", [])')
  })
})

describe('encaixe: comando comum não entra numa regra e regra não sai dela', () => {
  test('a boca de efeitos recusa comando local e pedido', () => {
    withWorkspace((workspace) => {
      const rule = connectStatement(
        frame(workspace, 'molds'),
        'CHILDREN',
        workspace.newBlock('multiplayer_define_action_rule'),
      )
      expect(() =>
        connectStatement(rule, 'EFFECTS', workspace.newBlock('sz_js_console_log_text')),
      ).toThrow()
      expect(() =>
        connectStatement(rule, 'EFFECTS', workspace.newBlock('multiplayer_request_action')),
      ).toThrow()
      expect(() =>
        connectStatement(rule, 'EFFECTS', workspace.newBlock('multiplayer_set_shared')),
      ).not.toThrow()
    })
  })

  test('efeito de regra não encaixa direto em ⚙️ Ao iniciar', () => {
    withWorkspace((workspace) => {
      expect(() =>
        connectStatement(
          frame(workspace, 'start'),
          'CHILDREN',
          workspace.newBlock('multiplayer_set_shared'),
        ),
      ).toThrow()
    })
  })
})

describe('composição: complemento sem motor próprio', () => {
  test('sem extensão principal, o gerador recusa em vez de rodar parte do jogo', () => {
    const ir = withWorkspace((workspace) => {
      connectStatement(
        frame(workspace, 'events'),
        'CHILDREN',
        workspace.newBlock('multiplayer_when_started'),
      )
      return irFromWorkspace(workspace, 'game-2d')
    })
    expect(() =>
      generateProjectFiles({
        ir: { ...ir, extensions: [{ extensionId: 'multiplayer' }] },
        projectName: 'x',
      }),
    ).toThrow()
    expect(() => lifecycleContractForExtensions([{ extensionId: 'multiplayer' }])).toThrow()
    // Duas principais continuam recusadas, mesmo quando cada uma aceita o Multiplayer sozinha.
    expect(() =>
      lifecycleContractForExtensions([
        { extensionId: 'world-3d' },
        { extensionId: 'game-3d' },
        { extensionId: 'multiplayer' },
      ]),
    ).toThrow('incompatíveis')
  })

  test('o código escrito à mão no modo Código continua compilando como antes', async () => {
    const result = await compileScript(fixtureSource(cooperative), 'game-2d')
    expect(result.ok).toBe(true)
  })
})
