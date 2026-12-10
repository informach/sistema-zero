//! Immutable post-tick public geometry, not past solver instances or past rewards.
use super::{
    bindings_generated as b, collision_assets,
    error::{ensure, Error, Result},
    model::{Data, Handle},
    program::Program,
};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
pub const WINDOW: u32 =
    (b::limits::COMPETITIVE_REWIND_MS * b::limits::AUTHORITATIVE_HZ / 1000) as u32;
#[derive(Serialize, Deserialize)]
pub struct PastEntity {
    handle: Handle,
    definition: String,
    owner: Option<u8>,
    epoch: Option<u32>,
    binding: bool,
    position: [f64; 3],
    rotation: [f64; 4],
}
#[derive(Serialize, Deserialize)]
pub struct PastFrame {
    tick: u32,
    phase: String,
    phase_started: u32,
    round: u32,
    active: bool,
    entities: Vec<PastEntity>,
}
#[derive(Default, Serialize, Deserialize)]
pub struct History {
    frames: VecDeque<PastFrame>,
}
pub struct Shot<'a> {
    pub player: u8,
    pub tick: u32,
    pub actor: &'a str,
    pub target: &'a str,
    pub direction: [f64; 3],
    pub distance: f64,
}
impl History {
    pub fn remember(&mut self, tick: u32, data: &Data) {
        if self.frames.back().is_some_and(|f| f.tick >= tick) {
            return;
        }
        self.frames.push_back(PastFrame {
            tick,
            phase: data.phase.clone(),
            phase_started: data.phase_started,
            round: data.round,
            active: data.round_ready && !data.finished,
            entities: data
                .slots
                .iter()
                .filter_map(|s| s.entity.as_ref())
                .map(|e| PastEntity {
                    handle: e.handle,
                    definition: e.definition.clone(),
                    owner: e.owner,
                    epoch: e.owner.and_then(|p| data.seat_epochs.get(&p).copied()),
                    binding: e.binding,
                    position: e.position,
                    rotation: e.rotation,
                })
                .collect(),
        });
        while self
            .frames
            .front()
            .is_some_and(|f| tick.saturating_sub(f.tick) >= WINDOW)
        {
            self.frames.pop_front();
        }
    }
    pub fn validate(&self, data: &Data, enabled: bool) -> Result<()> {
        ensure(self.frames.len() <= WINDOW as usize && (enabled || self.frames.is_empty()))?;
        let mut prior = None;
        for f in &self.frames {
            ensure(
                prior.is_none_or(|p| p < f.tick)
                    && f.tick <= data.tick
                    && f.entities.len() <= b::limits::MAX_ENTITIES,
            )?;
            prior = Some(f.tick);
        }
        Ok(())
    }
    pub fn hit(&self, program: &Program, data: &Data, shot: Shot<'_>) -> Result<Option<Handle>> {
        ensure(
            shot.tick < data.tick && data.tick - shot.tick <= WINDOW && data.private_rng.is_some(),
        )?;
        let frame = self
            .frames
            .iter()
            .find(|f| f.tick == shot.tick)
            .ok_or(Error::Stale)?;
        ensure(
            frame.active
                && frame.phase == data.phase
                && frame.phase_started == data.phase_started
                && frame.round == data.round,
        )?;
        let actor = frame
            .entities
            .iter()
            .find(|e| {
                e.definition == shot.actor
                    && e.owner == Some(shot.player)
                    && e.binding
                    && e.epoch == data.seat_epochs.get(&shot.player).copied()
            })
            .ok_or(Error::Stale)?;
        let current = data.resolve(actor.handle).ok_or(Error::Stale)?;
        ensure(
            current.owner == Some(shot.player)
                && current.binding
                && current.definition == actor.definition,
        )?;
        let norm = libm::sqrt(shot.direction.iter().map(|v| v * v).sum());
        ensure(
            norm.is_finite()
                && norm >= 0.0001
                && shot.distance.is_finite()
                && shot.distance > 0.0
                && shot.distance <= 1000.0,
        )?;
        let direction = shot.direction.map(|v| v / norm);
        if *program.rules.dimension == b::RuleDimension::V2d {
            ensure(direction[2] == 0.0)?;
        }
        let mut nearest: Option<(f32, &PastEntity)> = None;
        for e in &frame.entities {
            if e.handle == actor.handle {
                continue;
            }
            let definition = program.definition(&e.definition)?;
            if definition.physics.sensor {
                continue;
            }
            for collider in &definition.colliders {
                let toi = match *program.rules.dimension {
                    b::RuleDimension::V2d => {
                        use rapier2d::prelude::*;
                        let angle = 2.0 * libm::atan2f(e.rotation[2] as f32, e.rotation[3] as f32);
                        let local_angle = 2.0
                            * libm::atan2f(
                                collider.rotation[2] as f32,
                                collider.rotation[3] as f32,
                            );
                        let pose = Pose::from_parts(
                            Vector::new(e.position[0] as f32, e.position[1] as f32),
                            Rotation::from_angle(angle),
                        ) * Pose::from_parts(
                            Vector::new(collider.position[0] as f32, collider.position[1] as f32),
                            Rotation::from_angle(local_angle),
                        );
                        let shape =
                            collision_assets::collider2d(program, &collider.asset_id)?.build();
                        shape.shape().cast_ray(
                            &pose,
                            &Ray::new(
                                Vector::new(actor.position[0] as f32, actor.position[1] as f32),
                                Vector::new(direction[0] as f32, direction[1] as f32),
                            ),
                            shot.distance as f32,
                            true,
                        )
                    }
                    b::RuleDimension::V3d => {
                        use rapier3d::prelude::*;
                        let rotation = |q: [f64; 4]| {
                            Rotation::from_xyzw(q[0] as f32, q[1] as f32, q[2] as f32, q[3] as f32)
                                .normalize()
                        };
                        let vector =
                            |v: [f64; 3]| Vector::new(v[0] as f32, v[1] as f32, v[2] as f32);
                        let pose = Pose::from_parts(vector(e.position), rotation(e.rotation))
                            * Pose::from_parts(
                                vector(*collider.position),
                                rotation(*collider.rotation),
                            );
                        let shape =
                            collision_assets::collider3d(program, &collider.asset_id)?.build();
                        shape.shape().cast_ray(
                            &pose,
                            &Ray::new(vector(actor.position), vector(direction)),
                            shot.distance as f32,
                            true,
                        )
                    }
                };
                if let Some(toi) = toi {
                    ensure(toi.is_finite() && toi >= 0.0)?;
                    if nearest.is_none_or(|(distance, old)| {
                        toi < distance || (toi == distance && e.handle < old.handle)
                    }) {
                        nearest = Some((toi, e));
                    }
                }
            }
        }
        let Some((_, hit)) = nearest else {
            return Ok(None);
        };
        // A despawn, recycled seat, transfer or a different blocking object never becomes a hit on the new owner.
        Ok((hit.definition == shot.target
            && data.resolve(hit.handle).is_some_and(|e| {
                e.definition == hit.definition
                    && e.owner == hit.owner
                    && e.owner
                        .is_none_or(|p| hit.epoch == data.seat_epochs.get(&p).copied())
            }))
        .then_some(hit.handle))
    }
}
pub fn enabled(program: &Program) -> bool {
    fn contains(list: &[Box<b::RuleEffect>]) -> bool {
        list.iter().any(|e| match e.as_ref() {
            b::RuleEffect::HitscanEffect(_) => true,
            b::RuleEffect::IfEffect(v) => contains(&v.on_true) || contains(&v.on_false),
            b::RuleEffect::ForPlayersEffect(v) => contains(&v.body),
            b::RuleEffect::ForEntitiesEffect(v) => contains(&v.body),
            _ => false,
        })
    }
    program.rules.actions.iter().any(|a| contains(&a.effects))
}
