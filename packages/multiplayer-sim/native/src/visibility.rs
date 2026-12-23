//! Prediction contains public data only. Unknown information is absent, never a guessed secret.
use super::{
    bindings_generated as b,
    error::{ensure, Result},
    model::Data,
    program::Program,
};
use std::collections::BTreeSet;

pub fn validate_projected(program: &Program, data: &Data) -> Result<()> {
    data.public_rng.validate()?;
    ensure(data.private_rng.is_none() && data.slots.len() <= b::limits::MAX_ENTITIES)?;
    ensure(data.players.len() <= 4 && data.players.contains(&data.host))?;
    ensure(
        data.players
            .iter()
            .all(|p| (1..=4).contains(p) && data.seat_epochs.get(p).is_some_and(|e| *e > 0)),
    )?;
    let phase = program.phase(&data.phase)?;
    ensure(
        data.current_player
            .is_none_or(|p| data.players.contains(&p)),
    )?;
    ensure((*phase.mode == b::RuleMode::TurnBased) == data.turn_deadline.is_some())?;
    ensure(data.phase_started <= data.tick && (!data.finished || !data.round_ready))?;
    ensure(data.winner.is_some() == data.winner_seat_epoch.is_some())?;
    let mut team_members = BTreeSet::new();
    for team in data.teams.values() {
        super::model::finite(team.score)?;
        for player in &team.players {
            ensure(data.players.contains(player) && team_members.insert(*player))?;
        }
    }
    for objective in &program.rules.objectives {
        let progress = data
            .objectives
            .get(objective.id.as_str())
            .ok_or(super::error::Error::Invalid)?;
        ensure(progress.is_finite() && *progress >= 0.0 && *progress <= objective.target)?;
    }
    let globals: Vec<_> = program
        .rules
        .globals
        .iter()
        .filter(|f| *f.scope == b::FieldScope::Public)
        .collect();
    ensure(globals.len() == data.globals.len())?;
    for f in globals {
        program.check_value(
            &f.value_type,
            data.globals
                .get(f.id.as_str())
                .ok_or(super::error::Error::Invalid)?,
            data,
            None,
            false,
        )?;
    }
    let mut ids = BTreeSet::new();
    let mut bindings = BTreeSet::new();
    let mut dynamic = 0;
    let mut colliders = 0;
    for slot in &data.slots {
        ensure(ids.insert(slot.id) && slot.generation > 0)?;
        if let Some(e) = &slot.entity {
            ensure(e.transform_epoch > 0 && e.measured_epoch <= e.transform_epoch)?;
            let d = program.definition(&e.definition)?;
            ensure(e.handle.id == slot.id && e.handle.generation == slot.generation)?;
            ensure(e.owner.is_some() == (d.owner == b::EntityDefinitionOwner::Player))?;
            ensure(e.owner.is_none_or(|p| data.players.contains(&p)))?;
            if e.binding {
                ensure(bindings.insert((e.definition.clone(), e.owner)) && e.owner.is_some())?;
            }
            ensure(
                data.slots
                    .iter()
                    .filter_map(|s| s.entity.as_ref())
                    .filter(|v| v.definition == e.definition)
                    .count()
                    <= d.max_instances as usize,
            )?;
            let fields: Vec<_> = d
                .fields
                .iter()
                .filter(|f| *f.scope == b::FieldScope::Public)
                .collect();
            ensure(e.fields.len() == fields.len())?;
            for f in fields {
                program.check_value(
                    &f.value_type,
                    e.fields
                        .get(f.id.as_str())
                        .ok_or(super::error::Error::Invalid)?,
                    data,
                    e.owner,
                    false,
                )?;
            }
            ensure(
                e.position
                    .iter()
                    .chain(e.velocity.iter())
                    .chain(e.angular_velocity.iter())
                    .all(|v| v.is_finite() && v.abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64),
            )?;
            ensure((e.rotation.iter().map(|v| v * v).sum::<f64>() - 1.0).abs() < 0.0001)?;
            if *program.rules.dimension == b::RuleDimension::V2d {
                ensure(
                    e.position[2] == 0.0
                        && e.velocity[2] == 0.0
                        && e.rotation[0] == 0.0
                        && e.rotation[1] == 0.0,
                )?;
            }
            dynamic += usize::from(d.body_kind == b::EntityDefinitionBodyKind::Dynamic);
            colliders += d.colliders.len();
        }
    }
    ensure(dynamic <= b::limits::MAX_DYNAMIC_BODIES && colliders <= b::limits::MAX_COLLIDERS)?;
    Ok(())
}

/// Only reversible locomotion may be anticipated. A mixed action is deferred atomically.
pub fn predictable(action: &b::ActionDefinition) -> bool {
    fn effects(list: &[Box<b::RuleEffect>]) -> bool {
        list.iter().all(|e| match e.as_ref() {
            b::RuleEffect::ControlEffect(_) => true,
            b::RuleEffect::IfEffect(v) => effects(&v.on_true) && effects(&v.on_false),
            b::RuleEffect::ForPlayersEffect(v) => effects(&v.body),
            b::RuleEffect::ForEntitiesEffect(v) => effects(&v.body),
            _ => false,
        })
    }
    fn no_random(value: &serde_json::Value) -> bool {
        match value {
            serde_json::Value::Object(v) => {
                !matches!(
                    v.get("kind").and_then(|v| v.as_str()),
                    Some("random" | "choose")
                ) && v.values().all(no_random)
            }
            serde_json::Value::Array(v) => v.iter().all(no_random),
            _ => true,
        }
    }
    effects(&action.effects) && serde_json::to_value(action).is_ok_and(|v| no_random(&v))
}
