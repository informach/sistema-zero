import { describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { requiredExtensionsForBlockState } from '../../blockly/blockClipboard'
import { HTMLConnectionChecker } from '../../blockly/htmlConnectionChecker'
import { applySemanticDiagnostics } from '../../blockly/semanticDiagnostics'
import { parseProjectFilesFromParts } from '../../parsers/project'
import {
  compileScript,
  connectStatement,
  connectValue,
  fixtureConfiguration,
  frame,
  generateScript,
  irFromWorkspace,
  irThroughBlocks,
  parseScript,
  rulesBytesOf,
  setupBlockly,
  statementsOf,
  withComposition,
  withWorkspace,
  workspaceStateOf,
} from './__tests__/harness'
import { multiplayerBlocks } from './blocks'
import {
  MULTIPLAYER_COMPOSITION_MESSAGE,
  multiplayerCompositionIssue,
  withInstalledPrimaryForCompanion,
} from './composition'

/**
 * Regressões dos achados da revisão completa da MP-29 (um teste por achado). Cada um falhava
 * antes da correção correspondente.
 */
const CONFIGURE = `mp.rules.configure(${JSON.stringify(fixtureConfiguration(cooperative))});`
const actionWith = (fields: string) =>
  `mp.rules.action({ id: "pegar", trigger: "input", allowedRoles: ["player"], phaseIds: [], arguments: [], when: { kind: "literal", value: true }, ${fields} });`

function throughBlocks(source: string): string {
  const parsed = withComposition(parseScript(source), 'game-2d')
  return generateScript(irThroughBlocks(parsed, 'game-2d'))
}

async function rejected(source: string): Promise<void> {
  const result = await compileScript(source, 'game-2d')
  expect(result.ok).toBe(false)
}

describe('revisão da MP-29: nada some, nada é inventado', () => {
  test('1. "maior valor" volta como "maior valor", com o builder dentro da regra', async () => {
    const source = `${CONFIGURE}\n${actionWith('effects: [mp.rules.setTeamScore({ teamId: "family", value: { kind: "binary", op: "max", left: { kind: "literal", value: 1 }, right: mp.rules.teamScore({ teamId: "family" }) } })]')}`
    const expected = await rulesBytesOf(source, 'game-2d')
    const back = throughBlocks(source)
    expect(back).toContain('op: "max"')
    expect(back).not.toContain('Math.')
    expect(await rulesBytesOf(back, 'game-2d')).toEqual(expected)
    const types = JSON.stringify(workspaceStateOf(withComposition(parseScript(source), 'game-2d')))
    expect(types).toContain('"FN":"max"')
  })

  test('2. nome vazio fica vazio (o servidor recusa), sem virar um nome padrão', async () => {
    const source = `${CONFIGURE}\nmp.rules.defineShared({ id: "", scope: "public", valueType: { kind: "number", minimum: 0, maximum: 9 }, initialValue: 0 });`
    await rejected(source)
    const back = throughBlocks(source)
    expect(back).toContain('id: ""')
    expect(back).not.toContain('placar')
    await rejected(back)
  })

  test('3. efeito `null` não some da lista', async () => {
    const source = `${CONFIGURE}\n${actionWith('effects: [null]')}`
    await rejected(source)
    const back = throughBlocks(source)
    expect(back).toContain('effects: [null]')
    await rejected(back)
  })

  test('4. campo que o código não tinha passa a valer quando a criança mexe nele', () => {
    const source = `${CONFIGURE}\nmp.rules.action({ id: "pegar", allowedRoles: ["player"], phaseIds: [], arguments: [], when: { kind: "literal", value: true } });`
    const parsed = withComposition(parseScript(source), 'game-2d')
    const state = workspaceStateOf(parsed)
    const untouched = withWorkspace((workspace) => {
      Blockly.serialization.workspaces.load(state, workspace)
      return generateScript(irFromWorkspace(workspace, 'game-2d'))
    })
    expect(untouched).not.toContain('trigger:')
    expect(untouched).not.toContain('effects:')
    const edited = withWorkspace((workspace) => {
      Blockly.serialization.workspaces.load(state, workspace)
      const rule = workspace
        .getAllBlocks(false)
        .find((block) => block.type === 'multiplayer_define_action_rule')
      if (!rule) throw new Error('regra ausente')
      rule.setFieldValue('tick', 'TRIGGER')
      connectStatement(rule, 'EFFECTS', workspace.newBlock('multiplayer_start_round'))
      return generateScript(irFromWorkspace(workspace, 'game-2d'))
    })
    expect(edited).toContain('trigger: "tick"')
    expect(edited).toContain('effects: [mp.rules.startRound()]')
  })

  test('5. constantes usadas pelas constantes da regra também ficam no nível principal', async () => {
    const configuration = JSON.stringify({
      ...fixtureConfiguration(cooperative),
      compilerVersion: '__VERSAO__',
    }).replace('"__VERSAO__"', 'VERSAO')
    const source = `const VERSAO = "1.0.0";\nconst CONF = ${configuration};\nmp.rules.configure(CONF);\n${actionWith('effects: []')}`
    const expected = await rulesBytesOf(source, 'game-2d')
    const bridge = generateScript(withComposition(parseScript(source), 'game-2d'))
    expect(bridge.indexOf('const VERSAO')).toBeLessThan(bridge.indexOf('__szProjectRun'))
    expect(await rulesBytesOf(bridge, 'game-2d')).toEqual(expected)
    expect(await rulesBytesOf(throughBlocks(source), 'game-2d')).toEqual(expected)
  })

  test('6. chave de objeto da regra não confunde uma constante local de mesmo nome', () => {
    const source = `mp.rules.configure({ mode: "cooperative", teams: [] });\nconst mode = 3;\nconsole.log(mode);`
    const statements = statementsOf(withComposition(parseScript(source), 'game-2d'))
    const declarations = statements.filter((statement) => statement.type === 'mp:declaration')
    expect(declarations).toHaveLength(1)
  })

  test('7. regra escrita dentro do envelope continua dentro (e recusada) depois da Ponte', async () => {
    const generated = generateScript(withComposition(parseScript(CONFIGURE), 'game-2d'))
    const inside = generated.replace(
      '// Ao iniciar',
      `// Ao iniciar\n  ${actionWith('effects: []')}`,
    )
    expect(inside).not.toBe(generated)
    await rejected(inside)
    const again = generateScript(withComposition(parseScript(inside), 'game-2d'))
    expect(again.indexOf('mp.rules.action(')).toBeGreaterThan(again.indexOf('__szProjectRun'))
    await rejected(again)
  })

  test('8. troca de dono, direção e pulo só existem na regra e voltam iguais do código', async () => {
    const binding = multiplayerBlocks.find((block) => block.type === 'multiplayer_bind_player')
    expect(JSON.stringify(binding)).not.toContain('OWNER')
    const controls = multiplayerBlocks.find(
      (block) => block.type === 'multiplayer_use_player_controls',
    )
    expect(JSON.stringify(controls)).not.toContain('AXES')
    const source = `${CONFIGURE}\n${actionWith('effects: [mp.rules.bindPlayer({ player: mp.rules.myPlayer(), target: { kind: "actor", definitionId: "hero" }, ownerPolicy: "transfer-private" })]')}`
    const back = throughBlocks(source)
    expect(back).toContain('ownerPolicy: "transfer-private"')
  })

  test('9. "Para cada jogador" de uma regra recusa comando local', () => {
    setupBlockly()
    const workspace = new Blockly.Workspace(
      new Blockly.Options({ plugins: { connectionChecker: HTMLConnectionChecker } }),
    )
    try {
      const rule = connectStatement(
        frame(workspace, 'molds'),
        'CHILDREN',
        workspace.newBlock('multiplayer_define_action_rule'),
      )
      const each = connectStatement(
        rule,
        'EFFECTS',
        workspace.newBlock('multiplayer_for_each_player'),
      )
      expect(() =>
        connectStatement(each, 'BODY', workspace.newBlock('sz_js_console_log_text')),
      ).toThrow()
      expect(() =>
        connectStatement(each, 'BODY', workspace.newBlock('multiplayer_set_team')),
      ).not.toThrow()
    } finally {
      workspace.dispose()
    }
  })

  test('10. sem motor compatível: aviso nos blocos em vez de quebrar a geração; colar não instala', () => {
    expect(multiplayerCompositionIssue([{ extensionId: 'multiplayer' }])).toBe(
      MULTIPLAYER_COMPOSITION_MESSAGE,
    )
    expect(
      multiplayerCompositionIssue([
        { extensionId: 'world-3d' },
        { extensionId: 'game-3d' },
        { extensionId: 'multiplayer' },
      ]),
    ).toBe(MULTIPLAYER_COMPOSITION_MESSAGE)
    // MP-38: o Mundo 3D oferece o contexto descartável e passa a aceitar o Multiplayer.
    expect(
      multiplayerCompositionIssue([{ extensionId: 'world-3d' }, { extensionId: 'multiplayer' }]),
    ).toBeNull()
    expect(MULTIPLAYER_COMPOSITION_MESSAGE).toContain('Mundo 3D')
    expect(
      multiplayerCompositionIssue([{ extensionId: 'game-2d' }, { extensionId: 'multiplayer' }]),
    ).toBeNull()
    withWorkspace((workspace) => {
      connectStatement(
        frame(workspace, 'events'),
        'CHILDREN',
        workspace.newBlock('multiplayer_when_started'),
      )
      const ir = irFromWorkspace(workspace, 'game-2d')
      expect(applySemanticDiagnostics(workspace, ir)).toBe(true)
      expect(
        applySemanticDiagnostics(workspace, {
          ...ir,
          extensions: [{ extensionId: 'multiplayer' }],
        }),
      ).toBe(false)
    })
    expect(
      requiredExtensionsForBlockState({
        blocks: { blocks: [{ type: 'multiplayer_when_started' }] },
      }),
    ).toEqual([])
  })

  test('11. objeto do aluno chamado mp não vira código do Multiplayer', () => {
    const statements = statementsOf(parseScript('let mp = 1;\nmp.andar(2);'))
    expect(JSON.stringify(statements)).not.toContain('rawJS')
    expect(JSON.stringify(statements)).not.toContain('"mp:')
  })

  test('12. variável comum numa regra não vira o jogador do "Para cada jogador"', async () => {
    const code = withWorkspace((workspace) => {
      const rule = connectStatement(
        frame(workspace, 'molds'),
        'CHILDREN',
        workspace.newBlock('multiplayer_define_action_rule'),
      )
      const each = connectStatement(
        rule,
        'EFFECTS',
        workspace.newBlock('multiplayer_for_each_player'),
      )
      const inside = connectStatement(each, 'BODY', workspace.newBlock('multiplayer_set_team'))
      const iterator = workspace.newBlock('sz_val_variable')
      iterator.setFieldValue('jogador', 'NAME')
      connectValue(inside, 'PLAYER', iterator)
      const outside = connectStatement(each, 'BODY', workspace.newBlock('multiplayer_pass_turn'))
      void outside
      const passTurn = workspace
        .getAllBlocks(false)
        .find((block) => block.type === 'multiplayer_pass_turn')
      if (!passTurn) throw new Error('bloco ausente')
      const other = workspace.newBlock('sz_val_variable')
      other.setFieldValue('pontos', 'NAME')
      connectValue(passTurn, 'PLAYER', other)
      return generateScript(irFromWorkspace(workspace, 'game-2d'))
    })
    expect(code).toContain('player: { kind: "player", source: "iterator", iteratorId: "jogador" }')
    expect(code).toContain('mp.rules.passTurn({ player: pontos })')
  })
})

describe('revisão da MP-29: conferência das correções', () => {
  test('N1. regra colada DEPOIS do envelope continua no nível principal e aceita', async () => {
    const generated = generateScript(withComposition(parseScript(CONFIGURE), 'game-2d'))
    const pasted = `${generated.trimEnd()}\n${actionWith('effects: []')}\n`
    const expected = await rulesBytesOf(pasted, 'game-2d')
    const again = generateScript(withComposition(parseScript(pasted), 'game-2d'))
    expect(again.indexOf('mp.rules.action(')).toBeLessThan(again.indexOf('__szProjectRun'))
    expect(await rulesBytesOf(again, 'game-2d')).toEqual(expected)
  })

  test('N2. trechos removidos pela preparação do parser não deslocam a fronteira', async () => {
    const base = withComposition(parseScript(CONFIGURE), 'game-3d')
    const ir = {
      ...base,
      behavior: {
        ...base.behavior,
        start: [
          {
            type: 'physicsLiteSetup' as const,
            world: 'mundo',
            gravity: { type: 'num' as const, value: -9.8 },
            maxSubSteps: { type: 'num' as const, value: 3 },
          },
        ],
      },
    }
    const generated = generateScript(ir)
    expect(generated.split('\n').length).toBeGreaterThan(100)
    const inside = generated.replace(
      '// Ao iniciar',
      `// Ao iniciar\n  ${actionWith('effects: []')}`,
    )
    expect(inside).not.toBe(generated)
    const statements = statementsOf(withComposition(parseScript(inside), 'game-3d'))
    const actions = statements.filter(
      (statement) =>
        statement.type === 'mp:declaration' && (statement as { op: string }).op === 'action',
    )
    expect(actions).toHaveLength(0)
  })

  test('a linha de fronteira da Ponte nunca sobra, nem com erro de sintaxe', () => {
    const generated = generateScript(withComposition(parseScript(CONFIGURE), 'game-2d'))
    const broken = generated.replace('// Ao iniciar', '// Ao iniciar\n  let = ;')
    const result = parseProjectFilesFromParts({ html: [], cssSource: '', jsSource: broken })
    expect(JSON.stringify(result.ir)).not.toContain('__szMultiplayerNivelPrincipal')
  })

  test('N4. projeto com o motor instalado e só blocos Multiplayer gera com o motor', () => {
    const ir = withWorkspace((workspace) => {
      connectStatement(
        frame(workspace, 'events'),
        'CHILDREN',
        workspace.newBlock('multiplayer_when_started'),
      )
      return withComposition(irFromWorkspace(workspace, 'game-2d'), 'game-2d')
    })
    const onlyCompanion = { ...ir, extensions: [{ extensionId: 'multiplayer' }] }
    const completed = withInstalledPrimaryForCompanion(onlyCompanion, [
      { id: 'game-2d' },
      { id: 'multiplayer' },
    ])
    expect(completed.extensions.map((extension) => extension.extensionId)).toEqual([
      'game-2d',
      'multiplayer',
    ])
    expect(multiplayerCompositionIssue(completed.extensions)).toBeNull()
    expect(generateScript(completed)).toContain('SZMultiplayer.attachRun(')
    expect(withInstalledPrimaryForCompanion(onlyCompanion, [{ id: 'multiplayer' }])).toBe(
      onlyCompanion,
    )
  })
})
