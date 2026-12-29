import { describe, expect, test } from 'bun:test'
import {
  canonicalRulesBytes,
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
} from '@sistemazero/core/multiplayer'
import type * as Blockly from 'blockly/core'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { BLOCK_CATALOG, SERVER_BLOCK_CATALOG } from '../../blockly/blockCatalog'
import { getBlockContract, registerBlockContracts } from '../../blockly/blockContracts'
import { PALETTE_PATH_BY_TYPE } from '../../blockly/paletteMap'
import { SZIRV2Schema } from '../../ir'
import {
  NO_PALETTE_TREE_DRIFT,
  NO_TOOLBOX_DRIFT,
  paletteTreeDrift,
  toolboxDrift,
} from '../__tests__/paletteDrift'
import { findExtension, OFFICIAL_CATALOG } from '../index'
import {
  appendStatement,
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
} from './__tests__/harness'
import { MULTIPLAYER_RULE_CONTEXT } from './blockContracts'
import { MULTIPLAYER_STRUCTURAL_BLOCK_TYPES, multiplayerBlocks } from './blocks'
import { MULTIPLAYER_PALETTE } from './toolbox'

const OPERATIONS = Object.keys(MULTIPLAYER_OPERATIONS) as MultiplayerOperationName[]
const typeOf = (op: string) => `multiplayer_${op}`
const definition = (type: string) => {
  const found = multiplayerBlocks.find((block) => block.type === type)
  if (!found) throw new Error(`bloco ausente: ${type}`)
  return found
}

describe('catálogo do complemento Multiplayer', () => {
  test('a paleta oferece exatamente os 31 IDs estáveis do contrato §5.1', () => {
    const visible = multiplayerBlocks.filter((block) => !block.hidden).map((block) => block.type)
    expect(visible.sort()).toEqual(OPERATIONS.map(typeOf).sort())
    expect(OPERATIONS).toHaveLength(31)
    const hidden = multiplayerBlocks.filter((block) => block.hidden).map((block) => block.type)
    expect(hidden.sort()).toEqual([...MULTIPLAYER_STRUCTURAL_BLOCK_TYPES].sort())
  })

  test('cinco subcategorias, cada bloco num lugar só, sem fantasmas', () => {
    expect(MULTIPLAYER_PALETTE.map((family) => family.name)).toEqual([
      '👥 Sala e jogadores',
      '🌐 Mundo compartilhado',
      '🤝 Cooperação',
      '🔄 Turnos',
      '⚡ Ação e competição',
    ])
    const extension = findExtension('multiplayer')
    if (!extension) throw new Error('Multiplayer fora do catálogo oficial')
    expect(paletteTreeDrift(MULTIPLAYER_PALETTE, extension.blockly.blocks)).toEqual(
      NO_PALETTE_TREE_DRIFT,
    )
    expect(toolboxDrift(extension.blockly.toolboxCategory, extension.blockly.blocks)).toEqual(
      NO_TOOLBOX_DRIFT,
    )
  })

  test('cada bloco tem ajuda curta em português, sem travessão, e entra no catálogo do Zappy', () => {
    for (const block of multiplayerBlocks) {
      expect(block.tooltip?.length ?? 0, block.type).toBeGreaterThan(20)
      expect(block.tooltip?.length ?? 0, block.type).toBeLessThanOrEqual(220)
      expect(JSON.stringify(block), block.type).not.toMatch(/[—–]/u)
    }
    for (const op of OPERATIONS) {
      const type = typeOf(op)
      expect(
        BLOCK_CATALOG.some((entry) => entry.type === type),
        type,
      ).toBe(true)
      const server = SERVER_BLOCK_CATALOG.find((entry) => entry.type === type)
      expect(server?.extension, type).toBe('multiplayer')
      expect(PALETTE_PATH_BY_TYPE.get(type)?.[0], type).toBe('Multiplayer')
    }
  })

  test('complemento oculto, sem permissão de rede e na versão exigida pelo compilador', () => {
    const extension = OFFICIAL_CATALOG.find((item) => item.manifest.id === 'multiplayer')
    expect(extension?.catalogVisibility).toBe('unlisted')
    expect(extension?.manifest.role).toBe('companion')
    expect(extension?.manifest.version).toBe('1.0.0')
    expect(extension?.manifest.permissions).toEqual([])
    expect(extension?.runtime.lifecycle).toMatchObject({ target: 'multiplayer' })
  })

  test('contratos separam regra do servidor, efeito de regra e apresentação local', () => {
    registerBlockContracts(multiplayerBlocks)
    for (const op of OPERATIONS) {
      const contract = getBlockContract(typeOf(op))
      const kind = MULTIPLAYER_OPERATIONS[op]
      const placement = contract?.placement
      if (kind === 'declaration') expect(placement?.root, op).toEqual(['molds'])
      if (kind === 'presentation-event') expect(placement?.role, op).toBe('event')
      if (kind === 'request' || op === 'follow_player') {
        expect(placement?.forbiddenNested, op).toContain(MULTIPLAYER_RULE_CONTEXT)
      }
      if (kind === 'effect') expect(placement?.nested, op).toContain(MULTIPLAYER_RULE_CONTEXT)
      if (
        kind === 'effect' &&
        !['for_each_player', 'bind_player', 'use_player_controls'].includes(op)
      ) {
        expect(placement?.root, op).toEqual([])
        expect(placement?.nested, op).toEqual([MULTIPLAYER_RULE_CONTEXT])
      }
    }
    expect(getBlockContract('multiplayer_define_action_rule')?.bodyContext).toBe(
      MULTIPLAYER_RULE_CONTEXT,
    )
  })
})

