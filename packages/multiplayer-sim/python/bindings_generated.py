# Gerado por gen-bindings.ts. Schema f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263; gerador 3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d. Não editar.
from __future__ import annotations
import json
from typing import Literal, TypedDict, TypeAlias, TypeGuard, Union
from .wire import copy_json, validate_shape, ShapeError
SCHEMA_HASH = "f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263"
GENERATOR_HASH = "3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d"
ABI = json.loads("{\"version\":1,\"endianness\":\"little\",\"memoryBytes\":33554432,\"bufferBytes\":2097152,\"exports\":[[\"sz_abi_version\",[],\"u32\"],[\"sz_dimension_mask\",[],\"u32\"],[\"sz_buffer_ptr\",[],\"u32\"],[\"sz_buffer_capacity\",[],\"u32\"],[\"sz_init\",[\"u32\"],\"i32\"],[\"sz_step\",[\"u32\"],\"i32\"],[\"sz_export_state\",[\"u32\"],\"i32\"],[\"sz_checkpoint\",[],\"i32\"],[\"sz_restore\",[\"u32\"],\"i32\"],[\"sz_output_ptr\",[],\"u32\"],[\"sz_output_len\",[],\"u32\"],[\"sz_dispose\",[],\"i32\"]]}")
class ActionArgument(TypedDict):
    id: RuleId
    valueType: RuleValueType
class ActionDefinition(TypedDict):
    id: RuleId
    trigger: Literal["input", "tick", "started", "player-joined", "player-left", "phase-entered"]
    allowedRoles: list[Literal["host", "player"]]
    phaseIds: list[RuleId]
    arguments: list[ActionArgument]
    condition: RuleExpression
    effects: list[RuleEffect]
class ActorEntityTarget(TypedDict):
    kind: Literal["actor"]
    definitionId: RuleId
class ArgumentEntityTarget(TypedDict):
    kind: Literal["argument"]
    argumentId: RuleId
class ArgumentExpression(TypedDict):
    kind: Literal["argument"]
    argumentId: RuleId
class BinaryExpression(TypedDict):
    kind: Literal["binary"]
    op: Literal["add", "subtract", "multiply", "divide", "modulo", "min", "max", "eq", "lt", "lte", "and", "or"]
    left: RuleExpression
    right: RuleExpression
class BindPlayerEffect(TypedDict):
    player: RuleExpression
    target: EntityTarget
    kind: Literal["bind-player"]
    ownerPolicy: Literal["reset", "transfer-private"]
class BooleanValueType(TypedDict):
    kind: Literal["boolean"]
class BoxCollisionAsset(TypedDict):
    kind: Literal["box"]
    id: RuleId
    halfExtents: Vector3
class CapsuleCollisionAsset(TypedDict):
    kind: Literal["capsule"]
    id: RuleId
    halfHeight: float
    radius: float
class ChoiceOption(TypedDict):
    id: int
    label: str
class ChoiceValue(TypedDict):
    kind: Literal["choice"]
    id: int
class ChoiceValueType(TypedDict):
    kind: Literal["choice"]
    options: list[ChoiceOption]
class ChooseExpression(TypedDict):
    kind: Literal["choose"]
    stream: Literal["public", "private"]
    choices: list[int]
class ConnectedExpression(TypedDict):
    kind: Literal["connected"]
    player: RuleExpression
class ControlEffect(TypedDict):
    kind: Literal["control"]
    target: EntityTarget
    axes: ExpressionVector3
    jump: RuleExpression
class ConvexCollisionAsset(TypedDict):
    kind: Literal["convex"]
    id: RuleId
    vertices: list[Vector3]
class CountExpression(TypedDict):
    kind: Literal["player-count"]
class DespawnEffect(TypedDict):
    kind: Literal["despawn"]
    target: EntityTarget
class DistanceExpression(TypedDict):
    kind: Literal["distance"]
    a: EntityTarget
    b: EntityTarget
class ElapsedExpression(TypedDict):
    kind: Literal["elapsed-ticks"]
class EntityDefinition(TypedDict):
    id: RuleId
    owner: Literal["world", "player"]
    bodyKind: Literal["none", "static", "kinematic", "dynamic"]
    controller: Literal["none", "drawing", "top-down", "platformer", "vehicle", "free-3d"]
    maxInstances: int
    fields: list[SharedFieldDefinition]
    colliderAssetIds: list[RuleId]
class EntityFieldExpression(TypedDict):
    kind: Literal["entity-field"]
    target: EntityTarget
    fieldId: RuleId
class EntityInstance(TypedDict):
    entityId: int
    generation: int
    definitionId: RuleId
    ownerSlot: Union[None, PlayerSlot]
    position: Vector3
    rotation: Quaternion
    fields: list[FieldAssignment]
    playerBinding: bool
class EntityReferenceType(TypedDict):
    kind: Literal["entity-ref"]
    definitionId: RuleId
    ownership: Literal["any", "actor"]
