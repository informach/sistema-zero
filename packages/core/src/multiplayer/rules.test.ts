import { expect, test } from 'bun:test'
import hybrid from '../../../multiplayer-sim/tests/fixtures/3d-hybrid.json'
import cards from '../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import cooperative from '../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import race from '../../../multiplayer-sim/tests/fixtures/rules/race-3d.json'
import turtle from '../../../multiplayer-sim/tests/fixtures/rules/turtle.json'
import { sha256Hex } from '../creations/content-fingerprint'
import {
  parseRulesArtifactShape,
  type RuleExpression,
  type RulesArtifact,
} from './rule-bindings.generated'
import { estimateRuleCost } from './rule-budget'
import { canonicalRulesBytes, validateRules } from './rules'

function valid(input: unknown): RulesArtifact {
  const result = validateRules(input)
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
  return result.value
}

test('atribuição de placar usa o orçamento tipado e preserva a fronteira de privacidade', () => {
  const base = valid(cooperative)
  const action = {
    id: 'assign-score',
    trigger: 'started',
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    condition: { kind: 'literal', value: true },
  }
  const withEffect = (kind: string, value: unknown) => ({
    ...base,
    actions: [
      ...base.actions,
      { ...action, effects: [{ kind, teamId: base.teams[0]!.id, value }] },
    ],
  })
  const set = valid(withEffect('set-score', { kind: 'literal', value: 100 }))
  const add = valid(withEffect('score', { kind: 'literal', value: 100 }))
  expect(estimateRuleCost(set)).toEqual(estimateRuleCost(add))
  expect(
    validateRules(
      withEffect('set-score', { kind: 'random', stream: 'private', minimum: 0, maximum: 1 }),
    ).ok,
  ).toBe(false)
  expect(validateRules(withEffect('set-score', { kind: 'literal', value: 1_000_001 })).ok).toBe(
    false,
  )
})

test('hitscan tem direção pública, alcance e intervalo limitados e só existe na fase competitiva', () => {
  const rules = valid(hybrid)
  expect(estimateRuleCost(rules).maxEffectsPerCommand).toBe(2)
  const shot = rules.actions.find((a) => a.id === 'shoot')!
  const policy = shot.effects[0]
  if (policy?.kind !== 'hitscan') throw new Error('fixture inválida')
  const changed = (effect: unknown, phaseIds: readonly string[] = shot.phaseIds) => ({
    ...rules,
    actions: rules.actions.map((a) =>
      a.id === shot.id ? { ...a, phaseIds, effects: [effect] } : a,
    ),
  })
  for (const effect of [
    { ...policy, maxDistance: 1001 },
    { ...policy, cooldownTicks: 0 },
    { ...policy, actorDefinitionId: 'inexistente' },
    { ...policy, targetDefinitionId: 'inexistente' },
    {
      ...policy,
      direction: [
        { kind: 'global', fieldId: 'secret-clock' },
        { kind: 'literal', value: 0 },
        { kind: 'literal', value: 0 },
      ],
    },
  ])
    expect(validateRules(changed(effect)).ok).toBe(false)
  expect(validateRules(changed(policy, [])).ok).toBe(false)
  expect(validateRules(changed(policy, ['turns'])).ok).toBe(false)
})
const literal = (value: boolean): RuleExpression => ({ kind: 'literal', value })
function booleanTree(leaves: number): RuleExpression {
  if (leaves === 1) return literal(true)
  const left = Math.floor(leaves / 2)
  return { kind: 'binary', op: 'and', left: booleanTree(left), right: booleanTree(leaves - left) }
}

test('os quatro vetores completos são válidos sem alterar a fonte', () => {
  for (const source of [turtle, cooperative, cards, race]) {
    const before = structuredClone(source)
    expect(validateRules(source).ok).toBe(true)
    expect(source).toEqual(before)
  }
})

