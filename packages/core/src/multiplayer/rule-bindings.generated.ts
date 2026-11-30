// Gerado por gen-bindings.ts. Schema f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263; gerador 3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d. Não editar.
import {
  copyRuleWireJson,
  inspectRuleWireShape,
  type RuleShapeContext,
  type RuleShapeResult,
  type RuleWireSchema,
} from './rule-wire'
export const RULES_SCHEMA_HASH = 'f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263'
export const RULES_GENERATOR_HASH =
  '3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d'
export const KERNEL_ABI = {
  version: 1,
  endianness: 'little',
  memoryBytes: 33554432,
  bufferBytes: 2097152,
  exports: [
    ['sz_abi_version', [], 'u32'],
    ['sz_dimension_mask', [], 'u32'],
    ['sz_buffer_ptr', [], 'u32'],
    ['sz_buffer_capacity', [], 'u32'],
    ['sz_init', ['u32'], 'i32'],
    ['sz_step', ['u32'], 'i32'],
    ['sz_export_state', ['u32'], 'i32'],
    ['sz_checkpoint', [], 'i32'],
    ['sz_restore', ['u32'], 'i32'],
    ['sz_output_ptr', [], 'u32'],
    ['sz_output_len', [], 'u32'],
    ['sz_dispose', [], 'i32'],
  ],
} as const
export type ActionArgument = { readonly id: RuleId; readonly valueType: RuleValueType }
export type ActionDefinition = {
  readonly id: RuleId
  readonly trigger: 'input' | 'tick' | 'started' | 'player-joined' | 'player-left' | 'phase-entered'
  readonly allowedRoles: ReadonlyArray<'host' | 'player'>
  readonly phaseIds: ReadonlyArray<RuleId>
  readonly arguments: ReadonlyArray<ActionArgument>
  readonly condition: RuleExpression
  readonly effects: ReadonlyArray<RuleEffect>
}
export type ActorEntityTarget = { readonly kind: 'actor'; readonly definitionId: RuleId }
export type ArgumentEntityTarget = { readonly kind: 'argument'; readonly argumentId: RuleId }
export type ArgumentExpression = { readonly kind: 'argument'; readonly argumentId: RuleId }
export type BinaryExpression = {
  readonly kind: 'binary'
  readonly op:
    | 'add'
    | 'subtract'
    | 'multiply'
    | 'divide'
    | 'modulo'
    | 'min'
    | 'max'
    | 'eq'
    | 'lt'
    | 'lte'
    | 'and'
    | 'or'
  readonly left: RuleExpression
  readonly right: RuleExpression
}
export type BindPlayerEffect = {
  readonly player: RuleExpression
  readonly target: EntityTarget
  readonly kind: 'bind-player'
  readonly ownerPolicy: 'reset' | 'transfer-private'
}
export type BooleanValueType = { readonly kind: 'boolean' }
export type BoxCollisionAsset = {
  readonly kind: 'box'
  readonly id: RuleId
  readonly halfExtents: Vector3
}
export type CapsuleCollisionAsset = {
  readonly kind: 'capsule'
  readonly id: RuleId
  readonly halfHeight: number
  readonly radius: number
}
export type ChoiceOption = { readonly id: number; readonly label: string }
export type ChoiceValue = { readonly kind: 'choice'; readonly id: number }
export type ChoiceValueType = {
  readonly kind: 'choice'
  readonly options: ReadonlyArray<ChoiceOption>
}
export type ChooseExpression = {
  readonly kind: 'choose'
  readonly stream: 'public' | 'private'
  readonly choices: ReadonlyArray<number>
}
export type CollisionAsset =
  | BoxCollisionAsset
  | SphereCollisionAsset
  | CapsuleCollisionAsset
  | ConvexCollisionAsset
  | HeightfieldCollisionAsset
export type ConnectedExpression = { readonly kind: 'connected'; readonly player: RuleExpression }
export type ControlEffect = {
  readonly kind: 'control'
  readonly target: EntityTarget
  readonly axes: ExpressionVector3
  readonly jump: RuleExpression
}
export type ConvexCollisionAsset = {
  readonly kind: 'convex'
  readonly id: RuleId
  readonly vertices: ReadonlyArray<Vector3>
}
export type CountExpression = { readonly kind: 'player-count' }
export type DespawnEffect = { readonly kind: 'despawn'; readonly target: EntityTarget }
export type DistanceExpression = {
  readonly kind: 'distance'
  readonly a: EntityTarget
  readonly b: EntityTarget
}
export type ElapsedExpression = { readonly kind: 'elapsed-ticks' }
export type EntityDefinition = {
  readonly id: RuleId
  readonly owner: 'world' | 'player'
  readonly bodyKind: 'none' | 'static' | 'kinematic' | 'dynamic'
  readonly controller: 'none' | 'drawing' | 'top-down' | 'platformer' | 'vehicle' | 'free-3d'
  readonly maxInstances: number
  readonly fields: ReadonlyArray<SharedFieldDefinition>
  readonly colliderAssetIds: ReadonlyArray<RuleId>
}
export type EntityFieldExpression = {
  readonly kind: 'entity-field'
  readonly target: EntityTarget
  readonly fieldId: RuleId
}
export type EntityInstance = {
  readonly entityId: number
  readonly generation: number
  readonly definitionId: RuleId
  readonly ownerSlot: null | PlayerSlot
  readonly position: Vector3
  readonly rotation: Quaternion
  readonly fields: ReadonlyArray<FieldAssignment>
  readonly playerBinding: boolean
}
export type EntityReferenceType = {
  readonly kind: 'entity-ref'
  readonly definitionId: RuleId
  readonly ownership: 'any' | 'actor'
}
export type EntityReferenceValue = {
  readonly kind: 'entity-ref'
  readonly entityId: number
  readonly generation: number
}
export type EntityStateView = {
  readonly entityId: number
  readonly generation: number
  readonly definitionId: RuleId
  readonly ownerSlot: null | PlayerSlot
  readonly position: Vector3
  readonly rotation: Quaternion
  readonly fields: ReadonlyArray<StateFieldValue>
}
export type EntityTarget =
  | PlayerEntityTarget
  | FixedEntityTarget
  | ActorEntityTarget
  | IteratedEntityTarget
  | ArgumentEntityTarget