class EntityReferenceValue(TypedDict):
    kind: Literal["entity-ref"]
    entityId: int
    generation: int
class EntityStateView(TypedDict):
    entityId: int
    generation: int
    definitionId: RuleId
    ownerSlot: Union[None, PlayerSlot]
    position: Vector3
    rotation: Quaternion
    fields: list[StateFieldValue]
class ExistsExpression(TypedDict):
    kind: Literal["exists"]
    target: EntityTarget
class FieldAssignment(TypedDict):
    fieldId: RuleId
    value: SharedValue
class FixedEntityTarget(TypedDict):
    kind: Literal["fixed"]
    entityId: int
class ForEntitiesEffect(TypedDict):
    kind: Literal["for-entities"]
    iteratorId: RuleId
    definitionId: RuleId
    maxIterations: int
    body: list[RuleEffect]
class ForPlayersEffect(TypedDict):
    kind: Literal["for-players"]
    iteratorId: RuleId
    maxIterations: Literal[4]
    body: list[RuleEffect]
class GlobalExpression(TypedDict):
    kind: Literal["global"]
    fieldId: RuleId
class HeightfieldCollisionAsset(TypedDict):
    kind: Literal["heightfield"]
    id: RuleId
    rows: int
    columns: int
    scale: Vector3
    heights: list[float]
class IfEffect(TypedDict):
    kind: Literal["if"]
    condition: RuleExpression
    onTrue: list[RuleEffect]
    onFalse: list[RuleEffect]
class InitialRuleState(TypedDict):
    entities: list[EntityInstance]
    globals: list[FieldAssignment]
class IteratedEntityTarget(TypedDict):
    kind: Literal["iterated"]
    iteratorId: RuleId
class LiteralExpression(TypedDict):
    kind: Literal["literal"]
    value: SharedValue
class MyTurnExpression(TypedDict):
    kind: Literal["my-turn"]
class NumberValueType(TypedDict):
    kind: Literal["number"]
    minimum: float
    maximum: float
class ObjectiveDefinition(TypedDict):
    id: RuleId
    target: float
    initialProgress: float
class ObjectiveEffect(TypedDict):
    kind: Literal["objective"]
    objectiveId: RuleId
    value: RuleExpression
class PhaseDefinition(TypedDict):
    id: RuleId
    mode: RuleMode
    turnDurationTicks: Union[None, int]
    joinPolicy: Literal["lobby-only", "safe-checkpoint"]
    nextPhaseId: Union[None, RuleId]
    transition: RuleExpression
class PhaseEffect(TypedDict):
    kind: Literal["phase"]
    phaseId: RuleId
class PhaseExpression(TypedDict):
    kind: Literal["in-phase"]
    phaseId: RuleId
class PlayerEntityTarget(TypedDict):
    kind: Literal["player"]
    definitionId: RuleId
    player: RuleExpression
class PlayerExpression(TypedDict):
    kind: Literal["player"]
    source: Literal["actor", "current-turn", "iterator"]
    iteratorId: Union[None, RuleId]
class PlayerReferenceType(TypedDict):
    kind: Literal["player-ref"]
class PlayerReferenceValue(TypedDict):
    kind: Literal["player-ref"]
    slot: PlayerSlot
class PositionExpression(TypedDict):
    kind: Literal["position"]
    target: EntityTarget
    axis: int
class PrivateState(TypedDict):
    version: Literal[1]
    tick: int
    revision: int
    playerSlot: PlayerSlot
    entities: list[EntityStateView]
class PublicState(TypedDict):
    version: Literal[1]
    tick: int
    revision: int
    phaseId: RuleId
    mode: RuleMode
    currentPlayer: Union[None, PlayerSlot]
    globals: list[StateFieldValue]
    entities: list[EntityStateView]
class RandomExpression(TypedDict):
    kind: Literal["random"]
    stream: Literal["public", "private"]
    minimum: float
    maximum: float
class ReactionEffect(TypedDict):
    kind: Literal["reaction"]
    choiceId: int
class ResultEffect(TypedDict):
    kind: Literal["result"]
    winner: Union[None, RuleExpression]
class RevealExpression(TypedDict):
    kind: Literal["reveal"]
    value: RuleExpression
class RulesArtifact(TypedDict):
    version: Literal[1]
    abiVersion: Literal[1]
    protocolVersion: Literal[1]
    limitsVersion: Literal[1]
    compilerVersion: RuleVersion
    dimension: RuleDimension
    mode: RuleMode
    enabledModes: list[RuleMode]
    phases: list[PhaseDefinition]
    initialPhaseId: RuleId
    entities: list[EntityDefinition]
    globals: list[SharedFieldDefinition]
    teams: list[TeamDefinition]
    objectives: list[ObjectiveDefinition]
    actions: list[ActionDefinition]
    initialState: InitialRuleState
    assets: list[CollisionAsset]
class ScoreEffect(TypedDict):
    kind: Literal["score"]
    teamId: RuleId
    value: RuleExpression