test('estima as operações reais e recusa o tick de 10.001 operações', () => {
  const rules = valid(turtle)
  const heavy = {
    ...rules,
    entities: [{ ...rules.entities[0], maxInstances: 100 }],
    actions: [
      {
        ...rules.actions[0],
        id: 'heavy',
        trigger: 'tick',
        allowedRoles: [],
        arguments: [],
        condition: { kind: 'unary', op: 'not', value: booleanTree(50) },
        effects: [
          {
            kind: 'for-entities',
            iteratorId: 'pens',
            definitionId: 'pen',
            maxIterations: 100,
            body: [{ kind: 'if', condition: booleanTree(50), onTrue: [], onFalse: [] }],
          },
        ],
      },
    ],
  }
  const result = validateRules(heavy)
  const shape = parseRulesArtifactShape(heavy)
  if (!shape.ok) throw new Error('O vetor de custo precisa ter forma válida.')
  expect(estimateRuleCost(shape.value).maxOpsPerTick).toBe(10_001)
  expect(result).toMatchObject({
    ok: false,
    diagnostics: [expect.objectContaining({ code: 'RULES_BUDGET_EXCEEDED' })],
  })
  const good = valid(rules)
  expect(estimateRuleCost(good).maxEntities).toBe(4)
})

test('segredo não vaza pelo controle de fluxo nem pela seleção do destinatário', () => {
  const secret = {
    kind: 'binary',
    op: 'lt',
    left: { kind: 'global', fieldId: 'deck-count' },
    right: { kind: 'literal', value: 20 },
  }
  const automatic = {
    ...cards.actions[0],
    condition: secret,
    effects: [{ kind: 'reaction', choiceId: 1 }],
  }
  expect(validateRules({ ...cards, actions: [automatic] }).ok).toBe(false)
  expect(
    validateRules({
      ...cards,
      actions: [{ ...automatic, condition: { kind: 'reveal', value: secret } }],
    }).ok,
  ).toBe(true)
  const branch = {
    kind: 'if',
    condition: secret,
    onTrue: [{ kind: 'reaction', choiceId: 1 }],
    onFalse: [],
  }
  expect(
    validateRules({ ...cards, actions: [{ ...cards.actions[0], effects: [branch] }] }).ok,
  ).toBe(false)
})

test('jogador lê sua carta e pode copiá-la para seu campo, sem revelá-la ao público', () => {
  const own = {
    kind: 'entity-field',
    target: { kind: 'actor', definitionId: 'hand' },
    fieldId: 'card',
  }
  const action = {
    ...turtle.actions[0],
    arguments: [],
    phaseIds: ['play'],
    effects: [
      {
        kind: 'set-entity',
        target: { kind: 'actor', definitionId: 'hand' },
        fieldId: 'card',
        value: own,
      },
    ],
  }
  expect(validateRules({ ...cards, actions: [action] }).ok).toBe(true)
  expect(
    validateRules({
      ...cards,
      actions: [
        { ...action, effects: [{ ...action.effects[0], value: { kind: 'reveal', value: own } }] },
      ],
    }).ok,
  ).toBe(false)
  const other = { ...own, target: { kind: 'fixed', entityId: 2, generation: 1 } }
  expect(
    validateRules({
      ...cards,
      actions: [{ ...action, effects: [{ ...action.effects[0], value: other }] }],
    }).ok,
  ).toBe(false)
})

test('laço de jogadores não muda o ator da entrada', () => {
  const value = {
    kind: 'entity-field',
    target: { kind: 'actor', definitionId: 'hand' },
    fieldId: 'card',
  }
  const action = {
    ...turtle.actions[0],
    arguments: [],
    effects: [
      {
        kind: 'for-players',
        iteratorId: 'seat',
        maxIterations: 4,
        body: [
          {
            kind: 'set-entity',
            target: {
              kind: 'player',
              definitionId: 'hand',
              player: { kind: 'player', source: 'iterator', iteratorId: 'seat' },
            },
            fieldId: 'card',
            value,
          },
        ],
      },
    ],
  }
  expect(validateRules({ ...cards, actions: [action] }).ok).toBe(false)
})