export type ExistsExpression = { readonly kind: 'exists'; readonly target: EntityTarget }
export type ExpressionVector3 = readonly [RuleExpression, RuleExpression, RuleExpression]
export type FieldAssignment = { readonly fieldId: RuleId; readonly value: SharedValue }
export type FieldScope = 'public' | 'owner' | 'server'
export const FIELD_SCOPE_VALUES = ['public', 'owner', 'server'] as const
export type FixedEntityTarget = { readonly kind: 'fixed'; readonly entityId: number }
export type ForEntitiesEffect = {
  readonly kind: 'for-entities'
  readonly iteratorId: RuleId
  readonly definitionId: RuleId
  readonly maxIterations: number
  readonly body: ReadonlyArray<RuleEffect>
}
export type ForPlayersEffect = {
  readonly kind: 'for-players'
  readonly iteratorId: RuleId
  readonly maxIterations: 4
  readonly body: ReadonlyArray<RuleEffect>
}
export type GlobalExpression = { readonly kind: 'global'; readonly fieldId: RuleId }
export type HeightfieldCollisionAsset = {
  readonly kind: 'heightfield'
  readonly id: RuleId
  readonly rows: number
  readonly columns: number
  readonly scale: Vector3
  readonly heights: ReadonlyArray<number>
}
export type IfEffect = {
  readonly kind: 'if'
  readonly condition: RuleExpression
  readonly onTrue: ReadonlyArray<RuleEffect>
  readonly onFalse: ReadonlyArray<RuleEffect>
}
export type InitialRuleState = {
  readonly entities: ReadonlyArray<EntityInstance>
  readonly globals: ReadonlyArray<FieldAssignment>
}
export type IteratedEntityTarget = { readonly kind: 'iterated'; readonly iteratorId: RuleId }
export type LiteralExpression = { readonly kind: 'literal'; readonly value: SharedValue }
export type MyTurnExpression = { readonly kind: 'my-turn' }
export type NumberValueType = {
  readonly kind: 'number'
  readonly minimum: number
  readonly maximum: number
}
export type ObjectiveDefinition = {
  readonly id: RuleId
  readonly target: number
  readonly initialProgress: number
}
export type ObjectiveEffect = {
  readonly kind: 'objective'
  readonly objectiveId: RuleId
  readonly value: RuleExpression
}
export type PhaseDefinition = {
  readonly id: RuleId
  readonly mode: RuleMode
  readonly turnDurationTicks: null | number
  readonly joinPolicy: 'lobby-only' | 'safe-checkpoint'
  readonly nextPhaseId: null | RuleId
  readonly transition: RuleExpression
}
export type PhaseEffect = { readonly kind: 'phase'; readonly phaseId: RuleId }
export type PhaseExpression = { readonly kind: 'in-phase'; readonly phaseId: RuleId }
export type PlayerEntityTarget = {
  readonly kind: 'player'
  readonly definitionId: RuleId
  readonly player: RuleExpression
}
export type PlayerExpression = {
  readonly kind: 'player'
  readonly source: 'actor' | 'current-turn' | 'iterator'
  readonly iteratorId: null | RuleId
}
export type PlayerReferenceType = { readonly kind: 'player-ref' }
export type PlayerReferenceValue = { readonly kind: 'player-ref'; readonly slot: PlayerSlot }
export type PlayerSlot = 1 | 2 | 3 | 4
export const PLAYER_SLOT_VALUES = [1, 2, 3, 4] as const
export type PositionExpression = {
  readonly kind: 'position'
  readonly target: EntityTarget
  readonly axis: number
}
export type PrivateState = {
  readonly version: 1
  readonly tick: number
  readonly revision: number
  readonly playerSlot: PlayerSlot
  readonly entities: ReadonlyArray<EntityStateView>
}
export type PublicState = {
  readonly version: 1
  readonly tick: number
  readonly revision: number
  readonly phaseId: RuleId
  readonly mode: RuleMode
  readonly currentPlayer: null | PlayerSlot
  readonly globals: ReadonlyArray<StateFieldValue>
  readonly entities: ReadonlyArray<EntityStateView>
}
export type Quaternion = readonly [number, number, number, number]
export type RandomExpression = {
  readonly kind: 'random'
  readonly stream: 'public' | 'private'
  readonly minimum: number
  readonly maximum: number
}
export type ReactionEffect = { readonly kind: 'reaction'; readonly choiceId: number }
export type ResultEffect = { readonly kind: 'result'; readonly winner: null | RuleExpression }
export type RevealExpression = { readonly kind: 'reveal'; readonly value: RuleExpression }
export type RuleDimension = '2d' | '3d'
export const RULE_DIMENSION_VALUES = ['2d', '3d'] as const
export type RuleEffect =
  | SetGlobalEffect
  | SetEntityEffect
  | SpawnEffect
  | DespawnEffect
  | TransformEffect
  | ControlEffect
  | ScoreEffect
  | ObjectiveEffect
  | TurnEffect
  | PhaseEffect
  | ResultEffect
  | ReactionEffect
  | IfEffect
  | ForPlayersEffect
  | ForEntitiesEffect
  | BindPlayerEffect
export type RuleExpression =
  | ChooseExpression
  | LiteralExpression
  | BinaryExpression
  | UnaryExpression
  | GlobalExpression
  | EntityFieldExpression
  | ArgumentExpression
  | RandomExpression
  | PlayerExpression
  | ExistsExpression
  | PositionExpression
  | DistanceExpression
  | PhaseExpression
  | MyTurnExpression
  | ConnectedExpression
  | CountExpression
  | ElapsedExpression
  | RevealExpression
export type RuleId = string
export type RuleMode = 'cooperative' | 'turn-based' | 'competitive-action'
export const RULE_MODE_VALUES = ['cooperative', 'turn-based', 'competitive-action'] as const
export type RuleValueType =
  | NumberValueType
  | BooleanValueType
  | ChoiceValueType
  | EntityReferenceType
  | PlayerReferenceType