// ------------------------------------------------------------------ auditoria por bloco

type Context = 'local' | 'rule'

function contextsFor(op: MultiplayerOperationName): Context[] {
  const kind = MULTIPLAYER_OPERATIONS[op]
  if (kind === 'expression') return ['local', 'rule']
  if (op === 'for_each_player' || op === 'bind_player' || op === 'use_player_controls')
    return ['local', 'rule']
  if (kind === 'effect') return ['rule']
  return ['local']
}

/** Monta o bloco com os valores padrão no lugar que o contrato permite. */
function placeBlock(workspace: Blockly.Workspace, op: MultiplayerOperationName, context: Context) {
  const type = typeOf(op)
  const kind = MULTIPLAYER_OPERATIONS[op]
  const output = Boolean(definition(type).output !== undefined)
  if (context === 'rule') {
    const rule = connectStatement(
      frame(workspace, 'molds'),
      'CHILDREN',
      workspace.newBlock('multiplayer_define_action_rule'),
    )
    if (output) connectValue(rule, 'WHEN', workspace.newBlock(type))
    else connectStatement(rule, 'EFFECTS', workspace.newBlock(type))
    return
  }
  if (kind === 'declaration') {
    connectStatement(frame(workspace, 'molds'), 'CHILDREN', workspace.newBlock(type))
    return
  }
  if (kind === 'presentation-event') {
    connectStatement(frame(workspace, 'events'), 'CHILDREN', workspace.newBlock(type))
    return
  }
  if (output) {
    const log = connectStatement(
      frame(workspace, 'start'),
      'CHILDREN',
      workspace.newBlock('sz_js_console_log_value'),
    )
    connectValue(log, 'VALUE', workspace.newBlock(type))
    return
  }
  connectStatement(frame(workspace, 'start'), 'CHILDREN', workspace.newBlock(type))
}

describe('auditoria por bloco: bloco → IR → código → IR → bloco', () => {
  for (const op of OPERATIONS) {
    for (const context of contextsFor(op)) {
      test(`${typeOf(op)} (${context === 'rule' ? 'na regra' : 'na tela'})`, () => {
        setupBlockly()
        const ir = withWorkspace((workspace) => {
          placeBlock(workspace, op, context)
          return irFromWorkspace(workspace, 'game-2d')
        })
        expect(SZIRV2Schema.safeParse(ir).success).toBe(true)
        const statements = statementsOf(ir)
        expect(JSON.stringify(statements)).not.toContain('"rawJS"')
        const declared = JSON.stringify(statements)
        if (context === 'rule') {
          expect(statements[0]?.type).toBe('mp:declaration')
          expect(declared).toContain(`"op":"${op}"`)
        } else {
          expect(declared).toMatch(/"type":"mp:(?:declaration|on|call|expr)"/)
        }
        const code = generateScript(ir)
        expect(code).toContain('mp.')
        const parsed = withComposition(parseScript(code), 'game-2d')
        expect(statementsOf(parsed)).toEqual(statements)
        const back = irThroughBlocks(parsed, 'game-2d')
        expect(statementsOf(back)).toEqual(statements)
        expect(generateScript(back)).toBe(code)
      })
    }
  }

  test('declarações saem no nível principal, antes do envelope da partida', () => {
    const ir = withWorkspace((workspace) => {
      placeBlock(workspace, 'define_shared', 'local')
      placeBlock(workspace, 'when_started', 'local')
      return irFromWorkspace(workspace, 'game-2d')
    })
    const code = generateScript(ir)
    const declaration = code.indexOf('mp.rules.defineShared(')
    const envelope = code.indexOf('SZGame2D.onStart(function __szProjectRun()')
    expect(declaration).toBeGreaterThan(-1)
    expect(envelope).toBeGreaterThan(declaration)
    expect(code).toContain('SZMultiplayer.attachRun(')
    expect(code.indexOf('mp.whenStarted(')).toBeGreaterThan(envelope)
  })
})

// ------------------------------------------------------------------ projeto montado em blocos

