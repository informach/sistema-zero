use super::{
    bindings_generated as b,
    error::{Error, Result, ensure},
    model::{Atom, Data, Entity, Handle, Slot, Team},
    rng::Rng,
};
use b::{EntityTarget as T, RuleEffect as F, RuleExpression as E};
use std::collections::{BTreeMap, BTreeSet};

pub struct Program {
    pub rules: b::RulesArtifact,
    pub canonical: String,
    pub hash: String,
    pub rewind_enabled: bool,
    definitions: BTreeMap<String, usize>,
    actions: BTreeMap<String, usize>,
    phases: BTreeMap<String, usize>,
    assets: BTreeMap<String, usize>,
    pool_ids: BTreeSet<u32>,
    reservations: BTreeMap<u32, u8>,
}
fn ids<T>(items: &[Box<T>], get: impl Fn(&T) -> &str) -> Result<BTreeMap<String, usize>> {
    let mut map = BTreeMap::new();
    for (i, item) in items.iter().enumerate() {
        ensure(map.insert(get(item).into(), i).is_none())?;
    }
    Ok(map)
}
pub fn nullable<T>(value: &super::wire::Nullable<T>) -> Option<&T> {
    match value {
        super::wire::Nullable::Value(v) => Some(v),
        super::wire::Nullable::Null(_) => None,
    }
}
pub fn null<T>(value: Option<T>) -> super::wire::Nullable<T> {
    match value {
        Some(v) => super::wire::Nullable::Value(v),
        None => super::wire::Nullable::Null(()),
    }
}
impl Program {
    pub fn new(raw: String, hash: String) -> Result<Self> {
        ensure(
            raw.len() <= b::limits::MAX_RULES_BYTES
                && super::canonical::hash_text(raw.as_bytes()) == hash,
        )?;
        let value = serde_json::from_str(&raw).map_err(|_| Error::Invalid)?;
        let mut rules = b::parse_rules_artifact(&value).map_err(|_| Error::Invalid)?;
        rules.entities.sort_by(|a, b| a.id.cmp(&b.id));
        rules.actions.sort_by(|a, b| a.id.cmp(&b.id));
        rules.phases.sort_by(|a, b| a.id.cmp(&b.id));
        let definitions = ids(&rules.entities, |e| &e.id)?;
        let actions = ids(&rules.actions, |a| &a.id)?;
        let phases = ids(&rules.phases, |p| &p.id)?;
        let assets = ids(&rules.assets, |a| match a {
            b::CollisionAsset::BoxCollisionAsset(v) => &v.id,
            b::CollisionAsset::SphereCollisionAsset(v) => &v.id,
            b::CollisionAsset::CapsuleCollisionAsset(v) => &v.id,
            b::CollisionAsset::ConvexCollisionAsset(v) => &v.id,
            b::CollisionAsset::HeightfieldCollisionAsset(v) => &v.id,
            b::CollisionAsset::PackedHeightfieldCollisionAsset(v) => &v.id,
            b::CollisionAsset::PackedTrimeshCollisionAsset(v) => &v.id,
        })?;
        let mut pool_ids = BTreeSet::new();
        let mut reservations = BTreeMap::new();
        for entity in &rules.initial_state.entities {
            ensure(pool_ids.insert(entity.entity_id))?;
            if let Some(owner) = nullable(&entity.owner_slot) {
                reservations.insert(entity.entity_id, owner.0 as u8);
            }
        }
        let mut next = 1u32;
        while pool_ids.len() < b::limits::MAX_ENTITIES {
            while pool_ids.contains(&next) {
                next = next.checked_add(1).ok_or(Error::Runtime)?;
            }
            pool_ids.insert(next);
        }
        let mut program = Self {
            rules,
            canonical: raw,
            hash,
            rewind_enabled: false,
            definitions,
            actions,
            phases,
            assets,
            pool_ids,
            reservations,
        };
        program.rewind_enabled = super::rewind::enabled(&program);
        program.validate()?;
        Ok(program)
    }
    pub fn definition(&self, id: &str) -> Result<&b::EntityDefinition> {
        self.definitions
            .get(id)
            .map(|i| self.rules.entities[*i].as_ref())
            .ok_or(Error::Invalid)
    }
    pub fn asset(&self, id: &str) -> Result<&b::CollisionAsset> {
        self.assets
            .get(id)
            .map(|i| self.rules.assets[*i].as_ref())
            .ok_or(Error::Invalid)
    }
    pub fn action(&self, id: &str) -> Result<&b::ActionDefinition> {
        self.actions
            .get(id)
            .map(|i| self.rules.actions[*i].as_ref())
            .ok_or(Error::Invalid)
    }
    pub fn phase(&self, id: &str) -> Result<&b::PhaseDefinition> {
        self.phases
            .get(id)
            .map(|i| self.rules.phases[*i].as_ref())
            .ok_or(Error::Invalid)
    }
    pub fn global(&self, id: &str) -> Result<&b::SharedFieldDefinition> {
        self.rules
            .globals
            .iter()
            .find(|f| f.id.as_str() == id)
            .map(|f| f.as_ref())
            .ok_or(Error::Invalid)
    }
    pub fn field(&self, definition: &str, id: &str) -> Result<&b::SharedFieldDefinition> {
        self.definition(definition)?
            .fields
            .iter()
            .find(|f| f.id.as_str() == id)
            .map(|f| f.as_ref())
            .ok_or(Error::Invalid)
    }
    fn target_definition<'a>(
        &'a self,
        target: &T,
        action: Option<&b::ActionDefinition>,
        locals: &BTreeMap<String, Option<String>>,
        depth: usize,
    ) -> Result<Option<&'a b::EntityDefinition>> {
        Ok(Some(match target {
            T::FixedEntityTarget(v) => {
                let e = self
                    .rules
                    .initial_state
                    .entities
                    .iter()
                    .find(|e| e.entity_id == v.entity_id && e.generation == v.generation)
                    .ok_or(Error::Invalid)?;
                self.definition(&e.definition_id)?
            }
            T::ActorEntityTarget(v) => {
                ensure(action.is_some_and(|a| {
                    matches!(
                        a.trigger,
                        b::ActionDefinitionTrigger::Input
                            | b::ActionDefinitionTrigger::PlayerJoined
                            | b::ActionDefinitionTrigger::PlayerLeft
                    )
                }))?;
                let d = self.definition(&v.definition_id)?;
                ensure(d.owner == b::EntityDefinitionOwner::Player)?;
                d
            }
            T::PlayerEntityTarget(v) => {
                self.inspect_expr(&v.player, action, locals, depth + 1)?;
                let d = self.definition(&v.definition_id)?;
                ensure(d.owner == b::EntityDefinitionOwner::Player)?;
                d
            }
            T::IteratedEntityTarget(v) => self.definition(
                locals
                    .get(v.iterator_id.as_str())
                    .and_then(|v| v.as_deref())
                    .ok_or(Error::Invalid)?,
            )?,
            T::ArgumentEntityTarget(v) => {
                let a = action
                    .and_then(|a| {
                        a.arguments
                            .iter()
                            .find(|x| x.id.as_str() == v.argument_id.as_str())
                    })
                    .ok_or(Error::Invalid)?;
                if let b::RuleValueType::EntityReferenceType(t) = a.value_type.as_ref() {
                    self.definition(&t.definition_id)?
                } else {
                    return Err(Error::Invalid);
                }
            }
        }))
    }
    fn inspect_expr(
        &self,
        e: &E,
        action: Option<&b::ActionDefinition>,
        locals: &BTreeMap<String, Option<String>>,
        depth: usize,
    ) -> Result<usize> {
        if depth > b::limits::MAX_EXPRESSION_DEPTH {
            return Err(Error::Budget);
        }
        let child = |e: &E| self.inspect_expr(e, action, locals, depth + 1);
        let target = |t: &T| -> Result<usize> {
            self.target_definition(t, action, locals, depth + 1)?;
            if let T::PlayerEntityTarget(p) = t {
                child(&p.player)
            } else {
                Ok(0)
            }
        };
        let n = match e {
            E::BinaryExpression(v) => child(&v.left)? + child(&v.right)?,
            E::UnaryExpression(v) => child(&v.value)?,
            E::RevealExpression(v) => {
                ensure(!action.is_some_and(|a| a.trigger == b::ActionDefinitionTrigger::Input))?;
                child(&v.value)?
            }
            E::GlobalExpression(v) => {
                self.global(&v.field_id)?;
                0
            }
            E::EntityFieldExpression(v) => {
                let d = self
                    .target_definition(&v.target, action, locals, depth + 1)?
                    .ok_or(Error::Invalid)?;
                self.field(&d.id, &v.field_id)?;
                target(&v.target)?
            }
            E::ArgumentExpression(v) => {
                ensure(action.is_some_and(|a| {
                    a.trigger == b::ActionDefinitionTrigger::Input
                        && a.arguments
                            .iter()
                            .any(|x| x.id.as_str() == v.argument_id.as_str())
                }))?;
                0
            }
            E::RandomExpression(v) => {
                ensure(v.minimum <= v.maximum)?;
                0
            }
            E::ChooseExpression(v) => {
                ensure(v.choices.iter().collect::<BTreeSet<_>>().len() == v.choices.len())?;
                0
            }
            E::PlayerExpression(v) => {
                match v.source {
                    b::PlayerExpressionSource::Actor => ensure(action.is_some_and(|a| {
                        matches!(
                            a.trigger,
                            b::ActionDefinitionTrigger::Input
                                | b::ActionDefinitionTrigger::PlayerJoined
                                | b::ActionDefinitionTrigger::PlayerLeft
                        )
                    }))?,
                    b::PlayerExpressionSource::Iterator => ensure(
                        nullable(&v.iterator_id).is_some_and(|id| locals.contains_key(id.as_str())),
                    )?,
                    _ => {}
                };
                0
            }
            E::ExistsExpression(v) => target(&v.target)?,
            E::PositionExpression(v) => target(&v.target)?,
            E::DistanceExpression(v) => target(&v.a)? + target(&v.b)?,
            E::TouchingExpression(v) => target(&v.a)? + target(&v.b)?,
            E::PhaseExpression(v) => {
                self.phase(&v.phase_id)?;
                0
            }
            E::ConnectedExpression(v) => child(&v.player)?,
            E::TeamScoreExpression(v) => {
                ensure(self.rules.teams.iter().any(|t| t.id == v.team_id))?;
                0
            }
            E::InTeamExpression(v) => {
                ensure(self.rules.teams.iter().any(|t| t.id == v.team_id))?;
                child(&v.player)?
            }
            E::ObjectiveProgressExpression(v) => {
                ensure(self.rules.objectives.iter().any(|o| o.id == v.objective_id))?;
                0
            }
            E::ObjectiveCompletedExpression(v) => {
                ensure(self.rules.objectives.iter().any(|o| o.id == v.objective_id))?;
                0
            }
            E::LiteralExpression(_)
            | E::MyTurnExpression(_)
            | E::CountExpression(_)
            | E::ElapsedExpression(_)
            | E::RoundNumberExpression(_)
            | E::RoundFinishedExpression(_)
            | E::PhaseElapsedExpression(_) => 0,
        };
        Ok(n + 1)
    }
    fn inspect_effects(
        &self,
        effects: &[Box<F>],
        a: &b::ActionDefinition,
        locals: &BTreeMap<String, Option<String>>,
        depth: usize,
    ) -> Result<(usize, usize)> {
        if depth > b::limits::MAX_RULE_EFFECT_DEPTH {
            return Err(Error::Budget);
        }
        let expr = |e: &E| self.inspect_expr(e, Some(a), locals, 1);
        let target = |t: &T| -> Result<usize> {
            self.target_definition(t, Some(a), locals, 1)?;
            if let T::PlayerEntityTarget(p) = t {
                expr(&p.player)
            } else {
                Ok(0)
            }
        };
        let mut ops = 0usize;
        let mut count = 0usize;
        for effect in effects {
            let (op, effect_count) = match effect.as_ref() {
                F::HitscanEffect(v) => {
                    ensure(
                        a.trigger == b::ActionDefinitionTrigger::Input
                            && !locals.contains_key(v.iterator_id.as_str()),
                    )?;
                    let actor = self.definition(&v.actor_definition_id)?;
                    let target = self.definition(&v.target_definition_id)?;
                    ensure(
                        actor.owner == b::EntityDefinitionOwner::Player
                            && !actor.colliders.is_empty()
                            && !target.colliders.is_empty(),
                    )?;
                    for phase in &self.rules.phases {
                        if a.phase_ids.is_empty()
                            || a.phase_ids
                                .iter()
                                .any(|id| id.as_str() == phase.id.as_str())
                        {
                            ensure(*phase.mode == b::RuleMode::CompetitiveAction)?;
                        }
                    }
                    let mut next = locals.clone();
                    next.insert(
                        v.iterator_id.to_string(),
                        Some(v.target_definition_id.to_string()),
                    );
                    let body = self.inspect_effects(&v.on_hit, a, &next, depth + 1)?;
                    let mut ops = 1 + body.0;
                    for e in &v.direction {
                        ops += expr(e)?;
                    }
                    (ops, 1 + body.1)
                }
                F::IfEffect(v) => {
                    let t = self.inspect_effects(&v.on_true, a, locals, depth + 1)?;
                    let f = self.inspect_effects(&v.on_false, a, locals, depth + 1)?;
                    (expr(&v.condition)? + t.0.max(f.0), t.1.max(f.1))
                }
                F::ForPlayersEffect(v) => {
                    ensure(!locals.contains_key(v.iterator_id.as_str()))?;
                    let mut next = locals.clone();
                    next.insert(v.iterator_id.to_string(), None);
                    let c = self.inspect_effects(&v.body, a, &next, depth + 1)?;
                    (1 + c.0.saturating_mul(4), c.1.saturating_mul(4))
                }
                F::ForEntitiesEffect(v) => {
                    let d = self.definition(&v.definition_id)?;
                    ensure(
                        v.max_iterations == d.max_instances
                            && !locals.contains_key(v.iterator_id.as_str()),
                    )?;
                    let mut next = locals.clone();
                    next.insert(v.iterator_id.to_string(), Some(v.definition_id.to_string()));
                    let c = self.inspect_effects(&v.body, a, &next, depth + 1)?;
                    (
                        1 + c.0.saturating_mul(d.max_instances as usize),
                        c.1.saturating_mul(d.max_instances as usize),
                    )
                }
                other => {
                    let n = match other {
                        F::SetGlobalEffect(v) => {
                            self.global(&v.field_id)?;
                            expr(&v.value)?
                        }
                        F::SetEntityEffect(v) => {
                            let d = self
                                .target_definition(&v.target, Some(a), locals, 1)?
                                .ok_or(Error::Invalid)?;
                            self.field(&d.id, &v.field_id)?;
                            target(&v.target)? + expr(&v.value)?
                        }
                        F::SpawnEffect(v) => {
                            self.definition(&v.definition_id)?;
                            let mut n = nullable(&v.owner)
                                .map(|v| expr(v))
                                .transpose()?
                                .unwrap_or(0);
                            for e in &v.position {
                                n += expr(e)?;
                            }
                            for field in &v.fields {
                                self.field(&v.definition_id, &field.field_id)?;
                                n += expr(&field.value)?;
                            }
                            n
                        }
                        F::DespawnEffect(v) => target(&v.target)?,
                        F::TransformEffect(v) => {
                            let mut n = target(&v.target)?;
                            for e in &v.position {
                                n += expr(e)?;
                            }
                            n
                        }
                        F::ControlEffect(v) => {
                            let mut n = target(&v.target)? + expr(&v.jump)?;
                            for e in &v.axes {
                                n += expr(e)?;
                            }
                            n
                        }
                        F::ScoreEffect(v) => {
                            ensure(self.rules.teams.iter().any(|t| t.id == v.team_id))?;
                            expr(&v.value)?
                        }
                        F::SetScoreEffect(v) => {
                            ensure(self.rules.teams.iter().any(|t| t.id == v.team_id))?;
                            expr(&v.value)?
                        }
                        F::ObjectiveEffect(v) => {
                            ensure(self.rules.objectives.iter().any(|o| o.id == v.objective_id))?;
                            expr(&v.value)?
                        }
                        F::TurnEffect(v) => expr(&v.player)?,
                        F::PhaseEffect(v) => {
                            self.phase(&v.phase_id)?;
                            0
                        }
                        F::ResultEffect(v) => nullable(&v.winner)
                            .map(|v| expr(v))
                            .transpose()?
                            .unwrap_or(0),
                        F::ReactionEffect(_) => 0,
                        F::BindPlayerEffect(v) => {
                            let private_fields = if v.owner_policy
                                == b::BindPlayerEffectOwnerPolicy::Reset
                            {
                                self.rules
                                    .entities
                                    .iter()
                                    .map(|d| {
                                        d.fields
                                            .iter()
                                            .filter(|f| f.scope.as_ref() == &b::FieldScope::Owner)
                                            .count()
                                    })
                                    .max()
                                    .unwrap_or(0)
                            } else {
                                0
                            };
                            target(&v.target)? + expr(&v.player)? + private_fields
                        }
                        F::SetTeamEffect(v) => {
                            ensure(self.rules.teams.iter().any(|t| t.id == v.team_id))?;
                            expr(&v.player)?
                        }
                        F::RoundEffect(_) => 0,
                        _ => return Err(Error::Invalid),
                    };
                    (1 + n, 1)
                }
            };
            ops = ops.saturating_add(op);
            count = count.saturating_add(effect_count);
            if ops > b::limits::MAX_RULE_OPS_PER_TICK {
                return Err(Error::Budget);
            }
        }
        Ok((ops, count))
    }
    fn validate(&self) -> Result<()> {
        self.phase(&self.rules.initial_phase_id)?;
        ids(&self.rules.globals, |f| &f.id)?;
        ids(&self.rules.teams, |t| &t.id)?;
        ids(&self.rules.objectives, |o| &o.id)?;
        let mut entities = 0;
        let mut colliders = 0;
        let mut dynamic = 0;
        let mut geometry = 0usize;
        let tile_bodies = self
            .rules
            .entities
            .iter()
            .any(|d| d.controller == b::EntityDefinitionController::TilePlatformer);
        let mut team_players = BTreeSet::new();
        for team in &self.rules.teams {
            for player in &team.players {
                ensure(team_players.insert(player.0))?;
            }
        }
        for d in &self.rules.entities {
            ensure(
                d.physics.move_speed <= d.physics.max_speed
                    && d.physics.jump_speed <= d.physics.max_speed,
            )?;
            ensure(d.body_kind != b::EntityDefinitionBodyKind::None || d.colliders.is_empty())?;
            // Parado não anda: só as zonas das peças da campanha (MP-35) têm um controle, que diz o
            // que a zona é para o corpo de peças (`tiles2d.rs`).
            let zone = super::world2d::is_tile_zone(d.controller);
            ensure(
                d.body_kind != b::EntityDefinitionBodyKind::Static
                    || d.controller == b::EntityDefinitionController::None
                    || zone,
            )?;
            // A zona: 2D, parada, sensora, do mundo e de caixas sem giro (o resolvedor lê a célula).
            if zone {
                ensure(
                    *self.rules.dimension == b::RuleDimension::V2d
                        && d.body_kind == b::EntityDefinitionBodyKind::Static
                        && d.physics.sensor
                        && d.owner == b::EntityDefinitionOwner::World,
                )?;
                for attachment in &d.colliders {
                    ensure(
                        matches!(
                            self.asset(&attachment.asset_id)?,
                            b::CollisionAsset::BoxCollisionAsset(_)
                        ) && attachment.rotation[2] == 0.0
                            && attachment.rotation[3] == 1.0,
                    )?;
                }
            }
            ensure(
                d.controller != b::EntityDefinitionController::Drawing
                    || (*self.rules.dimension == b::RuleDimension::V2d
                        && d.body_kind == b::EntityDefinitionBodyKind::None),
            )?;
            ensure(
                !matches!(
                    d.controller,
                    b::EntityDefinitionController::Free3d | b::EntityDefinitionController::Vehicle
                ) || *self.rules.dimension == b::RuleDimension::V3d,
            )?;
            ensure(
                d.owner == b::EntityDefinitionOwner::Player
                    || d.fields.iter().all(|f| *f.scope != b::FieldScope::Owner),
            )?;
            // Corpo de peças (`tiles2d.rs`): 2D, cinemático, uma caixa no centro e sem giro. Onde
            // ele existe, o que o segura (estático ou cinemático, não sensor) é caixa: o resolvedor
            // de peças só conhece caixas.
            if d.controller == b::EntityDefinitionController::TilePlatformer {
                ensure(
                    *self.rules.dimension == b::RuleDimension::V2d
                        && d.body_kind == b::EntityDefinitionBodyKind::Kinematic
                        && !d.physics.sensor
                        && d.colliders.len() == 1,
                )?;
                let attachment = &d.colliders[0];
                ensure(
                    attachment.position[0] == 0.0
                        && attachment.position[1] == 0.0
                        && attachment.rotation[2] == 0.0
                        && attachment.rotation[3] == 1.0,
                )?;
                match self.asset(&attachment.asset_id)? {
                    b::CollisionAsset::BoxCollisionAsset(v) => ensure(
                        v.half_extents[0] <= super::tiles2d::MAX_HALF_EXTENT
                            && v.half_extents[1] <= super::tiles2d::MAX_HALF_EXTENT,
                    )?,
                    _ => return Err(Error::Invalid),
                }
            } else if tile_bodies
                && !d.physics.sensor
                && matches!(
                    d.body_kind,
                    b::EntityDefinitionBodyKind::Static | b::EntityDefinitionBodyKind::Kinematic
                )
            {
                for attachment in &d.colliders {
                    ensure(matches!(
                        self.asset(&attachment.asset_id)?,
                        b::CollisionAsset::BoxCollisionAsset(_)
                    ))?;
                }
            }
            // Inimigo da campanha (MP-35, parte 2, `tiles2d.rs`): 2D, cinemático, sensor, do mundo,
            // uma caixa no centro e sem giro, com os campos públicos do tipo dele (o estado).
            if let Some(kind) = super::tiles2d::ActorKind::of(d.controller) {
                ensure(
                    *self.rules.dimension == b::RuleDimension::V2d
                        && d.body_kind == b::EntityDefinitionBodyKind::Kinematic
                        && d.physics.sensor
                        && d.owner == b::EntityDefinitionOwner::World
                        && d.colliders.len() == 1,
                )?;
                let attachment = &d.colliders[0];
                ensure(
                    attachment.position[0] == 0.0
                        && attachment.position[1] == 0.0
                        && attachment.rotation[2] == 0.0
                        && attachment.rotation[3] == 1.0,
                )?;
                match self.asset(&attachment.asset_id)? {
                    b::CollisionAsset::BoxCollisionAsset(v) => ensure(
                        v.half_extents[0] <= super::tiles2d::MAX_HALF_EXTENT
                            && v.half_extents[1] <= super::tiles2d::MAX_HALF_EXTENT,
                    )?,
                    _ => return Err(Error::Invalid),
                }
                for (id, field_kind) in kind.fields() {
                    let field = d
                        .fields
                        .iter()
                        .find(|f| f.id.as_str() == *id)
                        .ok_or(Error::Invalid)?;
                    ensure(
                        *field.scope == b::FieldScope::Public
                            && matches!(
                                (field_kind, field.value_type.as_ref()),
                                (
                                    super::tiles2d::FieldKind::Number,
                                    b::RuleValueType::NumberValueType(_)
                                ) | (
                                    super::tiles2d::FieldKind::Boolean,
                                    b::RuleValueType::BooleanValueType(_)
                                )
                            ),
                    )?;
                }
            }
            // Onde há inimigos, o corpo de peças tem o ponto de retorno (o dano volta para ele) e,
            // se tiver a forma, tem o pisca junto (`Harm::read`).
            if d.controller == b::EntityDefinitionController::TilePlatformer
                && self
                    .rules
                    .entities
                    .iter()
                    .any(|other| super::tiles2d::ActorKind::of(other.controller).is_some())
            {
                let number = |id: &str| {
                    d.fields.iter().find(|f| f.id.as_str() == id).map(|f| {
                        *f.scope == b::FieldScope::Public
                            && matches!(f.value_type.as_ref(), b::RuleValueType::NumberValueType(_))
                    })
                };
                ensure(
                    number(super::tiles2d::FIELD_RETURN_X) == Some(true)
                        && number(super::tiles2d::FIELD_RETURN_Y) == Some(true),
                )?;
                let form = number(super::tiles2d::FIELD_FORM);
                let shield = number(super::tiles2d::FIELD_SHIELD);
                ensure(form == shield && form != Some(false))?;
            }
            entities += d.max_instances as usize;
            colliders += d.max_instances as usize * d.colliders.len();
            if d.body_kind == b::EntityDefinitionBodyKind::Dynamic {
                dynamic += d.max_instances as usize;
            }
            ids(&d.fields, |f| &f.id)?;
            ids(&d.colliders, |c| &c.id)?;
            for attachment in &d.colliders {
                let id = &attachment.asset_id;
                ensure(
                    d.body_kind != b::EntityDefinitionBodyKind::Dynamic
                        || !matches!(
                            self.asset(id)?,
                            b::CollisionAsset::HeightfieldCollisionAsset(_)
                                | b::CollisionAsset::PackedHeightfieldCollisionAsset(_)
                        ),
                )?;
                // A malha (MP-36/38) é chão e parede PARADOS, sem sensor: nem corpo que anda nem
                // zona. É o que o cenário do Molda e o tabuleiro da ponte pedem.
                ensure(
                    !matches!(
                        self.asset(id)?,
                        b::CollisionAsset::PackedTrimeshCollisionAsset(_)
                    ) || (d.body_kind == b::EntityDefinitionBodyKind::Static
                        && !d.physics.sensor
                        && d.controller == b::EntityDefinitionController::None),
                )?;
                geometry = geometry.saturating_add(
                    (d.max_instances as usize)
                        .saturating_mul(super::collision_assets::estimated_asset_bytes(self, id)?),
                );
                ensure(
                    (attachment.rotation.iter().map(|v| v * v).sum::<f64>() - 1.0).abs() < 0.00001,
                )?;
                if *self.rules.dimension == b::RuleDimension::V2d {
                    ensure(
                        attachment.position[2] == 0.0
                            && attachment.rotation[0] == 0.0
                            && attachment.rotation[1] == 0.0,
                    )?;
                }
            }
        }
        if entities > b::limits::MAX_ENTITIES
            || colliders > b::limits::MAX_COLLIDERS
            || dynamic > b::limits::MAX_DYNAMIC_BODIES
            || geometry > b::limits::MAX_COLLISION_GEOMETRY_BYTES
        {
            return Err(Error::Budget);
        }
        let locals = BTreeMap::new();
        let mut ops = 0usize;
        for phase in &self.rules.phases {
            let n = self.inspect_expr(&phase.transition, None, &locals, 1)?;
            if let Some(next) = nullable(&phase.next_phase_id) {
                self.phase(next)?;
                ops += n;
            }
        }
        for a in &self.rules.actions {
            ensure(if a.trigger == b::ActionDefinitionTrigger::Input {
                !a.allowed_roles.is_empty()
            } else {
                a.allowed_roles.is_empty() && a.arguments.is_empty()
            })?;
            ids(&a.arguments, |v| &v.id)?;
            for id in &a.phase_ids {
                self.phase(id)?;
            }
            let width = a
                .arguments
                .iter()
                .map(|v| {
                    if matches!(
                        v.value_type.as_ref(),
                        b::RuleValueType::EntityReferenceType(_)
                    ) {
                        b::limits::ACTION_ENTITY_REFERENCE_WORDS
                    } else {
                        1
                    }
                })
                .sum::<usize>();
            ensure(width <= b::limits::MAX_ACTION_VALUES)?;
            let n = self.inspect_expr(&a.condition, Some(a), &locals, 1)?;
            let c = self.inspect_effects(&a.effects, a, &locals, 1)?;
            if a.trigger == b::ActionDefinitionTrigger::Input
                && c.1 > b::limits::MAX_EFFECTS_PER_COMMAND
            {
                return Err(Error::Budget);
            }
            let multiplier = match a.trigger {
                b::ActionDefinitionTrigger::Input => b::limits::MAX_PENDING_COMMANDS_PER_ROOM + 4,
                b::ActionDefinitionTrigger::PlayerJoined
                | b::ActionDefinitionTrigger::PlayerLeft => 4,
                _ => 1,
            };
            ops = ops.saturating_add((n + c.0).saturating_mul(multiplier));
        }
        if ops > b::limits::MAX_RULE_OPS_PER_TICK {
            return Err(Error::Budget);
        }
        Ok(())
    }
    pub fn initial(&self, seed: &b::KernelSeed, players: BTreeSet<u8>, host: u8) -> Result<Data> {
        ensure(players.contains(&host))?;
        let mut data = Data {
            tick: 0,
            revision: 0,
            phase: self.rules.initial_phase_id.to_string(),
            next_phase: None,
            phase_started: 0,
            phase_pending: true,
            current_player: None,
            turn_deadline: None,
            round: 0,
            round_ready: false,
            round_started_pending: None,
            round_ended_pending: false,
            last_round_transition: None,
            finished: false,
            winner: None,
            winner_seat_epoch: None,
            join_window_through: None,
            public_rng: Rng::new(&seed.public, b"SZMP public v1"),
            private_rng: Some(Rng::new(&seed.private, b"SZMP private v1")),
            players,
            host,
            slots: Vec::with_capacity(b::limits::MAX_ENTITIES),
            globals: BTreeMap::new(),
            teams: BTreeMap::new(),
            objectives: BTreeMap::new(),
            command_cursor: 0,
            seat_epochs: (1..=4).map(|p| (p, 1)).collect(),
            last_seq: BTreeMap::new(),
            shot_ticks: BTreeMap::new(),
            recent_operations: Vec::new(),
            effect_serial: 0,
            private_serials: BTreeMap::new(),
            pending: Vec::with_capacity(64),
            reported_actions: BTreeSet::new(),
            diagnostics: Vec::new(),
        };
        for f in &self.rules.globals {
            ensure(f.scope.as_ref() != &b::FieldScope::Owner)?;
            data.globals
                .insert(f.id.to_string(), Atom::from_shared(&f.initial_value));
        }
        for value in &self.rules.initial_state.globals {
            ensure(data.globals.contains_key(value.field_id.as_str()))?;
            data.globals
                .insert(value.field_id.to_string(), Atom::from_shared(&value.value));
        }
        let mut bound = BTreeSet::new();
        let mut occupied = BTreeSet::new();
        let mut counts = BTreeMap::<String, usize>::new();
        for initial in &self.rules.initial_state.entities {
            ensure(occupied.insert(initial.entity_id))?;
            let d = self.definition(&initial.definition_id)?;
            let owner = nullable(&initial.owner_slot).map(|v| v.0 as u8);
            ensure((d.owner == b::EntityDefinitionOwner::Player) == owner.is_some())?;
            if initial.player_binding {
                ensure(
                    owner.is_some() && bound.insert((initial.definition_id.to_string(), owner)),
                )?;
            }
            let count = counts.entry(d.id.to_string()).or_default();
            *count += 1;
            ensure(*count <= d.max_instances as usize)?;
            let entity = self.build_initial(initial, initial.entity_id, initial.generation)?;
            let handle = entity.handle;
            let active = owner.is_none_or(|p| data.players.contains(&p));
            data.slots.push(Slot {
                id: handle.id,
                generation: handle.generation,
                exhausted: false,
                reserved_owner: owner,
                entity: if active { Some(entity) } else { None },
            });
        }
        let mut next = 1u32;
        while data.slots.len() < b::limits::MAX_ENTITIES {
            while occupied.contains(&next) {
                next = next.checked_add(1).ok_or(Error::Runtime)?;
            }
            occupied.insert(next);
            data.slots.push(Slot {
                id: next,
                generation: 1,
                exhausted: false,
                reserved_owner: None,
                entity: None,
            });
        }
        data.slots.sort_by_key(|s| s.id);
        for t in &self.rules.teams {
            data.teams.insert(
                t.id.to_string(),
                Team {
                    score: t.initial_score,
                    players: t
                        .players
                        .iter()
                        .map(|p| p.0 as u8)
                        .filter(|p| data.players.contains(p))
                        .collect(),
                },
            );
        }
        for o in &self.rules.objectives {
            ensure(o.target > 0.0 && o.initial_progress >= 0.0 && o.initial_progress <= o.target)?;
            data.objectives.insert(o.id.to_string(), o.initial_progress);
        }
        self.validate_data(&data)?;
        Ok(data)
    }
    pub fn build_initial(
        &self,
        initial: &b::EntityInstance,
        id: u32,
        generation: u32,
    ) -> Result<Entity> {
        let d = self.definition(&initial.definition_id)?;
        let owner = nullable(&initial.owner_slot).map(|v| v.0 as u8);
        let mut fields = BTreeMap::new();
        for f in &d.fields {
            ensure(owner.is_some() || f.scope.as_ref() != &b::FieldScope::Owner)?;
            fields.insert(f.id.to_string(), Atom::from_shared(&f.initial_value));
        }
        let mut names = BTreeSet::new();
        for f in &initial.fields {
            ensure(
                names.insert(f.field_id.to_string()) && fields.contains_key(f.field_id.as_str()),
            )?;
            fields.insert(f.field_id.to_string(), Atom::from_shared(&f.value));
        }
        Ok(Entity {
            transform_epoch: 1,
            // Ainda fora da física: só encosta em algo depois da primeira medição.
            measured_epoch: 0,
            handle: Handle { id, generation },
            definition: d.id.to_string(),
            owner,
            binding: initial.player_binding,
            position: *initial.position,
            rotation: *initial.rotation,
            velocity: [0.0; 3],
            angular_velocity: [0.0; 3],
            fields,
            tile_input: None,
        })
    }
    pub fn check_value(
        &self,
        type_: &b::RuleValueType,
        value: &Atom,
        data: &Data,
        actor: Option<u8>,
        live: bool,
    ) -> Result<()> {
        ensure(match (type_, value) {
            (b::RuleValueType::NumberValueType(t), Atom::Number(v)) => {
                v.is_finite()
                    && *v >= t.minimum
                    && *v <= t.maximum
                    && v.abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64
            }
            (b::RuleValueType::BooleanValueType(_), Atom::Boolean(_)) => true,
            (b::RuleValueType::ChoiceValueType(t), Atom::Choice(v)) => {
                t.options.iter().any(|o| o.id == *v as u32)
            }
            (b::RuleValueType::PlayerReferenceType(_), Atom::Player(v)) => (1..=4).contains(v),
            (b::RuleValueType::EntityReferenceType(t), Atom::Entity(h)) => {
                h.id > 0
                    && h.generation > 0
                    && match data.resolve(*h) {
                        Some(e) => {
                            e.definition == t.definition_id.as_str()
                                && (t.ownership == b::EntityReferenceTypeOwnership::Any
                                    || e.owner == actor)
                        }
                        None => !live,
                    }
            }
            _ => false,
        })
    }
    pub fn validate_data(&self, data: &Data) -> Result<()> {
        if data.private_rng.is_none() {
            return super::visibility::validate_projected(self, data);
        }
        data.public_rng.validate()?;
        data.private_rng
            .as_ref()
            .ok_or(Error::Invalid)?
            .validate()?;
        ensure(
            data.slots.len() == b::limits::MAX_ENTITIES
                && data.players.len() <= 4
                && data.players.iter().all(|v| (1..=4).contains(v)),
        )?;
        ensure(data.players.is_empty() || data.players.contains(&data.host))?;
        ensure(match (data.winner, data.winner_seat_epoch) {
            (None, None) => true,
            (Some(player), Some(epoch)) => {
                epoch > 0
                    && data
                        .seat_epochs
                        .get(&player)
                        .is_some_and(|current| epoch <= *current)
            }
            _ => false,
        })?;
        self.phase(&data.phase)?;
        ensure(
            data.seat_epochs.len() == 4
                && (1..=4).all(|p| data.seat_epochs.get(&p).is_some_and(|n| *n > 0))
                && data.phase_started <= data.tick
                && data.last_round_transition.is_none_or(|t| t <= data.tick)
                && data.last_seq.keys().all(|p| data.players.contains(p)),
        )?;
        if let Some(next) = &data.next_phase {
            self.phase(next)?;
        }
        ensure(
            data.round_started_pending.is_none_or(|r| r == data.round)
                && data.recent_operations.len() <= b::limits::RECENT_OPERATION_RECEIPTS
                && data
                    .recent_operations
                    .iter()
                    .all(|op| super::session::uuid(op)),
        )?;
        ensure(
            data.reported_actions.len() <= self.actions.len()
                && data
                    .reported_actions
                    .iter()
                    .all(|a| self.actions.contains_key(a))
                && data.diagnostics.len() <= self.actions.len(),
        )?;
        ensure(
            data.private_serials.len() <= 4
                && data
                    .private_serials
                    .keys()
                    .all(|p| data.players.contains(p))
                && data.pending.len() <= b::limits::MAX_EFFECTS_PER_TICK,
        )?;
        let mut ids = BTreeSet::new();
        let mut binding = BTreeSet::new();
        let mut counts = BTreeMap::<String, usize>::new();
        for slot in &data.slots {
            ensure(
                slot.id > 0
                    && slot.generation > 0
                    && ids.insert(slot.id)
                    && slot.reserved_owner == self.reservations.get(&slot.id).copied()
                    && (!slot.exhausted || (slot.entity.is_none() && slot.generation == u32::MAX)),
            )?;
            if let Some(e) = &slot.entity {
                ensure(e.transform_epoch > 0 && e.measured_epoch <= e.transform_epoch)?;
                ensure(e.handle.id == slot.id && e.handle.generation == slot.generation)?;
                let d = self.definition(&e.definition)?;
                ensure(
                    (d.owner == b::EntityDefinitionOwner::Player) == e.owner.is_some()
                        && e.owner.is_none_or(|p| data.players.contains(&p)),
                )?;
                if e.binding {
                    ensure(e.owner.is_some() && binding.insert((e.definition.clone(), e.owner)))?;
                }
                let c = counts.entry(e.definition.clone()).or_default();
                *c += 1;
                ensure(*c <= d.max_instances as usize)?;
                ensure(
                    e.position
                        .iter()
                        .chain(e.velocity.iter())
                        .chain(e.angular_velocity.iter())
                        .all(|v| {
                            v.is_finite() && v.abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64
                        }),
                )?;
                ensure(
                    e.rotation.iter().all(|v| v.is_finite())
                        && (e.rotation.iter().map(|v| v * v).sum::<f64>() - 1.0).abs() < 0.0001,
                )?;
                if *self.rules.dimension == b::RuleDimension::V2d {
                    ensure(e.position[2] == 0.0 && e.rotation[0] == 0.0 && e.rotation[1] == 0.0)?;
                }
                if let Some(input) = &e.tile_input {
                    ensure(d.controller == b::EntityDefinitionController::TilePlatformer)?;
                    input.validate()?;
                }
                ensure(e.fields.len() == d.fields.len())?;
                for field in &d.fields {
                    let v = e.fields.get(field.id.as_str()).ok_or(Error::Invalid)?;
                    self.check_value(&field.value_type, v, data, None, false)?;
                }
            }
        }
        ensure(ids == self.pool_ids)?;
        ensure(
            data.shot_ticks.len() <= 4 * b::limits::MAX_RULE_ACTIONS
                && data.shot_ticks.values().all(|tick| *tick <= data.tick),
        )?;
        ensure(data.globals.len() == self.rules.globals.len())?;
        for f in &self.rules.globals {
            self.check_value(
                &f.value_type,
                data.globals.get(f.id.as_str()).ok_or(Error::Invalid)?,
                data,
                None,
                false,
            )?;
        }
        ensure(
            data.teams.len() == self.rules.teams.len()
                && data.objectives.len() == self.rules.objectives.len(),
        )?;
        let mut members = BTreeSet::new();
        for template in &self.rules.teams {
            let t = data.teams.get(template.id.as_str()).ok_or(Error::Invalid)?;
            super::model::finite(t.score)?;
            for p in &t.players {
                ensure(data.players.contains(p) && members.insert(*p))?;
            }
        }
        for o in &self.rules.objectives {
            let progress = data.objectives.get(o.id.as_str()).ok_or(Error::Invalid)?;
            ensure(progress.is_finite() && *progress >= 0.0 && *progress <= o.target)?;
        }
        Ok(())
    }
}
