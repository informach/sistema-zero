import { describe, expect, test } from 'bun:test'
import {
  MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS,
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
} from '@sistemazero/core/multiplayer'
import * as Blockly from 'blockly/core'
import { multiplayerBlocks } from '../../../official-extensions/multiplayer/blocks'
import { MULTIPLAYER_PALETTE } from '../../../official-extensions/multiplayer/toolbox'
import { orderPythonAuthoringCodecs } from '../../blocks/authoring'
import { registerPythonBlocks } from '../../blocks/blockly'
import { pythonSemanticTree } from '../../blocks/nodes'
import { PYTHON_PALETTE_GROUPS, pythonCategoryLabel } from '../../blocks/paletteGroups'
import { pythonToolboxCategories } from '../../blocks/paletteToolbox'
import { describePythonCatalog, sortPythonCatalog } from '../../blocks/selection'
import { PYTHON_PYGAME_CODECS } from '../pygame/catalog'
import { codecsFor, throughBlocks, visualSummary } from './__tests__/harness'
import {
  PYTHON_MULTIPLAYER_CODECS,
  PYTHON_MULTIPLAYER_PALETTE,
  pythonMultiplayerOperation,
} from './catalog'

const OPERATIONS = Object.keys(MULTIPLAYER_OPERATIONS) as MultiplayerOperationName[]

describe('catálogo Python do Multiplayer', () => {
  test('as 31 operações do contrato têm bloco Python, com o mesmo papel do JavaScript', () => {
    const covered = new Set(
      PYTHON_MULTIPLAYER_CODECS.map((codec) => pythonMultiplayerOperation(codec.id)).filter(
        Boolean,
      ),
    )
    expect([...covered].sort()).toEqual([...OPERATIONS].sort())
    for (const codec of PYTHON_MULTIPLAYER_CODECS) {
      const op = pythonMultiplayerOperation(codec.id)
      if (!op) continue
      const kind = MULTIPLAYER_OPERATIONS[op]
      const inRule = codec.id.startsWith('sz_py_multiplayer_rules_')
      if (inRule) expect(['expression', 'effect'], codec.id).toContain(kind)
      // Na tela não existe efeito de regra: só a ponte local (associar, controles, enumerar).
      if (!inRule && kind === 'effect')
        expect(MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS, codec.id).toContain(op)
    }
  })

  test('ids próprios do Python, dono Multiplayer, ajuda em português e grupo da paleta', () => {
    const javascript = new Set(multiplayerBlocks.map((block) => block.type))
    const categories = new Set(
      PYTHON_PALETTE_GROUPS.multiplayer.categories.map(([category]) => category),
    )
    const ids = PYTHON_MULTIPLAYER_CODECS.map((codec) => codec.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const codec of PYTHON_MULTIPLAYER_CODECS) {
      expect(codec.id.startsWith('sz_py_multiplayer_'), codec.id).toBe(true)
      expect(javascript.has(codec.id), codec.id).toBe(false)
      expect(codec.owner).toBe('multiplayer')
      expect(categories.has(codec.category), codec.id).toBe(true)
      expect(codec.help.length, codec.id).toBeGreaterThan(20)
      expect(codec.help.length, codec.id).toBeLessThanOrEqual(220)
      expect(`${codec.title} ${codec.help}`, codec.id).not.toMatch(/[—–]/u)
    }
    expect(() => describePythonCatalog(codecsFor('python-pygame'))).not.toThrow()
  })

  test('os valores da regra se explicam em palavras, sem mostrar o dicionário do código', () => {
    const values = PYTHON_MULTIPLAYER_CODECS.filter((codec) => codec.match?.kinds?.includes('Dict'))
    expect(values.map((codec) => codec.id).sort()).toEqual([
      'sz_py_multiplayer_rule_binary',
      'sz_py_multiplayer_rule_iterator_player',
      'sz_py_multiplayer_rule_literal',
      'sz_py_multiplayer_rule_not',
    ])
    registerPythonBlocks(PYTHON_MULTIPLAYER_CODECS)
    const workspace = new Blockly.Workspace()
    try {
      for (const codec of values) {
        const shape = codec.decode(codec.defaultNode())!
        const tooltip = String(workspace.newBlock(codec.id).getTooltip())
        const shown = [
          codec.title,
          tooltip,
          ...shape.fields.map((field) => field.label),
          ...shape.inputs.map((input) => input.label),
        ].join(' ')
        expect(tooltip, codec.id).toContain('Por exemplo: ')
        expect(shown, codec.id).not.toMatch(/Python:|[{}—–]|\b(?:kind|literal|binary|unary|op)\b/u)
      }
      // Os outros blocos continuam mostrando o código que escrevem.
      const player = workspace.newBlock('sz_py_multiplayer_my_player').getTooltip()
      expect(String(player)).toContain('Python: sz.my_player()')
    } finally {
      workspace.dispose()
    }
  })

  test('cada bloco abre do seu modelo e volta à mesma árvore', () => {
    registerPythonBlocks(PYTHON_MULTIPLAYER_CODECS)
    const workspace = new Blockly.Workspace()
    try {
      for (const codec of PYTHON_MULTIPLAYER_CODECS) {
        const template = codec.defaultNode()
        const shape = codec.decode(template)
        expect(shape, codec.id).toBeDefined()
        if (!shape) continue
        expect(pythonSemanticTree(codec.encode(shape)), codec.id).toEqual(
          pythonSemanticTree(template),
        )
        expect(workspace.newBlock(codec.id).type).toBe(codec.id)
      }
    } finally {
      workspace.dispose()
    }
  })

  test('sem o complemento, a ordem dos codecs do motor (e os recibos) não muda', () => {
    expect(codecsFor('python-pygame', false).map((codec) => codec.id)).toEqual(
      orderPythonAuthoringCodecs(PYTHON_PYGAME_CODECS, []).map((codec) => codec.id),
    )
    const withMultiplayer = codecsFor('python-pygame').map((codec) => codec.id)
    expect(withMultiplayer.slice(0, PYTHON_MULTIPLAYER_CODECS.length)).toEqual(
      PYTHON_MULTIPLAYER_CODECS.map((codec) => codec.id),
    )
  })
})