test('campos privados de destinatários diferentes não se confundem', () => {
  const field = (id: string) => ({
    id,
    scope: 'public',
    valueType: { kind: 'player-ref' },
    initialValue: { kind: 'player-ref', slot: 1 },
  })
  const destination = (id: string) => ({
    kind: 'player',
    definitionId: 'hand',
    player: { kind: 'global', fieldId: id },
  })
  const rules = {
    ...cards,
    globals: [field('recipient-a'), field('recipient-b')],
    actions: [
      {
        ...cards.actions[0],
        effects: [
          {
            kind: 'set-entity',
            target: destination('recipient-a'),
            fieldId: 'card',
            value: { kind: 'entity-field', target: destination('recipient-b'), fieldId: 'card' },
          },
        ],
      },
    ],
  }
  expect(validateRules(rules).ok).toBe(false)
  expect(
    validateRules({
      ...rules,
      actions: [
        {
          ...cards.actions[0],
          effects: [
            {
              kind: 'set-entity',
              target: destination('recipient-a'),
              fieldId: 'card',
              value: { kind: 'entity-field', target: destination('recipient-a'), fieldId: 'card' },
            },
          ],
        },
      ],
    }).ok,
  ).toBe(true)
})

test('referências com geração antiga e tipos incompatíveis não entram no artefato', () => {
  const field = {
    id: 'selected',
    scope: 'public',
    valueType: { kind: 'entity-ref', definitionId: 'pen', ownership: 'any' },
    initialValue: { kind: 'entity-ref', entityId: 1, generation: 2 },
  }
  expect(validateRules({ ...turtle, globals: [field] }).ok).toBe(false)
  expect(
    validateRules({
      ...turtle,
      globals: [{ ...field, initialValue: { ...field.initialValue, generation: 1 } }],
    }).ok,
  ).toBe(true)
  expect(
    validateRules({
      ...cards,
      initialState: { ...cards.initialState, globals: [{ fieldId: 'deck-count', value: true }] },
    }).ok,
  ).toBe(false)
  const bad = {
    ...cards,
    initialState: {
      ...cards.initialState,
      entities: cards.initialState.entities.map((e) => ({
        ...e,
        fields: [{ fieldId: 'card', value: { kind: 'choice', id: 31 } }],
      })),
    },
  }
  expect(validateRules(bad).ok).toBe(false)
})

test('coleção declara o teto real e não pode ocultar duplicação de vínculo', () => {
  const action = {
    ...cards.actions[0],
    effects: [
      {
        kind: 'for-entities',
        iteratorId: 'hands',
        definitionId: 'hand',
        maxIterations: 3,
        body: [],
      },
    ],
  }
  expect(validateRules({ ...cards, actions: [action] }).ok).toBe(false)
  expect(
    validateRules({
      ...cards,
      initialState: {
        ...cards.initialState,
        entities: cards.initialState.entities.map((e) => ({ ...e, ownerSlot: 1 })),
      },
    }).ok,
  ).toBe(false)
  expect(
    validateRules({
      ...cards,
      initialState: {
        ...cards.initialState,
        entities: cards.initialState.entities.map((e) => ({
          ...e,
          ownerSlot: 1,
          playerBinding: false,
        })),
      },
    }).ok,
  ).toBe(true)
})

test('fase híbrida não admite modo ausente nem ciclo incondicional', () => {
  expect(validateRules({ ...race, enabledModes: ['competitive-action'] }).ok).toBe(false)
  const phase = {
    ...turtle.phases[0],
    nextPhaseId: 'play',
    transition: { kind: 'literal', value: true },
  }
  expect(validateRules({ ...turtle, phases: [phase] }).ok).toBe(false)
  const conditional = {
    ...phase,
    transition: {
      kind: 'binary',
      op: 'lt',
      left: { kind: 'literal', value: 10 },
      right: { kind: 'elapsed-ticks' },
    },
  }
  // Ciclo condicional tem no máximo uma transição por tick, sem cascata síncrona.
  expect(validateRules({ ...turtle, phases: [conditional] }).ok).toBe(true)
})

