// Gerado por gen-bindings.ts. Schema f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263; gerador 3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d. Não editar.
use serde::{Deserialize, Serialize};
pub const SCHEMA_HASH: &str = "f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263";
pub const GENERATOR_HASH: &str = "3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d";
pub const ABI_VERSION: u32 = 1;
pub const ABI_BUFFER_BYTES: usize = 2097152;
pub const ABI_MEMORY_BYTES: usize = 33554432;
pub const MAX_JSON_NODES: usize = 40000;
pub const MAX_JSON_DEPTH: usize = 64;
pub const MAX_RULES_BYTES: usize = 262144;
pub mod limits {
pub const VERSION: usize = 1;
pub const AUTHOR_ROOMS: usize = 3;
pub const PLAYERS_PER_ROOM: usize = 4;
pub const HOSTED_ROOMS_PER_PARTICIPANT: usize = 1;
pub const RECONNECT_MS: usize = 60000;
pub const EMPTY_ROOM_MS: usize = 120000;
pub const LOBBY_IDLE_MS: usize = 300000;
pub const AUTHORITATIVE_HZ: usize = 30;
pub const PHYSICS_SUBSTEPS: usize = 2;
pub const PHYSICS_HZ: usize = 60;
pub const DELTA_HZ: usize = 15;
pub const REFERENCE_SNAPSHOT_HZ: usize = 1;
pub const INPUTS_PER_PLAYER_PER_SECOND: usize = 30;
pub const INPUT_BURST: usize = 10;
pub const MOVEMENT_INPUTS_PER_PLAYER_PER_TICK: usize = 1;
pub const MAX_CONTROL_ENVELOPE_BYTES: usize = 4096;
pub const CONTROL_ACTIONS_PER_SECOND: usize = 5;
pub const CONTROL_ACTION_BURST: usize = 5;
pub const REACTION_INTERVAL_MS: usize = 2000;
pub const MAX_ENTITIES: usize = 128;
pub const MAX_DYNAMIC_BODIES: usize = 64;
pub const MAX_COLLIDERS: usize = 512;
pub const MAX_ENTITY_SHARED_FIELDS: usize = 32;
pub const MAX_GLOBAL_SHARED_FIELDS: usize = 64;
pub const MAX_CHOICES_PER_FIELD: usize = 32;
pub const MAX_QUEUED_INPUTS_PER_PLAYER: usize = 64;
pub const MAX_PENDING_COMMANDS_PER_ROOM: usize = 32;
pub const MAX_RULES_BYTES: usize = 262144;
pub const MAX_CHECKPOINT_BYTES: usize = 2097152;
pub const KERNEL_MEMORY_BYTES: usize = 33554432;
pub const MAX_RULE_OPS_PER_TICK: usize = 10000;
pub const MAX_EFFECTS_PER_COMMAND: usize = 32;
pub const MAX_EXPRESSION_DEPTH: usize = 16;
pub const MAX_CONNECTION_SEND_QUEUE_BYTES: usize = 262144;
pub const ROOM_OUTPUT_BYTES_PER_SECOND: usize = 262144;
pub const ROOM_OUTPUT_BURST_BYTES: usize = 524288;
pub const MAX_KERNEL_CALLS_IN_FLIGHT: usize = 1;
pub const KERNEL_DEADLINE_MS: usize = 100;
pub const UPGRADE_TICKET_MS: usize = 30000;
pub const SEAT_RESERVATION_MS: usize = 30000;
pub const RIGHTS_LEASE_MS: usize = 15000;
pub const PROCESS_LEASE_MS: usize = 10000;
pub const PROCESS_LEASE_RENEW_MS: usize = 3000;
pub const CHECKPOINT_INTERVAL_MS: usize = 5000;
pub const INPUT_JOURNAL_FLUSH_MS: usize = 1000;
pub const MAX_DURABILITY_LAG_MS: usize = 5000;
pub const PREDICTION_HISTORY_MS: usize = 2000;
pub const COMPETITIVE_REWIND_MS: usize = 200;
pub const GUEST_PROFILES_PER_GUARDIAN_ACCOUNT: usize = 3;
pub const INVITATION_IDLE_MS: usize = 86400000;
pub const INVITATION_MAX_LIFETIME_MS: usize = 604800000;
pub const MAX_UINT32: usize = 4294967295;
pub const MAX_ACTION_VALUES: usize = 16;
pub const ACTION_REFERENCE_WORD_BITS: usize = 16;
pub const ACTION_ENTITY_REFERENCE_WORDS: usize = 4;
pub const MAX_ACTION_ID_CHARS: usize = 64;
pub const MAX_NUMERIC_MAGNITUDE: usize = 1000000;
pub const MAX_RULE_PHASES: usize = 16;
pub const MAX_RULE_ACTIONS: usize = 64;
pub const MAX_RULE_TEAMS: usize = 4;
pub const MAX_RULE_OBJECTIVES: usize = 32;
pub const MAX_TEMPLATE_COLLIDERS: usize = 16;
pub const MAX_HULL_VERTICES: usize = 64;
pub const MAX_HEIGHTFIELD_SIDE: usize = 65;
pub const MAX_HEIGHTFIELD_SAMPLES: usize = 4225;
pub const MAX_RULES_JSON_NODES: usize = 40000;
pub const MAX_RULES_JSON_DEPTH: usize = 64;
pub const MAX_RULE_EFFECT_DEPTH: usize = 16;
pub const MAX_PHASE_TRANSITIONS_PER_TICK: usize = 1;
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ActionArgument {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="valueType")]
    pub value_type: Box<RuleValueType>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ActionDefinition {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="trigger")]
    pub trigger: ActionDefinitionTrigger,
    #[serde(rename="allowedRoles")]
    pub allowed_roles: Vec<ActionDefinitionAllowedRolesItem>,
    #[serde(rename="phaseIds")]
    pub phase_ids: Vec<Box<RuleId>>,
    #[serde(rename="arguments")]
    pub arguments: Vec<Box<ActionArgument>>,
    #[serde(rename="condition")]
    pub condition: Box<RuleExpression>,
    #[serde(rename="effects")]
    pub effects: Vec<Box<RuleEffect>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ActorEntityTarget {
    #[serde(rename="kind")]
    pub kind: ActorEntityTargetKind,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ArgumentEntityTarget {
    #[serde(rename="kind")]
    pub kind: ArgumentEntityTargetKind,
    #[serde(rename="argumentId")]
    pub argument_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ArgumentExpression {
    #[serde(rename="kind")]
    pub kind: ArgumentExpressionKind,
    #[serde(rename="argumentId")]
    pub argument_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct BinaryExpression {
    #[serde(rename="kind")]
    pub kind: BinaryExpressionKind,
    #[serde(rename="op")]
    pub op: BinaryExpressionOp,
    #[serde(rename="left")]
    pub left: Box<RuleExpression>,
    #[serde(rename="right")]
    pub right: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct BindPlayerEffect {
    #[serde(rename="player")]
    pub player: Box<RuleExpression>,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
    #[serde(rename="kind")]
    pub kind: BindPlayerEffectKind,
    #[serde(rename="ownerPolicy")]
    pub owner_policy: BindPlayerEffectOwnerPolicy,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct BooleanValueType {
    #[serde(rename="kind")]
    pub kind: BooleanValueTypeKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct BoxCollisionAsset {
    #[serde(rename="kind")]
    pub kind: BoxCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="halfExtents")]
    pub half_extents: Box<Vector3>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CapsuleCollisionAsset {
    #[serde(rename="kind")]
    pub kind: CapsuleCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="halfHeight")]
    pub half_height: f64,
    #[serde(rename="radius")]
    pub radius: f64,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChoiceOption {
    #[serde(rename="id")]
    pub id: u32,
    #[serde(rename="label")]
    pub label: String,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChoiceValue {
    #[serde(rename="kind")]
    pub kind: ChoiceValueKind,
    #[serde(rename="id")]
    pub id: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChoiceValueType {
    #[serde(rename="kind")]
    pub kind: ChoiceValueTypeKind,
    #[serde(rename="options")]
    pub options: Vec<Box<ChoiceOption>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChooseExpression {
    #[serde(rename="kind")]
    pub kind: ChooseExpressionKind,
    #[serde(rename="stream")]
    pub stream: ChooseExpressionStream,
    #[serde(rename="choices")]
    pub choices: Vec<u32>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum CollisionAsset {
    V0(Box<BoxCollisionAsset>),
    V1(Box<SphereCollisionAsset>),
    V2(Box<CapsuleCollisionAsset>),
    V3(Box<ConvexCollisionAsset>),
    V4(Box<HeightfieldCollisionAsset>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ConnectedExpression {
    #[serde(rename="kind")]
    pub kind: ConnectedExpressionKind,
    #[serde(rename="player")]
    pub player: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ControlEffect {
    #[serde(rename="kind")]
    pub kind: ControlEffectKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
    #[serde(rename="axes")]
    pub axes: Box<ExpressionVector3>,
    #[serde(rename="jump")]
    pub jump: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ConvexCollisionAsset {
    #[serde(rename="kind")]
    pub kind: ConvexCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="vertices")]
    pub vertices: Vec<Box<Vector3>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CountExpression {
    #[serde(rename="kind")]
    pub kind: CountExpressionKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DespawnEffect {
    #[serde(rename="kind")]
    pub kind: DespawnEffectKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DistanceExpression {
    #[serde(rename="kind")]
    pub kind: DistanceExpressionKind,
    #[serde(rename="a")]
    pub a: Box<EntityTarget>,
    #[serde(rename="b")]
    pub b: Box<EntityTarget>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ElapsedExpression {
    #[serde(rename="kind")]
    pub kind: ElapsedExpressionKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityDefinition {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="owner")]
    pub owner: EntityDefinitionOwner,
    #[serde(rename="bodyKind")]
    pub body_kind: EntityDefinitionBodyKind,
    #[serde(rename="controller")]
    pub controller: EntityDefinitionController,
    #[serde(rename="maxInstances")]
    pub max_instances: u32,
    #[serde(rename="fields")]
    pub fields: Vec<Box<SharedFieldDefinition>>,
    #[serde(rename="colliderAssetIds")]
    pub collider_asset_ids: Vec<Box<RuleId>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityFieldExpression {
    #[serde(rename="kind")]
    pub kind: EntityFieldExpressionKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityInstance {
    #[serde(rename="entityId")]
    pub entity_id: u32,
    #[serde(rename="generation")]
    pub generation: u32,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
    #[serde(rename="ownerSlot")]
    pub owner_slot: super::wire::Nullable<Box<PlayerSlot>>,
    #[serde(rename="position")]
    pub position: Box<Vector3>,
    #[serde(rename="rotation")]
    pub rotation: Box<Quaternion>,
    #[serde(rename="fields")]
    pub fields: Vec<Box<FieldAssignment>>,
    #[serde(rename="playerBinding")]
    pub player_binding: bool,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityReferenceType {
    #[serde(rename="kind")]
    pub kind: EntityReferenceTypeKind,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
    #[serde(rename="ownership")]
    pub ownership: EntityReferenceTypeOwnership,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityReferenceValue {
    #[serde(rename="kind")]
    pub kind: EntityReferenceValueKind,
    #[serde(rename="entityId")]
    pub entity_id: u32,
    #[serde(rename="generation")]
    pub generation: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityStateView {
    #[serde(rename="entityId")]
    pub entity_id: u32,
    #[serde(rename="generation")]
    pub generation: u32,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
    #[serde(rename="ownerSlot")]
    pub owner_slot: super::wire::Nullable<Box<PlayerSlot>>,
    #[serde(rename="position")]
    pub position: Box<Vector3>,
    #[serde(rename="rotation")]
    pub rotation: Box<Quaternion>,
    #[serde(rename="fields")]
    pub fields: Vec<Box<StateFieldValue>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum EntityTarget {
    V0(Box<PlayerEntityTarget>),
    V1(Box<FixedEntityTarget>),
    V2(Box<ActorEntityTarget>),
    V3(Box<IteratedEntityTarget>),
    V4(Box<ArgumentEntityTarget>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ExistsExpression {
    #[serde(rename="kind")]
    pub kind: ExistsExpressionKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
}
pub type ExpressionVector3 = [Box<RuleExpression>; 3];
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct FieldAssignment {
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<SharedValue>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct FixedEntityTarget {
    #[serde(rename="kind")]
    pub kind: FixedEntityTargetKind,
    #[serde(rename="entityId")]
    pub entity_id: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ForEntitiesEffect {
    #[serde(rename="kind")]
    pub kind: ForEntitiesEffectKind,
    #[serde(rename="iteratorId")]
    pub iterator_id: Box<RuleId>,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
    #[serde(rename="maxIterations")]
    pub max_iterations: u32,
    #[serde(rename="body")]
    pub body: Vec<Box<RuleEffect>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ForPlayersEffect {
    #[serde(rename="kind")]
    pub kind: ForPlayersEffectKind,
    #[serde(rename="iteratorId")]
    pub iterator_id: Box<RuleId>,
    #[serde(rename="maxIterations")]
    pub max_iterations: super::wire::ConstU32<4>,
    #[serde(rename="body")]
    pub body: Vec<Box<RuleEffect>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GlobalExpression {
    #[serde(rename="kind")]
    pub kind: GlobalExpressionKind,
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct HeightfieldCollisionAsset {
    #[serde(rename="kind")]
    pub kind: HeightfieldCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="rows")]
    pub rows: u32,
    #[serde(rename="columns")]
    pub columns: u32,
    #[serde(rename="scale")]
    pub scale: Box<Vector3>,
    #[serde(rename="heights")]
    pub heights: Vec<f64>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct IfEffect {
    #[serde(rename="kind")]
    pub kind: IfEffectKind,
    #[serde(rename="condition")]
    pub condition: Box<RuleExpression>,
    #[serde(rename="onTrue")]
    pub on_true: Vec<Box<RuleEffect>>,
    #[serde(rename="onFalse")]
    pub on_false: Vec<Box<RuleEffect>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct InitialRuleState {
    #[serde(rename="entities")]
    pub entities: Vec<Box<EntityInstance>>,
    #[serde(rename="globals")]
    pub globals: Vec<Box<FieldAssignment>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct IteratedEntityTarget {
    #[serde(rename="kind")]
    pub kind: IteratedEntityTargetKind,
    #[serde(rename="iteratorId")]
    pub iterator_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct LiteralExpression {
    #[serde(rename="kind")]
    pub kind: LiteralExpressionKind,
    #[serde(rename="value")]
    pub value: Box<SharedValue>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct MyTurnExpression {
    #[serde(rename="kind")]
    pub kind: MyTurnExpressionKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct NumberValueType {
    #[serde(rename="kind")]
    pub kind: NumberValueTypeKind,
    #[serde(rename="minimum")]
    pub minimum: f64,
    #[serde(rename="maximum")]
    pub maximum: f64,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ObjectiveDefinition {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="target")]
    pub target: f64,
    #[serde(rename="initialProgress")]
    pub initial_progress: f64,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ObjectiveEffect {
    #[serde(rename="kind")]
    pub kind: ObjectiveEffectKind,
    #[serde(rename="objectiveId")]
    pub objective_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PhaseDefinition {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="mode")]
    pub mode: Box<RuleMode>,
    #[serde(rename="turnDurationTicks")]
    pub turn_duration_ticks: super::wire::Nullable<u32>,
    #[serde(rename="joinPolicy")]
    pub join_policy: PhaseDefinitionJoinPolicy,
    #[serde(rename="nextPhaseId")]
    pub next_phase_id: super::wire::Nullable<Box<RuleId>>,
    #[serde(rename="transition")]
    pub transition: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PhaseEffect {
    #[serde(rename="kind")]
    pub kind: PhaseEffectKind,
    #[serde(rename="phaseId")]
    pub phase_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PhaseExpression {
    #[serde(rename="kind")]
    pub kind: PhaseExpressionKind,
    #[serde(rename="phaseId")]
    pub phase_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PlayerEntityTarget {
    #[serde(rename="kind")]
    pub kind: PlayerEntityTargetKind,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
    #[serde(rename="player")]
    pub player: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PlayerExpression {
    #[serde(rename="kind")]
    pub kind: PlayerExpressionKind,
    #[serde(rename="source")]
    pub source: PlayerExpressionSource,
    #[serde(rename="iteratorId")]
    pub iterator_id: super::wire::Nullable<Box<RuleId>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PlayerReferenceType {
    #[serde(rename="kind")]
    pub kind: PlayerReferenceTypeKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PlayerReferenceValue {
    #[serde(rename="kind")]
    pub kind: PlayerReferenceValueKind,
    #[serde(rename="slot")]
    pub slot: Box<PlayerSlot>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PositionExpression {
    #[serde(rename="kind")]
    pub kind: PositionExpressionKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
    #[serde(rename="axis")]
    pub axis: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PrivateState {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="revision")]
    pub revision: u32,
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="entities")]
    pub entities: Vec<Box<EntityStateView>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PublicState {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="revision")]
    pub revision: u32,
    #[serde(rename="phaseId")]
    pub phase_id: Box<RuleId>,
    #[serde(rename="mode")]
    pub mode: Box<RuleMode>,
    #[serde(rename="currentPlayer")]
    pub current_player: super::wire::Nullable<Box<PlayerSlot>>,
    #[serde(rename="globals")]
    pub globals: Vec<Box<StateFieldValue>>,
    #[serde(rename="entities")]
    pub entities: Vec<Box<EntityStateView>>,
}
pub type Quaternion = [f64; 4];
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RandomExpression {
    #[serde(rename="kind")]
    pub kind: RandomExpressionKind,
    #[serde(rename="stream")]
    pub stream: RandomExpressionStream,
    #[serde(rename="minimum")]
    pub minimum: f64,
    #[serde(rename="maximum")]
    pub maximum: f64,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ReactionEffect {
    #[serde(rename="kind")]
    pub kind: ReactionEffectKind,
    #[serde(rename="choiceId")]
    pub choice_id: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ResultEffect {
    #[serde(rename="kind")]
    pub kind: ResultEffectKind,
    #[serde(rename="winner")]
    pub winner: super::wire::Nullable<Box<RuleExpression>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RevealExpression {
    #[serde(rename="kind")]
    pub kind: RevealExpressionKind,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum RuleEffect {
    V0(Box<SetGlobalEffect>),
    V1(Box<SetEntityEffect>),
    V2(Box<SpawnEffect>),
    V3(Box<DespawnEffect>),
    V4(Box<TransformEffect>),
    V5(Box<ControlEffect>),
    V6(Box<ScoreEffect>),
    V7(Box<ObjectiveEffect>),
    V8(Box<TurnEffect>),
    V9(Box<PhaseEffect>),
    V10(Box<ResultEffect>),
    V11(Box<ReactionEffect>),
    V12(Box<IfEffect>),
    V13(Box<ForPlayersEffect>),
    V14(Box<ForEntitiesEffect>),
    V15(Box<BindPlayerEffect>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum RuleExpression {
    V0(Box<ChooseExpression>),
    V1(Box<LiteralExpression>),
    V2(Box<BinaryExpression>),
    V3(Box<UnaryExpression>),
    V4(Box<GlobalExpression>),
    V5(Box<EntityFieldExpression>),
    V6(Box<ArgumentExpression>),
    V7(Box<RandomExpression>),
    V8(Box<PlayerExpression>),
    V9(Box<ExistsExpression>),
    V10(Box<PositionExpression>),
    V11(Box<DistanceExpression>),
    V12(Box<PhaseExpression>),
    V13(Box<MyTurnExpression>),
    V14(Box<ConnectedExpression>),
    V15(Box<CountExpression>),
    V16(Box<ElapsedExpression>),
    V17(Box<RevealExpression>),
}
pub type RuleId = String;
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum RuleValueType {
    V0(Box<NumberValueType>),
    V1(Box<BooleanValueType>),
    V2(Box<ChoiceValueType>),
    V3(Box<EntityReferenceType>),
    V4(Box<PlayerReferenceType>),
}
pub type RuleVersion = String;
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RulesArtifact {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="abiVersion")]
    pub abi_version: super::wire::ConstU32<1>,
    #[serde(rename="protocolVersion")]
    pub protocol_version: super::wire::ConstU32<1>,
    #[serde(rename="limitsVersion")]
    pub limits_version: super::wire::ConstU32<1>,
    #[serde(rename="compilerVersion")]
    pub compiler_version: Box<RuleVersion>,
    #[serde(rename="dimension")]
    pub dimension: Box<RuleDimension>,
    #[serde(rename="mode")]
    pub mode: Box<RuleMode>,
    #[serde(rename="enabledModes")]
    pub enabled_modes: Vec<Box<RuleMode>>,
    #[serde(rename="phases")]
    pub phases: Vec<Box<PhaseDefinition>>,
    #[serde(rename="initialPhaseId")]
    pub initial_phase_id: Box<RuleId>,
    #[serde(rename="entities")]
    pub entities: Vec<Box<EntityDefinition>>,
    #[serde(rename="globals")]
    pub globals: Vec<Box<SharedFieldDefinition>>,
    #[serde(rename="teams")]
    pub teams: Vec<Box<TeamDefinition>>,
    #[serde(rename="objectives")]
    pub objectives: Vec<Box<ObjectiveDefinition>>,
    #[serde(rename="actions")]
    pub actions: Vec<Box<ActionDefinition>>,
    #[serde(rename="initialState")]
    pub initial_state: Box<InitialRuleState>,
    #[serde(rename="assets")]
    pub assets: Vec<Box<CollisionAsset>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ScoreEffect {
    #[serde(rename="kind")]
    pub kind: ScoreEffectKind,
    #[serde(rename="teamId")]
    pub team_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SetEntityEffect {
    #[serde(rename="kind")]
    pub kind: SetEntityEffectKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SetGlobalEffect {
    #[serde(rename="kind")]
    pub kind: SetGlobalEffectKind,
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SharedFieldDefinition {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="scope")]
    pub scope: Box<FieldScope>,
    #[serde(rename="valueType")]
    pub value_type: Box<RuleValueType>,
    #[serde(rename="initialValue")]
    pub initial_value: Box<SharedValue>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum SharedValue {
    V0(f64),
    V1(bool),
    V2(Box<ChoiceValue>),
    V3(Box<EntityReferenceValue>),
    V4(Box<PlayerReferenceValue>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SpawnEffect {
    #[serde(rename="kind")]
    pub kind: SpawnEffectKind,
    #[serde(rename="definitionId")]
    pub definition_id: Box<RuleId>,
    #[serde(rename="owner")]
    pub owner: super::wire::Nullable<Box<RuleExpression>>,
    #[serde(rename="position")]
    pub position: Box<ExpressionVector3>,
    #[serde(rename="fields")]
    pub fields: Vec<Box<SpawnFieldExpression>>,
    #[serde(rename="bindPlayer")]
    pub bind_player: bool,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SpawnFieldExpression {
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SphereCollisionAsset {
    #[serde(rename="kind")]
    pub kind: SphereCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="radius")]
    pub radius: f64,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct StateFieldValue {
    #[serde(rename="fieldId")]
    pub field_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<SharedValue>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TeamDefinition {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="players")]
    pub players: Vec<Box<PlayerSlot>>,
    #[serde(rename="initialScore")]
    pub initial_score: f64,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TransformEffect {
    #[serde(rename="kind")]
    pub kind: TransformEffectKind,
    #[serde(rename="target")]
    pub target: Box<EntityTarget>,
    #[serde(rename="position")]
    pub position: Box<ExpressionVector3>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TurnEffect {
    #[serde(rename="kind")]
    pub kind: TurnEffectKind,
    #[serde(rename="player")]
    pub player: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct UnaryExpression {
    #[serde(rename="kind")]
    pub kind: UnaryExpressionKind,
    #[serde(rename="op")]
    pub op: UnaryExpressionOp,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
pub type Vector3 = [f64; 3];
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ActionDefinitionTrigger {
    #[serde(rename="input")]
    Input,
    #[serde(rename="tick")]
    Tick,
    #[serde(rename="started")]
    Started,
    #[serde(rename="player-joined")]
    PlayerJoined,
    #[serde(rename="player-left")]
    PlayerLeft,
    #[serde(rename="phase-entered")]
    PhaseEntered,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ActionDefinitionAllowedRolesItem {
    #[serde(rename="host")]
    Host,
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ActorEntityTargetKind {
    #[serde(rename="actor")]
    Actor,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ArgumentEntityTargetKind {
    #[serde(rename="argument")]
    Argument,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ArgumentExpressionKind {
    #[serde(rename="argument")]
    Argument,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum BinaryExpressionKind {
    #[serde(rename="binary")]
    Binary,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum BinaryExpressionOp {
    #[serde(rename="add")]
    Add,
    #[serde(rename="subtract")]
    Subtract,
    #[serde(rename="multiply")]
    Multiply,
    #[serde(rename="divide")]
    Divide,
    #[serde(rename="modulo")]
    Modulo,
    #[serde(rename="min")]
    Min,
    #[serde(rename="max")]
    Max,
    #[serde(rename="eq")]
    Eq,
    #[serde(rename="lt")]
    Lt,
    #[serde(rename="lte")]
    Lte,
    #[serde(rename="and")]
    And,
    #[serde(rename="or")]
    Or,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum BindPlayerEffectKind {
    #[serde(rename="bind-player")]
    BindPlayer,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum BindPlayerEffectOwnerPolicy {
    #[serde(rename="reset")]
    Reset,
    #[serde(rename="transfer-private")]
    TransferPrivate,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum BooleanValueTypeKind {
    #[serde(rename="boolean")]
    Boolean,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum BoxCollisionAssetKind {
    #[serde(rename="box")]
    Box,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum CapsuleCollisionAssetKind {
    #[serde(rename="capsule")]
    Capsule,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ChoiceValueKind {
    #[serde(rename="choice")]
    Choice,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ChoiceValueTypeKind {
    #[serde(rename="choice")]
    Choice,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ChooseExpressionKind {
    #[serde(rename="choose")]
    Choose,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ChooseExpressionStream {
    #[serde(rename="public")]
    Public,
    #[serde(rename="private")]
    Private,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ConnectedExpressionKind {
    #[serde(rename="connected")]
    Connected,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ControlEffectKind {
    #[serde(rename="control")]
    Control,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ConvexCollisionAssetKind {
    #[serde(rename="convex")]
    Convex,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum CountExpressionKind {
    #[serde(rename="player-count")]
    PlayerCount,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum DespawnEffectKind {
    #[serde(rename="despawn")]
    Despawn,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum DistanceExpressionKind {
    #[serde(rename="distance")]
    Distance,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ElapsedExpressionKind {
    #[serde(rename="elapsed-ticks")]
    ElapsedTicks,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityDefinitionOwner {
    #[serde(rename="world")]
    World,
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityDefinitionBodyKind {
    #[serde(rename="none")]
    None,
    #[serde(rename="static")]
    Static,
    #[serde(rename="kinematic")]
    Kinematic,
    #[serde(rename="dynamic")]
    Dynamic,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityDefinitionController {
    #[serde(rename="none")]
    None,
    #[serde(rename="drawing")]
    Drawing,
    #[serde(rename="top-down")]
    TopDown,
    #[serde(rename="platformer")]
    Platformer,
    #[serde(rename="vehicle")]
    Vehicle,
    #[serde(rename="free-3d")]
    Free3d,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityFieldExpressionKind {
    #[serde(rename="entity-field")]
    EntityField,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityReferenceTypeKind {
    #[serde(rename="entity-ref")]
    EntityRef,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityReferenceTypeOwnership {
    #[serde(rename="any")]
    Any,
    #[serde(rename="actor")]
    Actor,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum EntityReferenceValueKind {
    #[serde(rename="entity-ref")]
    EntityRef,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ExistsExpressionKind {
    #[serde(rename="exists")]
    Exists,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum FieldScope {
    #[serde(rename="public")]
    Public,
    #[serde(rename="owner")]
    Owner,
    #[serde(rename="server")]
    Server,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum FixedEntityTargetKind {
    #[serde(rename="fixed")]
    Fixed,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ForEntitiesEffectKind {
    #[serde(rename="for-entities")]
    ForEntities,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ForPlayersEffectKind {
    #[serde(rename="for-players")]
    ForPlayers,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum GlobalExpressionKind {
    #[serde(rename="global")]
    Global,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum HeightfieldCollisionAssetKind {
    #[serde(rename="heightfield")]
    Heightfield,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum IfEffectKind {
    #[serde(rename="if")]
    If,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum IteratedEntityTargetKind {
    #[serde(rename="iterated")]
    Iterated,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum LiteralExpressionKind {
    #[serde(rename="literal")]
    Literal,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum MyTurnExpressionKind {
    #[serde(rename="my-turn")]
    MyTurn,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum NumberValueTypeKind {
    #[serde(rename="number")]
    Number,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ObjectiveEffectKind {
    #[serde(rename="objective")]
    Objective,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PhaseDefinitionJoinPolicy {
    #[serde(rename="lobby-only")]
    LobbyOnly,
    #[serde(rename="safe-checkpoint")]
    SafeCheckpoint,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PhaseEffectKind {
    #[serde(rename="phase")]
    Phase,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PhaseExpressionKind {
    #[serde(rename="in-phase")]
    InPhase,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PlayerEntityTargetKind {
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PlayerExpressionKind {
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PlayerExpressionSource {
    #[serde(rename="actor")]
    Actor,
    #[serde(rename="current-turn")]
    CurrentTurn,
    #[serde(rename="iterator")]
    Iterator,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PlayerReferenceTypeKind {
    #[serde(rename="player-ref")]
    PlayerRef,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PlayerReferenceValueKind {
    #[serde(rename="player-ref")]
    PlayerRef,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
#[serde(try_from="u32",into="u32")]
pub struct PlayerSlot(pub u32);
impl TryFrom<u32> for PlayerSlot { type Error=String; fn try_from(value:u32)->Result<Self,String>{if [1,2,3,4].contains(&value){Ok(Self(value))}else{Err("Enum inválido".into())}}}
impl From<PlayerSlot> for u32 {fn from(value:PlayerSlot)->u32{value.0}}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum PositionExpressionKind {
    #[serde(rename="position")]
    Position,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum RandomExpressionKind {
    #[serde(rename="random")]
    Random,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum RandomExpressionStream {
    #[serde(rename="public")]
    Public,
    #[serde(rename="private")]
    Private,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ReactionEffectKind {
    #[serde(rename="reaction")]
    Reaction,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ResultEffectKind {
    #[serde(rename="result")]
    Result,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum RevealExpressionKind {
    #[serde(rename="reveal")]
    Reveal,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum RuleDimension {
    #[serde(rename="2d")]
    V2d,
    #[serde(rename="3d")]
    V3d,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum RuleMode {
    #[serde(rename="cooperative")]
    Cooperative,
    #[serde(rename="turn-based")]
    TurnBased,
    #[serde(rename="competitive-action")]
    CompetitiveAction,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum ScoreEffectKind {
    #[serde(rename="score")]
    Score,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum SetEntityEffectKind {
    #[serde(rename="set-entity")]
    SetEntity,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum SetGlobalEffectKind {
    #[serde(rename="set-global")]
    SetGlobal,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum SpawnEffectKind {
    #[serde(rename="spawn")]
    Spawn,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum SphereCollisionAssetKind {
    #[serde(rename="sphere")]
    Sphere,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum TransformEffectKind {
    #[serde(rename="transform")]
    Transform,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum TurnEffectKind {
    #[serde(rename="turn")]
    Turn,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum UnaryExpressionKind {
    #[serde(rename="unary")]
    Unary,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
pub enum UnaryExpressionOp {
    #[serde(rename="not")]
    Not,
    #[serde(rename="negate")]
    Negate,
}
pub fn parse_rules_artifact(value:&serde_json::Value)->Result<RulesArtifact,super::wire::ShapeError>{super::wire::parse("RulesArtifact",value)}
pub fn parse_public_state(value:&serde_json::Value)->Result<PublicState,super::wire::ShapeError>{super::wire::parse("PublicState",value)}
pub fn parse_private_state(value:&serde_json::Value)->Result<PrivateState,super::wire::ShapeError>{super::wire::parse("PrivateState",value)}
pub fn parse_shared_value(value:&serde_json::Value)->Result<SharedValue,super::wire::ShapeError>{super::wire::parse("SharedValue",value)}