export type RuleVersion = string
export type RulesArtifact = {
  readonly version: 1
  readonly abiVersion: 1
  readonly protocolVersion: 1
  readonly limitsVersion: 1
  readonly compilerVersion: RuleVersion
  readonly dimension: RuleDimension
  readonly mode: RuleMode
  readonly enabledModes: ReadonlyArray<RuleMode>
  readonly phases: ReadonlyArray<PhaseDefinition>
  readonly initialPhaseId: RuleId
  readonly entities: ReadonlyArray<EntityDefinition>
  readonly globals: ReadonlyArray<SharedFieldDefinition>
  readonly teams: ReadonlyArray<TeamDefinition>
  readonly objectives: ReadonlyArray<ObjectiveDefinition>
  readonly actions: ReadonlyArray<ActionDefinition>
  readonly initialState: InitialRuleState
  readonly assets: ReadonlyArray<CollisionAsset>
}
export type ScoreEffect = {
  readonly kind: 'score'
  readonly teamId: RuleId
  readonly value: RuleExpression
}
export type SetEntityEffect = {
  readonly kind: 'set-entity'
  readonly target: EntityTarget
  readonly fieldId: RuleId
  readonly value: RuleExpression
}
export type SetGlobalEffect = {
  readonly kind: 'set-global'
  readonly fieldId: RuleId
  readonly value: RuleExpression
}
export type SharedFieldDefinition = {
  readonly id: RuleId
  readonly scope: FieldScope
  readonly valueType: RuleValueType
  readonly initialValue: SharedValue
}
export type SharedValue =
  | number
  | boolean
  | ChoiceValue
  | EntityReferenceValue
  | PlayerReferenceValue