test('geometria e capacidade dinâmica são limitadas mesmo sem instâncias iniciais', () => {
  expect(
    validateRules({
      ...cooperative,
      entities: cooperative.entities.map((e) => ({
        ...e,
        maxInstances: e.bodyKind === 'dynamic' ? 65 : e.maxInstances,
      })),
    }).ok,
  ).toBe(false)
  expect(
    validateRules({ ...race, assets: race.assets.map((a) => ({ ...a, halfExtents: [1, -1, 1] })) })
      .ok,
  ).toBe(false)
  expect(
    validateRules({
      ...turtle,
      initialState: {
        ...turtle.initialState,
        entities: turtle.initialState.entities.map((e) => ({ ...e, position: [0, 0, 1] })),
      },
    }).ok,
  ).toBe(false)
})

test('ordem dos efeitos e dos argumentos posicionais altera os bytes canônicos', () => {
  const first = valid({
    ...turtle,
    actions: [
      {
        ...turtle.actions[0],
        effects: [
          { kind: 'reaction', choiceId: 1 },
          { kind: 'reaction', choiceId: 2 },
        ],
      },
    ],
  })
  const action = first.actions[0]
  if (!action) throw new Error('Fixture sem ação.')
  expect(canonicalRulesBytes(first)).not.toEqual(
    canonicalRulesBytes(
      valid({ ...first, actions: [{ ...action, effects: [...action.effects].reverse() }] }),
    ),
  )
  expect(canonicalRulesBytes(first)).not.toEqual(
    canonicalRulesBytes(
      valid({ ...first, actions: [{ ...action, arguments: [...action.arguments].reverse() }] }),
    ),
  )
})

test('orçamento inclui todos os efeitos de uma coleção mesmo quando o tick é barato', () => {
  const action = {
    ...turtle.actions[0],
    effects: [
      {
        kind: 'for-players',
        iteratorId: 'seat',
        maxIterations: 4,
        body: Array.from({ length: 9 }, () => ({ kind: 'reaction', choiceId: 0 })),
      },
    ],
  }
  const shape = parseRulesArtifactShape({ ...turtle, actions: [action] })
  if (!shape.ok) throw new Error('Fixture malformada.')
  expect(estimateRuleCost(shape.value).maxEffectsPerCommand).toBe(36)
  expect(estimateRuleCost(shape.value).maxOpsPerTick).toBeLessThan(10_000)
  expect(validateRules(shape.value)).toMatchObject({
    ok: false,
    diagnostics: [expect.objectContaining({ code: 'RULES_BUDGET_EXCEEDED' })],
  })
})

test('lote no limite de 32 efeitos por comando é aceito', () => {
  const rules = valid({
    ...turtle,
    actions: [
      {
        ...turtle.actions[0],
        effects: Array.from({ length: 32 }, () => ({ kind: 'reaction', choiceId: 0 })),
      },
    ],
  })
  expect(estimateRuleCost(rules).maxEffectsPerCommand).toBe(32)
})

test('referência de entidade reserva quatro palavras de 16 bits no vetor de uma ação', () => {
  const action = {
    ...turtle.actions[0],
    effects: [],
    arguments: Array.from({ length: 5 }, (_, i) => ({
      id: `entity-${i}`,
      valueType: { kind: 'entity-ref', definitionId: 'pen', ownership: 'actor' },
    })),
  }
  expect(validateRules({ ...turtle, actions: [action] }).ok).toBe(false)
  expect(
    validateRules({ ...turtle, actions: [{ ...action, arguments: action.arguments.slice(0, 4) }] })
      .ok,
  ).toBe(true)
})