/** Uma coleta em equipe montada só com blocos, sobre a configuração da fixture cooperativa. */
function authoredCooperativeProject(workspace: Blockly.Workspace): void {
  const configuration = fixtureConfiguration(cooperative)
  const teamId = (configuration.teams as { id: string }[])[0]?.id ?? 'familia'
  const molds = frame(workspace, 'molds')

  const configure = connectStatement(molds, 'CHILDREN', workspace.newBlock('multiplayer_configure'))
  configure.data = JSON.stringify({ mp: 1, value: jsonToRuleLit(configuration) })

  const shared = appendStatement(configure, workspace.newBlock('multiplayer_define_shared'))
  shared.setFieldValue('bonus', 'ID')
  const initial = workspace.newBlock('sz_val_number')
  initial.setFieldValue(0, 'NUM')
  connectValue(shared, 'INITIAL', initial)

  const objective = appendStatement(shared, workspace.newBlock('multiplayer_define_objective'))
  objective.setFieldValue('missao', 'ID')
  objective.setFieldValue(5, 'TARGET')

  const rule = appendStatement(objective, workspace.newBlock('multiplayer_define_action_rule'))
  rule.setFieldValue('dar-bonus', 'ID')
  rule.setFieldValue('input', 'TRIGGER')
  const compare = connectValue(rule, 'WHEN', workspace.newBlock('sz_val_compare'))
  compare.setFieldValue('<', 'OP')
  const current = workspace.newBlock('multiplayer_shared_value')
  current.setFieldValue('bonus', 'FIELD')
  connectValue(compare, 'LEFT', current)
  const limit = workspace.newBlock('sz_val_number')
  limit.setFieldValue(10, 'NUM')
  connectValue(compare, 'RIGHT', limit)

  const setShared = connectStatement(rule, 'EFFECTS', workspace.newBlock('multiplayer_set_shared'))
  setShared.setFieldValue('bonus', 'FIELD')
  const plus = connectValue(setShared, 'VALUE', workspace.newBlock('sz_math_arithmetic'))
  plus.setFieldValue('+', 'OP')
  const again = workspace.newBlock('multiplayer_shared_value')
  again.setFieldValue('bonus', 'FIELD')
  connectValue(plus, 'A', again)
  const one = workspace.newBlock('sz_val_number')
  one.setFieldValue(1, 'NUM')
  connectValue(plus, 'B', one)

  const point = appendStatement(setShared, workspace.newBlock('multiplayer_confirm_point'))
  point.setFieldValue(teamId, 'TEAM')
  const pointValue = workspace.newBlock('sz_val_number')
  pointValue.setFieldValue(1, 'NUM')
  connectValue(point, 'VALUE', pointValue)

  const events = frame(workspace, 'events')
  const joined = connectStatement(
    events,
    'CHILDREN',
    workspace.newBlock('multiplayer_when_player_joined'),
  )
  const request = connectStatement(joined, 'BODY', workspace.newBlock('multiplayer_request_action'))
  request.setFieldValue('dar-bonus', 'ACTION')
  const changed = appendStatement(joined, workspace.newBlock('multiplayer_when_shared_changed'))
  changed.setFieldValue('bonus', 'FIELD')
  connectStatement(changed, 'BODY', workspace.newBlock('multiplayer_follow_player'))
}

function jsonToRuleLit(value: unknown): unknown {
  if (value === null) return { t: 'null' }
  if (typeof value === 'string') return { t: 'str', v: value }
  if (typeof value === 'number') return { t: 'num', v: value }
  if (typeof value === 'boolean') return { t: 'bool', v: value }
  if (Array.isArray(value)) return { t: 'arr', items: value.map(jsonToRuleLit) }
  return {
    t: 'obj',
    entries: Object.entries(value as Record<string, unknown>).map(([key, item]) => ({
      key,
      value: jsonToRuleLit(item),
    })),
  }
}

describe('projeto montado em blocos (cooperação)', () => {
  test('blocos → código compila, e ida e volta pela Ponte mantém os bytes das regras', async () => {
    const ir = withWorkspace((workspace) => {
      authoredCooperativeProject(workspace)
      return irFromWorkspace(workspace, 'game-2d')
    })
    expect(SZIRV2Schema.safeParse(ir).success).toBe(true)
    const fromBlocks = generateScript(ir)
    const blocksBytes = await rulesBytesOf(fromBlocks, 'game-2d', 'blocks')
    const result = await compileScript(fromBlocks, 'game-2d', 'blocks')
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    const action = result.rules.actions.find((item) => item.id === 'dar-bonus')
    expect(action?.condition).toEqual({
      kind: 'binary',
      op: 'lt',
      left: { kind: 'global', fieldId: 'bonus' },
      right: { kind: 'literal', value: 10 },
    })
    expect(action?.effects.map((effect) => effect.kind)).toEqual(['set-global', 'score'])
    expect(result.rules.globals.some((field) => field.id === 'bonus')).toBe(true)
    expect(result.rules.objectives.some((item) => item.id === 'missao')).toBe(true)

    const parsed = withComposition(parseScript(fromBlocks), 'game-2d')
    expect(statementsOf(parsed)).toEqual(statementsOf(ir))
    const back = irThroughBlocks(parsed, 'game-2d')
    expect(statementsOf(back)).toEqual(statementsOf(ir))
    const again = generateScript(back)
    expect(again).toBe(fromBlocks)
    expect(await rulesBytesOf(again, 'game-2d', 'bridge')).toEqual(blocksBytes)
    expect(canonicalRulesBytes(result.rules)).toEqual(blocksBytes)
  })
})