class SetEntityEffect(TypedDict):
    kind: Literal["set-entity"]
    target: EntityTarget
    fieldId: RuleId
    value: RuleExpression
class SetGlobalEffect(TypedDict):
    kind: Literal["set-global"]
    fieldId: RuleId
    value: RuleExpression
class SharedFieldDefinition(TypedDict):
    id: RuleId
    scope: FieldScope
    valueType: RuleValueType
    initialValue: SharedValue
class SpawnEffect(TypedDict):
    kind: Literal["spawn"]
    definitionId: RuleId
    owner: Union[None, RuleExpression]
    position: ExpressionVector3
    fields: list[SpawnFieldExpression]
    bindPlayer: bool
class SpawnFieldExpression(TypedDict):
    fieldId: RuleId
    value: RuleExpression
class SphereCollisionAsset(TypedDict):
    kind: Literal["sphere"]
    id: RuleId
    radius: float
class StateFieldValue(TypedDict):
    fieldId: RuleId
    value: SharedValue
class TeamDefinition(TypedDict):
    id: RuleId
    players: list[PlayerSlot]
    initialScore: float
class TransformEffect(TypedDict):
    kind: Literal["transform"]
    target: EntityTarget
    position: ExpressionVector3
class TurnEffect(TypedDict):
    kind: Literal["turn"]
    player: RuleExpression
class UnaryExpression(TypedDict):
    kind: Literal["unary"]
    op: Literal["not", "negate"]
    value: RuleExpression