test('referências inexistentes, coleção sem teto e chave extra falham fechadas', () => {
  expect(validateRules({ ...cooperative, initialPhaseId: 'absent' }).ok).toBe(false)
  expect(
    validateRules({
      ...turtle,
      actions: [
        {
          ...turtle.actions[0],
          effects: [{ kind: 'for-entities', definitionId: 'pen', iteratorId: 'p', body: [] }],
        },
      ],
    }).ok,
  ).toBe(false)
  expect(validateRules({ ...turtle, eval: 'window.secret' }).ok).toBe(false)
})

test('recursão de objeto, expressão profunda e propriedade executável não são avaliadas', () => {
  const circular: Record<string, unknown> = { ...turtle }
  circular.circular = circular
  expect(validateRules(circular).ok).toBe(false)
  let called = false
  const withGetter = { ...turtle }
  Object.defineProperty(withGetter, 'actions', {
    enumerable: true,
    get() {
      called = true
      return []
    },
  })
  expect(validateRules(withGetter).ok).toBe(false)
  expect(called).toBe(false)
  let expression: RuleExpression = literal(true)
  for (let i = 0; i < 17; i++) expression = { kind: 'unary', op: 'not', value: expression }
  expect(
    validateRules({ ...turtle, actions: [{ ...turtle.actions[0], condition: expression }] }).ok,
  ).toBe(false)
})

test('entrada não escreve no campo privado de outro jogador', () => {
  const rules = {
    ...cards,
    actions: [
      {
        ...turtle.actions[0],
        arguments: [],
        effects: [
          {
            kind: 'set-entity',
            target: { kind: 'fixed', entityId: 2, generation: 1 },
            fieldId: 'card',
            value: { kind: 'literal', value: { kind: 'choice', id: 3 } },
          },
        ],
      },
    ],
  }
  expect(validateRules(rules)).toMatchObject({
    ok: false,
    diagnostics: [expect.objectContaining({ code: 'RULES_INVALID' })],
  })
})

test('valor privado não alcança efeito público sem revelação explícita automática', () => {
  const effect = {
    kind: 'score',
    teamId: 'family',
    value: { kind: 'global', fieldId: 'deck-count' },
  }
  expect(
    validateRules({ ...cards, actions: [{ ...cards.actions[0], effects: [effect] }] }).ok,
  ).toBe(false)
  expect(
    validateRules({
      ...cards,
      actions: [
        {
          ...cards.actions[0],
          effects: [{ ...effect, value: { kind: 'reveal', value: effect.value } }],
        },
      ],
    }).ok,
  ).toBe(true)
})

test('canonicalização respeita efeitos e torna definições independentes da ordem', async () => {
  const rules = valid(race)
  const shuffled = valid({
    ...rules,
    entities: [...rules.entities].reverse(),
    actions: [...rules.actions].reverse(),
  })
  expect(canonicalRulesBytes(rules)).toEqual(canonicalRulesBytes(shuffled))
  const changed = valid({ ...rules, compilerVersion: '1.0.1' })
  const hash = (value: RulesArtifact) =>
    sha256Hex(new TextDecoder().decode(canonicalRulesBytes(value)))
  expect(await hash(rules)).not.toBe(await hash(changed))
  expect(validateRules({ ...rules, abiVersion: 2 }).ok).toBe(false)
})