export type SpawnEffect = {
  readonly kind: 'spawn'
  readonly definitionId: RuleId
  readonly owner: null | RuleExpression
  readonly position: ExpressionVector3
  readonly fields: ReadonlyArray<SpawnFieldExpression>
  readonly bindPlayer: boolean
}
export type SpawnFieldExpression = { readonly fieldId: RuleId; readonly value: RuleExpression }
export type SphereCollisionAsset = {
  readonly kind: 'sphere'
  readonly id: RuleId
  readonly radius: number
}
export type StateFieldValue = { readonly fieldId: RuleId; readonly value: SharedValue }
export type TeamDefinition = {
  readonly id: RuleId
  readonly players: ReadonlyArray<PlayerSlot>
  readonly initialScore: number
}
export type TransformEffect = {
  readonly kind: 'transform'
  readonly target: EntityTarget
  readonly position: ExpressionVector3
}
export type TurnEffect = { readonly kind: 'turn'; readonly player: RuleExpression }
export type UnaryExpression = {
  readonly kind: 'unary'
  readonly op: 'not' | 'negate'
  readonly value: RuleExpression
}
export type Vector3 = readonly [number, number, number]
const definitions: Readonly<Record<string, RuleWireSchema>> = {
  RuleId: { type: 'string', minLength: 1, maxLength: 64, pattern: '^[a-z][a-z0-9_-]*$' },
  RuleVersion: { type: 'string', minLength: 1, maxLength: 64, pattern: '^[0-9][A-Za-z0-9.!+_-]*$' },
  RuleMode: { enum: ['cooperative', 'turn-based', 'competitive-action'] },
  RuleDimension: { enum: ['2d', '3d'] },
  PlayerSlot: { enum: [1, 2, 3, 4] },
  FieldScope: { enum: ['public', 'owner', 'server'] },
  Vector3: {
    type: 'array',
    items: { type: 'number', minimum: -1000000, maximum: 1000000 },
    minItems: 3,
    maxItems: 3,
  },
  Quaternion: {
    type: 'array',
    items: { type: 'number', minimum: -1, maximum: 1 },
    minItems: 4,
    maxItems: 4,
  },
  ChoiceValue: {
    type: 'object',
    properties: { kind: { const: 'choice' }, id: { type: 'integer', minimum: 0, maximum: 31 } },
    required: ['kind', 'id'],
    additionalProperties: false,
  },
  EntityReferenceValue: {
    type: 'object',
    properties: {
      kind: { const: 'entity-ref' },
      entityId: { type: 'integer', minimum: 0, maximum: 4294967295 },
      generation: { type: 'integer', minimum: 1, maximum: 4294967295 },
    },
    required: ['kind', 'entityId', 'generation'],
    additionalProperties: false,
  },
  PlayerReferenceValue: {
    type: 'object',
    properties: { kind: { const: 'player-ref' }, slot: { $ref: '#/$defs/PlayerSlot' } },
    required: ['kind', 'slot'],
    additionalProperties: false,
  },
  SharedValue: {
    anyOf: [
      { type: 'number', minimum: -1000000, maximum: 1000000 },
      { type: 'boolean' },
      { $ref: '#/$defs/ChoiceValue' },
      { $ref: '#/$defs/EntityReferenceValue' },
      { $ref: '#/$defs/PlayerReferenceValue' },
    ],
  },
  NumberValueType: {
    type: 'object',
    properties: {
      kind: { const: 'number' },
      minimum: { type: 'number', minimum: -1000000, maximum: 1000000 },
      maximum: { type: 'number', minimum: -1000000, maximum: 1000000 },
    },
    required: ['kind', 'minimum', 'maximum'],
    additionalProperties: false,
  },
  BooleanValueType: {
    type: 'object',
    properties: { kind: { const: 'boolean' } },
    required: ['kind'],
    additionalProperties: false,
  },
  ChoiceOption: {
    type: 'object',
    properties: {
      id: { type: 'integer', minimum: 0, maximum: 31 },
      label: { type: 'string', minLength: 1, maxLength: 80 },
    },
    required: ['id', 'label'],
    additionalProperties: false,
  },
  ChoiceValueType: {
    type: 'object',
    properties: {
      kind: { const: 'choice' },
      options: {
        type: 'array',
        items: { $ref: '#/$defs/ChoiceOption' },
        minItems: 1,
        maxItems: 32,
      },
    },
    required: ['kind', 'options'],
    additionalProperties: false,
  },
  EntityReferenceType: {
    type: 'object',
    properties: {
      kind: { const: 'entity-ref' },
      definitionId: { $ref: '#/$defs/RuleId' },
      ownership: { enum: ['any', 'actor'] },
    },
    required: ['kind', 'definitionId', 'ownership'],
    additionalProperties: false,
  },
  PlayerReferenceType: {
    type: 'object',
    properties: { kind: { const: 'player-ref' } },
    required: ['kind'],
    additionalProperties: false,
  },
  RuleValueType: {
    anyOf: [
      { $ref: '#/$defs/NumberValueType' },
      { $ref: '#/$defs/BooleanValueType' },
      { $ref: '#/$defs/ChoiceValueType' },
      { $ref: '#/$defs/EntityReferenceType' },
      { $ref: '#/$defs/PlayerReferenceType' },
    ],
  },
  SharedFieldDefinition: {
    type: 'object',
    properties: {
      id: { $ref: '#/$defs/RuleId' },
      scope: { $ref: '#/$defs/FieldScope' },
      valueType: { $ref: '#/$defs/RuleValueType' },
      initialValue: { $ref: '#/$defs/SharedValue' },
    },
    required: ['id', 'scope', 'valueType', 'initialValue'],
    additionalProperties: false,
  },
  FieldAssignment: {
    type: 'object',
    properties: { fieldId: { $ref: '#/$defs/RuleId' }, value: { $ref: '#/$defs/SharedValue' } },
    required: ['fieldId', 'value'],
    additionalProperties: false,
  },
  EntityDefinition: {
    type: 'object',
    properties: {
      id: { $ref: '#/$defs/RuleId' },
      owner: { enum: ['world', 'player'] },
      bodyKind: { enum: ['none', 'static', 'kinematic', 'dynamic'] },
      controller: { enum: ['none', 'drawing', 'top-down', 'platformer', 'vehicle', 'free-3d'] },
      maxInstances: { type: 'integer', minimum: 1, maximum: 128 },
      fields: {
        type: 'array',
        items: { $ref: '#/$defs/SharedFieldDefinition' },
        minItems: 0,
        maxItems: 32,
      },
      colliderAssetIds: {
        type: 'array',
        items: { $ref: '#/$defs/RuleId' },
        minItems: 0,
        maxItems: 16,
      },
    },
    required: [
      'id',
      'owner',
      'bodyKind',
      'controller',
      'maxInstances',
      'fields',
      'colliderAssetIds',
    ],
    additionalProperties: false,
  },
  EntityInstance: {
    type: 'object',
    properties: {
      entityId: { type: 'integer', minimum: 1, maximum: 4294967295 },
      generation: { type: 'integer', minimum: 1, maximum: 4294967295 },
      definitionId: { $ref: '#/$defs/RuleId' },
      ownerSlot: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/PlayerSlot' }] },
      position: { $ref: '#/$defs/Vector3' },
      rotation: { $ref: '#/$defs/Quaternion' },
      fields: {
        type: 'array',
        items: { $ref: '#/$defs/FieldAssignment' },
        minItems: 0,
        maxItems: 32,
      },
      playerBinding: { type: 'boolean' },
    },
    required: [
      'entityId',
      'generation',
      'definitionId',
      'ownerSlot',
      'position',
      'rotation',
      'fields',
      'playerBinding',
    ],
    additionalProperties: false,
  },
  FixedEntityTarget: {
    type: 'object',
    properties: {
      kind: { const: 'fixed' },
      entityId: { type: 'integer', minimum: 1, maximum: 4294967295 },
    },
    required: ['kind', 'entityId'],
    additionalProperties: false,
  },
  ActorEntityTarget: {
    type: 'object',
    properties: { kind: { const: 'actor' }, definitionId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'definitionId'],
    additionalProperties: false,
  },
  IteratedEntityTarget: {
    type: 'object',
    properties: { kind: { const: 'iterated' }, iteratorId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'iteratorId'],
    additionalProperties: false,
  },
  ArgumentEntityTarget: {
    type: 'object',
    properties: { kind: { const: 'argument' }, argumentId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'argumentId'],
    additionalProperties: false,
  },
  EntityTarget: {
    anyOf: [
      { $ref: '#/$defs/PlayerEntityTarget' },
      { $ref: '#/$defs/FixedEntityTarget' },
      { $ref: '#/$defs/ActorEntityTarget' },
      { $ref: '#/$defs/IteratedEntityTarget' },
      { $ref: '#/$defs/ArgumentEntityTarget' },
    ],
  },
  PlayerEntityTarget: {
    type: 'object',
    properties: {
      kind: { const: 'player' },
      definitionId: { $ref: '#/$defs/RuleId' },
      player: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'definitionId', 'player'],
    additionalProperties: false,
  },
  LiteralExpression: {
    type: 'object',
    properties: { kind: { const: 'literal' }, value: { $ref: '#/$defs/SharedValue' } },
    required: ['kind', 'value'],
    additionalProperties: false,
  },
  BinaryExpression: {
    type: 'object',
    properties: {
      kind: { const: 'binary' },
      op: {
        enum: [
          'add',
          'subtract',
          'multiply',
          'divide',
          'modulo',
          'min',
          'max',
          'eq',
          'lt',
          'lte',
          'and',
          'or',
        ],
      },
      left: { $ref: '#/$defs/RuleExpression' },
      right: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'op', 'left', 'right'],
    additionalProperties: false,
  },
  UnaryExpression: {
    type: 'object',
    properties: {
      kind: { const: 'unary' },
      op: { enum: ['not', 'negate'] },
      value: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'op', 'value'],
    additionalProperties: false,
  },
  GlobalExpression: {
    type: 'object',
    properties: { kind: { const: 'global' }, fieldId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'fieldId'],
    additionalProperties: false,
  },
  EntityFieldExpression: {
    type: 'object',
    properties: {
      kind: { const: 'entity-field' },
      target: { $ref: '#/$defs/EntityTarget' },
      fieldId: { $ref: '#/$defs/RuleId' },
    },
    required: ['kind', 'target', 'fieldId'],
    additionalProperties: false,
  },
  ArgumentExpression: {
    type: 'object',
    properties: { kind: { const: 'argument' }, argumentId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'argumentId'],
    additionalProperties: false,
  },
  RandomExpression: {
    type: 'object',
    properties: {
      kind: { const: 'random' },
      stream: { enum: ['public', 'private'] },
      minimum: { type: 'number', minimum: -1000000, maximum: 1000000 },
      maximum: { type: 'number', minimum: -1000000, maximum: 1000000 },
    },
    required: ['kind', 'stream', 'minimum', 'maximum'],
    additionalProperties: false,
  },
  PlayerExpression: {
    type: 'object',
    properties: {
      kind: { const: 'player' },
      source: { enum: ['actor', 'current-turn', 'iterator'] },
      iteratorId: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/RuleId' }] },
    },
    required: ['kind', 'source', 'iteratorId'],
    additionalProperties: false,
  },
  ExistsExpression: {
    type: 'object',
    properties: { kind: { const: 'exists' }, target: { $ref: '#/$defs/EntityTarget' } },
    required: ['kind', 'target'],
    additionalProperties: false,
  },
  PositionExpression: {
    type: 'object',
    properties: {
      kind: { const: 'position' },
      target: { $ref: '#/$defs/EntityTarget' },
      axis: { type: 'integer', minimum: 0, maximum: 2 },
    },
    required: ['kind', 'target', 'axis'],
    additionalProperties: false,
  },
  DistanceExpression: {
    type: 'object',
    properties: {
      kind: { const: 'distance' },
      a: { $ref: '#/$defs/EntityTarget' },
      b: { $ref: '#/$defs/EntityTarget' },
    },
    required: ['kind', 'a', 'b'],
    additionalProperties: false,
  },
  PhaseExpression: {
    type: 'object',
    properties: { kind: { const: 'in-phase' }, phaseId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'phaseId'],
    additionalProperties: false,
  },
  MyTurnExpression: {
    type: 'object',
    properties: { kind: { const: 'my-turn' } },
    required: ['kind'],
    additionalProperties: false,
  },
  ConnectedExpression: {
    type: 'object',
    properties: { kind: { const: 'connected' }, player: { $ref: '#/$defs/RuleExpression' } },
    required: ['kind', 'player'],
    additionalProperties: false,
  },
  CountExpression: {
    type: 'object',
    properties: { kind: { const: 'player-count' } },
    required: ['kind'],
    additionalProperties: false,
  },
  ElapsedExpression: {
    type: 'object',
    properties: { kind: { const: 'elapsed-ticks' } },
    required: ['kind'],
    additionalProperties: false,
  },
  RevealExpression: {
    type: 'object',
    properties: { kind: { const: 'reveal' }, value: { $ref: '#/$defs/RuleExpression' } },
    required: ['kind', 'value'],
    additionalProperties: false,
  },
  RuleExpression: {
    anyOf: [
      { $ref: '#/$defs/ChooseExpression' },
      { $ref: '#/$defs/LiteralExpression' },
      { $ref: '#/$defs/BinaryExpression' },
      { $ref: '#/$defs/UnaryExpression' },
      { $ref: '#/$defs/GlobalExpression' },
      { $ref: '#/$defs/EntityFieldExpression' },
      { $ref: '#/$defs/ArgumentExpression' },
      { $ref: '#/$defs/RandomExpression' },
      { $ref: '#/$defs/PlayerExpression' },
      { $ref: '#/$defs/ExistsExpression' },
      { $ref: '#/$defs/PositionExpression' },
      { $ref: '#/$defs/DistanceExpression' },
      { $ref: '#/$defs/PhaseExpression' },
      { $ref: '#/$defs/MyTurnExpression' },
      { $ref: '#/$defs/ConnectedExpression' },
      { $ref: '#/$defs/CountExpression' },
      { $ref: '#/$defs/ElapsedExpression' },
      { $ref: '#/$defs/RevealExpression' },
    ],
  },
  ChooseExpression: {
    type: 'object',
    properties: {
      kind: { const: 'choose' },
      stream: { enum: ['public', 'private'] },
      choices: {
        type: 'array',
        items: { type: 'integer', minimum: 0, maximum: 31 },
        minItems: 1,
        maxItems: 32,
      },
    },
    required: ['kind', 'stream', 'choices'],
    additionalProperties: false,
  },
  ExpressionVector3: {
    type: 'array',
    items: { $ref: '#/$defs/RuleExpression' },
    minItems: 3,
    maxItems: 3,
  },
  SetGlobalEffect: {
    type: 'object',
    properties: {
      kind: { const: 'set-global' },
      fieldId: { $ref: '#/$defs/RuleId' },
      value: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'fieldId', 'value'],
    additionalProperties: false,
  },
  SetEntityEffect: {
    type: 'object',
    properties: {
      kind: { const: 'set-entity' },
      target: { $ref: '#/$defs/EntityTarget' },
      fieldId: { $ref: '#/$defs/RuleId' },
      value: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'target', 'fieldId', 'value'],
    additionalProperties: false,
  },
  SpawnEffect: {
    type: 'object',
    properties: {
      kind: { const: 'spawn' },
      definitionId: { $ref: '#/$defs/RuleId' },
      owner: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/RuleExpression' }] },
      position: { $ref: '#/$defs/ExpressionVector3' },
      fields: {
        type: 'array',
        items: { $ref: '#/$defs/SpawnFieldExpression' },
        minItems: 0,
        maxItems: 32,
      },
      bindPlayer: { type: 'boolean' },
    },
    required: ['kind', 'definitionId', 'owner', 'position', 'fields', 'bindPlayer'],
    additionalProperties: false,
  },
  DespawnEffect: {
    type: 'object',
    properties: { kind: { const: 'despawn' }, target: { $ref: '#/$defs/EntityTarget' } },
    required: ['kind', 'target'],
    additionalProperties: false,
  },
  TransformEffect: {
    type: 'object',
    properties: {
      kind: { const: 'transform' },
      target: { $ref: '#/$defs/EntityTarget' },
      position: { $ref: '#/$defs/ExpressionVector3' },
    },
    required: ['kind', 'target', 'position'],
    additionalProperties: false,
  },
  ControlEffect: {
    type: 'object',
    properties: {
      kind: { const: 'control' },
      target: { $ref: '#/$defs/EntityTarget' },
      axes: { $ref: '#/$defs/ExpressionVector3' },
      jump: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'target', 'axes', 'jump'],
    additionalProperties: false,
  },
  ScoreEffect: {
    type: 'object',
    properties: {
      kind: { const: 'score' },
      teamId: { $ref: '#/$defs/RuleId' },
      value: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'teamId', 'value'],
    additionalProperties: false,
  },
  ObjectiveEffect: {
    type: 'object',
    properties: {
      kind: { const: 'objective' },
      objectiveId: { $ref: '#/$defs/RuleId' },
      value: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['kind', 'objectiveId', 'value'],
    additionalProperties: false,
  },
  TurnEffect: {
    type: 'object',
    properties: { kind: { const: 'turn' }, player: { $ref: '#/$defs/RuleExpression' } },
    required: ['kind', 'player'],
    additionalProperties: false,
  },
  PhaseEffect: {
    type: 'object',
    properties: { kind: { const: 'phase' }, phaseId: { $ref: '#/$defs/RuleId' } },
    required: ['kind', 'phaseId'],
    additionalProperties: false,
  },
  ResultEffect: {
    type: 'object',
    properties: {
      kind: { const: 'result' },
      winner: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/RuleExpression' }] },
    },
    required: ['kind', 'winner'],
    additionalProperties: false,
  },
  ReactionEffect: {
    type: 'object',
    properties: {
      kind: { const: 'reaction' },
      choiceId: { type: 'integer', minimum: 0, maximum: 31 },
    },
    required: ['kind', 'choiceId'],
    additionalProperties: false,
  },
  IfEffect: {
    type: 'object',
    properties: {
      kind: { const: 'if' },
      condition: { $ref: '#/$defs/RuleExpression' },
      onTrue: { type: 'array', items: { $ref: '#/$defs/RuleEffect' }, minItems: 0, maxItems: 32 },
      onFalse: { type: 'array', items: { $ref: '#/$defs/RuleEffect' }, minItems: 0, maxItems: 32 },
    },
    required: ['kind', 'condition', 'onTrue', 'onFalse'],
    additionalProperties: false,
  },
  ForPlayersEffect: {
    type: 'object',
    properties: {
      kind: { const: 'for-players' },
      iteratorId: { $ref: '#/$defs/RuleId' },
      maxIterations: { const: 4 },
      body: { type: 'array', items: { $ref: '#/$defs/RuleEffect' }, minItems: 0, maxItems: 32 },
    },
    required: ['kind', 'iteratorId', 'maxIterations', 'body'],
    additionalProperties: false,
  },
  ForEntitiesEffect: {
    type: 'object',
    properties: {
      kind: { const: 'for-entities' },
      iteratorId: { $ref: '#/$defs/RuleId' },
      definitionId: { $ref: '#/$defs/RuleId' },
      maxIterations: { type: 'integer', minimum: 1, maximum: 128 },
      body: { type: 'array', items: { $ref: '#/$defs/RuleEffect' }, minItems: 0, maxItems: 32 },
    },
    required: ['kind', 'iteratorId', 'definitionId', 'maxIterations', 'body'],
    additionalProperties: false,
  },
  RuleEffect: {
    anyOf: [
      { $ref: '#/$defs/SetGlobalEffect' },
      { $ref: '#/$defs/SetEntityEffect' },
      { $ref: '#/$defs/SpawnEffect' },
      { $ref: '#/$defs/DespawnEffect' },
      { $ref: '#/$defs/TransformEffect' },
      { $ref: '#/$defs/ControlEffect' },
      { $ref: '#/$defs/ScoreEffect' },
      { $ref: '#/$defs/ObjectiveEffect' },
      { $ref: '#/$defs/TurnEffect' },
      { $ref: '#/$defs/PhaseEffect' },
      { $ref: '#/$defs/ResultEffect' },
      { $ref: '#/$defs/ReactionEffect' },
      { $ref: '#/$defs/IfEffect' },
      { $ref: '#/$defs/ForPlayersEffect' },
      { $ref: '#/$defs/ForEntitiesEffect' },
      { $ref: '#/$defs/BindPlayerEffect' },
    ],
  },
  ActionArgument: {
    type: 'object',
    properties: { id: { $ref: '#/$defs/RuleId' }, valueType: { $ref: '#/$defs/RuleValueType' } },
    required: ['id', 'valueType'],
    additionalProperties: false,
  },
  ActionDefinition: {
    type: 'object',
    properties: {
      id: { $ref: '#/$defs/RuleId' },
      trigger: {
        enum: ['input', 'tick', 'started', 'player-joined', 'player-left', 'phase-entered'],
      },
      allowedRoles: {
        type: 'array',
        items: { enum: ['host', 'player'] },
        minItems: 0,
        maxItems: 2,
      },
      phaseIds: { type: 'array', items: { $ref: '#/$defs/RuleId' }, minItems: 0, maxItems: 16 },
      arguments: {
        type: 'array',
        items: { $ref: '#/$defs/ActionArgument' },
        minItems: 0,
        maxItems: 16,
      },
      condition: { $ref: '#/$defs/RuleExpression' },
      effects: { type: 'array', items: { $ref: '#/$defs/RuleEffect' }, minItems: 0, maxItems: 32 },
    },
    required: ['id', 'trigger', 'allowedRoles', 'phaseIds', 'arguments', 'condition', 'effects'],
    additionalProperties: false,
  },
  PhaseDefinition: {
    type: 'object',
    properties: {
      id: { $ref: '#/$defs/RuleId' },
      mode: { $ref: '#/$defs/RuleMode' },
      turnDurationTicks: {
        anyOf: [{ type: 'null' }, { type: 'integer', minimum: 1, maximum: 4294967295 }],
      },
      joinPolicy: { enum: ['lobby-only', 'safe-checkpoint'] },
      nextPhaseId: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/RuleId' }] },
      transition: { $ref: '#/$defs/RuleExpression' },
    },
    required: ['id', 'mode', 'turnDurationTicks', 'joinPolicy', 'nextPhaseId', 'transition'],
    additionalProperties: false,
  },
  TeamDefinition: {
    type: 'object',
    properties: {
      id: { $ref: '#/$defs/RuleId' },
      players: { type: 'array', items: { $ref: '#/$defs/PlayerSlot' }, minItems: 1, maxItems: 4 },
      initialScore: { type: 'number', minimum: -1000000, maximum: 1000000 },
    },
    required: ['id', 'players', 'initialScore'],
    additionalProperties: false,
  },
  ObjectiveDefinition: {
    type: 'object',
    properties: {
      id: { $ref: '#/$defs/RuleId' },
      target: { type: 'number', minimum: 0.0001, maximum: 1000000 },
      initialProgress: { type: 'number', minimum: 0, maximum: 1000000 },
    },
    required: ['id', 'target', 'initialProgress'],
    additionalProperties: false,
  },
  BoxCollisionAsset: {
    type: 'object',
    properties: {
      kind: { const: 'box' },
      id: { $ref: '#/$defs/RuleId' },
      halfExtents: { $ref: '#/$defs/Vector3' },
    },
    required: ['kind', 'id', 'halfExtents'],
    additionalProperties: false,
  },
  SphereCollisionAsset: {
    type: 'object',
    properties: {
      kind: { const: 'sphere' },
      id: { $ref: '#/$defs/RuleId' },
      radius: { type: 'number', minimum: 0.0001, maximum: 1000000 },
    },
    required: ['kind', 'id', 'radius'],
    additionalProperties: false,
  },
  CapsuleCollisionAsset: {
    type: 'object',
    properties: {
      kind: { const: 'capsule' },
      id: { $ref: '#/$defs/RuleId' },
      halfHeight: { type: 'number', minimum: 0.0001, maximum: 1000000 },
      radius: { type: 'number', minimum: 0.0001, maximum: 1000000 },
    },
    required: ['kind', 'id', 'halfHeight', 'radius'],
    additionalProperties: false,
  },
  ConvexCollisionAsset: {
    type: 'object',
    properties: {
      kind: { const: 'convex' },
      id: { $ref: '#/$defs/RuleId' },
      vertices: { type: 'array', items: { $ref: '#/$defs/Vector3' }, minItems: 3, maxItems: 64 },
    },
    required: ['kind', 'id', 'vertices'],
    additionalProperties: false,
  },
  HeightfieldCollisionAsset: {
    type: 'object',
    properties: {
      kind: { const: 'heightfield' },
      id: { $ref: '#/$defs/RuleId' },
      rows: { type: 'integer', minimum: 1, maximum: 65 },
      columns: { type: 'integer', minimum: 2, maximum: 65 },
      scale: { $ref: '#/$defs/Vector3' },
      heights: {
        type: 'array',
        items: { type: 'number', minimum: -1000000, maximum: 1000000 },
        minItems: 2,
        maxItems: 4225,
      },
    },
    required: ['kind', 'id', 'rows', 'columns', 'scale', 'heights'],
    additionalProperties: false,
  },
  CollisionAsset: {
    anyOf: [
      { $ref: '#/$defs/BoxCollisionAsset' },
      { $ref: '#/$defs/SphereCollisionAsset' },
      { $ref: '#/$defs/CapsuleCollisionAsset' },
      { $ref: '#/$defs/ConvexCollisionAsset' },
      { $ref: '#/$defs/HeightfieldCollisionAsset' },
    ],
  },
  InitialRuleState: {
    type: 'object',
    properties: {
      entities: {
        type: 'array',
        items: { $ref: '#/$defs/EntityInstance' },
        minItems: 0,
        maxItems: 128,
      },
      globals: {
        type: 'array',
        items: { $ref: '#/$defs/FieldAssignment' },
        minItems: 0,
        maxItems: 64,
      },
    },
    required: ['entities', 'globals'],
    additionalProperties: false,
  },
  RulesArtifact: {
    type: 'object',
    properties: {
      version: { const: 1 },
      abiVersion: { const: 1 },
      protocolVersion: { const: 1 },
      limitsVersion: { const: 1 },
      compilerVersion: { $ref: '#/$defs/RuleVersion' },
      dimension: { $ref: '#/$defs/RuleDimension' },
      mode: { $ref: '#/$defs/RuleMode' },
      enabledModes: {
        type: 'array',
        items: { $ref: '#/$defs/RuleMode' },
        minItems: 1,
        maxItems: 3,
      },
      phases: {
        type: 'array',
        items: { $ref: '#/$defs/PhaseDefinition' },
        minItems: 1,
        maxItems: 16,
      },
      initialPhaseId: { $ref: '#/$defs/RuleId' },
      entities: {
        type: 'array',
        items: { $ref: '#/$defs/EntityDefinition' },
        minItems: 0,
        maxItems: 128,
      },
      globals: {
        type: 'array',
        items: { $ref: '#/$defs/SharedFieldDefinition' },
        minItems: 0,
        maxItems: 64,
      },
      teams: { type: 'array', items: { $ref: '#/$defs/TeamDefinition' }, minItems: 0, maxItems: 4 },
      objectives: {
        type: 'array',
        items: { $ref: '#/$defs/ObjectiveDefinition' },
        minItems: 0,
        maxItems: 32,
      },
      actions: {
        type: 'array',
        items: { $ref: '#/$defs/ActionDefinition' },
        minItems: 0,
        maxItems: 64,
      },
      initialState: { $ref: '#/$defs/InitialRuleState' },
      assets: {
        type: 'array',
        items: { $ref: '#/$defs/CollisionAsset' },
        minItems: 0,
        maxItems: 512,
      },
    },
    required: [
      'version',
      'abiVersion',
      'protocolVersion',
      'limitsVersion',
      'compilerVersion',
      'dimension',
      'mode',
      'enabledModes',
      'phases',
      'initialPhaseId',
      'entities',
      'globals',
      'teams',
      'objectives',
      'actions',
      'initialState',
      'assets',
    ],
    additionalProperties: false,
  },
  SpawnFieldExpression: {
    type: 'object',
    properties: { fieldId: { $ref: '#/$defs/RuleId' }, value: { $ref: '#/$defs/RuleExpression' } },
    required: ['fieldId', 'value'],
    additionalProperties: false,
  },
  BindPlayerEffect: {
    type: 'object',
    properties: {
      player: { $ref: '#/$defs/RuleExpression' },
      target: { $ref: '#/$defs/EntityTarget' },
      kind: { const: 'bind-player' },
      ownerPolicy: { enum: ['reset', 'transfer-private'] },
    },
    required: ['kind', 'target', 'player', 'ownerPolicy'],
    additionalProperties: false,
  },
  StateFieldValue: {
    type: 'object',
    properties: { fieldId: { $ref: '#/$defs/RuleId' }, value: { $ref: '#/$defs/SharedValue' } },
    required: ['fieldId', 'value'],
    additionalProperties: false,
  },
  EntityStateView: {
    type: 'object',
    properties: {
      entityId: { type: 'integer', minimum: 1, maximum: 4294967295 },
      generation: { type: 'integer', minimum: 1, maximum: 4294967295 },
      definitionId: { $ref: '#/$defs/RuleId' },
      ownerSlot: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/PlayerSlot' }] },
      position: { $ref: '#/$defs/Vector3' },
      rotation: { $ref: '#/$defs/Quaternion' },
      fields: {
        type: 'array',
        items: { $ref: '#/$defs/StateFieldValue' },
        minItems: 0,
        maxItems: 32,
      },
    },
    required: [
      'entityId',
      'generation',
      'definitionId',
      'ownerSlot',
      'position',
      'rotation',
      'fields',
    ],
    additionalProperties: false,
  },
  PublicState: {
    type: 'object',
    properties: {
      version: { const: 1 },
      tick: { type: 'integer', minimum: 0, maximum: 4294967295 },
      revision: { type: 'integer', minimum: 0, maximum: 4294967295 },
      phaseId: { $ref: '#/$defs/RuleId' },
      mode: { $ref: '#/$defs/RuleMode' },
      currentPlayer: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/PlayerSlot' }] },
      globals: {
        type: 'array',
        items: { $ref: '#/$defs/StateFieldValue' },
        minItems: 0,
        maxItems: 64,
      },
      entities: {
        type: 'array',
        items: { $ref: '#/$defs/EntityStateView' },
        minItems: 0,
        maxItems: 128,
      },
    },
    required: [
      'version',
      'tick',
      'revision',
      'phaseId',
      'mode',
      'currentPlayer',
      'globals',
      'entities',
    ],
    additionalProperties: false,
  },
  PrivateState: {
    type: 'object',
    properties: {
      version: { const: 1 },
      tick: { type: 'integer', minimum: 0, maximum: 4294967295 },
      revision: { type: 'integer', minimum: 0, maximum: 4294967295 },
      playerSlot: { $ref: '#/$defs/PlayerSlot' },
      entities: {
        type: 'array',
        items: { $ref: '#/$defs/EntityStateView' },
        minItems: 0,
        maxItems: 128,
      },
    },
    required: ['version', 'tick', 'revision', 'playerSlot', 'entities'],
    additionalProperties: false,
  },
}
function isRulesArtifact(value: unknown, context: RuleShapeContext): value is RulesArtifact {
  context.issue = inspectRuleWireShape(definitions, 'RulesArtifact', value)
  return context.issue === null
}
export function parseRulesArtifactShape(input: unknown): RuleShapeResult<RulesArtifact> {
  const copied = copyRuleWireJson(input, 262144)
  if (!copied.ok) return copied
  const context: RuleShapeContext = { issue: null }
  if (isRulesArtifact(copied.value, context)) return { ok: true, value: copied.value }
  if (context.issue) return { ok: false, issue: context.issue }
  throw new Error('Validador gerado sem diagnóstico.')
}
function isPublicState(value: unknown, context: RuleShapeContext): value is PublicState {
  context.issue = inspectRuleWireShape(definitions, 'PublicState', value)
  return context.issue === null
}
export function parsePublicStateShape(input: unknown): RuleShapeResult<PublicState> {
  const copied = copyRuleWireJson(input, 2097152)
  if (!copied.ok) return copied
  const context: RuleShapeContext = { issue: null }
  if (isPublicState(copied.value, context)) return { ok: true, value: copied.value }
  if (context.issue) return { ok: false, issue: context.issue }
  throw new Error('Validador gerado sem diagnóstico.')
}
function isPrivateState(value: unknown, context: RuleShapeContext): value is PrivateState {
  context.issue = inspectRuleWireShape(definitions, 'PrivateState', value)
  return context.issue === null
}
export function parsePrivateStateShape(input: unknown): RuleShapeResult<PrivateState> {
  const copied = copyRuleWireJson(input, 2097152)
  if (!copied.ok) return copied
  const context: RuleShapeContext = { issue: null }
  if (isPrivateState(copied.value, context)) return { ok: true, value: copied.value }
  if (context.issue) return { ok: false, issue: context.issue }
  throw new Error('Validador gerado sem diagnóstico.')
}
function isSharedValue(value: unknown, context: RuleShapeContext): value is SharedValue {
  context.issue = inspectRuleWireShape(definitions, 'SharedValue', value)
  return context.issue === null
}
export function parseSharedValueShape(input: unknown): RuleShapeResult<SharedValue> {
  const copied = copyRuleWireJson(input, 4096)
  if (!copied.ok) return copied
  const context: RuleShapeContext = { issue: null }
  if (isSharedValue(copied.value, context)) return { ok: true, value: copied.value }
  if (context.issue) return { ok: false, issue: context.issue }
  throw new Error('Validador gerado sem diagnóstico.')
}
