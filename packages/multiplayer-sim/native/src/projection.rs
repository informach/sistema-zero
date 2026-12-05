//! Projeções absolutas por destinatário. Nenhum dado server entra na saída pública.
use super::wire::ConstU32;
use super::{
    bindings_generated as b, canonical,
    error::{Error, Result},
    model::{Data, Entity, EventKind},
    program::{null, Program},
};
fn fields<'a>(
    program: &Program,
    e: &'a Entity,
    scope: b::FieldScope,
) -> Result<Vec<Box<b::StateFieldValue>>> {
    let d = program.definition(&e.definition)?;
    Ok(d.fields
        .iter()
        .filter(|f| *f.scope == scope)
        .map(|f| {
            Ok(Box::new(b::StateFieldValue {
                field_id: f.id.clone(),
                value: Box::new(e.fields.get(f.id.as_str()).ok_or(Error::Invalid)?.shared()),
            }))
        })
        .collect::<Result<_>>()?)
}
fn entity(program: &Program, e: &Entity, scope: b::FieldScope) -> Result<Box<b::EntityStateView>> {
    Ok(Box::new(b::EntityStateView {
        transform_epoch: e.transform_epoch,
        entity_id: e.handle.id,
        generation: e.handle.generation,
        definition_id: Box::new(e.definition.clone()),
        owner_slot: null(e.owner.map(|p| Box::new(b::PlayerSlot(p as u32)))),
        position: Box::new(e.position),
        rotation: Box::new(e.rotation),
        fields: fields(program, e, scope)?,
        player_binding: e.binding,
        velocity: Box::new(e.velocity),
        angular_velocity: Box::new(e.angular_velocity),
    }))
}
pub fn public(program: &Program, data: &Data) -> Result<b::PublicState> {
    let phase = program.phase(&data.phase)?;
    Ok(b::PublicState {
        version: ConstU32,
        tick: data.tick,
        revision: data.revision,
        host_slot: null(
            data.players
                .contains(&data.host)
                .then(|| Box::new(b::PlayerSlot(data.host as u32))),
        ),
        winner_seat_epoch: null(data.winner_seat_epoch),
        phase_id: Box::new(data.phase.clone()),
        mode: phase.mode.clone(),
        current_player: null(
            data.current_player
                .map(|p| Box::new(b::PlayerSlot(p as u32))),
        ),
        globals: program
            .rules
            .globals
            .iter()
            .filter(|f| *f.scope == b::FieldScope::Public)
            .map(|f| {
                Ok(Box::new(b::StateFieldValue {
                    field_id: f.id.clone(),
                    value: Box::new(
                        data.globals
                            .get(f.id.as_str())
                            .ok_or(Error::Invalid)?
                            .shared(),
                    ),
                }))
            })
            .collect::<Result<_>>()?,
        entities: data
            .slots
            .iter()
            .filter_map(|s| s.entity.as_ref())
            .map(|e| entity(program, e, b::FieldScope::Public))
            .collect::<Result<_>>()?,
        players: data
            .players
            .iter()
            .map(|p| Box::new(b::PlayerSlot(*p as u32)))
            .collect(),
        seat_epochs: data
            .players
            .iter()
            .map(|p| {
                Box::new(b::SeatEpoch {
                    player_slot: Box::new(b::PlayerSlot(*p as u32)),
                    epoch: data.seat_epochs[p],
                })
            })
            .collect(),
        teams: data
            .teams
            .iter()
            .map(|(id, t)| {
                Box::new(b::TeamState {
                    team_id: Box::new(id.clone()),
                    score: t.score,
                    players: t
                        .players
                        .iter()
                        .map(|p| Box::new(b::PlayerSlot(*p as u32)))
                        .collect(),
                })
            })
            .collect(),
        objectives: program
            .rules
            .objectives
            .iter()
            .map(|o| {
                let progress = data.objectives[o.id.as_str()];
                Box::new(b::ObjectiveState {
                    objective_id: o.id.clone(),
                    progress,
                    target: o.target,
                    completed: progress >= o.target,
                })
            })
            .collect(),
        round: data.round,
        round_ready: data.round_ready,
        finished: data.finished,
        winner: null(data.winner.map(|p| Box::new(b::PlayerSlot(p as u32)))),
        public_rng: Box::new(data.public_rng.public_state()),
        phase_started_tick: data.phase_started,
        turn_deadline_tick: null(data.turn_deadline),
        admission_open: phase.join_policy == b::PhaseDefinitionJoinPolicy::SafeCheckpoint
            && (data.finished || data.join_window_through.is_some_and(|t| data.tick <= t)),
    })
}
pub fn private(program: &Program, data: &Data, slot: u8) -> Result<b::PrivateState> {
    if !data.players.contains(&slot) {
        return Err(Error::Invalid);
    }
    Ok(b::PrivateState {
        version: ConstU32,
        tick: data.tick,
        revision: data.revision,
        player_slot: Box::new(b::PlayerSlot(slot as u32)),
        seat_epoch: data.seat_epochs[&slot],
        last_input_seq: null(data.last_seq.get(&slot).copied()),
        entities: data
            .slots
            .iter()
            .filter_map(|s| s.entity.as_ref())
            .filter(|e| e.owner == Some(slot))
            .map(|e| entity(program, e, b::FieldScope::Owner))
            .collect::<Result<_>>()?,
    })
}
pub fn step(
    program: &Program,
    data: &Data,
    outcomes: Vec<Box<b::KernelOutcome>>,
    event_outcomes: Vec<Box<b::KernelEventOutcome>>,
) -> Result<b::KernelStepResult> {
    let public = public(program, data)?;
    let hash = canonical::hash_text(&canonical::json(&public)?);
    let mut effects = Vec::new();
    for e in &data.pending {
        if let Some(recipient) = e.recipient {
            if !data.players.contains(&recipient)
                || e.seat_epoch != data.seat_epochs.get(&recipient).copied()
                || e.entity.is_some_and(|h| {
                    data.resolve(h)
                        .is_none_or(|entity| entity.owner != Some(recipient))
                })
            {
                continue;
            }
        }
        let kind = match e.kind {
            EventKind::Spawn => b::KernelEffectKind::Spawn,
            EventKind::Despawn => b::KernelEffectKind::Despawn,
            EventKind::Score => b::KernelEffectKind::Score,
            EventKind::Turn => b::KernelEffectKind::Turn,
            EventKind::Objective => b::KernelEffectKind::Objective,
            EventKind::Reaction => b::KernelEffectKind::Reaction,
            EventKind::Result => b::KernelEffectKind::Result,
            EventKind::SharedValue => b::KernelEffectKind::SharedValue,
            EventKind::PlayerJoined => b::KernelEffectKind::PlayerJoined,
            EventKind::PlayerLeft => b::KernelEffectKind::PlayerLeft,
            EventKind::Phase => b::KernelEffectKind::Phase,
            EventKind::Ownership => b::KernelEffectKind::Ownership,
            EventKind::Team => b::KernelEffectKind::Team,
            EventKind::Round => b::KernelEffectKind::Round,
            EventKind::Teleport => b::KernelEffectKind::Teleport,
        };
        let effect_id = match e.recipient {
            Some(p) => format!("{}:p{}.{}:{}", e.tick, p, data.seat_epochs[&p], e.serial),
            None => format!("{}:public:{}", e.tick, e.serial),
        };
        effects.push(Box::new(b::KernelEffect {
            effect_id,
            tick: e.tick,
            seat_epoch: null(e.seat_epoch),
            recipient: null(e.recipient.map(|p| Box::new(b::PlayerSlot(p as u32)))),
            kind,
            subject_id: null(e.subject.clone().map(Box::new)),
            entity_id: null(e.entity.map(|h| h.id)),
            entity_generation: null(e.entity.map(|h| h.generation)),
            value: null(e.value.as_ref().map(|v| Box::new(v.shared()))),
        }));
    }
    let diagnostics = data
        .diagnostics
        .iter()
        .map(|d| {
            Box::new(b::OperatorDiagnostic {
                action_id: Box::new(d.action.clone()),
                code: Box::new(d.code),
            })
        })
        .collect();
    Ok(b::KernelStepResult {
        version: ConstU32,
        public_state: Box::new(public),
        private_states: data
            .players
            .iter()
            .map(|p| private(program, data, *p).map(Box::new))
            .collect::<Result<_>>()?,
        effects,
        outcomes,
        event_outcomes,
        diagnostics,
        public_hash: hash,
    })
}