CollisionAsset: TypeAlias = Union[BoxCollisionAsset, SphereCollisionAsset, CapsuleCollisionAsset, ConvexCollisionAsset, HeightfieldCollisionAsset]
EntityTarget: TypeAlias = Union[PlayerEntityTarget, FixedEntityTarget, ActorEntityTarget, IteratedEntityTarget, ArgumentEntityTarget]
FieldScope: TypeAlias = Literal["public", "owner", "server"]
PlayerSlot: TypeAlias = Literal[1, 2, 3, 4]
Quaternion: TypeAlias = list[float]
RuleDimension: TypeAlias = Literal["2d", "3d"]
RuleEffect: TypeAlias = Union[SetGlobalEffect, SetEntityEffect, SpawnEffect, DespawnEffect, TransformEffect, ControlEffect, ScoreEffect, ObjectiveEffect, TurnEffect, PhaseEffect, ResultEffect, ReactionEffect, IfEffect, ForPlayersEffect, ForEntitiesEffect, BindPlayerEffect]
RuleExpression: TypeAlias = Union[ChooseExpression, LiteralExpression, BinaryExpression, UnaryExpression, GlobalExpression, EntityFieldExpression, ArgumentExpression, RandomExpression, PlayerExpression, ExistsExpression, PositionExpression, DistanceExpression, PhaseExpression, MyTurnExpression, ConnectedExpression, CountExpression, ElapsedExpression, RevealExpression]
ExpressionVector3: TypeAlias = list[RuleExpression]
RuleId: TypeAlias = str
RuleMode: TypeAlias = Literal["cooperative", "turn-based", "competitive-action"]
RuleValueType: TypeAlias = Union[NumberValueType, BooleanValueType, ChoiceValueType, EntityReferenceType, PlayerReferenceType]
RuleVersion: TypeAlias = str
SharedValue: TypeAlias = Union[float, bool, ChoiceValue, EntityReferenceValue, PlayerReferenceValue]
Vector3: TypeAlias = list[float]
_SCHEMAS = json.loads("{\"RuleId\":{\"type\":\"string\",\"minLength\":1,\"maxLength\":64,\"pattern\":\"^[a-z][a-z0-9_-]*$\"},\"RuleVersion\":{\"type\":\"string\",\"minLength\":1,\"maxLength\":64,\"pattern\":\"^[0-9][A-Za-z0-9.!+_-]*$\"},\"RuleMode\":{\"enum\":[\"cooperative\",\"turn-based\",\"competitive-action\"]},\"RuleDimension\":{\"enum\":[\"2d\",\"3d\"]},\"PlayerSlot\":{\"enum\":[1,2,3,4]},\"FieldScope\":{\"enum\":[\"public\",\"owner\",\"server\"]},\"Vector3\":{\"type\":\"array\",\"items\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000},\"minItems\":3,\"maxItems\":3},\"Quaternion\":{\"type\":\"array\",\"items\":{\"type\":\"number\",\"minimum\":-1,\"maximum\":1},\"minItems\":4,\"maxItems\":4},\"ChoiceValue\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"choice\"},\"id\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":31}},\"required\":[\"kind\",\"id\"],\"additionalProperties\":false},\"EntityReferenceValue\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"entity-ref\"},\"entityId\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":4294967295},\"generation\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295}},\"required\":[\"kind\",\"entityId\",\"generation\"],\"additionalProperties\":false},\"PlayerReferenceValue\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"player-ref\"},\"slot\":{\"$ref\":\"#/$defs/PlayerSlot\"}},\"required\":[\"kind\",\"slot\"],\"additionalProperties\":false},\"SharedValue\":{\"anyOf\":[{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000},{\"type\":\"boolean\"},{\"$ref\":\"#/$defs/ChoiceValue\"},{\"$ref\":\"#/$defs/EntityReferenceValue\"},{\"$ref\":\"#/$defs/PlayerReferenceValue\"}]},\"NumberValueType\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"number\"},\"minimum\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000},\"maximum\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000}},\"required\":[\"kind\",\"minimum\",\"maximum\"],\"additionalProperties\":false},\"BooleanValueType\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"boolean\"}},\"required\":[\"kind\"],\"additionalProperties\":false},\"ChoiceOption\":{\"type\":\"object\",\"properties\":{\"id\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":31},\"label\":{\"type\":\"string\",\"minLength\":1,\"maxLength\":80}},\"required\":[\"id\",\"label\"],\"additionalProperties\":false},\"ChoiceValueType\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"choice\"},\"options\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/ChoiceOption\"},\"minItems\":1,\"maxItems\":32}},\"required\":[\"kind\",\"options\"],\"additionalProperties\":false},\"EntityReferenceType\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"entity-ref\"},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"},\"ownership\":{\"enum\":[\"any\",\"actor\"]}},\"required\":[\"kind\",\"definitionId\",\"ownership\"],\"additionalProperties\":false},\"PlayerReferenceType\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"player-ref\"}},\"required\":[\"kind\"],\"additionalProperties\":false},\"RuleValueType\":{\"anyOf\":[{\"$ref\":\"#/$defs/NumberValueType\"},{\"$ref\":\"#/$defs/BooleanValueType\"},{\"$ref\":\"#/$defs/ChoiceValueType\"},{\"$ref\":\"#/$defs/EntityReferenceType\"},{\"$ref\":\"#/$defs/PlayerReferenceType\"}]},\"SharedFieldDefinition\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"scope\":{\"$ref\":\"#/$defs/FieldScope\"},\"valueType\":{\"$ref\":\"#/$defs/RuleValueType\"},\"initialValue\":{\"$ref\":\"#/$defs/SharedValue\"}},\"required\":[\"id\",\"scope\",\"valueType\",\"initialValue\"],\"additionalProperties\":false},\"FieldAssignment\":{\"type\":\"object\",\"properties\":{\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/SharedValue\"}},\"required\":[\"fieldId\",\"value\"],\"additionalProperties\":false},\"EntityDefinition\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"owner\":{\"enum\":[\"world\",\"player\"]},\"bodyKind\":{\"enum\":[\"none\",\"static\",\"kinematic\",\"dynamic\"]},\"controller\":{\"enum\":[\"none\",\"drawing\",\"top-down\",\"platformer\",\"vehicle\",\"free-3d\"]},\"maxInstances\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":128},\"fields\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/SharedFieldDefinition\"},\"minItems\":0,\"maxItems\":32},\"colliderAssetIds\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleId\"},\"minItems\":0,\"maxItems\":16}},\"required\":[\"id\",\"owner\",\"bodyKind\",\"controller\",\"maxInstances\",\"fields\",\"colliderAssetIds\"],\"additionalProperties\":false},\"EntityInstance\":{\"type\":\"object\",\"properties\":{\"entityId\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295},\"generation\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"},\"ownerSlot\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/PlayerSlot\"}]},\"position\":{\"$ref\":\"#/$defs/Vector3\"},\"rotation\":{\"$ref\":\"#/$defs/Quaternion\"},\"fields\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/FieldAssignment\"},\"minItems\":0,\"maxItems\":32},\"playerBinding\":{\"type\":\"boolean\"}},\"required\":[\"entityId\",\"generation\",\"definitionId\",\"ownerSlot\",\"position\",\"rotation\",\"fields\",\"playerBinding\"],\"additionalProperties\":false},\"FixedEntityTarget\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"fixed\"},\"entityId\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295}},\"required\":[\"kind\",\"entityId\"],\"additionalProperties\":false},\"ActorEntityTarget\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"actor\"},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"definitionId\"],\"additionalProperties\":false},\"IteratedEntityTarget\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"iterated\"},\"iteratorId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"iteratorId\"],\"additionalProperties\":false},\"ArgumentEntityTarget\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"argument\"},\"argumentId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"argumentId\"],\"additionalProperties\":false},\"EntityTarget\":{\"anyOf\":[{\"$ref\":\"#/$defs/PlayerEntityTarget\"},{\"$ref\":\"#/$defs/FixedEntityTarget\"},{\"$ref\":\"#/$defs/ActorEntityTarget\"},{\"$ref\":\"#/$defs/IteratedEntityTarget\"},{\"$ref\":\"#/$defs/ArgumentEntityTarget\"}]},\"PlayerEntityTarget\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"player\"},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"},\"player\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"definitionId\",\"player\"],\"additionalProperties\":false},\"LiteralExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"literal\"},\"value\":{\"$ref\":\"#/$defs/SharedValue\"}},\"required\":[\"kind\",\"value\"],\"additionalProperties\":false},\"BinaryExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"binary\"},\"op\":{\"enum\":[\"add\",\"subtract\",\"multiply\",\"divide\",\"modulo\",\"min\",\"max\",\"eq\",\"lt\",\"lte\",\"and\",\"or\"]},\"left\":{\"$ref\":\"#/$defs/RuleExpression\"},\"right\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"op\",\"left\",\"right\"],\"additionalProperties\":false},\"UnaryExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"unary\"},\"op\":{\"enum\":[\"not\",\"negate\"]},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"op\",\"value\"],\"additionalProperties\":false},\"GlobalExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"global\"},\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"fieldId\"],\"additionalProperties\":false},\"EntityFieldExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"entity-field\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"},\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"target\",\"fieldId\"],\"additionalProperties\":false},\"ArgumentExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"argument\"},\"argumentId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"argumentId\"],\"additionalProperties\":false},\"RandomExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"random\"},\"stream\":{\"enum\":[\"public\",\"private\"]},\"minimum\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000},\"maximum\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000}},\"required\":[\"kind\",\"stream\",\"minimum\",\"maximum\"],\"additionalProperties\":false},\"PlayerExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"player\"},\"source\":{\"enum\":[\"actor\",\"current-turn\",\"iterator\"]},\"iteratorId\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/RuleId\"}]}},\"required\":[\"kind\",\"source\",\"iteratorId\"],\"additionalProperties\":false},\"ExistsExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"exists\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"}},\"required\":[\"kind\",\"target\"],\"additionalProperties\":false},\"PositionExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"position\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"},\"axis\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":2}},\"required\":[\"kind\",\"target\",\"axis\"],\"additionalProperties\":false},\"DistanceExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"distance\"},\"a\":{\"$ref\":\"#/$defs/EntityTarget\"},\"b\":{\"$ref\":\"#/$defs/EntityTarget\"}},\"required\":[\"kind\",\"a\",\"b\"],\"additionalProperties\":false},\"PhaseExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"in-phase\"},\"phaseId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"phaseId\"],\"additionalProperties\":false},\"MyTurnExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"my-turn\"}},\"required\":[\"kind\"],\"additionalProperties\":false},\"ConnectedExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"connected\"},\"player\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"player\"],\"additionalProperties\":false},\"CountExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"player-count\"}},\"required\":[\"kind\"],\"additionalProperties\":false},\"ElapsedExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"elapsed-ticks\"}},\"required\":[\"kind\"],\"additionalProperties\":false},\"RevealExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"reveal\"},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"value\"],\"additionalProperties\":false},\"RuleExpression\":{\"anyOf\":[{\"$ref\":\"#/$defs/ChooseExpression\"},{\"$ref\":\"#/$defs/LiteralExpression\"},{\"$ref\":\"#/$defs/BinaryExpression\"},{\"$ref\":\"#/$defs/UnaryExpression\"},{\"$ref\":\"#/$defs/GlobalExpression\"},{\"$ref\":\"#/$defs/EntityFieldExpression\"},{\"$ref\":\"#/$defs/ArgumentExpression\"},{\"$ref\":\"#/$defs/RandomExpression\"},{\"$ref\":\"#/$defs/PlayerExpression\"},{\"$ref\":\"#/$defs/ExistsExpression\"},{\"$ref\":\"#/$defs/PositionExpression\"},{\"$ref\":\"#/$defs/DistanceExpression\"},{\"$ref\":\"#/$defs/PhaseExpression\"},{\"$ref\":\"#/$defs/MyTurnExpression\"},{\"$ref\":\"#/$defs/ConnectedExpression\"},{\"$ref\":\"#/$defs/CountExpression\"},{\"$ref\":\"#/$defs/ElapsedExpression\"},{\"$ref\":\"#/$defs/RevealExpression\"}]},\"ChooseExpression\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"choose\"},\"stream\":{\"enum\":[\"public\",\"private\"]},\"choices\":{\"type\":\"array\",\"items\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":31},\"minItems\":1,\"maxItems\":32}},\"required\":[\"kind\",\"stream\",\"choices\"],\"additionalProperties\":false},\"ExpressionVector3\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleExpression\"},\"minItems\":3,\"maxItems\":3},\"SetGlobalEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"set-global\"},\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"fieldId\",\"value\"],\"additionalProperties\":false},\"SetEntityEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"set-entity\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"},\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"target\",\"fieldId\",\"value\"],\"additionalProperties\":false},\"SpawnEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"spawn\"},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"},\"owner\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/RuleExpression\"}]},\"position\":{\"$ref\":\"#/$defs/ExpressionVector3\"},\"fields\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/SpawnFieldExpression\"},\"minItems\":0,\"maxItems\":32},\"bindPlayer\":{\"type\":\"boolean\"}},\"required\":[\"kind\",\"definitionId\",\"owner\",\"position\",\"fields\",\"bindPlayer\"],\"additionalProperties\":false},\"DespawnEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"despawn\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"}},\"required\":[\"kind\",\"target\"],\"additionalProperties\":false},\"TransformEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"transform\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"},\"position\":{\"$ref\":\"#/$defs/ExpressionVector3\"}},\"required\":[\"kind\",\"target\",\"position\"],\"additionalProperties\":false},\"ControlEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"control\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"},\"axes\":{\"$ref\":\"#/$defs/ExpressionVector3\"},\"jump\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"target\",\"axes\",\"jump\"],\"additionalProperties\":false},\"ScoreEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"score\"},\"teamId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"teamId\",\"value\"],\"additionalProperties\":false},\"ObjectiveEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"objective\"},\"objectiveId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"objectiveId\",\"value\"],\"additionalProperties\":false},\"TurnEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"turn\"},\"player\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"kind\",\"player\"],\"additionalProperties\":false},\"PhaseEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"phase\"},\"phaseId\":{\"$ref\":\"#/$defs/RuleId\"}},\"required\":[\"kind\",\"phaseId\"],\"additionalProperties\":false},\"ResultEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"result\"},\"winner\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/RuleExpression\"}]}},\"required\":[\"kind\",\"winner\"],\"additionalProperties\":false},\"ReactionEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"reaction\"},\"choiceId\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":31}},\"required\":[\"kind\",\"choiceId\"],\"additionalProperties\":false},\"IfEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"if\"},\"condition\":{\"$ref\":\"#/$defs/RuleExpression\"},\"onTrue\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleEffect\"},\"minItems\":0,\"maxItems\":32},\"onFalse\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleEffect\"},\"minItems\":0,\"maxItems\":32}},\"required\":[\"kind\",\"condition\",\"onTrue\",\"onFalse\"],\"additionalProperties\":false},\"ForPlayersEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"for-players\"},\"iteratorId\":{\"$ref\":\"#/$defs/RuleId\"},\"maxIterations\":{\"const\":4},\"body\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleEffect\"},\"minItems\":0,\"maxItems\":32}},\"required\":[\"kind\",\"iteratorId\",\"maxIterations\",\"body\"],\"additionalProperties\":false},\"ForEntitiesEffect\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"for-entities\"},\"iteratorId\":{\"$ref\":\"#/$defs/RuleId\"},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"},\"maxIterations\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":128},\"body\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleEffect\"},\"minItems\":0,\"maxItems\":32}},\"required\":[\"kind\",\"iteratorId\",\"definitionId\",\"maxIterations\",\"body\"],\"additionalProperties\":false},\"RuleEffect\":{\"anyOf\":[{\"$ref\":\"#/$defs/SetGlobalEffect\"},{\"$ref\":\"#/$defs/SetEntityEffect\"},{\"$ref\":\"#/$defs/SpawnEffect\"},{\"$ref\":\"#/$defs/DespawnEffect\"},{\"$ref\":\"#/$defs/TransformEffect\"},{\"$ref\":\"#/$defs/ControlEffect\"},{\"$ref\":\"#/$defs/ScoreEffect\"},{\"$ref\":\"#/$defs/ObjectiveEffect\"},{\"$ref\":\"#/$defs/TurnEffect\"},{\"$ref\":\"#/$defs/PhaseEffect\"},{\"$ref\":\"#/$defs/ResultEffect\"},{\"$ref\":\"#/$defs/ReactionEffect\"},{\"$ref\":\"#/$defs/IfEffect\"},{\"$ref\":\"#/$defs/ForPlayersEffect\"},{\"$ref\":\"#/$defs/ForEntitiesEffect\"},{\"$ref\":\"#/$defs/BindPlayerEffect\"}]},\"ActionArgument\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"valueType\":{\"$ref\":\"#/$defs/RuleValueType\"}},\"required\":[\"id\",\"valueType\"],\"additionalProperties\":false},\"ActionDefinition\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"trigger\":{\"enum\":[\"input\",\"tick\",\"started\",\"player-joined\",\"player-left\",\"phase-entered\"]},\"allowedRoles\":{\"type\":\"array\",\"items\":{\"enum\":[\"host\",\"player\"]},\"minItems\":0,\"maxItems\":2},\"phaseIds\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleId\"},\"minItems\":0,\"maxItems\":16},\"arguments\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/ActionArgument\"},\"minItems\":0,\"maxItems\":16},\"condition\":{\"$ref\":\"#/$defs/RuleExpression\"},\"effects\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleEffect\"},\"minItems\":0,\"maxItems\":32}},\"required\":[\"id\",\"trigger\",\"allowedRoles\",\"phaseIds\",\"arguments\",\"condition\",\"effects\"],\"additionalProperties\":false},\"PhaseDefinition\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"mode\":{\"$ref\":\"#/$defs/RuleMode\"},\"turnDurationTicks\":{\"anyOf\":[{\"type\":\"null\"},{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295}]},\"joinPolicy\":{\"enum\":[\"lobby-only\",\"safe-checkpoint\"]},\"nextPhaseId\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/RuleId\"}]},\"transition\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"id\",\"mode\",\"turnDurationTicks\",\"joinPolicy\",\"nextPhaseId\",\"transition\"],\"additionalProperties\":false},\"TeamDefinition\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"players\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/PlayerSlot\"},\"minItems\":1,\"maxItems\":4},\"initialScore\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000}},\"required\":[\"id\",\"players\",\"initialScore\"],\"additionalProperties\":false},\"ObjectiveDefinition\":{\"type\":\"object\",\"properties\":{\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"target\":{\"type\":\"number\",\"minimum\":0.0001,\"maximum\":1000000},\"initialProgress\":{\"type\":\"number\",\"minimum\":0,\"maximum\":1000000}},\"required\":[\"id\",\"target\",\"initialProgress\"],\"additionalProperties\":false},\"BoxCollisionAsset\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"box\"},\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"halfExtents\":{\"$ref\":\"#/$defs/Vector3\"}},\"required\":[\"kind\",\"id\",\"halfExtents\"],\"additionalProperties\":false},\"SphereCollisionAsset\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"sphere\"},\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"radius\":{\"type\":\"number\",\"minimum\":0.0001,\"maximum\":1000000}},\"required\":[\"kind\",\"id\",\"radius\"],\"additionalProperties\":false},\"CapsuleCollisionAsset\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"capsule\"},\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"halfHeight\":{\"type\":\"number\",\"minimum\":0.0001,\"maximum\":1000000},\"radius\":{\"type\":\"number\",\"minimum\":0.0001,\"maximum\":1000000}},\"required\":[\"kind\",\"id\",\"halfHeight\",\"radius\"],\"additionalProperties\":false},\"ConvexCollisionAsset\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"convex\"},\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"vertices\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/Vector3\"},\"minItems\":3,\"maxItems\":64}},\"required\":[\"kind\",\"id\",\"vertices\"],\"additionalProperties\":false},\"HeightfieldCollisionAsset\":{\"type\":\"object\",\"properties\":{\"kind\":{\"const\":\"heightfield\"},\"id\":{\"$ref\":\"#/$defs/RuleId\"},\"rows\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":65},\"columns\":{\"type\":\"integer\",\"minimum\":2,\"maximum\":65},\"scale\":{\"$ref\":\"#/$defs/Vector3\"},\"heights\":{\"type\":\"array\",\"items\":{\"type\":\"number\",\"minimum\":-1000000,\"maximum\":1000000},\"minItems\":2,\"maxItems\":4225}},\"required\":[\"kind\",\"id\",\"rows\",\"columns\",\"scale\",\"heights\"],\"additionalProperties\":false},\"CollisionAsset\":{\"anyOf\":[{\"$ref\":\"#/$defs/BoxCollisionAsset\"},{\"$ref\":\"#/$defs/SphereCollisionAsset\"},{\"$ref\":\"#/$defs/CapsuleCollisionAsset\"},{\"$ref\":\"#/$defs/ConvexCollisionAsset\"},{\"$ref\":\"#/$defs/HeightfieldCollisionAsset\"}]},\"InitialRuleState\":{\"type\":\"object\",\"properties\":{\"entities\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/EntityInstance\"},\"minItems\":0,\"maxItems\":128},\"globals\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/FieldAssignment\"},\"minItems\":0,\"maxItems\":64}},\"required\":[\"entities\",\"globals\"],\"additionalProperties\":false},\"RulesArtifact\":{\"type\":\"object\",\"properties\":{\"version\":{\"const\":1},\"abiVersion\":{\"const\":1},\"protocolVersion\":{\"const\":1},\"limitsVersion\":{\"const\":1},\"compilerVersion\":{\"$ref\":\"#/$defs/RuleVersion\"},\"dimension\":{\"$ref\":\"#/$defs/RuleDimension\"},\"mode\":{\"$ref\":\"#/$defs/RuleMode\"},\"enabledModes\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/RuleMode\"},\"minItems\":1,\"maxItems\":3},\"phases\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/PhaseDefinition\"},\"minItems\":1,\"maxItems\":16},\"initialPhaseId\":{\"$ref\":\"#/$defs/RuleId\"},\"entities\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/EntityDefinition\"},\"minItems\":0,\"maxItems\":128},\"globals\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/SharedFieldDefinition\"},\"minItems\":0,\"maxItems\":64},\"teams\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/TeamDefinition\"},\"minItems\":0,\"maxItems\":4},\"objectives\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/ObjectiveDefinition\"},\"minItems\":0,\"maxItems\":32},\"actions\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/ActionDefinition\"},\"minItems\":0,\"maxItems\":64},\"initialState\":{\"$ref\":\"#/$defs/InitialRuleState\"},\"assets\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/CollisionAsset\"},\"minItems\":0,\"maxItems\":512}},\"required\":[\"version\",\"abiVersion\",\"protocolVersion\",\"limitsVersion\",\"compilerVersion\",\"dimension\",\"mode\",\"enabledModes\",\"phases\",\"initialPhaseId\",\"entities\",\"globals\",\"teams\",\"objectives\",\"actions\",\"initialState\",\"assets\"],\"additionalProperties\":false},\"SpawnFieldExpression\":{\"type\":\"object\",\"properties\":{\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/RuleExpression\"}},\"required\":[\"fieldId\",\"value\"],\"additionalProperties\":false},\"BindPlayerEffect\":{\"type\":\"object\",\"properties\":{\"player\":{\"$ref\":\"#/$defs/RuleExpression\"},\"target\":{\"$ref\":\"#/$defs/EntityTarget\"},\"kind\":{\"const\":\"bind-player\"},\"ownerPolicy\":{\"enum\":[\"reset\",\"transfer-private\"]}},\"required\":[\"kind\",\"target\",\"player\",\"ownerPolicy\"],\"additionalProperties\":false},\"StateFieldValue\":{\"type\":\"object\",\"properties\":{\"fieldId\":{\"$ref\":\"#/$defs/RuleId\"},\"value\":{\"$ref\":\"#/$defs/SharedValue\"}},\"required\":[\"fieldId\",\"value\"],\"additionalProperties\":false},\"EntityStateView\":{\"type\":\"object\",\"properties\":{\"entityId\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295},\"generation\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":4294967295},\"definitionId\":{\"$ref\":\"#/$defs/RuleId\"},\"ownerSlot\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/PlayerSlot\"}]},\"position\":{\"$ref\":\"#/$defs/Vector3\"},\"rotation\":{\"$ref\":\"#/$defs/Quaternion\"},\"fields\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/StateFieldValue\"},\"minItems\":0,\"maxItems\":32}},\"required\":[\"entityId\",\"generation\",\"definitionId\",\"ownerSlot\",\"position\",\"rotation\",\"fields\"],\"additionalProperties\":false},\"PublicState\":{\"type\":\"object\",\"properties\":{\"version\":{\"const\":1},\"tick\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":4294967295},\"revision\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":4294967295},\"phaseId\":{\"$ref\":\"#/$defs/RuleId\"},\"mode\":{\"$ref\":\"#/$defs/RuleMode\"},\"currentPlayer\":{\"anyOf\":[{\"type\":\"null\"},{\"$ref\":\"#/$defs/PlayerSlot\"}]},\"globals\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/StateFieldValue\"},\"minItems\":0,\"maxItems\":64},\"entities\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/EntityStateView\"},\"minItems\":0,\"maxItems\":128}},\"required\":[\"version\",\"tick\",\"revision\",\"phaseId\",\"mode\",\"currentPlayer\",\"globals\",\"entities\"],\"additionalProperties\":false},\"PrivateState\":{\"type\":\"object\",\"properties\":{\"version\":{\"const\":1},\"tick\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":4294967295},\"revision\":{\"type\":\"integer\",\"minimum\":0,\"maximum\":4294967295},\"playerSlot\":{\"$ref\":\"#/$defs/PlayerSlot\"},\"entities\":{\"type\":\"array\",\"items\":{\"$ref\":\"#/$defs/EntityStateView\"},\"minItems\":0,\"maxItems\":128}},\"required\":[\"version\",\"tick\",\"revision\",\"playerSlot\",\"entities\"],\"additionalProperties\":false}}")
def _is_rules_artifact(value:object)->TypeGuard[RulesArtifact]:
    return validate_shape(_SCHEMAS, "RulesArtifact", value) is None
