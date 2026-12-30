//! Interpretador da AST gerada. Só produz efeitos limitados; nunca interpreta fonte de programa.
use super::{
    bindings_generated as b,
    budget::Budget,
    error::{Error, Result, ensure},
    model::{Atom, Data, Entity, EventKind, Handle, TileInput, finite},
    program::{Program, nullable},
};
use b::{EntityTarget as T, RuleEffect as F, RuleExpression as E};
use std::collections::BTreeMap;

#[derive(Clone)]
pub struct Context {
    pub action_id: String,
    pub rewind_tick: Option<u32>,
    pub actor: Option<u8>,
    pub input: bool,
    pub arguments: BTreeMap<String, Atom>,
    pub iterators: BTreeMap<String, Atom>,
    pub controls: u8,
}
impl Context {
    pub fn automatic(actor: Option<u8>) -> Self {
        Self {
            action_id: String::new(),
            rewind_tick: None,
            actor,
            input: false,
            arguments: BTreeMap::new(),
            iterators: BTreeMap::new(),
            controls: 0,
        }
    }
}
struct Value {
    atom: Atom,
    secret: u8,
}
impl Value {
    fn public(atom: Atom) -> Self {
        Self { atom, secret: 0 }
    }
}
fn owner_mask(owner: u8) -> u8 {
    1u8 << owner
}
fn sink(secret: u8, scope: b::FieldScope, owner: Option<u8>) -> Result<()> {
    ensure(match scope {
        b::FieldScope::Server => true,
        b::FieldScope::Public => secret == 0,
        b::FieldScope::Owner => owner.is_some_and(|p| secret & !owner_mask(p) == 0),
    })
}
pub trait Contacts {
    fn historical_hit(
        &self,
        _program: &Program,
        _data: &Data,
        _shot: super::rewind::Shot<'_>,
    ) -> Result<Option<Handle>> {
        Err(Error::Invalid)
    }
    fn touching(&self, a: Handle, b: Handle) -> bool;
    fn grounded(&self, a: Handle) -> bool;
}
pub struct Evaluator<'a> {
    pub program: &'a Program,
    pub data: &'a mut Data,
    pub contacts: &'a dyn Contacts,
    pub budget: &'a mut Budget,
    pub effects: usize,
    pub command: bool,
}
impl Evaluator<'_> {
    fn target(&mut self, target: &T, c: &Context, depth: usize) -> Result<(Option<Handle>, u8)> {
        if depth > b::limits::MAX_EXPRESSION_DEPTH {
            return Err(Error::Runtime);
        }
        let mut secret = 0;
        let entity = match target {
            T::FixedEntityTarget(v) => self
                .data
                .entity(v.entity_id)
                .filter(|e| e.handle.generation == v.generation)
                .map(|e| e.handle),
            T::ActorEntityTarget(v) => {
                let actor = c.actor.ok_or(Error::Invalid)?;
                self.data
                    .slots
                    .iter()
                    .filter_map(|s| s.entity.as_ref())
                    .find(|e| {
                        e.binding
                            && e.definition == v.definition_id.as_str()
                            && e.owner == Some(actor)
                    })
                    .map(|e| e.handle)
            }
            T::PlayerEntityTarget(v) => {
                let player = self.expr(&v.player, c, depth + 1)?;
                secret = player.secret;
                let slot = player.atom.player()?;
                self.data
                    .slots
                    .iter()
                    .filter_map(|s| s.entity.as_ref())
                    .find(|e| {
                        e.binding
                            && e.definition == v.definition_id.as_str()
                            && e.owner == Some(slot)
                    })
                    .map(|e| e.handle)
            }
            T::IteratedEntityTarget(v) => match c.iterators.get(v.iterator_id.as_str()) {
                Some(Atom::Entity(h)) => self.data.resolve(*h).map(|e| e.handle),
                _ => return Err(Error::Invalid),
            },
            T::ArgumentEntityTarget(v) => match c.arguments.get(v.argument_id.as_str()) {
                Some(Atom::Entity(h)) => self.data.resolve(*h).map(|e| e.handle),
                _ => return Err(Error::Invalid),
            },
        };
        Ok((entity, secret))
    }
    fn read(
        &self,
        field: &b::SharedFieldDefinition,
        owner: Option<u8>,
        atom: Atom,
        c: &Context,
        extra: u8,
    ) -> Result<Value> {
        let scope = *field.scope;
        if c.input {
            ensure(
                scope != b::FieldScope::Server
                    && (scope != b::FieldScope::Owner || owner == c.actor),
            )?;
        }
        let secret = match scope {
            b::FieldScope::Public => 0,
            b::FieldScope::Server => 1,
            b::FieldScope::Owner => owner_mask(owner.ok_or(Error::Invalid)?),
        };
        Ok(Value {
            atom,
            secret: secret | extra,
        })
    }
    fn expr(&mut self, e: &E, c: &Context, depth: usize) -> Result<Value> {
        if depth > b::limits::MAX_EXPRESSION_DEPTH {
            return Err(Error::Runtime);
        }
        self.budget.charge(1)?;
        let public = Value::public;
        match e {
            E::LiteralExpression(v) => Ok(public(Atom::from_shared(&v.value))),
            E::BinaryExpression(v) => {
                let a = self.expr(&v.left, c, depth + 1)?;
                if v.op == b::BinaryExpressionOp::And && !a.atom.boolean()? {
                    return Ok(Value {
                        atom: Atom::Boolean(false),
                        secret: a.secret,
                    });
                }
                if v.op == b::BinaryExpressionOp::Or && a.atom.boolean()? {
                    return Ok(Value {
                        atom: Atom::Boolean(true),
                        secret: a.secret,
                    });
                }
                let z = self.expr(&v.right, c, depth + 1)?;
                let secret = a.secret | z.secret;
                use b::BinaryExpressionOp as O;
                let atom = match v.op {
                    O::And => Atom::Boolean(a.atom.boolean()? && z.atom.boolean()?),
                    O::Or => Atom::Boolean(a.atom.boolean()? || z.atom.boolean()?),
                    O::Eq => {
                        ensure(std::mem::discriminant(&a.atom) == std::mem::discriminant(&z.atom))?;
                        Atom::Boolean(a.atom == z.atom)
                    }
                    op => {
                        let x = a.atom.number()?;
                        let y = z.atom.number()?;
                        match op {
                            O::Lt => Atom::Boolean(x < y),
                            O::Lte => Atom::Boolean(x <= y),
                            _ => Atom::Number(finite(match op {
                                O::Add => x + y,
                                O::Subtract => x - y,
                                O::Multiply => x * y,
                                O::Divide => {
                                    ensure(y != 0.0)?;
                                    x / y
                                }
                                O::Modulo => {
                                    ensure(y != 0.0)?;
                                    x % y
                                }
                                O::Min => x.min(y),
                                O::Max => x.max(y),
                                _ => return Err(Error::Invalid),
                            })?),
                        }
                    }
                };
                Ok(Value { atom, secret })
            }
            E::UnaryExpression(v) => {
                let value = self.expr(&v.value, c, depth + 1)?;
                Ok(Value {
                    secret: value.secret,
                    atom: match v.op {
                        b::UnaryExpressionOp::Not => Atom::Boolean(!value.atom.boolean()?),
                        b::UnaryExpressionOp::Negate => {
                            Atom::Number(finite(-value.atom.number()?)?)
                        }
                    },
                })
            }
            E::RevealExpression(v) => {
                ensure(!c.input)?;
                let mut value = self.expr(&v.value, c, depth + 1)?;
                value.secret = 0;
                Ok(value)
            }
            E::GlobalExpression(v) => {
                let f = self.program.global(&v.field_id)?;
                let atom = self
                    .data
                    .globals
                    .get(v.field_id.as_str())
                    .ok_or(Error::Invalid)?
                    .clone();
                self.read(f, None, atom, c, 0)
            }
            E::EntityFieldExpression(v) => {
                let (h, secret) = self.target(&v.target, c, depth + 1)?;
                let entity = self
                    .data
                    .resolve(h.ok_or(Error::Invalid)?)
                    .ok_or(Error::Invalid)?;
                let f = self.program.field(&entity.definition, &v.field_id)?;
                self.read(
                    f,
                    entity.owner,
                    entity
                        .fields
                        .get(v.field_id.as_str())
                        .ok_or(Error::Invalid)?
                        .clone(),
                    c,
                    secret,
                )
            }
            E::ArgumentExpression(v) => Ok(public(
                c.arguments
                    .get(v.argument_id.as_str())
                    .ok_or(Error::Invalid)?
                    .clone(),
            )),
            E::RandomExpression(v) => {
                let private = v.stream == b::RandomExpressionStream::Private;
                ensure(!private || !c.input)?;
                ensure(v.minimum <= v.maximum)?;
                let rng = if private {
                    self.data.private_rng.as_mut().ok_or(Error::Invalid)?
                } else {
                    &mut self.data.public_rng
                };
                Ok(Value {
                    atom: Atom::Number(finite(v.minimum + (v.maximum - v.minimum) * rng.unit()?)?),
                    secret: if private { 1 } else { 0 },
                })
            }
            E::ChooseExpression(v) => {
                let private = v.stream == b::ChooseExpressionStream::Private;
                ensure(!private || !c.input)?;
                let rng = if private {
                    self.data.private_rng.as_mut().ok_or(Error::Invalid)?
                } else {
                    &mut self.data.public_rng
                };
                let id = v.choices[rng.choose(v.choices.len())?];
                Ok(Value {
                    atom: Atom::Choice(id as u8),
                    secret: if private { 1 } else { 0 },
                })
            }
            E::PlayerExpression(v) => {
                let player = match v.source {
                    b::PlayerExpressionSource::Actor => c.actor.ok_or(Error::Invalid)?,
                    b::PlayerExpressionSource::CurrentTurn => {
                        self.data.current_player.ok_or(Error::Invalid)?
                    }
                    b::PlayerExpressionSource::Iterator => {
                        let id = nullable(&v.iterator_id).ok_or(Error::Invalid)?;
                        match c.iterators.get(id.as_str()).ok_or(Error::Invalid)? {
                            Atom::Player(p) => *p,
                            Atom::Entity(h) => self
                                .data
                                .resolve(*h)
                                .and_then(|e| e.owner)
                                .ok_or(Error::Invalid)?,
                            _ => return Err(Error::Invalid),
                        }
                    }
                };
                Ok(public(Atom::Player(player)))
            }
            E::ExistsExpression(v) => {
                let (h, secret) = self.target(&v.target, c, depth + 1)?;
                Ok(Value {
                    atom: Atom::Boolean(h.is_some()),
                    secret,
                })
            }
            E::PositionExpression(v) => {
                let (h, secret) = self.target(&v.target, c, depth + 1)?;
                let e = self
                    .data
                    .resolve(h.ok_or(Error::Invalid)?)
                    .ok_or(Error::Invalid)?;
                Ok(Value {
                    atom: Atom::Number(e.position[v.axis as usize]),
                    secret,
                })
            }
            E::DistanceExpression(v) => {
                let (a, sa) = self.target(&v.a, c, depth + 1)?;
                let (z, sb) = self.target(&v.b, c, depth + 1)?;
                let a = self
                    .data
                    .resolve(a.ok_or(Error::Invalid)?)
                    .ok_or(Error::Invalid)?;
                let z = self
                    .data
                    .resolve(z.ok_or(Error::Invalid)?)
                    .ok_or(Error::Invalid)?;
                let square = a
                    .position
                    .iter()
                    .zip(z.position)
                    .map(|(a, z)| (a - z) * (a - z))
                    .sum::<f64>();
                Ok(Value {
                    atom: Atom::Number(finite(libm::sqrt(square))?),
                    secret: sa | sb,
                })
            }
            E::TouchingExpression(v) => {
                let (a, sa) = self.target(&v.a, c, depth + 1)?;
                let (z, sb) = self.target(&v.b, c, depth + 1)?;
                Ok(Value {
                    // O contato é o da última medição da física. Uma entidade teleportada depois
                    // dela (`transform` neste tick ou no fim do anterior) não está mais na pose
                    // medida: não encosta em nada até a física medir de novo. Sem isso, a segunda
                    // vaga a ler o mesmo contato no mesmo tick repetia o efeito da primeira.
                    atom: Atom::Boolean(match (a, z) {
                        (Some(a), Some(z)) => {
                            self.data.contacts_current(a)
                                && self.data.contacts_current(z)
                                && self.contacts.touching(a, z)
                        }
                        _ => false,
                    }),
                    secret: sa | sb,
                })
            }
            E::PhaseExpression(v) => Ok(public(Atom::Boolean(
                self.data.phase == v.phase_id.as_str(),
            ))),
            E::MyTurnExpression(_) => Ok(public(Atom::Boolean(
                c.actor.is_some() && c.actor == self.data.current_player,
            ))),
            E::ConnectedExpression(v) => {
                let p = self.expr(&v.player, c, depth + 1)?;
                Ok(Value {
                    atom: Atom::Boolean(self.data.players.contains(&p.atom.player()?)),
                    secret: p.secret,
                })
            }
            E::CountExpression(_) => Ok(public(Atom::Number(self.data.players.len() as f64))),
            E::ElapsedExpression(_) => Ok(public(Atom::Number(self.data.tick as f64))),
            E::PhaseElapsedExpression(_) => Ok(public(Atom::Number(
                self.data.tick.saturating_sub(self.data.phase_started) as f64,
            ))),
            E::RoundNumberExpression(_) => Ok(public(Atom::Number(self.data.round as f64))),
            E::RoundFinishedExpression(_) => Ok(public(Atom::Boolean(self.data.finished))),
            E::TeamScoreExpression(v) => Ok(public(Atom::Number(
                self.data
                    .teams
                    .get(v.team_id.as_str())
                    .ok_or(Error::Invalid)?
                    .score,
            ))),
            E::InTeamExpression(v) => {
                let p = self.expr(&v.player, c, depth + 1)?;
                Ok(Value {
                    atom: Atom::Boolean(
                        self.data
                            .teams
                            .get(v.team_id.as_str())
                            .ok_or(Error::Invalid)?
                            .players
                            .contains(&p.atom.player()?),
                    ),
                    secret: p.secret,
                })
            }
            E::ObjectiveProgressExpression(v) => Ok(public(Atom::Number(
                *self
                    .data
                    .objectives
                    .get(v.objective_id.as_str())
                    .ok_or(Error::Invalid)?,
            ))),
            E::ObjectiveCompletedExpression(v) => {
                let progress = self
                    .data
                    .objectives
                    .get(v.objective_id.as_str())
                    .ok_or(Error::Invalid)?;
                let target = self
                    .program
                    .rules
                    .objectives
                    .iter()
                    .find(|o| o.id == v.objective_id)
                    .ok_or(Error::Invalid)?
                    .target;
                Ok(public(Atom::Boolean(*progress >= target)))
            }
        }
    }
    fn public(&self, value: &Value, c: &Context) -> Result<()> {
        sink(value.secret | c.controls, b::FieldScope::Public, None)
    }
    fn vector(&mut self, values: &b::ExpressionVector3, c: &Context) -> Result<[f64; 3]> {
        let out = self.vector_values(values, c)?;
        if *self.program.rules.dimension == b::RuleDimension::V2d {
            ensure(out[2] == 0.0)?;
        }
        Ok(out)
    }
    /// Os três números, sem a régua do 2D: o controle do corpo de peças usa o terceiro eixo para
    /// correr (0 ou 1, conferido em `TileInput::new`).
    fn vector_values(&mut self, values: &b::ExpressionVector3, c: &Context) -> Result<[f64; 3]> {
        let mut out = [0.0; 3];
        for (i, e) in values.iter().enumerate() {
            let v = self.expr(e, c, 1)?;
            self.public(&v, c)?;
            out[i] = finite(v.atom.number()?)?;
        }
        Ok(out)
    }
    fn count_effect(&mut self) -> Result<()> {
        self.effects += 1;
        self.budget.charge(1)?;
        if self.command && self.effects > b::limits::MAX_EFFECTS_PER_COMMAND {
            return Err(Error::Runtime);
        }
        Ok(())
    }
    fn field_event(
        &mut self,
        scope: b::FieldScope,
        owner: Option<u8>,
        entity: Option<Handle>,
        id: String,
        value: Atom,
    ) -> Result<()> {
        if scope != b::FieldScope::Server {
            self.data.emit(
                EventKind::SharedValue,
                if scope == b::FieldScope::Owner {
                    owner
                } else {
                    None
                },
                Some(id),
                entity,
                Some(value),
            )?;
        }
        Ok(())
    }
    fn effects(&mut self, effects: &[Box<F>], c: &Context, depth: usize) -> Result<()> {
        if depth > b::limits::MAX_RULE_EFFECT_DEPTH {
            return Err(Error::Runtime);
        }
        for effect in effects {
            match effect.as_ref() {
                F::IfEffect(v) => {
                    let value = self.expr(&v.condition, c, 1)?;
                    let mut next = c.clone();
                    next.controls |= value.secret;
                    self.effects(
                        if value.atom.boolean()? {
                            &v.on_true
                        } else {
                            &v.on_false
                        },
                        &next,
                        depth + 1,
                    )?;
                }
                F::ForPlayersEffect(v) => {
                    self.budget.charge(1)?;
                    ensure(!c.iterators.contains_key(v.iterator_id.as_str()))?;
                    for player in self.data.players.iter().copied().collect::<Vec<_>>() {
                        let mut next = c.clone();
                        next.iterators
                            .insert(v.iterator_id.to_string(), Atom::Player(player));
                        self.effects(&v.body, &next, depth + 1)?;
                    }
                }
                F::ForEntitiesEffect(v) => {
                    self.budget.charge(1)?;
                    let d = self.program.definition(&v.definition_id)?;
                    ensure(
                        v.max_iterations == d.max_instances
                            && !c.iterators.contains_key(v.iterator_id.as_str()),
                    )?;
                    let handles = self
                        .data
                        .slots
                        .iter()
                        .filter_map(|s| s.entity.as_ref())
                        .filter(|e| e.definition == v.definition_id.as_str())
                        .map(|e| e.handle)
                        .collect::<Vec<_>>();
                    ensure(handles.len() <= v.max_iterations as usize)?;
                    for h in handles {
                        if self.data.resolve(h).is_none() {
                            continue;
                        }
                        let mut next = c.clone();
                        next.iterators
                            .insert(v.iterator_id.to_string(), Atom::Entity(h));
                        self.effects(&v.body, &next, depth + 1)?;
                    }
                }
                other => {
                    self.count_effect()?;
                    match other {
                        F::HitscanEffect(v) => {
                            ensure(
                                self.command
                                    && c.input
                                    && !self.data.finished
                                    && self.data.round_ready
                                    && *self.program.phase(&self.data.phase)?.mode
                                        == b::RuleMode::CompetitiveAction,
                            )?;
                            sink(c.controls, b::FieldScope::Public, None)?;
                            let player = c.actor.ok_or(Error::Invalid)?;
                            let tick = c.rewind_tick.ok_or(Error::Invalid)?;
                            let key = format!("{}:{}", player, c.action_id);
                            ensure(self.data.shot_ticks.get(&key).is_none_or(|prior| {
                                self.data.tick.saturating_sub(*prior) >= v.cooldown_ticks
                            }))?;
                            let direction = self.vector(&v.direction, c)?;
                            let hit = self.contacts.historical_hit(
                                self.program,
                                self.data,
                                super::rewind::Shot {
                                    player,
                                    tick,
                                    actor: &v.actor_definition_id,
                                    target: &v.target_definition_id,
                                    direction,
                                    distance: v.max_distance,
                                },
                            )?;
                            self.data.shot_ticks.insert(key, self.data.tick);
                            ensure(self.data.shot_ticks.len() <= 4 * b::limits::MAX_RULE_ACTIONS)?;
                            if let Some(handle) = hit {
                                let mut next = c.clone();
                                next.iterators
                                    .insert(v.iterator_id.to_string(), Atom::Entity(handle));
                                self.effects(&v.on_hit, &next, depth + 1)?;
                            }
                        }
                        F::SetGlobalEffect(v) => {
                            let value = self.expr(&v.value, c, 1)?;
                            let field = self.program.global(&v.field_id)?;
                            self.program.check_value(
                                &field.value_type,
                                &value.atom,
                                self.data,
                                c.actor,
                                true,
                            )?;
                            sink(value.secret | c.controls, *field.scope, None)?;
                            self.data
                                .globals
                                .insert(v.field_id.to_string(), value.atom.clone());
                            self.field_event(
                                *field.scope,
                                None,
                                None,
                                v.field_id.to_string(),
                                value.atom,
                            )?;
                        }
                        F::SetEntityEffect(v) => {
                            let (h, secret) = self.target(&v.target, c, 1)?;
                            let h = h.ok_or(Error::Invalid)?;
                            let entity = self.data.resolve(h).ok_or(Error::Invalid)?;
                            let owner = entity.owner;
                            let field = self.program.field(&entity.definition, &v.field_id)?;
                            let scope = *field.scope;
                            if c.input && scope == b::FieldScope::Owner {
                                ensure(owner == c.actor)?;
                            }
                            let value = self.expr(&v.value, c, 1)?;
                            self.program.check_value(
                                &field.value_type,
                                &value.atom,
                                self.data,
                                c.actor,
                                true,
                            )?;
                            sink(value.secret | secret | c.controls, scope, owner)?;
                            self.data
                                .entity_mut(h.id)?
                                .fields
                                .insert(v.field_id.to_string(), value.atom.clone());
                            self.field_event(
                                scope,
                                owner,
                                Some(h),
                                v.field_id.to_string(),
                                value.atom,
                            )?;
                        }
                        F::SpawnEffect(v) => {
                            ensure(!self.data.finished && (!c.input || self.data.round_ready))?;
                            let owner = if let Some(e) = nullable(&v.owner) {
                                let value = self.expr(e, c, 1)?;
                                self.public(&value, c)?;
                                Some(value.atom.player()?)
                            } else {
                                None
                            };
                            if let Some(player) = owner {
                                ensure(self.data.players.contains(&player))?;
                            }
                            if c.input && owner.is_some() {
                                ensure(owner == c.actor)?;
                            }
                            sink(c.controls, b::FieldScope::Public, None)?;
                            let definition = self.program.definition(&v.definition_id)?;
                            ensure(
                                (definition.owner == b::EntityDefinitionOwner::Player)
                                    == owner.is_some()
                                    && (!v.bind_player || owner.is_some()),
                            )?;
                            ensure(
                                self.data
                                    .slots
                                    .iter()
                                    .filter_map(|s| s.entity.as_ref())
                                    .filter(|e| e.definition == v.definition_id.as_str())
                                    .count()
                                    < definition.max_instances as usize,
                            )?;
                            let position = self.vector(&v.position, c)?;
                            let mut fields = BTreeMap::new();
                            for f in &definition.fields {
                                fields
                                    .insert(f.id.to_string(), Atom::from_shared(&f.initial_value));
                            }
                            for assignment in &v.fields {
                                let value = self.expr(&assignment.value, c, 1)?;
                                let f =
                                    self.program.field(&v.definition_id, &assignment.field_id)?;
                                self.program.check_value(
                                    &f.value_type,
                                    &value.atom,
                                    self.data,
                                    c.actor,
                                    true,
                                )?;
                                sink(value.secret | c.controls, *f.scope, owner)?;
                                fields.insert(assignment.field_id.to_string(), value.atom);
                            }
                            if v.bind_player {
                                for e in self
                                    .data
                                    .slots
                                    .iter_mut()
                                    .filter_map(|s| s.entity.as_mut())
                                    .filter(|e| {
                                        e.definition == v.definition_id.as_str() && e.owner == owner
                                    })
                                {
                                    e.binding = false;
                                }
                            }
                            let slot = self
                                .data
                                .slots
                                .iter_mut()
                                .find(|s| {
                                    !s.exhausted && s.entity.is_none() && s.reserved_owner.is_none()
                                })
                                .ok_or(Error::Runtime)?;
                            let handle = Handle {
                                id: slot.id,
                                generation: slot.generation,
                            };
                            slot.entity = Some(Entity {
                                transform_epoch: 1,
                                // Ainda fora da física: só encosta depois da próxima medição.
                                measured_epoch: 0,
                                handle,
                                definition: v.definition_id.to_string(),
                                owner,
                                binding: v.bind_player,
                                position,
                                rotation: [0.0, 0.0, 0.0, 1.0],
                                velocity: [0.0; 3],
                                angular_velocity: [0.0; 3],
                                fields,
                                tile_input: None,
                            });
                            self.data.emit(
                                EventKind::Spawn,
                                None,
                                Some(v.definition_id.to_string()),
                                Some(handle),
                                None,
                            )?;
                        }
                        F::DespawnEffect(v) => {
                            let (h, secret) = self.target(&v.target, c, 1)?;
                            sink(secret | c.controls, b::FieldScope::Public, None)?;
                            let h = h.ok_or(Error::Invalid)?;
                            let e = self.data.resolve(h).ok_or(Error::Invalid)?;
                            if c.input && e.owner.is_some() {
                                ensure(e.owner == c.actor)?;
                            }
                            let slot = self
                                .data
                                .slots
                                .iter_mut()
                                .find(|s| s.id == h.id)
                                .ok_or(Error::Invalid)?;
                            slot.entity = None;
                            if slot.generation == u32::MAX {
                                slot.exhausted = true;
                            } else {
                                slot.generation += 1;
                            }
                            self.data
                                .emit(EventKind::Despawn, None, None, Some(h), None)?;
                        }
                        F::TransformEffect(v) => {
                            let (h, secret) = self.target(&v.target, c, 1)?;
                            sink(secret | c.controls, b::FieldScope::Public, None)?;
                            let h = h.ok_or(Error::Invalid)?;
                            let e = self.data.resolve(h).ok_or(Error::Invalid)?;
                            ensure(
                                self.program.definition(&e.definition)?.body_kind
                                    != b::EntityDefinitionBodyKind::Static,
                            )?;
                            if c.input && e.owner.is_some() {
                                ensure(e.owner == c.actor)?;
                            }
                            let position = self.vector(&v.position, c)?;
                            self.data.entity_mut(h.id)?.position = position;
                            let entity = self.data.entity_mut(h.id)?;
                            entity.transform_epoch = entity
                                .transform_epoch
                                .checked_add(1)
                                .ok_or(Error::Runtime)?;
                            self.data
                                .emit(EventKind::Teleport, None, None, Some(h), None)?;
                        }
                        F::ControlEffect(v) => {
                            ensure(!self.data.finished && (!c.input || self.data.round_ready))?;
                            let (h, secret) = self.target(&v.target, c, 1)?;
                            sink(secret | c.controls, b::FieldScope::Public, None)?;
                            let h = h.ok_or(Error::Invalid)?;
                            let entity = self.data.resolve(h).ok_or(Error::Invalid)?;
                            if c.input && entity.owner.is_some() {
                                ensure(entity.owner == c.actor)?;
                            }
                            let previous = entity.velocity;
                            let settings = self
                                .program
                                .definition(&entity.definition)?
                                .physics
                                .as_ref()
                                .clone();
                            let controller =
                                self.program.definition(&entity.definition)?.controller;
                            // O inimigo da campanha anda sozinho (`tiles2d.rs`) e a zona das peças é
                            // parada: não têm controle. A mesma régua da soltura (`turns.rs`).
                            ensure(super::controllers::takes_control(controller))?;
                            let tile = controller == b::EntityDefinitionController::TilePlatformer;
                            let axes = if tile {
                                self.vector_values(&v.axes, c)?
                            } else {
                                self.vector(&v.axes, c)?
                            };
                            let jump = self.expr(&v.jump, c, 1)?;
                            self.public(&jump, c)?;
                            let jump = jump.atom.boolean()?;
                            // O corpo de peças guarda o controle (eixos e pulo segurado): o passo
                            // do resolvedor mede o aperto, o buffer e o corte do pulo e decide a
                            // velocidade a cada passo, como a campanha (`tiles2d.rs`).
                            if tile {
                                let input = TileInput::new(axes, jump)?;
                                self.data.entity_mut(h.id)?.tile_input = Some(input);
                            } else {
                                // O chão também é um contato medido: teleportada depois da
                                // medição, a entidade não está apoiada no chão antigo.
                                let grounded =
                                    self.data.contacts_current(h) && self.contacts.grounded(h);
                                let motion = super::controllers::motion(
                                    *self.program.rules.dimension,
                                    controller,
                                    &settings,
                                    axes,
                                    jump,
                                    grounded,
                                    previous,
                                )?;
                                let entity = self.data.entity_mut(h.id)?;
                                entity.velocity = motion.velocity;
                                if let Some(rotation) = motion.rotation {
                                    entity.rotation = rotation;
                                    entity.angular_velocity = [0.0; 3];
                                }
                            }
                        }
                        F::SetScoreEffect(v) => {
                            ensure(!self.data.finished && (!c.input || self.data.round_ready))?;
                            let value = self.expr(&v.value, c, 1)?;
                            self.public(&value, c)?;
                            let team = self
                                .data
                                .teams
                                .get_mut(v.team_id.as_str())
                                .ok_or(Error::Invalid)?;
                            team.score = finite(value.atom.number()?)?;
                            let score = team.score;
                            self.data.emit(
                                EventKind::Score,
                                None,
                                Some(v.team_id.to_string()),
                                None,
                                Some(Atom::Number(score)),
                            )?;
                        }
                        F::ScoreEffect(v) => {
                            ensure(!self.data.finished && (!c.input || self.data.round_ready))?;
                            let value = self.expr(&v.value, c, 1)?;
                            self.public(&value, c)?;
                            let team = self
                                .data
                                .teams
                                .get_mut(v.team_id.as_str())
                                .ok_or(Error::Invalid)?;
                            team.score = finite(team.score + value.atom.number()?)?;
                            let score = team.score;
                            self.data.emit(
                                EventKind::Score,
                                None,
                                Some(v.team_id.to_string()),
                                None,
                                Some(Atom::Number(score)),
                            )?;
                        }
                        F::ObjectiveEffect(v) => {
                            ensure(!self.data.finished && (!c.input || self.data.round_ready))?;
                            let value = self.expr(&v.value, c, 1)?;
                            self.public(&value, c)?;
                            let progress = self
                                .data
                                .objectives
                                .get_mut(v.objective_id.as_str())
                                .ok_or(Error::Invalid)?;
                            let target = self
                                .program
                                .rules
                                .objectives
                                .iter()
                                .find(|o| o.id == v.objective_id)
                                .ok_or(Error::Invalid)?
                                .target;
                            let next = finite(*progress + value.atom.number()?)?;
                            ensure(next >= 0.0 && next <= target)?;
                            *progress = next;
                            self.data.emit(
                                EventKind::Objective,
                                None,
                                Some(v.objective_id.to_string()),
                                None,
                                Some(Atom::Number(next)),
                            )?;
                        }
                        F::TurnEffect(v) => {
                            let value = self.expr(&v.player, c, 1)?;
                            self.public(&value, c)?;
                            let player = value.atom.player()?;
                            ensure(self.data.players.contains(&player))?;
                            self.set_turn(player)?;
                        }
                        F::PhaseEffect(v) => {
                            sink(c.controls, b::FieldScope::Public, None)?;
                            self.program.phase(&v.phase_id)?;
                            if self
                                .data
                                .next_phase
                                .as_ref()
                                .is_some_and(|p| p != v.phase_id.as_str())
                            {
                                return Err(Error::Stale);
                            }
                            self.data.next_phase = Some(v.phase_id.to_string());
                        }
                        F::ResultEffect(v) => {
                            ensure(!self.data.finished && (!c.input || self.data.round_ready))?;
                            sink(c.controls, b::FieldScope::Public, None)?;
                            let winner = if let Some(w) = nullable(&v.winner) {
                                let value = self.expr(w, c, 1)?;
                                self.public(&value, c)?;
                                Some(value.atom.player()?)
                            } else {
                                None
                            };
                            ensure(winner.is_none_or(|p| self.data.players.contains(&p)))?;
                            self.data.finished = true;
                            // Depois do fim ninguém manda controle: o que andava para (`turns.rs`).
                            super::turns::release_all(self.program, self.data)?;
                            self.data.round_ready = false;
                            self.data.round_ended_pending = true;
                            self.data.last_round_transition = Some(self.data.tick);
                            self.data.winner = winner;
                            self.data.winner_seat_epoch = winner.map(|p| self.data.seat_epochs[&p]);
                            self.data.emit(
                                EventKind::Result,
                                None,
                                None,
                                None,
                                winner.map(Atom::Player),
                            )?;
                        }
                        F::ReactionEffect(v) => {
                            sink(c.controls, b::FieldScope::Public, None)?;
                            self.data.emit(
                                EventKind::Reaction,
                                None,
                                None,
                                None,
                                Some(Atom::Choice(v.choice_id as u8)),
                            )?;
                        }
                        F::BindPlayerEffect(v) => {
                            let (h, secret) = self.target(&v.target, c, 1)?;
                            sink(secret | c.controls, b::FieldScope::Public, None)?;
                            let h = h.ok_or(Error::Invalid)?;
                            let value = self.expr(&v.player, c, 1)?;
                            self.public(&value, c)?;
                            let owner = value.atom.player()?;
                            ensure(self.data.players.contains(&owner))?;
                            let entity = self.data.resolve(h).ok_or(Error::Invalid)?;
                            ensure(
                                self.program.definition(&entity.definition)?.owner
                                    == b::EntityDefinitionOwner::Player,
                            )?;
                            if c.input {
                                ensure(entity.owner == c.actor && Some(owner) == c.actor)?;
                            }
                            let definition = entity.definition.clone();
                            for e in self
                                .data
                                .slots
                                .iter_mut()
                                .filter_map(|s| s.entity.as_mut())
                                .filter(|e| e.owner == Some(owner) && e.definition == definition)
                            {
                                e.binding = false;
                            }
                            let fields = &self.program.definition(&definition)?.fields;
                            let entity = self.data.entity_mut(h.id)?;
                            if v.owner_policy == b::BindPlayerEffectOwnerPolicy::Reset {
                                for f in fields
                                    .iter()
                                    .filter(|f| f.scope.as_ref() == &b::FieldScope::Owner)
                                {
                                    self.budget.charge(1)?;
                                    entity.fields.insert(
                                        f.id.to_string(),
                                        Atom::from_shared(&f.initial_value),
                                    );
                                }
                            }
                            entity.owner = Some(owner);
                            entity.binding = true;
                            self.data.emit(
                                EventKind::Ownership,
                                None,
                                Some(definition),
                                Some(h),
                                Some(Atom::Player(owner)),
                            )?;
                        }
                        F::SetTeamEffect(v) => {
                            let value = self.expr(&v.player, c, 1)?;
                            self.public(&value, c)?;
                            let player = value.atom.player()?;
                            ensure(self.data.players.contains(&player))?;
                            if c.input && c.actor != Some(self.data.host) {
                                ensure(c.actor == Some(player))?;
                            }
                            ensure(self.data.teams.contains_key(v.team_id.as_str()))?;
                            for team in self.data.teams.values_mut() {
                                team.players.remove(&player);
                            }
                            self.data
                                .teams
                                .get_mut(v.team_id.as_str())
                                .ok_or(Error::Invalid)?
                                .players
                                .insert(player);
                            self.data.emit(
                                EventKind::Team,
                                None,
                                Some(v.team_id.to_string()),
                                None,
                                Some(Atom::Player(player)),
                            )?;
                        }
                        F::RoundEffect(v) => {
                            sink(c.controls, b::FieldScope::Public, None)?;
                            super::turns::revision(self.data)?;
                            match v.operation {
                                b::RoundEffectOperation::Start => {
                                    ensure(
                                        (self.data.finished || self.data.round == 0)
                                            && self.data.last_round_transition
                                                != Some(self.data.tick),
                                    )?;
                                    self.data.round =
                                        self.data.round.checked_add(1).ok_or(Error::Runtime)?;
                                    self.data.finished = false;
                                    self.data.round_ready = false;
                                    self.data.round_started_pending = Some(self.data.round);
                                    self.data.last_round_transition = Some(self.data.tick);
                                    self.data.join_window_through = None;
                                    self.data.winner = None;
                                    self.data.winner_seat_epoch = None;
                                }
                                b::RoundEffectOperation::End => {
                                    ensure(!self.data.finished)?;
                                    self.data.finished = true;
                                    super::turns::release_all(self.program, self.data)?;
                                    self.data.round_ready = false;
                                    self.data.round_ended_pending = true;
                                    self.data.last_round_transition = Some(self.data.tick);
                                    self.data.winner = None;
                                    self.data.winner_seat_epoch = None;
                                }
                            }
                            self.data.emit(
                                EventKind::Round,
                                None,
                                None,
                                None,
                                Some(Atom::Number(self.data.round as f64)),
                            )?;
                        }
                        _ => return Err(Error::Invalid),
                    }
                }
            }
        }
        Ok(())
    }
    pub fn set_turn(&mut self, player: u8) -> Result<()> {
        super::turns::set(self.program, self.data, Some(player))
    }
    pub fn action(&mut self, action: &b::ActionDefinition, c: &Context) -> Result<bool> {
        if !action.phase_ids.is_empty()
            && !action
                .phase_ids
                .iter()
                .any(|id| id.as_str() == self.data.phase)
        {
            return Ok(false);
        }
        let condition = self.expr(&action.condition, c, 1)?;
        if !condition.atom.boolean()? {
            return Ok(false);
        }
        let mut next = c.clone();
        next.action_id = action.id.to_string();
        next.controls |= condition.secret;
        self.effects(&action.effects, &next, 1)?;
        Ok(true)
    }
    pub fn transition(&mut self) -> Result<()> {
        let phase = self.program.phase(&self.data.phase)?;
        if let Some(next) = nullable(&phase.next_phase_id) {
            let value = self.expr(&phase.transition, &Context::automatic(None), 1)?;
            sink(value.secret, b::FieldScope::Public, None)?;
            if value.atom.boolean()? && self.data.next_phase.is_none() {
                self.data.next_phase = Some(next.to_string());
            }
        }
        Ok(())
    }
}