// ------------------------------------------------------------------ a mesma paleta do JavaScript

const codecById = new Map(PYTHON_MULTIPLAYER_CODECS.map((codec) => [codec.id, codec]))
const visible = PYTHON_MULTIPLAYER_CODECS.filter((codec) => !codec.hidden)
const screenId = (op: string) => `sz_py_multiplayer_${op}`
const ruleId = (op: string) => `sz_py_multiplayer_rules_${op}`
/** As operações que rodam na tela E na regra: no Python, a forma na regra é outra linha. */
const BOTH_PLACES = OPERATIONS.filter(
  (op) => codecById.has(screenId(op)) && codecById.has(ruleId(op)),
)
/** O bloco principal de cada operação: a forma da tela quando existe (o JavaScript mostra essa). */
const mainId = (op: string) => (codecById.has(screenId(op)) ? screenId(op) : ruleId(op))
const VALUE_PIECES = [
  'sz_py_multiplayer_rule_iterator_player',
  'sz_py_multiplayer_rule_literal',
  'sz_py_multiplayer_rule_binary',
  'sz_py_multiplayer_rule_not',
]
const withoutIcon = (name: string) => name.replace(/^\S+\s/u, '')

describe('a paleta Python do Multiplayer é a do JavaScript', () => {
  test('as mesmas cinco subcategorias, com os mesmos ícones, e as seções do JavaScript', () => {
    const javascript = MULTIPLAYER_PALETTE.map((family) => family.name)
    expect(javascript).toHaveLength(5)
    expect(
      PYTHON_PALETTE_GROUPS.multiplayer.categories.map(([name]) =>
        pythonCategoryLabel('multiplayer', name),
      ),
    ).toEqual(javascript)
    const pythonNames: string[] = PYTHON_MULTIPLAYER_PALETTE.map((family) => family.name)
    expect(pythonNames).toEqual(javascript.map(withoutIcon))
    for (const [index, family] of MULTIPLAYER_PALETTE.entries()) {
      const python: string[] = PYTHON_MULTIPLAYER_PALETTE[index]!.sections.map(
        (section) => section.name,
      )
      const javascriptSections = family.sections.map((section) => section.name)
      // As seções do JavaScript, na mesma ordem relativa (o Python pode ter a de regras a mais).
      expect(
        python.filter((name) => javascriptSections.includes(name)),
        family.name,
      ).toEqual(javascriptSections)
    }
  })

  test('cada bloco JavaScript tem o bloco Python da mesma operação, no mesmo lugar e ordem', () => {
    for (const [index, family] of MULTIPLAYER_PALETTE.entries()) {
      const python = PYTHON_MULTIPLAYER_PALETTE[index]!
      for (const section of family.sections) {
        const ops = section.types.map((type) => type.slice('multiplayer_'.length))
        const ids = python.sections.find((item) => item.name === section.name)!.ids
        expect(ids.slice(0, ops.length), `${family.name} › ${section.name}`).toEqual(
          ops.map(mainId),
        )
      }
    }
    // Um bloco principal por operação, cada um num lugar só.
    const mains = OPERATIONS.map(mainId)
    expect(new Set(mains).size).toBe(31)
    for (const id of mains) expect(codecById.get(id)?.hidden, id).toBeUndefined()
  })

  test('além dos 31, só a forma na regra e as peças de valor, ao lado do conceito', () => {
    const bothPlaces: string[] = [...BOTH_PLACES]
    expect(bothPlaces.sort()).toEqual(
      [
        'bind_player',
        'current_player',
        'for_each_player',
        'is_connected',
        'is_my_turn',
        'my_player',
        'player_count',
        'shared_value',
        'team_score',
        'use_player_controls',
      ].sort(),
    )
    const mains = new Set(OPERATIONS.map(mainId))
    const extras = visible.filter((codec) => !mains.has(codec.id)).map((codec) => codec.id)
    expect(extras.sort()).toEqual([...BOTH_PLACES.map(ruleId), ...VALUE_PIECES].sort())
    for (const op of BOTH_PLACES) {
      const screen = codecById.get(screenId(op))!
      const rule = codecById.get(ruleId(op))!
      expect(rule.category, op).toBe(screen.category)
      expect(rule.section, op).toBe(
        op === 'for_each_player' ? 'Em todos os jogadores' : 'Regras do servidor',
      )
    }
    for (const id of VALUE_PIECES)
      expect(['Regras do servidor', 'Em todos os jogadores'], id).toContain(
        codecById.get(id)!.section!,
      )
    // Internos: leem documentos e conversões, fora da paleta.
    expect(
      PYTHON_MULTIPLAYER_CODECS.filter((codec) => codec.hidden).map((codec) => codec.id),
    ).toEqual(['sz_py_multiplayer_configure', 'sz_py_multiplayer_define_action_rule_long'])
    // A conta que resulta (não é a meta): 31 principais, 10 formas na regra e 4 peças.
    expect(visible).toHaveLength(45)
    // Todo bloco visível está na árvore, uma vez, e com a categoria e seção dela.
    const placed = PYTHON_MULTIPLAYER_PALETTE.flatMap((family) =>
      family.sections.flatMap((section) =>
        section.ids.map((id) => [id, family.name, section.name] as const),
      ),
    )
    expect(placed.map(([id]) => id)).toEqual(visible.map((codec) => codec.id))
    for (const [id, category, section] of placed)
      expect([codecById.get(id)!.category, codecById.get(id)!.section], id).toEqual([
        category,
        section,
      ])
  })

  test('a forma na regra tem o nome da tela com " (na regra)"; nenhum nome se repete', () => {
    for (const op of BOTH_PLACES) {
      const screen = codecById.get(screenId(op))!
      const rule = codecById.get(ruleId(op))!
      expect(rule.title, op).toBe(`${screen.title} (na regra)`)
      expect(rule.help.startsWith('Dentro de uma regra, '), op).toBe(true)
      expect(screen.help.startsWith('Dentro de uma regra'), op).toBe(false)
    }
    const titles = visible.map((codec) => codec.title)
    expect(new Set(titles).size).toBe(titles.length)
    // O único par que só difere na maiúscula é o do JavaScript: declarar ("Valor compartilhado
    // placar visto por…") e ler ("valor compartilhado placar").
    const lower = new Map<string, string[]>()
    for (const codec of visible) {
      const key = codec.title.toLocaleLowerCase('pt-BR')
      lower.set(key, [...(lower.get(key) ?? []), codec.id])
    }
    expect([...lower.values()].filter((ids) => ids.length > 1)).toEqual([
      ['sz_py_multiplayer_shared_value', 'sz_py_multiplayer_define_shared'],
    ])
    const javascriptTitle = (type: string) =>
      String(multiplayerBlocks.find((block) => block.type === type)?.message0).split(' %')[0]
    expect(javascriptTitle('multiplayer_shared_value')).toBe(
      codecById.get('sz_py_multiplayer_shared_value')!.title,
    )
    expect(javascriptTitle('multiplayer_define_shared')).toBe(
      codecById.get('sz_py_multiplayer_define_shared')!.title,
    )
    for (const codec of visible) {
      expect(codec.title, codec.id).not.toMatch(/^na regra|Valores da regra/u)
      expect(codec.category, codec.id).not.toBe('Valores da regra')
    }
  })

  test('cada bloco tem o mesmo tom do bloco JavaScript da sua subcategoria', () => {
    registerPythonBlocks(PYTHON_MULTIPLAYER_CODECS)
    const workspace = new Blockly.Workspace()
    try {
      const javascriptColour = new Map(
        multiplayerBlocks.map((block) => [block.type, String(block.colour).toLowerCase()]),
      )
      const familyColour = new Map<string, string>()
      for (const codec of visible) {
        const colour = workspace.newBlock(codec.id).getColour().toLowerCase()
        const op = pythonMultiplayerOperation(codec.id)
        if (op) expect(colour, codec.id).toBe(javascriptColour.get(`multiplayer_${op}`)!)
        const known = familyColour.get(codec.category)
        if (known) expect(colour, codec.id).toBe(known)
        familyColour.set(codec.category, colour)
      }
      expect(familyColour.size).toBe(5)
    } finally {
      workspace.dispose()
    }
  })

  test('cada modelo é lido só pelo próprio bloco entre os do Multiplayer', () => {
    for (const codec of PYTHON_MULTIPLAYER_CODECS) {
      const template = codec.defaultNode()
      const readers = PYTHON_MULTIPLAYER_CODECS.filter((other) => other.decode(template))
      expect(
        readers.map((other) => other.id),
        codec.id,
      ).toEqual([codec.id])
    }
  })

  test('na paleta, Multiplayer › subcategoria › seção, como no JavaScript', () => {
    const entries = sortPythonCatalog(
      describePythonCatalog(codecsFor('python-pygame')).filter(
        (entry) => entry.owner === 'multiplayer' && !entry.hidden,
      ),
    )
    const tree = pythonToolboxCategories(entries, (entry) => ({ kind: 'block', type: entry.id }))
    type Node = { name?: string; type?: string; contents?: Node[] }
    const shape = (node: Node): unknown =>
      node.type ?? { [node.name!]: (node.contents ?? []).map(shape) }
    expect((tree as Node[]).map(shape)).toEqual([
      {
        [PYTHON_PALETTE_GROUPS.multiplayer.label]: PYTHON_MULTIPLAYER_PALETTE.map((family) => ({
          [pythonCategoryLabel('multiplayer', family.name)]: family.sections.map((section) => ({
            [section.name]: [...section.ids],
          })),
        })),
      },
    ])
  })
})

