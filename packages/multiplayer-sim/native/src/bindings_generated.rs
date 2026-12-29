// Gerado por gen-bindings.ts. Schema 5ee19c9d00969fc1d925afad094c9cc1da0a45c26361d43d79136e3aea8054e0; gerador 4923b7403e9d9c170ef2bbb08cfa9cd1d7fdc4d243ab9c548632f57e6384a94a. Não editar.
use serde::{Deserialize, Serialize};
pub const SCHEMA_HASH: &str = "5ee19c9d00969fc1d925afad094c9cc1da0a45c26361d43d79136e3aea8054e0";
pub const GENERATOR_HASH: &str = "4923b7403e9d9c170ef2bbb08cfa9cd1d7fdc4d243ab9c548632f57e6384a94a";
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
pub const MAX_COLLISION_GEOMETRY_BYTES: usize = 1048576;
pub const COLLISION_EXTENT_SCALE: usize = 10000;
pub const PRIMITIVE_GEOMETRY_BYTE_BUDGET: usize = 128;
pub const CONVEX_GEOMETRY_BASE_BYTES: usize = 256;
pub const CONVEX_GEOMETRY_VERTEX_BYTES: usize = 256;
pub const HEIGHTFIELD_GEOMETRY_BASE_BYTES: usize = 256;
pub const HEIGHTFIELD_GEOMETRY_SAMPLE_BYTES: usize = 16;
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
pub const MAX_EFFECTS_PER_TICK: usize = 10512;
pub const SAFE_JOIN_WINDOW_TICKS: usize = 30;
pub const RECENT_OPERATION_RECEIPTS: usize = 256;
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
pub const MAX_TRIMESH_VERTICES: usize = 8192;
pub const MAX_TRIMESH_TRIANGLES: usize = 8192;
pub const TRIMESH_GEOMETRY_BASE_BYTES: usize = 256;
pub const TRIMESH_GEOMETRY_VERTEX_BYTES: usize = 32;
pub const TRIMESH_GEOMETRY_TRIANGLE_BYTES: usize = 96;
pub const MAX_RULES_JSON_NODES: usize = 40000;
pub const MAX_STATE_JSON_NODES: usize = 200000;
pub const MAX_KERNEL_STEP_BYTES: usize = 65536;
pub const KERNEL_TICK_FUEL: usize = 10000000;
pub const KERNEL_SETUP_FUEL: usize = 100000000;
pub const MAX_RULES_JSON_DEPTH: usize = 64;
pub const MAX_RULE_EFFECT_DEPTH: usize = 16;
pub const MAX_PHASE_TRANSITIONS_PER_TICK: usize = 1;
}
pub const STATUS_OK: i32 = 0;
pub const STATUS_RULES_INVALID: i32 = 1;
pub const STATUS_RULES_BUDGET_EXCEEDED: i32 = 2;
pub const STATUS_RUNTIME_BUDGET_EXCEEDED: i32 = 3;
pub const STATUS_PROTOCOL_MISMATCH: i32 = 4;
pub const STATUS_STALE_GENERATION: i32 = 5;
pub const STATUS_ADMISSION_PENDING: i32 = 6;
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
#[serde(deny_unknown_fields)]
pub struct ColliderAttachment {
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="assetId")]
    pub asset_id: Box<RuleId>,
    #[serde(rename="position")]
    pub position: Box<Vector3>,
    #[serde(rename="rotation")]
    pub rotation: Box<Quaternion>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum CollisionAsset {
    BoxCollisionAsset(Box<BoxCollisionAsset>),
    SphereCollisionAsset(Box<SphereCollisionAsset>),
    CapsuleCollisionAsset(Box<CapsuleCollisionAsset>),
    ConvexCollisionAsset(Box<ConvexCollisionAsset>),
    HeightfieldCollisionAsset(Box<HeightfieldCollisionAsset>),
    PackedHeightfieldCollisionAsset(Box<PackedHeightfieldCollisionAsset>),
    PackedTrimeshCollisionAsset(Box<PackedTrimeshCollisionAsset>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ConfirmedSnapshot {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="simulationId")]
    pub simulation_id: String,
    #[serde(rename="processGeneration")]
    pub process_generation: u32,
    #[serde(rename="kernelHash")]
    pub kernel_hash: String,
    #[serde(rename="rulesHash")]
    pub rules_hash: String,
    #[serde(rename="publicState")]
    pub public_state: Box<PublicState>,
    #[serde(rename="privateState")]
    pub private_state: Box<PrivateState>,
    #[serde(rename="effects")]
    pub effects: Vec<Box<KernelEffect>>,
    #[serde(rename="outcomes")]
    pub outcomes: Vec<Box<KernelOutcome>>,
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
    #[serde(rename="physics")]
    pub physics: Box<PhysicsSettings>,
    #[serde(rename="colliders")]
    pub colliders: Vec<Box<ColliderAttachment>>,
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
    #[serde(rename="playerBinding")]
    pub player_binding: bool,
    #[serde(rename="velocity")]
    pub velocity: Box<Vector3>,
    #[serde(rename="angularVelocity")]
    pub angular_velocity: Box<Vector3>,
    #[serde(rename="transformEpoch")]
    pub transform_epoch: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum EntityTarget {
    PlayerEntityTarget(Box<PlayerEntityTarget>),
    FixedEntityTarget(Box<FixedEntityTarget>),
    ActorEntityTarget(Box<ActorEntityTarget>),
    IteratedEntityTarget(Box<IteratedEntityTarget>),
    ArgumentEntityTarget(Box<ArgumentEntityTarget>),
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
    #[serde(rename="generation")]
    pub generation: u32,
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
pub struct HitscanEffect {
    #[serde(rename="kind")]
    pub kind: HitscanEffectKind,
    #[serde(rename="actorDefinitionId")]
    pub actor_definition_id: Box<RuleId>,
    #[serde(rename="targetDefinitionId")]
    pub target_definition_id: Box<RuleId>,
    #[serde(rename="iteratorId")]
    pub iterator_id: Box<RuleId>,
    #[serde(rename="direction")]
    pub direction: [Box<RuleExpression>; 3],
    #[serde(rename="maxDistance")]
    pub max_distance: f64,
    #[serde(rename="cooldownTicks")]
    pub cooldown_ticks: u32,
    #[serde(rename="onHit")]
    pub on_hit: Vec<Box<RuleEffect>>,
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
pub struct InTeamExpression {
    #[serde(rename="kind")]
    pub kind: InTeamExpressionKind,
    #[serde(rename="player")]
    pub player: Box<RuleExpression>,
    #[serde(rename="teamId")]
    pub team_id: Box<RuleId>,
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
pub struct KernelCommand {
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="cursor")]
    pub cursor: u32,
    #[serde(rename="operationId")]
    pub operation_id: String,
    #[serde(rename="expectedRevision")]
    pub expected_revision: u32,
    #[serde(rename="action")]
    pub action: Box<RuleId>,
    #[serde(rename="entityId")]
    pub entity_id: super::wire::Nullable<u32>,
    #[serde(rename="values")]
    pub values: Vec<f64>,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
    #[serde(rename="authorizedRewindTick")]
    pub authorized_rewind_tick: super::wire::Nullable<u32>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelEffect {
    #[serde(rename="effectId")]
    pub effect_id: String,
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: super::wire::Nullable<u32>,
    #[serde(rename="recipient")]
    pub recipient: super::wire::Nullable<Box<PlayerSlot>>,
    #[serde(rename="kind")]
    pub kind: KernelEffectKind,
    #[serde(rename="subjectId")]
    pub subject_id: super::wire::Nullable<Box<RuleId>>,
    #[serde(rename="entityId")]
    pub entity_id: super::wire::Nullable<u32>,
    #[serde(rename="entityGeneration")]
    pub entity_generation: super::wire::Nullable<u32>,
    #[serde(rename="value")]
    pub value: super::wire::Nullable<Box<SharedValue>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum KernelEvent {
    KernelPlayerEvent(Box<KernelPlayerEvent>),
    KernelTurnTimeout(Box<KernelTurnTimeout>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelEventOutcome {
    #[serde(rename="accepted")]
    pub accepted: bool,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="kind")]
    pub kind: KernelEventOutcomeKind,
    #[serde(rename="code")]
    pub code: super::wire::Nullable<Box<KernelErrorCode>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelFrame {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="inputs")]
    pub inputs: Vec<Box<KernelInput>>,
    #[serde(rename="commands")]
    pub commands: Vec<Box<KernelCommand>>,
    #[serde(rename="events")]
    pub events: Vec<Box<KernelEvent>>,
    #[serde(rename="hostSlot")]
    pub host_slot: Box<PlayerSlot>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelInit {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="kernelHash")]
    pub kernel_hash: String,
    #[serde(rename="rulesHash")]
    pub rules_hash: String,
    #[serde(rename="rules")]
    pub rules: String,
    #[serde(rename="seed")]
    pub seed: Box<KernelSeed>,
    #[serde(rename="players")]
    pub players: Vec<Box<PlayerSlot>>,
    #[serde(rename="hostSlot")]
    pub host_slot: Box<PlayerSlot>,
    #[serde(rename="simulationId")]
    pub simulation_id: String,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelInput {
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="seq")]
    pub seq: u32,
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="action")]
    pub action: Box<RuleId>,
    #[serde(rename="values")]
    pub values: Vec<f64>,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelOutcome {
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="seq")]
    pub seq: super::wire::Nullable<u32>,
    #[serde(rename="cursor")]
    pub cursor: super::wire::Nullable<u32>,
    #[serde(rename="operationId")]
    pub operation_id: super::wire::Nullable<String>,
    #[serde(rename="accepted")]
    pub accepted: bool,
    #[serde(rename="code")]
    pub code: super::wire::Nullable<Box<KernelErrorCode>>,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelPlayerEvent {
    #[serde(rename="kind")]
    pub kind: KernelPlayerEventKind,
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelSeed {
    #[serde(rename="private")]
    pub private: [u32; 8],
    #[serde(rename="public")]
    pub public: [u32; 4],
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelStepResult {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="publicState")]
    pub public_state: Box<PublicState>,
    #[serde(rename="privateStates")]
    pub private_states: Vec<Box<PrivateState>>,
    #[serde(rename="effects")]
    pub effects: Vec<Box<KernelEffect>>,
    #[serde(rename="outcomes")]
    pub outcomes: Vec<Box<KernelOutcome>>,
    #[serde(rename="publicHash")]
    pub public_hash: String,
    #[serde(rename="eventOutcomes")]
    pub event_outcomes: Vec<Box<KernelEventOutcome>>,
    #[serde(rename="diagnostics")]
    pub diagnostics: Vec<Box<OperatorDiagnostic>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct KernelTurnTimeout {
    #[serde(rename="kind")]
    pub kind: KernelTurnTimeoutKind,
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
    #[serde(rename="expectedRevision")]
    pub expected_revision: u32,
    #[serde(rename="deadlineTick")]
    pub deadline_tick: u32,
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
pub struct ObjectiveCompletedExpression {
    #[serde(rename="kind")]
    pub kind: ObjectiveCompletedExpressionKind,
    #[serde(rename="objectiveId")]
    pub objective_id: Box<RuleId>,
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
pub struct ObjectiveProgressExpression {
    #[serde(rename="kind")]
    pub kind: ObjectiveProgressExpressionKind,
    #[serde(rename="objectiveId")]
    pub objective_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ObjectiveState {
    #[serde(rename="objectiveId")]
    pub objective_id: Box<RuleId>,
    #[serde(rename="progress")]
    pub progress: f64,
    #[serde(rename="target")]
    pub target: f64,
    #[serde(rename="completed")]
    pub completed: bool,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct OperatorDiagnostic {
    #[serde(rename="actionId")]
    pub action_id: Box<RuleId>,
    #[serde(rename="code")]
    pub code: Box<KernelErrorCode>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PackedHeightfieldCollisionAsset {
    #[serde(rename="kind")]
    pub kind: PackedHeightfieldCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="rows")]
    pub rows: u32,
    #[serde(rename="columns")]
    pub columns: u32,
    #[serde(rename="scale")]
    pub scale: Box<Vector3>,
    #[serde(rename="millimetres")]
    pub millimetres: String,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PackedTrimeshCollisionAsset {
    #[serde(rename="kind")]
    pub kind: PackedTrimeshCollisionAssetKind,
    #[serde(rename="id")]
    pub id: Box<RuleId>,
    #[serde(rename="vertexCount")]
    pub vertex_count: u32,
    #[serde(rename="triangleCount")]
    pub triangle_count: u32,
    #[serde(rename="millimetres")]
    pub millimetres: String,
    #[serde(rename="indices")]
    pub indices: String,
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
pub struct PhaseElapsedExpression {
    #[serde(rename="kind")]
    pub kind: PhaseElapsedExpressionKind,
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
pub struct PhysicsSettings {
    #[serde(rename="sensor")]
    pub sensor: bool,
    #[serde(rename="gravityScale")]
    pub gravity_scale: f64,
    #[serde(rename="friction")]
    pub friction: f64,
    #[serde(rename="restitution")]
    pub restitution: f64,
    #[serde(rename="linearDamping")]
    pub linear_damping: f64,
    #[serde(rename="angularDamping")]
    pub angular_damping: f64,
    #[serde(rename="moveSpeed")]
    pub move_speed: f64,
    #[serde(rename="jumpSpeed")]
    pub jump_speed: f64,
    #[serde(rename="maxSpeed")]
    pub max_speed: f64,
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
pub struct PredictionFrame {
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="input")]
    pub input: super::wire::Nullable<Box<KernelInput>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PredictionInit {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="rules")]
    pub rules: String,
    #[serde(rename="rulesHash")]
    pub rules_hash: String,
    #[serde(rename="kernelHash")]
    pub kernel_hash: String,
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
    #[serde(rename="snapshot")]
    pub snapshot: Box<PublicState>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PredictionRender {
    #[serde(rename="version")]
    pub version: super::wire::ConstU32<1>,
    #[serde(rename="tick")]
    pub tick: u32,
    #[serde(rename="entities")]
    pub entities: Vec<Box<RenderEntity>>,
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
    #[serde(rename="seatEpoch")]
    pub seat_epoch: u32,
    #[serde(rename="lastInputSeq")]
    pub last_input_seq: super::wire::Nullable<u32>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PublicRngState {
    #[serde(rename="key")]
    pub key: [u32; 8],
    #[serde(rename="position")]
    pub position: [u32; 2],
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
    #[serde(rename="players")]
    pub players: Vec<Box<PlayerSlot>>,
    #[serde(rename="teams")]
    pub teams: Vec<Box<TeamState>>,
    #[serde(rename="objectives")]
    pub objectives: Vec<Box<ObjectiveState>>,
    #[serde(rename="round")]
    pub round: u32,
    #[serde(rename="finished")]
    pub finished: bool,
    #[serde(rename="winner")]
    pub winner: super::wire::Nullable<Box<PlayerSlot>>,
    #[serde(rename="publicRng")]
    pub public_rng: Box<PublicRngState>,
    #[serde(rename="phaseStartedTick")]
    pub phase_started_tick: u32,
    #[serde(rename="turnDeadlineTick")]
    pub turn_deadline_tick: super::wire::Nullable<u32>,
    #[serde(rename="seatEpochs")]
    pub seat_epochs: Vec<Box<SeatEpoch>>,
    #[serde(rename="admissionOpen")]
    pub admission_open: bool,
    #[serde(rename="roundReady")]
    pub round_ready: bool,
    #[serde(rename="hostSlot")]
    pub host_slot: super::wire::Nullable<Box<PlayerSlot>>,
    #[serde(rename="winnerSeatEpoch")]
    pub winner_seat_epoch: super::wire::Nullable<u32>,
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
pub struct RenderEntity {
    #[serde(rename="entityId")]
    pub entity_id: u32,
    #[serde(rename="generation")]
    pub generation: u32,
    #[serde(rename="position")]
    pub position: Box<Vector3>,
    #[serde(rename="rotation")]
    pub rotation: Box<Quaternion>,
    #[serde(rename="transformEpoch")]
    pub transform_epoch: u32,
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
#[serde(deny_unknown_fields)]
pub struct RoundEffect {
    #[serde(rename="kind")]
    pub kind: RoundEffectKind,
    #[serde(rename="operation")]
    pub operation: RoundEffectOperation,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RoundFinishedExpression {
    #[serde(rename="kind")]
    pub kind: RoundFinishedExpressionKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RoundNumberExpression {
    #[serde(rename="kind")]
    pub kind: RoundNumberExpressionKind,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum RuleEffect {
    SetGlobalEffect(Box<SetGlobalEffect>),
    SetEntityEffect(Box<SetEntityEffect>),
    SpawnEffect(Box<SpawnEffect>),
    DespawnEffect(Box<DespawnEffect>),
    TransformEffect(Box<TransformEffect>),
    ControlEffect(Box<ControlEffect>),
    ScoreEffect(Box<ScoreEffect>),
    ObjectiveEffect(Box<ObjectiveEffect>),
    TurnEffect(Box<TurnEffect>),
    PhaseEffect(Box<PhaseEffect>),
    ResultEffect(Box<ResultEffect>),
    ReactionEffect(Box<ReactionEffect>),
    IfEffect(Box<IfEffect>),
    ForPlayersEffect(Box<ForPlayersEffect>),
    ForEntitiesEffect(Box<ForEntitiesEffect>),
    BindPlayerEffect(Box<BindPlayerEffect>),
    SetTeamEffect(Box<SetTeamEffect>),
    RoundEffect(Box<RoundEffect>),
    HitscanEffect(Box<HitscanEffect>),
    SetScoreEffect(Box<SetScoreEffect>),
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum RuleExpression {
    ChooseExpression(Box<ChooseExpression>),
    LiteralExpression(Box<LiteralExpression>),
    BinaryExpression(Box<BinaryExpression>),
    UnaryExpression(Box<UnaryExpression>),
    GlobalExpression(Box<GlobalExpression>),
    EntityFieldExpression(Box<EntityFieldExpression>),
    ArgumentExpression(Box<ArgumentExpression>),
    RandomExpression(Box<RandomExpression>),
    PlayerExpression(Box<PlayerExpression>),
    ExistsExpression(Box<ExistsExpression>),
    PositionExpression(Box<PositionExpression>),
    DistanceExpression(Box<DistanceExpression>),
    PhaseExpression(Box<PhaseExpression>),
    MyTurnExpression(Box<MyTurnExpression>),
    ConnectedExpression(Box<ConnectedExpression>),
    CountExpression(Box<CountExpression>),
    ElapsedExpression(Box<ElapsedExpression>),
    RevealExpression(Box<RevealExpression>),
    TeamScoreExpression(Box<TeamScoreExpression>),
    ObjectiveProgressExpression(Box<ObjectiveProgressExpression>),
    ObjectiveCompletedExpression(Box<ObjectiveCompletedExpression>),
    InTeamExpression(Box<InTeamExpression>),
    TouchingExpression(Box<TouchingExpression>),
    RoundNumberExpression(Box<RoundNumberExpression>),
    PhaseElapsedExpression(Box<PhaseElapsedExpression>),
    RoundFinishedExpression(Box<RoundFinishedExpression>),
}
pub type RuleId = String;
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(untagged)]
pub enum RuleValueType {
    NumberValueType(Box<NumberValueType>),
    BooleanValueType(Box<BooleanValueType>),
    ChoiceValueType(Box<ChoiceValueType>),
    EntityReferenceType(Box<EntityReferenceType>),
    PlayerReferenceType(Box<PlayerReferenceType>),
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
pub struct SeatEpoch {
    #[serde(rename="playerSlot")]
    pub player_slot: Box<PlayerSlot>,
    #[serde(rename="epoch")]
    pub epoch: u32,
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
pub struct SetScoreEffect {
    #[serde(rename="kind")]
    pub kind: SetScoreEffectKind,
    #[serde(rename="teamId")]
    pub team_id: Box<RuleId>,
    #[serde(rename="value")]
    pub value: Box<RuleExpression>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SetTeamEffect {
    #[serde(rename="kind")]
    pub kind: SetTeamEffectKind,
    #[serde(rename="teamId")]
    pub team_id: Box<RuleId>,
    #[serde(rename="player")]
    pub player: Box<RuleExpression>,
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
    Number(f64),
    Boolean(bool),
    ChoiceValue(Box<ChoiceValue>),
    EntityReferenceValue(Box<EntityReferenceValue>),
    PlayerReferenceValue(Box<PlayerReferenceValue>),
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
pub struct TeamScoreExpression {
    #[serde(rename="kind")]
    pub kind: TeamScoreExpressionKind,
    #[serde(rename="teamId")]
    pub team_id: Box<RuleId>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TeamState {
    #[serde(rename="teamId")]
    pub team_id: Box<RuleId>,
    #[serde(rename="score")]
    pub score: f64,
    #[serde(rename="players")]
    pub players: Vec<Box<PlayerSlot>>,
}
#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]
#[serde(deny_unknown_fields)]
pub struct TouchingExpression {
    #[serde(rename="kind")]
    pub kind: TouchingExpressionKind,
    #[serde(rename="a")]
    pub a: Box<EntityTarget>,
    #[serde(rename="b")]
    pub b: Box<EntityTarget>,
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
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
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
    #[serde(rename="round-started")]
    RoundStarted,
    #[serde(rename="round-ended")]
    RoundEnded,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ActionDefinitionAllowedRolesItem {
    #[serde(rename="host")]
    Host,
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ActorEntityTargetKind {
    #[serde(rename="actor")]
    Actor,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ArgumentEntityTargetKind {
    #[serde(rename="argument")]
    Argument,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ArgumentExpressionKind {
    #[serde(rename="argument")]
    Argument,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum BinaryExpressionKind {
    #[serde(rename="binary")]
    Binary,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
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
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum BindPlayerEffectKind {
    #[serde(rename="bind-player")]
    BindPlayer,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum BindPlayerEffectOwnerPolicy {
    #[serde(rename="reset")]
    Reset,
    #[serde(rename="transfer-private")]
    TransferPrivate,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum BooleanValueTypeKind {
    #[serde(rename="boolean")]
    Boolean,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum BoxCollisionAssetKind {
    #[serde(rename="box")]
    Box,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum CapsuleCollisionAssetKind {
    #[serde(rename="capsule")]
    Capsule,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ChoiceValueKind {
    #[serde(rename="choice")]
    Choice,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ChoiceValueTypeKind {
    #[serde(rename="choice")]
    Choice,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ChooseExpressionKind {
    #[serde(rename="choose")]
    Choose,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ChooseExpressionStream {
    #[serde(rename="public")]
    Public,
    #[serde(rename="private")]
    Private,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ConnectedExpressionKind {
    #[serde(rename="connected")]
    Connected,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ControlEffectKind {
    #[serde(rename="control")]
    Control,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ConvexCollisionAssetKind {
    #[serde(rename="convex")]
    Convex,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum CountExpressionKind {
    #[serde(rename="player-count")]
    PlayerCount,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum DespawnEffectKind {
    #[serde(rename="despawn")]
    Despawn,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum DistanceExpressionKind {
    #[serde(rename="distance")]
    Distance,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ElapsedExpressionKind {
    #[serde(rename="elapsed-ticks")]
    ElapsedTicks,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum EntityDefinitionOwner {
    #[serde(rename="world")]
    World,
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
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
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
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
    #[serde(rename="tile-platformer")]
    TilePlatformer,
    #[serde(rename="tile-one-way")]
    TileOneWay,
    #[serde(rename="tile-water")]
    TileWater,
    #[serde(rename="tile-ladder")]
    TileLadder,
    #[serde(rename="tile-zone")]
    TileZone,
    #[serde(rename="tile-walker")]
    TileWalker,
    #[serde(rename="tile-spiky")]
    TileSpiky,
    #[serde(rename="tile-shell")]
    TileShell,
    #[serde(rename="tile-flyer")]
    TileFlyer,
    #[serde(rename="tile-boss")]
    TileBoss,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum EntityFieldExpressionKind {
    #[serde(rename="entity-field")]
    EntityField,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum EntityReferenceTypeKind {
    #[serde(rename="entity-ref")]
    EntityRef,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum EntityReferenceTypeOwnership {
    #[serde(rename="any")]
    Any,
    #[serde(rename="actor")]
    Actor,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum EntityReferenceValueKind {
    #[serde(rename="entity-ref")]
    EntityRef,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ExistsExpressionKind {
    #[serde(rename="exists")]
    Exists,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum FieldScope {
    #[serde(rename="public")]
    Public,
    #[serde(rename="owner")]
    Owner,
    #[serde(rename="server")]
    Server,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum FixedEntityTargetKind {
    #[serde(rename="fixed")]
    Fixed,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ForEntitiesEffectKind {
    #[serde(rename="for-entities")]
    ForEntities,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ForPlayersEffectKind {
    #[serde(rename="for-players")]
    ForPlayers,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum GlobalExpressionKind {
    #[serde(rename="global")]
    Global,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum HeightfieldCollisionAssetKind {
    #[serde(rename="heightfield")]
    Heightfield,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum HitscanEffectKind {
    #[serde(rename="hitscan")]
    Hitscan,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum IfEffectKind {
    #[serde(rename="if")]
    If,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum InTeamExpressionKind {
    #[serde(rename="in-team")]
    InTeam,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum IteratedEntityTargetKind {
    #[serde(rename="iterated")]
    Iterated,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum KernelEffectKind {
    #[serde(rename="spawn")]
    Spawn,
    #[serde(rename="despawn")]
    Despawn,
    #[serde(rename="score")]
    Score,
    #[serde(rename="turn")]
    Turn,
    #[serde(rename="objective")]
    Objective,
    #[serde(rename="reaction")]
    Reaction,
    #[serde(rename="result")]
    Result,
    #[serde(rename="shared-value")]
    SharedValue,
    #[serde(rename="player-joined")]
    PlayerJoined,
    #[serde(rename="player-left")]
    PlayerLeft,
    #[serde(rename="phase")]
    Phase,
    #[serde(rename="ownership")]
    Ownership,
    #[serde(rename="team")]
    Team,
    #[serde(rename="round")]
    Round,
    #[serde(rename="teleport")]
    Teleport,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum KernelErrorCode {
    #[serde(rename="RULES_INVALID")]
    RulesInvalid,
    #[serde(rename="RULES_BUDGET_EXCEEDED")]
    RulesBudgetExceeded,
    #[serde(rename="RUNTIME_BUDGET_EXCEEDED")]
    RuntimeBudgetExceeded,
    #[serde(rename="PROTOCOL_MISMATCH")]
    ProtocolMismatch,
    #[serde(rename="STALE_GENERATION")]
    StaleGeneration,
    #[serde(rename="ADMISSION_PENDING")]
    AdmissionPending,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum KernelEventOutcomeKind {
    #[serde(rename="player-joined")]
    PlayerJoined,
    #[serde(rename="player-left")]
    PlayerLeft,
    #[serde(rename="turn-timeout")]
    TurnTimeout,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum KernelPlayerEventKind {
    #[serde(rename="player-joined")]
    PlayerJoined,
    #[serde(rename="player-left")]
    PlayerLeft,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum KernelTurnTimeoutKind {
    #[serde(rename="turn-timeout")]
    TurnTimeout,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum LiteralExpressionKind {
    #[serde(rename="literal")]
    Literal,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum MyTurnExpressionKind {
    #[serde(rename="my-turn")]
    MyTurn,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum NumberValueTypeKind {
    #[serde(rename="number")]
    Number,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ObjectiveCompletedExpressionKind {
    #[serde(rename="objective-completed")]
    ObjectiveCompleted,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ObjectiveEffectKind {
    #[serde(rename="objective")]
    Objective,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ObjectiveProgressExpressionKind {
    #[serde(rename="objective-progress")]
    ObjectiveProgress,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PackedHeightfieldCollisionAssetKind {
    #[serde(rename="packed-heightfield")]
    PackedHeightfield,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PackedTrimeshCollisionAssetKind {
    #[serde(rename="packed-trimesh")]
    PackedTrimesh,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PhaseDefinitionJoinPolicy {
    #[serde(rename="lobby-only")]
    LobbyOnly,
    #[serde(rename="safe-checkpoint")]
    SafeCheckpoint,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PhaseEffectKind {
    #[serde(rename="phase")]
    Phase,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PhaseElapsedExpressionKind {
    #[serde(rename="phase-elapsed-ticks")]
    PhaseElapsedTicks,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PhaseExpressionKind {
    #[serde(rename="in-phase")]
    InPhase,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PlayerEntityTargetKind {
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PlayerExpressionKind {
    #[serde(rename="player")]
    Player,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PlayerExpressionSource {
    #[serde(rename="actor")]
    Actor,
    #[serde(rename="current-turn")]
    CurrentTurn,
    #[serde(rename="iterator")]
    Iterator,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PlayerReferenceTypeKind {
    #[serde(rename="player-ref")]
    PlayerRef,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PlayerReferenceValueKind {
    #[serde(rename="player-ref")]
    PlayerRef,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
#[serde(try_from="u32",into="u32")]
pub struct PlayerSlot(pub u32);
impl TryFrom<u32> for PlayerSlot { type Error=String; fn try_from(value:u32)->Result<Self,String>{if [1,2,3,4].contains(&value){Ok(Self(value))}else{Err("Enum inválido".into())}}}
impl From<PlayerSlot> for u32 {fn from(value:PlayerSlot)->u32{value.0}}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum PositionExpressionKind {
    #[serde(rename="position")]
    Position,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RandomExpressionKind {
    #[serde(rename="random")]
    Random,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RandomExpressionStream {
    #[serde(rename="public")]
    Public,
    #[serde(rename="private")]
    Private,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ReactionEffectKind {
    #[serde(rename="reaction")]
    Reaction,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ResultEffectKind {
    #[serde(rename="result")]
    Result,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RevealExpressionKind {
    #[serde(rename="reveal")]
    Reveal,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RoundEffectKind {
    #[serde(rename="round")]
    Round,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RoundEffectOperation {
    #[serde(rename="start")]
    Start,
    #[serde(rename="end")]
    End,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RoundFinishedExpressionKind {
    #[serde(rename="round-finished")]
    RoundFinished,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RoundNumberExpressionKind {
    #[serde(rename="round-number")]
    RoundNumber,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RuleDimension {
    #[serde(rename="2d")]
    V2d,
    #[serde(rename="3d")]
    V3d,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum RuleMode {
    #[serde(rename="cooperative")]
    Cooperative,
    #[serde(rename="turn-based")]
    TurnBased,
    #[serde(rename="competitive-action")]
    CompetitiveAction,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum ScoreEffectKind {
    #[serde(rename="score")]
    Score,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum SetEntityEffectKind {
    #[serde(rename="set-entity")]
    SetEntity,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum SetGlobalEffectKind {
    #[serde(rename="set-global")]
    SetGlobal,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum SetScoreEffectKind {
    #[serde(rename="set-score")]
    SetScore,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum SetTeamEffectKind {
    #[serde(rename="set-team")]
    SetTeam,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum SpawnEffectKind {
    #[serde(rename="spawn")]
    Spawn,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum SphereCollisionAssetKind {
    #[serde(rename="sphere")]
    Sphere,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum TeamScoreExpressionKind {
    #[serde(rename="team-score")]
    TeamScore,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum TouchingExpressionKind {
    #[serde(rename="touching")]
    Touching,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum TransformEffectKind {
    #[serde(rename="transform")]
    Transform,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum TurnEffectKind {
    #[serde(rename="turn")]
    Turn,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
pub enum UnaryExpressionKind {
    #[serde(rename="unary")]
    Unary,
}
#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]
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
pub fn parse_kernel_init(value:&serde_json::Value)->Result<KernelInit,super::wire::ShapeError>{super::wire::parse("KernelInit",value)}
pub fn parse_kernel_frame(value:&serde_json::Value)->Result<KernelFrame,super::wire::ShapeError>{super::wire::parse("KernelFrame",value)}
pub fn parse_kernel_step_result(value:&serde_json::Value)->Result<KernelStepResult,super::wire::ShapeError>{super::wire::parse("KernelStepResult",value)}
pub fn parse_prediction_init(value:&serde_json::Value)->Result<PredictionInit,super::wire::ShapeError>{super::wire::parse("PredictionInit",value)}
pub fn parse_prediction_frame(value:&serde_json::Value)->Result<PredictionFrame,super::wire::ShapeError>{super::wire::parse("PredictionFrame",value)}
pub fn parse_prediction_render(value:&serde_json::Value)->Result<PredictionRender,super::wire::ShapeError>{super::wire::parse("PredictionRender",value)}
pub fn parse_confirmed_snapshot(value:&serde_json::Value)->Result<ConfirmedSnapshot,super::wire::ShapeError>{super::wire::parse("ConfirmedSnapshot",value)}
use super::wire::{Schema as WireSchema,Literal as WireLiteral};
pub fn compiled_schema(name:&str)->Option<&'static WireSchema>{match name{
"ActionArgument"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("valueType",WireSchema::Ref("RuleValueType"))])),
"ActionDefinition"=>Some(&WireSchema::Object(&[("allowedRoles",WireSchema::Array{minimum:0,maximum:2,items:&WireSchema::Enum(&[WireLiteral::Text("host"),WireLiteral::Text("player")])}),("arguments",WireSchema::Array{minimum:0,maximum:16,items:&WireSchema::Ref("ActionArgument")}),("condition",WireSchema::Ref("RuleExpression")),("effects",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("RuleEffect")}),("id",WireSchema::Ref("RuleId")),("phaseIds",WireSchema::Array{minimum:0,maximum:16,items:&WireSchema::Ref("RuleId")}),("trigger",WireSchema::Enum(&[WireLiteral::Text("input"),WireLiteral::Text("tick"),WireLiteral::Text("started"),WireLiteral::Text("player-joined"),WireLiteral::Text("player-left"),WireLiteral::Text("phase-entered"),WireLiteral::Text("round-started"),WireLiteral::Text("round-ended")]))])),
"ActorEntityTarget"=>Some(&WireSchema::Object(&[("definitionId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("actor")))])),
"ArgumentEntityTarget"=>Some(&WireSchema::Object(&[("argumentId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("argument")))])),
"ArgumentExpression"=>Some(&WireSchema::Object(&[("argumentId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("argument")))])),
"BinaryExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("binary"))),("left",WireSchema::Ref("RuleExpression")),("op",WireSchema::Enum(&[WireLiteral::Text("add"),WireLiteral::Text("subtract"),WireLiteral::Text("multiply"),WireLiteral::Text("divide"),WireLiteral::Text("modulo"),WireLiteral::Text("min"),WireLiteral::Text("max"),WireLiteral::Text("eq"),WireLiteral::Text("lt"),WireLiteral::Text("lte"),WireLiteral::Text("and"),WireLiteral::Text("or")])),("right",WireSchema::Ref("RuleExpression"))])),
"BindPlayerEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("bind-player"))),("ownerPolicy",WireSchema::Enum(&[WireLiteral::Text("reset"),WireLiteral::Text("transfer-private")])),("player",WireSchema::Ref("RuleExpression")),("target",WireSchema::Ref("EntityTarget"))])),
"BooleanValueType"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("boolean")))])),
"BoxCollisionAsset"=>Some(&WireSchema::Object(&[("halfExtents",WireSchema::Ref("Vector3")),("id",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("box")))])),
"CapsuleCollisionAsset"=>Some(&WireSchema::Object(&[("halfHeight",WireSchema::Number{integer:false,minimum:Some(0.0001),maximum:Some(1000000.0)}),("id",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("capsule"))),("radius",WireSchema::Number{integer:false,minimum:Some(0.0001),maximum:Some(1000000.0)})])),
"ChoiceOption"=>Some(&WireSchema::Object(&[("id",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(31.0)}),("label",WireSchema::Text{minimum:Some(1),maximum:Some(80),pattern:None})])),
"ChoiceValue"=>Some(&WireSchema::Object(&[("id",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(31.0)}),("kind",WireSchema::Const(WireLiteral::Text("choice")))])),
"ChoiceValueType"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("choice"))),("options",WireSchema::Array{minimum:1,maximum:32,items:&WireSchema::Ref("ChoiceOption")})])),
"ChooseExpression"=>Some(&WireSchema::Object(&[("choices",WireSchema::Array{minimum:1,maximum:32,items:&WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(31.0)}}),("kind",WireSchema::Const(WireLiteral::Text("choose"))),("stream",WireSchema::Enum(&[WireLiteral::Text("public"),WireLiteral::Text("private")]))])),
"ColliderAttachment"=>Some(&WireSchema::Object(&[("assetId",WireSchema::Ref("RuleId")),("id",WireSchema::Ref("RuleId")),("position",WireSchema::Ref("Vector3")),("rotation",WireSchema::Ref("Quaternion"))])),
"CollisionAsset"=>Some(&WireSchema::AnyOf(&[WireSchema::Ref("BoxCollisionAsset"),WireSchema::Ref("SphereCollisionAsset"),WireSchema::Ref("CapsuleCollisionAsset"),WireSchema::Ref("ConvexCollisionAsset"),WireSchema::Ref("HeightfieldCollisionAsset"),WireSchema::Ref("PackedHeightfieldCollisionAsset"),WireSchema::Ref("PackedTrimeshCollisionAsset")])),
"ConfirmedSnapshot"=>Some(&WireSchema::Object(&[("effects",WireSchema::Array{minimum:0,maximum:10512,items:&WireSchema::Ref("KernelEffect")}),("kernelHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("outcomes",WireSchema::Array{minimum:0,maximum:36,items:&WireSchema::Ref("KernelOutcome")}),("privateState",WireSchema::Ref("PrivateState")),("processGeneration",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("publicState",WireSchema::Ref("PublicState")),("rulesHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("simulationId",WireSchema::Text{minimum:Some(36),maximum:Some(36),pattern:None}),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"ConnectedExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("connected"))),("player",WireSchema::Ref("RuleExpression"))])),
"ControlEffect"=>Some(&WireSchema::Object(&[("axes",WireSchema::Ref("ExpressionVector3")),("jump",WireSchema::Ref("RuleExpression")),("kind",WireSchema::Const(WireLiteral::Text("control"))),("target",WireSchema::Ref("EntityTarget"))])),
"ConvexCollisionAsset"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("convex"))),("vertices",WireSchema::Array{minimum:3,maximum:64,items:&WireSchema::Ref("Vector3")})])),
"CountExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("player-count")))])),
"DespawnEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("despawn"))),("target",WireSchema::Ref("EntityTarget"))])),
"DistanceExpression"=>Some(&WireSchema::Object(&[("a",WireSchema::Ref("EntityTarget")),("b",WireSchema::Ref("EntityTarget")),("kind",WireSchema::Const(WireLiteral::Text("distance")))])),
"ElapsedExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("elapsed-ticks")))])),
"EntityDefinition"=>Some(&WireSchema::Object(&[("bodyKind",WireSchema::Enum(&[WireLiteral::Text("none"),WireLiteral::Text("static"),WireLiteral::Text("kinematic"),WireLiteral::Text("dynamic")])),("colliders",WireSchema::Array{minimum:0,maximum:16,items:&WireSchema::Ref("ColliderAttachment")}),("controller",WireSchema::Enum(&[WireLiteral::Text("none"),WireLiteral::Text("drawing"),WireLiteral::Text("top-down"),WireLiteral::Text("platformer"),WireLiteral::Text("vehicle"),WireLiteral::Text("free-3d"),WireLiteral::Text("tile-platformer"),WireLiteral::Text("tile-one-way"),WireLiteral::Text("tile-water"),WireLiteral::Text("tile-ladder"),WireLiteral::Text("tile-zone"),WireLiteral::Text("tile-walker"),WireLiteral::Text("tile-spiky"),WireLiteral::Text("tile-shell"),WireLiteral::Text("tile-flyer"),WireLiteral::Text("tile-boss")])),("fields",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("SharedFieldDefinition")}),("id",WireSchema::Ref("RuleId")),("maxInstances",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(128.0)}),("owner",WireSchema::Enum(&[WireLiteral::Text("world"),WireLiteral::Text("player")])),("physics",WireSchema::Ref("PhysicsSettings"))])),
"EntityFieldExpression"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("entity-field"))),("target",WireSchema::Ref("EntityTarget"))])),
"EntityInstance"=>Some(&WireSchema::Object(&[("definitionId",WireSchema::Ref("RuleId")),("entityId",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("fields",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("FieldAssignment")}),("generation",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("ownerSlot",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("PlayerSlot")])),("playerBinding",WireSchema::Boolean),("position",WireSchema::Ref("Vector3")),("rotation",WireSchema::Ref("Quaternion"))])),
"EntityReferenceType"=>Some(&WireSchema::Object(&[("definitionId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("entity-ref"))),("ownership",WireSchema::Enum(&[WireLiteral::Text("any"),WireLiteral::Text("actor")]))])),
"EntityReferenceValue"=>Some(&WireSchema::Object(&[("entityId",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("generation",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("kind",WireSchema::Const(WireLiteral::Text("entity-ref")))])),
"EntityStateView"=>Some(&WireSchema::Object(&[("angularVelocity",WireSchema::Ref("Vector3")),("definitionId",WireSchema::Ref("RuleId")),("entityId",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("fields",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("StateFieldValue")}),("generation",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("ownerSlot",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("PlayerSlot")])),("playerBinding",WireSchema::Boolean),("position",WireSchema::Ref("Vector3")),("rotation",WireSchema::Ref("Quaternion")),("transformEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("velocity",WireSchema::Ref("Vector3"))])),
"EntityTarget"=>Some(&WireSchema::AnyOf(&[WireSchema::Ref("PlayerEntityTarget"),WireSchema::Ref("FixedEntityTarget"),WireSchema::Ref("ActorEntityTarget"),WireSchema::Ref("IteratedEntityTarget"),WireSchema::Ref("ArgumentEntityTarget")])),
"ExistsExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("exists"))),("target",WireSchema::Ref("EntityTarget"))])),
"ExpressionVector3"=>Some(&WireSchema::Array{minimum:3,maximum:3,items:&WireSchema::Ref("RuleExpression")}),
"FieldAssignment"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("value",WireSchema::Ref("SharedValue"))])),
"FieldScope"=>Some(&WireSchema::Enum(&[WireLiteral::Text("public"),WireLiteral::Text("owner"),WireLiteral::Text("server")])),
"FixedEntityTarget"=>Some(&WireSchema::Object(&[("entityId",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("generation",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("kind",WireSchema::Const(WireLiteral::Text("fixed")))])),
"ForEntitiesEffect"=>Some(&WireSchema::Object(&[("body",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("RuleEffect")}),("definitionId",WireSchema::Ref("RuleId")),("iteratorId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("for-entities"))),("maxIterations",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(128.0)})])),
"ForPlayersEffect"=>Some(&WireSchema::Object(&[("body",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("RuleEffect")}),("iteratorId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("for-players"))),("maxIterations",WireSchema::Const(WireLiteral::Number(4.0)))])),
"GlobalExpression"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("global")))])),
"HeightfieldCollisionAsset"=>Some(&WireSchema::Object(&[("columns",WireSchema::Number{integer:true,minimum:Some(2.0),maximum:Some(65.0)}),("heights",WireSchema::Array{minimum:2,maximum:4225,items:&WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}}),("id",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("heightfield"))),("rows",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(65.0)}),("scale",WireSchema::Ref("Vector3"))])),
"HitscanEffect"=>Some(&WireSchema::Object(&[("actorDefinitionId",WireSchema::Ref("RuleId")),("cooldownTicks",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(900.0)}),("direction",WireSchema::Array{minimum:3,maximum:3,items:&WireSchema::Ref("RuleExpression")}),("iteratorId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("hitscan"))),("maxDistance",WireSchema::Number{integer:false,minimum:Some(0.0001),maximum:Some(1000.0)}),("onHit",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("RuleEffect")}),("targetDefinitionId",WireSchema::Ref("RuleId"))])),
"IfEffect"=>Some(&WireSchema::Object(&[("condition",WireSchema::Ref("RuleExpression")),("kind",WireSchema::Const(WireLiteral::Text("if"))),("onFalse",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("RuleEffect")}),("onTrue",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("RuleEffect")})])),
"InTeamExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("in-team"))),("player",WireSchema::Ref("RuleExpression")),("teamId",WireSchema::Ref("RuleId"))])),
"InitialRuleState"=>Some(&WireSchema::Object(&[("entities",WireSchema::Array{minimum:0,maximum:128,items:&WireSchema::Ref("EntityInstance")}),("globals",WireSchema::Array{minimum:0,maximum:64,items:&WireSchema::Ref("FieldAssignment")})])),
"IteratedEntityTarget"=>Some(&WireSchema::Object(&[("iteratorId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("iterated")))])),
"KernelCommand"=>Some(&WireSchema::Object(&[("action",WireSchema::Ref("RuleId")),("authorizedRewindTick",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("cursor",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("entityId",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("expectedRevision",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("operationId",WireSchema::Text{minimum:Some(36),maximum:Some(36),pattern:None}),("playerSlot",WireSchema::Ref("PlayerSlot")),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("values",WireSchema::Array{minimum:0,maximum:16,items:&WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}})])),
"KernelEffect"=>Some(&WireSchema::Object(&[("effectId",WireSchema::Text{minimum:Some(1),maximum:Some(64),pattern:None}),("entityGeneration",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("entityId",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("kind",WireSchema::Enum(&[WireLiteral::Text("spawn"),WireLiteral::Text("despawn"),WireLiteral::Text("score"),WireLiteral::Text("turn"),WireLiteral::Text("objective"),WireLiteral::Text("reaction"),WireLiteral::Text("result"),WireLiteral::Text("shared-value"),WireLiteral::Text("player-joined"),WireLiteral::Text("player-left"),WireLiteral::Text("phase"),WireLiteral::Text("ownership"),WireLiteral::Text("team"),WireLiteral::Text("round"),WireLiteral::Text("teleport")])),("recipient",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("PlayerSlot")])),("seatEpoch",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}])),("subjectId",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("RuleId")])),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("value",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("SharedValue")]))])),
"KernelErrorCode"=>Some(&WireSchema::Enum(&[WireLiteral::Text("RULES_INVALID"),WireLiteral::Text("RULES_BUDGET_EXCEEDED"),WireLiteral::Text("RUNTIME_BUDGET_EXCEEDED"),WireLiteral::Text("PROTOCOL_MISMATCH"),WireLiteral::Text("STALE_GENERATION"),WireLiteral::Text("ADMISSION_PENDING")])),
"KernelEvent"=>Some(&WireSchema::AnyOf(&[WireSchema::Ref("KernelPlayerEvent"),WireSchema::Ref("KernelTurnTimeout")])),
"KernelEventOutcome"=>Some(&WireSchema::Object(&[("accepted",WireSchema::Boolean),("code",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("KernelErrorCode")])),("kind",WireSchema::Enum(&[WireLiteral::Text("player-joined"),WireLiteral::Text("player-left"),WireLiteral::Text("turn-timeout")])),("playerSlot",WireSchema::Ref("PlayerSlot")),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)})])),
"KernelFrame"=>Some(&WireSchema::Object(&[("commands",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("KernelCommand")}),("events",WireSchema::Array{minimum:0,maximum:8,items:&WireSchema::Ref("KernelEvent")}),("hostSlot",WireSchema::Ref("PlayerSlot")),("inputs",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("KernelInput")}),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"KernelInit"=>Some(&WireSchema::Object(&[("hostSlot",WireSchema::Ref("PlayerSlot")),("kernelHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("players",WireSchema::Array{minimum:1,maximum:4,items:&WireSchema::Ref("PlayerSlot")}),("rules",WireSchema::Text{minimum:Some(1),maximum:Some(262144),pattern:None}),("rulesHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("seed",WireSchema::Ref("KernelSeed")),("simulationId",WireSchema::Text{minimum:Some(36),maximum:Some(36),pattern:None}),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"KernelInput"=>Some(&WireSchema::Object(&[("action",WireSchema::Ref("RuleId")),("playerSlot",WireSchema::Ref("PlayerSlot")),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("seq",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("values",WireSchema::Array{minimum:0,maximum:16,items:&WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}})])),
"KernelOutcome"=>Some(&WireSchema::Object(&[("accepted",WireSchema::Boolean),("code",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("KernelErrorCode")])),("cursor",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("operationId",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Text{minimum:Some(36),maximum:Some(36),pattern:None}])),("playerSlot",WireSchema::Ref("PlayerSlot")),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("seq",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}]))])),
"KernelPlayerEvent"=>Some(&WireSchema::Object(&[("kind",WireSchema::Enum(&[WireLiteral::Text("player-joined"),WireLiteral::Text("player-left")])),("playerSlot",WireSchema::Ref("PlayerSlot")),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)})])),
"KernelSeed"=>Some(&WireSchema::Object(&[("private",WireSchema::Array{minimum:8,maximum:8,items:&WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}}),("public",WireSchema::Array{minimum:4,maximum:4,items:&WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}})])),
"KernelStepResult"=>Some(&WireSchema::Object(&[("diagnostics",WireSchema::Array{minimum:0,maximum:64,items:&WireSchema::Ref("OperatorDiagnostic")}),("effects",WireSchema::Array{minimum:0,maximum:10512,items:&WireSchema::Ref("KernelEffect")}),("eventOutcomes",WireSchema::Array{minimum:0,maximum:8,items:&WireSchema::Ref("KernelEventOutcome")}),("outcomes",WireSchema::Array{minimum:0,maximum:36,items:&WireSchema::Ref("KernelOutcome")}),("privateStates",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("PrivateState")}),("publicHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("publicState",WireSchema::Ref("PublicState")),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"KernelTurnTimeout"=>Some(&WireSchema::Object(&[("deadlineTick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("expectedRevision",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("kind",WireSchema::Const(WireLiteral::Text("turn-timeout"))),("playerSlot",WireSchema::Ref("PlayerSlot")),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)})])),
"LiteralExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("literal"))),("value",WireSchema::Ref("SharedValue"))])),
"MyTurnExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("my-turn")))])),
"NumberValueType"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("number"))),("maximum",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}),("minimum",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)})])),
"ObjectiveCompletedExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("objective-completed"))),("objectiveId",WireSchema::Ref("RuleId"))])),
"ObjectiveDefinition"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("initialProgress",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(1000000.0)}),("target",WireSchema::Number{integer:false,minimum:Some(0.0001),maximum:Some(1000000.0)})])),
"ObjectiveEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("objective"))),("objectiveId",WireSchema::Ref("RuleId")),("value",WireSchema::Ref("RuleExpression"))])),
"ObjectiveProgressExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("objective-progress"))),("objectiveId",WireSchema::Ref("RuleId"))])),
"ObjectiveState"=>Some(&WireSchema::Object(&[("completed",WireSchema::Boolean),("objectiveId",WireSchema::Ref("RuleId")),("progress",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}),("target",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)})])),
"OperatorDiagnostic"=>Some(&WireSchema::Object(&[("actionId",WireSchema::Ref("RuleId")),("code",WireSchema::Ref("KernelErrorCode"))])),
"PackedHeightfieldCollisionAsset"=>Some(&WireSchema::Object(&[("columns",WireSchema::Number{integer:true,minimum:Some(2.0),maximum:Some(65.0)}),("id",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("packed-heightfield"))),("millimetres",WireSchema::Text{minimum:Some(3),maximum:Some(50700),pattern:None}),("rows",WireSchema::Number{integer:true,minimum:Some(2.0),maximum:Some(65.0)}),("scale",WireSchema::Ref("Vector3"))])),
"PackedTrimeshCollisionAsset"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("indices",WireSchema::Text{minimum:Some(5),maximum:Some(122880),pattern:None}),("kind",WireSchema::Const(WireLiteral::Text("packed-trimesh"))),("millimetres",WireSchema::Text{minimum:Some(5),maximum:Some(294912),pattern:None}),("triangleCount",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(8192.0)}),("vertexCount",WireSchema::Number{integer:true,minimum:Some(3.0),maximum:Some(8192.0)})])),
"PhaseDefinition"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("joinPolicy",WireSchema::Enum(&[WireLiteral::Text("lobby-only"),WireLiteral::Text("safe-checkpoint")])),("mode",WireSchema::Ref("RuleMode")),("nextPhaseId",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("RuleId")])),("transition",WireSchema::Ref("RuleExpression")),("turnDurationTicks",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}]))])),
"PhaseEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("phase"))),("phaseId",WireSchema::Ref("RuleId"))])),
"PhaseElapsedExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("phase-elapsed-ticks")))])),
"PhaseExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("in-phase"))),("phaseId",WireSchema::Ref("RuleId"))])),
"PhysicsSettings"=>Some(&WireSchema::Object(&[("angularDamping",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(10.0)}),("friction",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(10.0)}),("gravityScale",WireSchema::Number{integer:false,minimum:Some(-10.0),maximum:Some(10.0)}),("jumpSpeed",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(100.0)}),("linearDamping",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(10.0)}),("maxSpeed",WireSchema::Number{integer:false,minimum:Some(0.001),maximum:Some(1000.0)}),("moveSpeed",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(100.0)}),("restitution",WireSchema::Number{integer:false,minimum:Some(0.0),maximum:Some(1.0)}),("sensor",WireSchema::Boolean)])),
"PlayerEntityTarget"=>Some(&WireSchema::Object(&[("definitionId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("player"))),("player",WireSchema::Ref("RuleExpression"))])),
"PlayerExpression"=>Some(&WireSchema::Object(&[("iteratorId",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("RuleId")])),("kind",WireSchema::Const(WireLiteral::Text("player"))),("source",WireSchema::Enum(&[WireLiteral::Text("actor"),WireLiteral::Text("current-turn"),WireLiteral::Text("iterator")]))])),
"PlayerReferenceType"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("player-ref")))])),
"PlayerReferenceValue"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("player-ref"))),("slot",WireSchema::Ref("PlayerSlot"))])),
"PlayerSlot"=>Some(&WireSchema::Enum(&[WireLiteral::Number(1.0),WireLiteral::Number(2.0),WireLiteral::Number(3.0),WireLiteral::Number(4.0)])),
"PositionExpression"=>Some(&WireSchema::Object(&[("axis",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(2.0)}),("kind",WireSchema::Const(WireLiteral::Text("position"))),("target",WireSchema::Ref("EntityTarget"))])),
"PredictionFrame"=>Some(&WireSchema::Object(&[("input",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("KernelInput")])),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)})])),
"PredictionInit"=>Some(&WireSchema::Object(&[("kernelHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("playerSlot",WireSchema::Ref("PlayerSlot")),("rules",WireSchema::Text{minimum:Some(1),maximum:Some(262144),pattern:None}),("rulesHash",WireSchema::Text{minimum:Some(64),maximum:Some(64),pattern:None}),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("snapshot",WireSchema::Ref("PublicState")),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"PredictionRender"=>Some(&WireSchema::Object(&[("entities",WireSchema::Array{minimum:0,maximum:128,items:&WireSchema::Ref("RenderEntity")}),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"PrivateState"=>Some(&WireSchema::Object(&[("entities",WireSchema::Array{minimum:0,maximum:128,items:&WireSchema::Ref("EntityStateView")}),("lastInputSeq",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("playerSlot",WireSchema::Ref("PlayerSlot")),("revision",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("seatEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"PublicRngState"=>Some(&WireSchema::Object(&[("key",WireSchema::Array{minimum:8,maximum:8,items:&WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}}),("position",WireSchema::Array{minimum:2,maximum:2,items:&WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}})])),
"PublicState"=>Some(&WireSchema::Object(&[("admissionOpen",WireSchema::Boolean),("currentPlayer",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("PlayerSlot")])),("entities",WireSchema::Array{minimum:0,maximum:128,items:&WireSchema::Ref("EntityStateView")}),("finished",WireSchema::Boolean),("globals",WireSchema::Array{minimum:0,maximum:64,items:&WireSchema::Ref("StateFieldValue")}),("hostSlot",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("PlayerSlot")])),("mode",WireSchema::Ref("RuleMode")),("objectives",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("ObjectiveState")}),("phaseId",WireSchema::Ref("RuleId")),("phaseStartedTick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("players",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("PlayerSlot")}),("publicRng",WireSchema::Ref("PublicRngState")),("revision",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("round",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("roundReady",WireSchema::Boolean),("seatEpochs",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("SeatEpoch")}),("teams",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("TeamState")}),("tick",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}),("turnDeadlineTick",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(4294967295.0)}])),("version",WireSchema::Const(WireLiteral::Number(1.0))),("winner",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("PlayerSlot")])),("winnerSeatEpoch",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}]))])),
"Quaternion"=>Some(&WireSchema::Array{minimum:4,maximum:4,items:&WireSchema::Number{integer:false,minimum:Some(-1.0),maximum:Some(1.0)}}),
"RandomExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("random"))),("maximum",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}),("minimum",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}),("stream",WireSchema::Enum(&[WireLiteral::Text("public"),WireLiteral::Text("private")]))])),
"ReactionEffect"=>Some(&WireSchema::Object(&[("choiceId",WireSchema::Number{integer:true,minimum:Some(0.0),maximum:Some(31.0)}),("kind",WireSchema::Const(WireLiteral::Text("reaction")))])),
"RenderEntity"=>Some(&WireSchema::Object(&[("entityId",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("generation",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("position",WireSchema::Ref("Vector3")),("rotation",WireSchema::Ref("Quaternion")),("transformEpoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)})])),
"ResultEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("result"))),("winner",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("RuleExpression")]))])),
"RevealExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("reveal"))),("value",WireSchema::Ref("RuleExpression"))])),
"RoundEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("round"))),("operation",WireSchema::Enum(&[WireLiteral::Text("start"),WireLiteral::Text("end")]))])),
"RoundFinishedExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("round-finished")))])),
"RoundNumberExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("round-number")))])),
"RuleDimension"=>Some(&WireSchema::Enum(&[WireLiteral::Text("2d"),WireLiteral::Text("3d")])),
"RuleEffect"=>Some(&WireSchema::AnyOf(&[WireSchema::Ref("SetGlobalEffect"),WireSchema::Ref("SetEntityEffect"),WireSchema::Ref("SpawnEffect"),WireSchema::Ref("DespawnEffect"),WireSchema::Ref("TransformEffect"),WireSchema::Ref("ControlEffect"),WireSchema::Ref("ScoreEffect"),WireSchema::Ref("ObjectiveEffect"),WireSchema::Ref("TurnEffect"),WireSchema::Ref("PhaseEffect"),WireSchema::Ref("ResultEffect"),WireSchema::Ref("ReactionEffect"),WireSchema::Ref("IfEffect"),WireSchema::Ref("ForPlayersEffect"),WireSchema::Ref("ForEntitiesEffect"),WireSchema::Ref("BindPlayerEffect"),WireSchema::Ref("SetTeamEffect"),WireSchema::Ref("RoundEffect"),WireSchema::Ref("HitscanEffect"),WireSchema::Ref("SetScoreEffect")])),
"RuleExpression"=>Some(&WireSchema::AnyOf(&[WireSchema::Ref("ChooseExpression"),WireSchema::Ref("LiteralExpression"),WireSchema::Ref("BinaryExpression"),WireSchema::Ref("UnaryExpression"),WireSchema::Ref("GlobalExpression"),WireSchema::Ref("EntityFieldExpression"),WireSchema::Ref("ArgumentExpression"),WireSchema::Ref("RandomExpression"),WireSchema::Ref("PlayerExpression"),WireSchema::Ref("ExistsExpression"),WireSchema::Ref("PositionExpression"),WireSchema::Ref("DistanceExpression"),WireSchema::Ref("PhaseExpression"),WireSchema::Ref("MyTurnExpression"),WireSchema::Ref("ConnectedExpression"),WireSchema::Ref("CountExpression"),WireSchema::Ref("ElapsedExpression"),WireSchema::Ref("RevealExpression"),WireSchema::Ref("TeamScoreExpression"),WireSchema::Ref("ObjectiveProgressExpression"),WireSchema::Ref("ObjectiveCompletedExpression"),WireSchema::Ref("InTeamExpression"),WireSchema::Ref("TouchingExpression"),WireSchema::Ref("RoundNumberExpression"),WireSchema::Ref("PhaseElapsedExpression"),WireSchema::Ref("RoundFinishedExpression")])),
"RuleId"=>Some(&WireSchema::Text{minimum:Some(1),maximum:Some(64),pattern:Some("^[a-z][a-z0-9_-]*$")}),
"RuleMode"=>Some(&WireSchema::Enum(&[WireLiteral::Text("cooperative"),WireLiteral::Text("turn-based"),WireLiteral::Text("competitive-action")])),
"RuleValueType"=>Some(&WireSchema::AnyOf(&[WireSchema::Ref("NumberValueType"),WireSchema::Ref("BooleanValueType"),WireSchema::Ref("ChoiceValueType"),WireSchema::Ref("EntityReferenceType"),WireSchema::Ref("PlayerReferenceType")])),
"RuleVersion"=>Some(&WireSchema::Text{minimum:Some(1),maximum:Some(64),pattern:Some("^[0-9][A-Za-z0-9.!+_-]*$")}),
"RulesArtifact"=>Some(&WireSchema::Object(&[("abiVersion",WireSchema::Const(WireLiteral::Number(1.0))),("actions",WireSchema::Array{minimum:0,maximum:64,items:&WireSchema::Ref("ActionDefinition")}),("assets",WireSchema::Array{minimum:0,maximum:512,items:&WireSchema::Ref("CollisionAsset")}),("compilerVersion",WireSchema::Ref("RuleVersion")),("dimension",WireSchema::Ref("RuleDimension")),("enabledModes",WireSchema::Array{minimum:1,maximum:3,items:&WireSchema::Ref("RuleMode")}),("entities",WireSchema::Array{minimum:0,maximum:128,items:&WireSchema::Ref("EntityDefinition")}),("globals",WireSchema::Array{minimum:0,maximum:64,items:&WireSchema::Ref("SharedFieldDefinition")}),("initialPhaseId",WireSchema::Ref("RuleId")),("initialState",WireSchema::Ref("InitialRuleState")),("limitsVersion",WireSchema::Const(WireLiteral::Number(1.0))),("mode",WireSchema::Ref("RuleMode")),("objectives",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("ObjectiveDefinition")}),("phases",WireSchema::Array{minimum:1,maximum:16,items:&WireSchema::Ref("PhaseDefinition")}),("protocolVersion",WireSchema::Const(WireLiteral::Number(1.0))),("teams",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("TeamDefinition")}),("version",WireSchema::Const(WireLiteral::Number(1.0)))])),
"ScoreEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("score"))),("teamId",WireSchema::Ref("RuleId")),("value",WireSchema::Ref("RuleExpression"))])),
"SeatEpoch"=>Some(&WireSchema::Object(&[("epoch",WireSchema::Number{integer:true,minimum:Some(1.0),maximum:Some(4294967295.0)}),("playerSlot",WireSchema::Ref("PlayerSlot"))])),
"SetEntityEffect"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("set-entity"))),("target",WireSchema::Ref("EntityTarget")),("value",WireSchema::Ref("RuleExpression"))])),
"SetGlobalEffect"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("set-global"))),("value",WireSchema::Ref("RuleExpression"))])),
"SetScoreEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("set-score"))),("teamId",WireSchema::Ref("RuleId")),("value",WireSchema::Ref("RuleExpression"))])),
"SetTeamEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("set-team"))),("player",WireSchema::Ref("RuleExpression")),("teamId",WireSchema::Ref("RuleId"))])),
"SharedFieldDefinition"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("initialValue",WireSchema::Ref("SharedValue")),("scope",WireSchema::Ref("FieldScope")),("valueType",WireSchema::Ref("RuleValueType"))])),
"SharedValue"=>Some(&WireSchema::AnyOf(&[WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)},WireSchema::Boolean,WireSchema::Ref("ChoiceValue"),WireSchema::Ref("EntityReferenceValue"),WireSchema::Ref("PlayerReferenceValue")])),
"SpawnEffect"=>Some(&WireSchema::Object(&[("bindPlayer",WireSchema::Boolean),("definitionId",WireSchema::Ref("RuleId")),("fields",WireSchema::Array{minimum:0,maximum:32,items:&WireSchema::Ref("SpawnFieldExpression")}),("kind",WireSchema::Const(WireLiteral::Text("spawn"))),("owner",WireSchema::AnyOf(&[WireSchema::Null,WireSchema::Ref("RuleExpression")])),("position",WireSchema::Ref("ExpressionVector3"))])),
"SpawnFieldExpression"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("value",WireSchema::Ref("RuleExpression"))])),
"SphereCollisionAsset"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("kind",WireSchema::Const(WireLiteral::Text("sphere"))),("radius",WireSchema::Number{integer:false,minimum:Some(0.0001),maximum:Some(1000000.0)})])),
"StateFieldValue"=>Some(&WireSchema::Object(&[("fieldId",WireSchema::Ref("RuleId")),("value",WireSchema::Ref("SharedValue"))])),
"TeamDefinition"=>Some(&WireSchema::Object(&[("id",WireSchema::Ref("RuleId")),("initialScore",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}),("players",WireSchema::Array{minimum:1,maximum:4,items:&WireSchema::Ref("PlayerSlot")})])),
"TeamScoreExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("team-score"))),("teamId",WireSchema::Ref("RuleId"))])),
"TeamState"=>Some(&WireSchema::Object(&[("players",WireSchema::Array{minimum:0,maximum:4,items:&WireSchema::Ref("PlayerSlot")}),("score",WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}),("teamId",WireSchema::Ref("RuleId"))])),
"TouchingExpression"=>Some(&WireSchema::Object(&[("a",WireSchema::Ref("EntityTarget")),("b",WireSchema::Ref("EntityTarget")),("kind",WireSchema::Const(WireLiteral::Text("touching")))])),
"TransformEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("transform"))),("position",WireSchema::Ref("ExpressionVector3")),("target",WireSchema::Ref("EntityTarget"))])),
"TurnEffect"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("turn"))),("player",WireSchema::Ref("RuleExpression"))])),
"UnaryExpression"=>Some(&WireSchema::Object(&[("kind",WireSchema::Const(WireLiteral::Text("unary"))),("op",WireSchema::Enum(&[WireLiteral::Text("not"),WireLiteral::Text("negate")])),("value",WireSchema::Ref("RuleExpression"))])),
"Vector3"=>Some(&WireSchema::Array{minimum:3,maximum:3,items:&WireSchema::Number{integer:false,minimum:Some(-1000000.0),maximum:Some(1000000.0)}}),
_=>None,}}