test('consultas de equipes, objetivos e rodada são tipadas e exigem referências existentes', () => {
  const rules = {
    ...cards,
    objectives: [{ id: 'goal', target: 3, initialProgress: 0 }],
    actions: [
      {
        ...cards.actions[0],
        effects: [
          {
            kind: 'if',
            condition: {
              kind: 'in-team',
              teamId: 'family',
              player: { kind: 'literal', value: { kind: 'player-ref', slot: 1 } },
            },
            onTrue: [
              { kind: 'score', teamId: 'family', value: { kind: 'team-score', teamId: 'family' } },
              {
                kind: 'objective',
                objectiveId: 'goal',
                value: { kind: 'objective-progress', objectiveId: 'goal' },
              },
            ],
            onFalse: [],
          },
          {
            kind: 'if',
            condition: { kind: 'objective-completed', objectiveId: 'goal' },
            onTrue: [{ kind: 'round', operation: 'end' }],
            onFalse: [],
          },
          {
            kind: 'set-team',
            teamId: 'family',
            player: { kind: 'literal', value: { kind: 'player-ref', slot: 2 } },
          },
        ],
      },
    ],
  }
  expect(validateRules(rules).ok).toBe(true)
  expect(validateRules({ ...rules, objectives: [] }).ok).toBe(false)
  expect(validateRules({ ...rules, teams: [] }).ok).toBe(false)
  expect(
    validateRules({
      ...cards,
      teams: [...cards.teams, { id: 'other', players: [1], initialScore: 0 }],
    }).ok,
  ).toBe(false)
})

test('a física declarada não permite velocidade de controle maior que o teto do corpo', () => {
  const rules = valid(turtle)
  const definition = rules.entities[0]
  if (!definition) throw new Error('Template ausente.')
  expect(
    validateRules({
      ...rules,
      entities: [
        {
          ...definition,
          physics: { ...definition.physics, moveSpeed: definition.physics.maxSpeed + 1 },
        },
      ],
    }).ok,
  ).toBe(false)
  expect(
    validateRules({
      ...rules,
      entities: [
        {
          ...definition,
          physics: { ...definition.physics, jumpSpeed: definition.physics.maxSpeed + 1 },
        },
      ],
    }).ok,
  ).toBe(false)
})

test('reserva geometria pelo máximo de instâncias, antes de alocar um mundo irrecuperável', () => {
  const source = {
    ...cards,
    dimension: '3d',
    entities: [
      {
        id: 'terrain',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 15,
        fields: [],
        physics: cards.entities[0]!.physics,
        colliders: [
          { id: 'shape', assetId: 'terrain-shape', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        ],
      },
    ],
    actions: [],
    initialState: { entities: [], globals: [] },
    assets: [
      {
        kind: 'heightfield',
        id: 'terrain-shape',
        rows: 65,
        columns: 65,
        heights: Array.from({ length: 4225 }, () => 0),
        scale: [16, 1, 16],
      },
    ],
  }
  expect(validateRules(source).ok).toBe(true)
  const tooLarge = { ...source, entities: source.entities.map((e) => ({ ...e, maxInstances: 16 })) }
  expect(validateRules(tooLarge)).toMatchObject({
    ok: false,
    diagnostics: [{ code: 'RULES_BUDGET_EXCEEDED' }],
  })
  expect(
    validateRules({
      ...source,
      entities: source.entities.map((e) => ({ ...e, maxInstances: 1, bodyKind: 'dynamic' })),
    }).ok,
  ).toBe(false)
})

test('poses dos colisores são independentes e não aceitam orientação ou escala degeneradas', () => {
  const base = valid(cooperative)
  const definition = base.entities[0]!,
    collider = definition.colliders[0]!
  expect(
    validateRules({
      ...base,
      entities: [
        { ...definition, colliders: [{ ...collider, rotation: [0, 0, 0, 0] }] },
        ...base.entities.slice(1),
      ],
    }).ok,
  ).toBe(false)
  expect(
    validateRules({
      ...base,
      entities: [
        { ...definition, colliders: [{ ...collider, position: [0, 0, 1] }] },
        ...base.entities.slice(1),
      ],
    }).ok,
  ).toBe(false)
  const tiny = { ...base, assets: [{ kind: 'box', id: 'round', halfExtents: [1e-300, 1, 0] }] }
  expect(validateRules(tiny).ok).toBe(false)
})