/** Cada forma de código e os blocos Multiplayer que ela precisa virar (sem trecho opaco). */
const FORMS: readonly (readonly [string, readonly string[]])[] = [
  ['jogador = sz.my_player()', ['sz_py_multiplayer_my_player']],
  ['total = sz.player_count()', ['sz_py_multiplayer_player_count']],
  ['ligado = sz.is_connected(2)', ['sz_py_multiplayer_is_connected']],
  ['valor = sz.shared_value("placar")', ['sz_py_multiplayer_shared_value']],
  ['pontos = sz.team_score("familia")', ['sz_py_multiplayer_team_score']],
  ['vez = sz.current_player()', ['sz_py_multiplayer_current_player']],
  ['minha = sz.is_my_turn()', ['sz_py_multiplayer_is_my_turn']],
  ['resultado = sz.round_result()', ['sz_py_multiplayer_round_result']],
  // O exemplo do subplano, na forma que o compilador aceita (errata: send_action → request_action).
  ['sz.request_action("collect", [7])', ['sz_py_multiplayer_request_action']],
  ['sz.submit_turn("jogar", [1, 2])', ['sz_py_multiplayer_submit_turn']],
  ['sz.follow_player(heroi)', ['sz_py_multiplayer_follow_player']],
  ['sz.bind_player(heroi, 1)', ['sz_py_multiplayer_bind_player']],
  ['sz.use_player_controls(heroi)', ['sz_py_multiplayer_use_player_controls']],
  [
    'for jogador in sz.for_each_player():\n    print(jogador)',
    ['sz_py_multiplayer_for_each_player'],
  ],
  ['@sz.when_started()\ndef comecou():\n    pass', ['sz_py_multiplayer_when_started']],
  [
    '@sz.when_player_joined()\ndef entrou():\n    print(1)',
    ['sz_py_multiplayer_when_player_joined'],
  ],
  ['@sz.when_player_left()\ndef saiu():\n    pass', ['sz_py_multiplayer_when_player_left']],
  [
    '@sz.when_shared_changed("placar")\ndef mudou():\n    pass',
    ['sz_py_multiplayer_when_shared_changed'],
  ],
  [
    '@sz.when_objective_completed("tesouro")\ndef completou():\n    pass',
    ['sz_py_multiplayer_when_objective_completed'],
  ],
  ['sz.rules.configure({"version": 1, "mode": "cooperative"})', ['sz_py_multiplayer_configure']],
  [
    'sz.rules.define_shared(id="placar", scope="public", valueType={"kind": "number", "minimum": 0, "maximum": 9}, initialValue=0)',
    ['sz_py_multiplayer_define_shared'],
  ],
  [
    'sz.rules.define_objective(id="tesouro", target=10, initialProgress=0)',
    ['sz_py_multiplayer_define_objective'],
  ],
  [
    'sz.rules.define_action_rule(id="b", trigger="tick", allowedRoles=[], phaseIds=[], arguments=[], when={"kind": "literal", "value": True}, effects=[])',
    ['sz_py_multiplayer_define_action_rule_long', 'sz_py_multiplayer_rule_literal'],
  ],
  [
    [
      'sz.rules.action(id="a", trigger="input", allowedRoles=["player"], phaseIds=[], arguments=[],',
      '    when={"kind": "binary", "op": "and", "left": sz.rules.is_my_turn(), "right": {"kind": "unary", "op": "not", "value": sz.rules.is_connected(player=sz.rules.current_player())}},',
      '    effects=[',
      '        sz.rules.for_each_player(iteratorId="j", body=[sz.rules.set_team(teamId="familia", player={"kind": "player", "source": "iterator", "iteratorId": "j"})]),',
      '        sz.rules.bind_player(player=sz.rules.my_player(), target={"kind": "actor", "definitionId": "heroi"}, ownerPolicy="reset"),',
      '        sz.rules.spawn_shared(definitionId="estrela", owner=None, position=[{"kind": "literal", "value": 0}, {"kind": "literal", "value": 0}, {"kind": "literal", "value": 0}], fields=[], bindPlayer=False),',
      '        sz.rules.set_shared(fieldId="placar", value=sz.rules.shared_value(fieldId="placar")),',
      '        sz.rules.set_team_score(teamId="familia", value=sz.rules.team_score(teamId="familia")),',
      '        sz.rules.confirm_point(teamId="familia", value={"kind": "literal", "value": 1}),',
      '        sz.rules.use_player_controls(target={"kind": "actor", "definitionId": "heroi"}, axes=[], jump={"kind": "literal", "value": False}),',
      '        sz.rules.start_round(), sz.rules.pass_turn(player=sz.rules.current_player()), sz.rules.end_round(),',
      '        sz.rules.declare_winner(winner=sz.rules.my_player()),',
      '        {"kind": "binary", "op": "lt", "left": sz.rules.player_count(), "right": {"kind": "literal", "value": 4}},',
      '    ])',
    ].join('\n'),
    [
      'sz_py_multiplayer_define_action_rule',
      'sz_py_multiplayer_rule_binary',
      'sz_py_multiplayer_rules_is_my_turn',
      'sz_py_multiplayer_rule_not',
      'sz_py_multiplayer_rules_is_connected',
      'sz_py_multiplayer_rules_current_player',
      'sz_py_multiplayer_rules_for_each_player',
      'sz_py_multiplayer_rules_set_team',
      'sz_py_multiplayer_rule_iterator_player',
      'sz_py_multiplayer_rules_bind_player',
      'sz_py_multiplayer_rules_my_player',
      'sz_py_multiplayer_rules_spawn_shared',
      'sz_py_multiplayer_rules_set_shared',
      'sz_py_multiplayer_rules_shared_value',
      'sz_py_multiplayer_rules_set_team_score',
      'sz_py_multiplayer_rules_team_score',
      'sz_py_multiplayer_rules_confirm_point',
      'sz_py_multiplayer_rules_use_player_controls',
      'sz_py_multiplayer_rules_start_round',
      'sz_py_multiplayer_rules_pass_turn',
      'sz_py_multiplayer_rules_end_round',
      'sz_py_multiplayer_rules_declare_winner',
      'sz_py_multiplayer_rules_player_count',
    ],
  ],
]

describe('cada forma Python vira o bloco certo e volta igual (analisador real)', () => {
  for (const [source, expected] of FORMS) {
    test(source.split('\n')[0]!, async () => {
      const result = await throughBlocks(source, 'python-pygame')
      expect(result.same).toBe(true)
      const { codecIds, opaque } = visualSummary(result.projection)
      expect(opaque).toEqual([])
      for (const id of expected) expect(codecIds, id).toContain(id)
      // Ponto fixo: o texto renderizado lido de novo dá o mesmo texto.
      const again = await throughBlocks(result.text, 'python-pygame')
      expect(again.text).toBe(result.text)
    })
  }

  test('as 31 operações aparecem nas formas testadas', () => {
    const ops = new Set(
      FORMS.flatMap(([, ids]) => ids)
        .map((id) => pythonMultiplayerOperation(id))
        .filter(Boolean),
    )
    expect([...ops].sort()).toEqual([...OPERATIONS].sort())
  })
})
