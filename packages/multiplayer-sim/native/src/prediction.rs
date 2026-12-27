//! Public projection import and reversible locomotion, using the very same solver and evaluator.
use super::{
    bindings_generated as b,
    budget::Budget,
    canonical,
    error::{ensure, Error, Result},
    model::{Atom, Data, Entity, Handle, Slot, Team},
    program::{nullable, Program},
    rng::Rng,
    rules::{decode_arguments, Context, Evaluator},
    visibility,
    world::World,
};
use std::collections::{BTreeMap, BTreeSet};
pub struct Prediction {
    program: Program,
    data: Data,
    physics: World,
    player: u8,
    epoch: u32,
    predictable: BTreeSet<String>,
}
fn public_data(program: &Program, state: b::PublicState) -> Result<Data> {
    ensure(*program.phase(&state.phase_id)?.mode == *state.mode)?;
    let players = state
        .players
        .iter()
        .map(|p| p.0 as u8)
        .collect::<BTreeSet<_>>();
    ensure(players.len() == state.players.len())?;
    let seat_epochs = state
        .seat_epochs
        .iter()
        .map(|p| (p.player_slot.0 as u8, p.epoch))
        .collect::<BTreeMap<_, _>>();
    ensure(seat_epochs.len() == state.seat_epochs.len() && seat_epochs.len() == players.len())?;
    let globals = state
        .globals
        .iter()
        .map(|f| (f.field_id.to_string(), Atom::from_shared(&f.value)))
        .collect::<BTreeMap<_, _>>();
    ensure(globals.len() == state.globals.len())?;
    let teams = state
        .teams
        .iter()
        .map(|t| {
            (
                t.team_id.to_string(),
                Team {
                    score: t.score,
                    players: t.players.iter().map(|p| p.0 as u8).collect(),
                },
            )
        })
        .collect::<BTreeMap<_, _>>();
    ensure(teams.len() == state.teams.len() && teams.len() == program.rules.teams.len())?;
    for t in teams.keys() {
        ensure(program.rules.teams.iter().any(|v| v.id.as_str() == t))?;
    }
    let objectives = state
        .objectives
        .iter()
        .map(|o| (o.objective_id.to_string(), o.progress))
        .collect::<BTreeMap<_, _>>();
    ensure(
        objectives.len() == state.objectives.len()
            && objectives.len() == program.rules.objectives.len(),
    )?;
    for o in &state.objectives {
        let def = program
            .rules
            .objectives
            .iter()
            .find(|v| v.id == o.objective_id)
            .ok_or(Error::Invalid)?;
        ensure(o.target == def.target && o.completed == (o.progress >= def.target))?;
    }
    let slots = state
        .entities
        .iter()
        .map(|e| {
            let fields = e
                .fields
                .iter()
                .map(|f| (f.field_id.to_string(), Atom::from_shared(&f.value)))
                .collect::<BTreeMap<_, _>>();
            ensure(fields.len() == e.fields.len())?;
            Ok(Slot {
                id: e.entity_id,
                generation: e.generation,
                exhausted: false,
                reserved_owner: None,
                entity: Some(Entity {
                    transform_epoch: e.transform_epoch,
                    // A previsão mede os contatos logo ao importar (`sync` + `detect_collisions`).
                    measured_epoch: e.transform_epoch,
                    handle: Handle {
                        id: e.entity_id,
                        generation: e.generation,
                    },
                    definition: e.definition_id.to_string(),
                    owner: nullable(&e.owner_slot).map(|p| p.0 as u8),
                    binding: e.player_binding,
                    position: *e.position,
                    rotation: *e.rotation,
                    velocity: *e.velocity,
                    angular_velocity: *e.angular_velocity,
                    fields,
                    tile_input: None,
                }),
            })
        })
        .collect::<Result<Vec<_>>>()?;
    let data = Data {
        tick: state.tick,
        revision: state.revision,
        phase: state.phase_id.to_string(),
        next_phase: None,
        phase_started: state.phase_started_tick,
        phase_pending: false,
        current_player: nullable(&state.current_player).map(|p| p.0 as u8),
        turn_deadline: nullable(&state.turn_deadline_tick).copied(),
        round: state.round,
        round_ready: state.round_ready,
        round_started_pending: None,
        round_ended_pending: false,
        last_round_transition: None,
        finished: state.finished,
        winner: nullable(&state.winner).map(|p| p.0 as u8),
        winner_seat_epoch: nullable(&state.winner_seat_epoch).copied(),
        join_window_through: None,
        public_rng: Rng::from_public(&state.public_rng),
        private_rng: None,
        players,
        host: nullable(&state.host_slot).ok_or(Error::Invalid)?.0 as u8,
        slots,
        globals,
        teams,
        objectives,
        command_cursor: 0,
        seat_epochs,
        last_seq: BTreeMap::new(),
        recent_operations: Vec::new(),
        effect_serial: 0,
        shot_ticks: BTreeMap::new(),
        private_serials: BTreeMap::new(),
        pending: Vec::new(),
        reported_actions: BTreeSet::new(),
        diagnostics: Vec::new(),
    };
    visibility::validate_projected(program, &data)?;
    Ok(data)
}
impl Prediction {
    pub fn new(init: b::PredictionInit) -> Result<Self> {
        ensure(canonical::valid_hash(&init.kernel_hash))?;
        let program = Program::new(init.rules, init.rules_hash)?;
        let predictable = program
            .rules
            .actions
            .iter()
            .filter(|a| visibility::predictable(a))
            .map(|a| a.id.to_string())
            .collect();
        let data = public_data(&program, *init.snapshot)?;
        let mut physics = World::new(*program.rules.dimension);
        physics.sync(&program, &data)?;
        physics.detect_collisions();
        let prediction = Self {
            program,
            data,
            physics,
            player: init.player_slot.0 as u8,
            epoch: init.seat_epoch,
            predictable,
        };
        prediction.seat()?;
        Ok(prediction)
    }
    fn seat(&self) -> Result<()> {
        ensure(
            self.data.players.contains(&self.player)
                && self.data.seat_epochs.get(&self.player) == Some(&self.epoch),
        )
    }
    pub fn accept(&mut self, state: b::PublicState) -> Result<b::PredictionRender> {
        let data = public_data(&self.program, state)?;
        ensure(
            data.players.contains(&self.player)
                && data.seat_epochs.get(&self.player) == Some(&self.epoch),
        )?;
        self.physics.sync(&self.program, &data)?;
        self.physics.detect_collisions();
        self.data = data;
        self.render()
    }
    pub fn render(&self) -> Result<b::PredictionRender> {
        Ok(b::PredictionRender {
            version: super::wire::ConstU32,
            tick: self.data.tick,
            entities: self
                .data
                .slots
                .iter()
                .filter_map(|s| s.entity.as_ref())
                .map(|e| {
                    Box::new(b::RenderEntity {
                        entity_id: e.handle.id,
                        generation: e.handle.generation,
                        transform_epoch: e.transform_epoch,
                        position: Box::new(e.position),
                        rotation: Box::new(e.rotation),
                    })
                })
                .collect(),
        })
    }
    fn run(
        &mut self,
        action: &b::ActionDefinition,
        context: Context,
        budget: &mut Budget,
    ) -> Result<()> {
        // Unknown field/owner data defers the whole action. No fallback defaults are evaluated.
        let mut staged = self.data.clone();
        let mut evaluator = Evaluator {
            program: &self.program,
            data: &mut staged,
            contacts: &self.physics,
            budget,
            effects: 0,
            command: false,
        };
        match evaluator.action(action, &context) {
            Ok(_) => self.data = staged,
            Err(Error::Budget | Error::Runtime) => return Err(Error::Runtime),
            Err(_) => (),
        }
        Ok(())
    }
    pub fn step(&mut self, frame: b::PredictionFrame) -> Result<b::PredictionRender> {
        ensure(self.data.tick.checked_add(1) == Some(frame.tick))?;
        self.seat()?;
        self.data.tick = frame.tick;
        let mut budget = Budget::new();
        if let Some(input) = nullable(&frame.input) {
            ensure(
                input.player_slot.0 as u8 == self.player
                    && input.seat_epoch == self.epoch
                    && input.tick == frame.tick,
            )?;
            if *self.program.phase(&self.data.phase)?.mode != b::RuleMode::TurnBased
                && self.predictable.contains(input.action.as_str())
            {
                let action = self.program.action(&input.action)?.clone();
                ensure(action.trigger == b::ActionDefinitionTrigger::Input)?;
                ensure(action.allowed_roles.iter().any(|r| {
                    *r == b::ActionDefinitionAllowedRolesItem::Player
                        || (*r == b::ActionDefinitionAllowedRolesItem::Host
                            && self.data.host == self.player)
                }))?;
                let arguments = decode_arguments(
                    &self.program,
                    &action,
                    &input.values,
                    &self.data,
                    self.player,
                )?;
                self.run(
                    &action,
                    Context {
                        action_id: action.id.to_string(),
                        rewind_tick: None,
                        actor: Some(self.player),
                        input: true,
                        arguments,
                        iterators: BTreeMap::new(),
                        controls: 0,
                    },
                    &mut budget,
                )?;
            }
        }
        self.physics.sync(&self.program, &self.data)?;
        self.physics.advance();
        self.physics.read(&self.program, &mut self.data)?;
        self.data.contacts_measured();
        let actions = self
            .program
            .rules
            .actions
            .iter()
            .filter(|a| {
                a.trigger == b::ActionDefinitionTrigger::Tick
                    && self.predictable.contains(a.id.as_str())
            })
            .cloned()
            .collect::<Vec<_>>();
        for action in actions {
            self.run(&action, Context::automatic(None), &mut budget)?;
        }
        self.physics.sync(&self.program, &self.data)?;
        self.physics.refresh_contacts();
        visibility::validate_projected(&self.program, &self.data)?;
        self.render()
    }
}