def parse_rules_artifact(value:object)->RulesArtifact:
    copied=copy_json(value,262144,40000,64)
    if _is_rules_artifact(copied):
        return copied
    raise ShapeError(validate_shape(_SCHEMAS,"RulesArtifact",copied) or "$", "shape")
def _is_public_state(value:object)->TypeGuard[PublicState]:
    return validate_shape(_SCHEMAS, "PublicState", value) is None
def parse_public_state(value:object)->PublicState:
    copied=copy_json(value,2097152,40000,64)
    if _is_public_state(copied):
        return copied
    raise ShapeError(validate_shape(_SCHEMAS,"PublicState",copied) or "$", "shape")
def _is_private_state(value:object)->TypeGuard[PrivateState]:
    return validate_shape(_SCHEMAS, "PrivateState", value) is None
def parse_private_state(value:object)->PrivateState:
    copied=copy_json(value,2097152,40000,64)
    if _is_private_state(copied):
        return copied
    raise ShapeError(validate_shape(_SCHEMAS,"PrivateState",copied) or "$", "shape")
def _is_shared_value(value:object)->TypeGuard[SharedValue]:
    return validate_shape(_SCHEMAS, "SharedValue", value) is None
def parse_shared_value(value:object)->SharedValue:
    copied=copy_json(value,4096,40000,64)
    if _is_shared_value(copied):
        return copied
    raise ShapeError(validate_shape(_SCHEMAS,"SharedValue",copied) or "$", "shape")