pub fn decode_arguments(
    program: &Program,
    a: &b::ActionDefinition,
    wire: &[f64],
    data: &Data,
    actor: u8,
) -> Result<BTreeMap<String, Atom>> {
    ensure(
        wire.len() <= b::limits::MAX_ACTION_VALUES
            && wire
                .iter()
                .all(|v| v.is_finite() && v.abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64),
    )?;
    let mut at = 0;
    let mut out = BTreeMap::new();
    let radix = 1u64 << b::limits::ACTION_REFERENCE_WORD_BITS;
    for arg in &a.arguments {
        let value = *wire.get(at).ok_or(Error::Invalid)?;
        at += 1;
        let atom = match arg.value_type.as_ref() {
            b::RuleValueType::NumberValueType(_) => Atom::Number(value),
            b::RuleValueType::BooleanValueType(_) => {
                ensure(value == 0.0 || value == 1.0)?;
                Atom::Boolean(value == 1.0)
            }
            b::RuleValueType::ChoiceValueType(_) => {
                ensure(value.fract() == 0.0 && (0.0..32.0).contains(&value))?;
                Atom::Choice(value as u8)
            }
            b::RuleValueType::PlayerReferenceType(_) => {
                ensure(value.fract() == 0.0 && (1.0..=4.0).contains(&value))?;
                Atom::Player(value as u8)
            }
            b::RuleValueType::EntityReferenceType(_) => {
                let words = [
                    value,
                    *wire.get(at).ok_or(Error::Invalid)?,
                    *wire.get(at + 1).ok_or(Error::Invalid)?,
                    *wire.get(at + 2).ok_or(Error::Invalid)?,
                ];
                at += 3;
                ensure(
                    words
                        .iter()
                        .all(|v| v.fract() == 0.0 && *v >= 0.0 && *v < radix as f64),
                )?;
                Atom::Entity(Handle {
                    id: (words[0] as u64 + words[1] as u64 * radix) as u32,
                    generation: (words[2] as u64 + words[3] as u64 * radix) as u32,
                })
            }
        };
        program.check_value(&arg.value_type, &atom, data, Some(actor), true)?;
        ensure(out.insert(arg.id.to_string(), atom).is_none())?;
    }
    ensure(at == wire.len())?;
    Ok(out)
}
