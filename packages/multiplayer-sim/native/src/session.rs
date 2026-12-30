use super::{
    bindings_generated as b,
    budget::Budget,
    canonical,
    error::{ensure, Error, Result},
    model::{Atom, Data, EventKind},
    program::{null, nullable, Program},
    projection,
    rules::{decode_arguments, Context, Evaluator},
    world::World,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

pub struct Simulation {
    pub program: Program,
    pub data: Data,
    pub physics: World,
    pub kernel_hash: String,
    pub simulation_id: String,
    checkpoint_key: [u8; 32],
}
#[derive(Serialize, Deserialize)]
struct Snapshot<D, P, S> {
    version: u32,
    canonical: S,
    rules_hash: S,
    kernel_hash: S,
    simulation_id: S,
    data: D,
    physics: P,
}
pub fn uuid(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 36
        && bytes.iter().enumerate().all(|(i, v)| {
            if [8, 13, 18, 23].contains(&i) {
                *v == b'-'
            } else {
                v.is_ascii_digit() || (b'a'..=b'f').contains(v)
            }
        })
}
fn outcome(
    player: u8,
    epoch: u32,
    seq: Option<u32>,
    cursor: Option<u32>,
    operation: Option<String>,
    result: Result<bool>,
) -> Box<b::KernelOutcome> {
    let (accepted, code) = match result {
        Ok(true) => (true, None),
        Ok(false) => (false, Some(b::KernelErrorCode::RulesInvalid)),
        Err(e) => (false, Some(e.code())),
    };
    Box::new(b::KernelOutcome {
        seat_epoch: epoch,
        player_slot: Box::new(b::PlayerSlot(player as u32)),
        seq: null(seq),
        cursor: null(cursor),
        operation_id: null(operation),
        accepted,
        code: null(code.map(Box::new)),
    })
}
impl Simulation {
    pub fn new(init: b::KernelInit) -> Result<Self> {
        ensure(
            canonical::valid_hash(&init.kernel_hash)
                && canonical::valid_hash(&init.rules_hash)
                && uuid(&init.simulation_id),
        )?;
        let program = Program::new(init.rules, init.rules_hash)?;
        let players = init
            .players
            .iter()
            .map(|p| p.0 as u8)
            .collect::<BTreeSet<_>>();
        ensure(players.len() == init.players.len())?;
        let checkpoint_key = canonical::checkpoint_key(
            &init.seed.private,
            &init.simulation_id,
            &init.kernel_hash,
            &program.hash,
        )?;
        let mut data = program.initial(&init.seed, players, init.host_slot.0 as u8)?;
        let mut physics = World::new(*program.rules.dimension);
        for asset in &program.rules.assets {
            let id = match asset.as_ref() {
                b::CollisionAsset::BoxCollisionAsset(v) => &v.id,
                b::CollisionAsset::SphereCollisionAsset(v) => &v.id,
                b::CollisionAsset::CapsuleCollisionAsset(v) => &v.id,
                b::CollisionAsset::ConvexCollisionAsset(v) => &v.id,
                b::CollisionAsset::HeightfieldCollisionAsset(v) => &v.id,
                b::CollisionAsset::PackedHeightfieldCollisionAsset(v) => &v.id,
                b::CollisionAsset::PackedTrimeshCollisionAsset(v) => &v.id,
            };
            super::collision_assets::validate_asset(&program, id)?;
        }
        physics.sync(&program, &data)?;
        physics.detect_collisions();
        data.contacts_measured();
        let mut simulation = Self {
            program,
            data,
            physics,
            kernel_hash: init.kernel_hash,
            simulation_id: init.simulation_id,
            checkpoint_key,
        };
        let mut budget = Budget::new();
        simulation.prepare_turn()?;
        simulation.automatic(b::ActionDefinitionTrigger::Started, None, &mut budget)?;
        if simulation.data.round == 0 {
            simulation.data.round = 1;
            simulation.data.round_started_pending = Some(1);
        }
        simulation.enter_phase(&mut budget)?;
        simulation.round_events(&mut budget)?;
        simulation
            .physics
            .sync(&simulation.program, &simulation.data)?;
        simulation.physics.refresh_contacts();
        simulation.program.validate_data(&simulation.data)?;
        simulation
            .physics
            .remember(&simulation.program, &simulation.data);
        Ok(simulation)
    }
    fn run(
        program: &Program,
        data: &mut Data,
        physics: &World,
        action: &b::ActionDefinition,
        context: &Context,
        budget: &mut Budget,
        command: bool,
    ) -> Result<bool> {
        let mut staged = data.clone();
        let result = {
            let mut engine = Evaluator {
                program,
                data: &mut staged,
                contacts: physics,
                budget,
                effects: 0,
                command,
            };
            engine.action(action, context)
        };
        if result.is_ok() {
            *data = staged;
        }
        result
    }
    fn automatic(
        &mut self,
        trigger: b::ActionDefinitionTrigger,
        actor: Option<u8>,
        budget: &mut Budget,
    ) -> Result<()> {
        let context = Context::automatic(actor);
        for action in &self.program.rules.actions {
            if action.trigger == trigger {
                match Self::run(
                    &self.program,
                    &mut self.data,
                    &self.physics,
                    action,
                    &context,
                    budget,
                    false,
                ) {
                    Ok(_) | Err(Error::Stale) => {}
                    // Only the room's own limits end the room.
                    Err(Error::Runtime | Error::Budget) => return Err(Error::Runtime),
                    // An automatic rule the author wrote that cannot apply now (an objective past
                    // its target, a result after the end, a target that is gone) is refused for
                    // this tick: `run` already discarded its staged effects. It is reported once to
                    // the operator, like the player-left rules, and the prediction already skips it.
                    // Before, any such refusal ended the whole live room as RUNTIME_BUDGET_EXCEEDED.
                    Err(error) => {
                        if self.data.reported_actions.insert(action.id.to_string()) {
                            self.data.diagnostics.push(super::model::Diagnostic {
                                action: action.id.to_string(),
                                code: error.code(),
                            });
                        }
                    }
                }
            }
        }
        Ok(())
    }
    fn prepare_turn(&mut self) -> Result<()> {
        let phase = self.program.phase(&self.data.phase)?;
        self.data.join_window_through =
            if phase.join_policy == b::PhaseDefinitionJoinPolicy::SafeCheckpoint {
                Some(
                    self.data
                        .tick
                        .checked_add(b::limits::SAFE_JOIN_WINDOW_TICKS as u32)
                        .ok_or(Error::Runtime)?,
                )
            } else {
                None
            };
        self.reset_turn()
    }
    fn reset_turn(&mut self) -> Result<()> {
        let phase = self.program.phase(&self.data.phase)?;
        if *phase.mode == b::RuleMode::TurnBased {
            let first = self.data.players.iter().copied().next();
            // A rodada nova (ou a fase nova) deixa a vez com a primeira vaga: todas as outras soltam
            // o controle, como quem perde a vez (`turns::release`). Não é só quem estava com a vez:
            // na fase de turnos que vem de uma fase sem vez (a cooperação ou a ação do híbrido),
            // todos andavam, e fora da vez a soltura da seta é recusada.
            let waiting = self
                .data
                .players
                .iter()
                .copied()
                .filter(|p| Some(*p) != first)
                .collect::<Vec<_>>();
            for player in waiting {
                super::turns::release(&self.program, &mut self.data, player)?;
            }
            self.data.current_player = first;
            self.data.turn_deadline = if self.data.current_player.is_some() {
                Some(
                    self.data
                        .tick
                        .checked_add(*nullable(&phase.turn_duration_ticks).ok_or(Error::Invalid)?)
                        .ok_or(Error::Runtime)?,
                )
            } else {
                None
            };
        } else {
            self.data.current_player = None;
            self.data.turn_deadline = None;
        }
        Ok(())
    }
    fn round_events(&mut self, budget: &mut Budget) -> Result<()> {
        let ended = std::mem::take(&mut self.data.round_ended_pending);
        let started = self.data.round_started_pending.take();
        if ended {
            self.automatic(b::ActionDefinitionTrigger::RoundEnded, None, budget)?;
        }
        if started == Some(self.data.round) && !self.data.finished {
            self.reset_turn()?;
            self.automatic(b::ActionDefinitionTrigger::RoundStarted, None, budget)?;
            if started == Some(self.data.round) && !self.data.finished {
                self.data.round_ready = true;
            }
        }
        Ok(())
    }
    fn leave_rules(&mut self, player: u8, budget: &mut Budget) -> Result<()> {
        let context = Context::automatic(Some(player));
        for action in &self.program.rules.actions {
            if action.trigger == b::ActionDefinitionTrigger::PlayerLeft {
                match Self::run(
                    &self.program,
                    &mut self.data,
                    &self.physics,
                    action,
                    &context,
                    budget,
                    false,
                ) {
                    Ok(_) => {}
                    Err(Error::Runtime | Error::Budget) => return Err(Error::Runtime),
                    Err(error) => {
                        if self.data.reported_actions.insert(action.id.to_string()) {
                            self.data.diagnostics.push(super::model::Diagnostic {
                                action: action.id.to_string(),
                                code: error.code(),
                            });
                        }
                    }
                }
            }
        }
        Ok(())
    }
    fn enter_phase(&mut self, budget: &mut Budget) -> Result<()> {
        if self.data.phase_pending {
            self.data.phase_pending = false;
            self.data.emit(
                EventKind::Phase,
                None,
                Some(self.data.phase.clone()),
                None,
                None,
            )?;
            self.automatic(b::ActionDefinitionTrigger::PhaseEntered, None, budget)?;
        }
        Ok(())
    }
    fn seat(&self, player: u8, epoch: u32) -> Result<()> {
        if self.data.players.contains(&player) && self.data.seat_epochs.get(&player) == Some(&epoch)
        {
            Ok(())
        } else {
            Err(Error::Stale)
        }
    }
    fn player_event(&mut self, event: &b::KernelPlayerEvent, budget: &mut Budget) -> Result<()> {
        let player = event.player_slot.0 as u8;
        ensure(self.data.seat_epochs.get(&player) == Some(&event.seat_epoch))?;
        match event.kind {
            b::KernelPlayerEventKind::PlayerLeft => {
                ensure(self.data.players.contains(&player))?;
                self.leave_rules(player, budget)?;
                self.data.players.remove(&player);
                self.data.last_seq.remove(&player);
                self.data
                    .shot_ticks
                    .retain(|key, _| !key.starts_with(&format!("{}:", player)));
                self.data.private_serials.remove(&player);
                let epoch = self
                    .data
                    .seat_epochs
                    .get_mut(&player)
                    .ok_or(Error::Invalid)?;
                *epoch = epoch.checked_add(1).ok_or(Error::Runtime)?;
                for team in self.data.teams.values_mut() {
                    team.players.remove(&player);
                }
                let mut removed = Vec::new();
                for slot in &mut self.data.slots {
                    if slot
                        .entity
                        .as_ref()
                        .is_some_and(|e| e.owner == Some(player))
                    {
                        removed.push(slot.entity.take().ok_or(Error::Invalid)?.handle);
                        if slot.generation == u32::MAX {
                            slot.exhausted = true;
                        } else {
                            slot.generation += 1;
                        }
                    }
                }
                for h in removed {
                    self.data
                        .emit(EventKind::Despawn, None, None, Some(h), None)?;
                }
                self.data.emit(
                    EventKind::PlayerLeft,
                    None,
                    None,
                    None,
                    Some(Atom::Player(player)),
                )?;
                if self.data.current_player == Some(player) {
                    self.next_turn()?;
                }
            }
            b::KernelPlayerEventKind::PlayerJoined => {
                let phase = self.program.phase(&self.data.phase)?;
                if phase.join_policy != b::PhaseDefinitionJoinPolicy::SafeCheckpoint
                    || (!self.data.finished
                        && !self
                            .data
                            .join_window_through
                            .is_some_and(|t| self.data.tick <= t))
                {
                    return Err(Error::Admission);
                }
                ensure(self.data.players.insert(player))?;
                for initial in self
                    .program
                    .rules
                    .initial_state
                    .entities
                    .iter()
                    .filter(|e| nullable(&e.owner_slot).is_some_and(|p| p.0 as u8 == player))
                {
                    let count = self
                        .data
                        .slots
                        .iter()
                        .filter_map(|s| s.entity.as_ref())
                        .filter(|e| e.definition == initial.definition_id.as_str())
                        .count();
                    ensure(
                        count
                            < self
                                .program
                                .definition(&initial.definition_id)?
                                .max_instances as usize,
                    )?;
                    let index = self
                        .data
                        .slots
                        .iter()
                        .position(|s| {
                            s.id == initial.entity_id && s.entity.is_none() && !s.exhausted
                        })
                        .or_else(|| {
                            self.data.slots.iter().position(|s| {
                                s.reserved_owner.is_none() && s.entity.is_none() && !s.exhausted
                            })
                        })
                        .ok_or(Error::Admission)?;
                    let slot = &mut self.data.slots[index];
                    let entity = self
                        .program
                        .build_initial(initial, slot.id, slot.generation)?;
                    let h = entity.handle;
                    slot.entity = Some(entity);
                    self.data.emit(
                        EventKind::Spawn,
                        None,
                        Some(initial.definition_id.to_string()),
                        Some(h),
                        None,
                    )?;
                }
                for template in &self.program.rules.teams {
                    if template.players.iter().any(|p| p.0 as u8 == player) {
                        self.data
                            .teams
                            .get_mut(template.id.as_str())
                            .ok_or(Error::Invalid)?
                            .players
                            .insert(player);
                    }
                }
                self.data.emit(
                    EventKind::PlayerJoined,
                    None,
                    None,
                    None,
                    Some(Atom::Player(player)),
                )?;
                self.automatic(
                    b::ActionDefinitionTrigger::PlayerJoined,
                    Some(player),
                    budget,
                )?;
                if self.data.current_player.is_none()
                    && *self.program.phase(&self.data.phase)?.mode == b::RuleMode::TurnBased
                {
                    self.next_turn()?;
                }
            }
        }
        Ok(())
    }
    fn next_turn(&mut self) -> Result<()> {
        super::turns::next(&self.program, &mut self.data)
    }
    fn validate_frame(&self, frame: &b::KernelFrame) -> Result<()> {
        if self.data.tick.checked_add(1) != Some(frame.tick) {
            return Err(Error::Stale);
        }
        let mut players = self.data.players.clone();
        let mut epochs = self.data.seat_epochs.clone();
        for event in &frame.events {
            let b::KernelEvent::KernelPlayerEvent(event) = event.as_ref() else {
                continue;
            };
            let p = event.player_slot.0 as u8;
            ensure(epochs.get(&p) == Some(&event.seat_epoch))?;
            match event.kind {
                b::KernelPlayerEventKind::PlayerJoined => ensure(players.insert(p))?,
                b::KernelPlayerEventKind::PlayerLeft => {
                    ensure(players.remove(&p))?;
                    let epoch = epochs.get_mut(&p).ok_or(Error::Invalid)?;
                    *epoch = epoch.checked_add(1).ok_or(Error::Runtime)?;
                }
            }
        }
        ensure(players.is_empty() || players.contains(&(frame.host_slot.0 as u8)))?;
        let mut seen = BTreeSet::new();
        for input in &frame.inputs {
            ensure(seen.insert(input.player_slot.0))?;
        }
        // A frame has one journal record per cursor. Redelivery belongs in a later
        // frame, where the durable cursor rejects it without applying its effects.
        let mut cursors = BTreeSet::new();
        for command in &frame.commands {
            ensure(cursors.insert(command.cursor))?;
        }
        Ok(())
    }
    pub fn step(&mut self, mut frame: b::KernelFrame) -> Result<b::KernelStepResult> {
        self.validate_frame(&frame)?;
        frame.inputs.sort_by_key(|input| input.player_slot.0);
        frame.commands.sort_by_key(|command| command.cursor);
        self.step_mutating(frame).map_err(|_| Error::Runtime)
    }
    fn input(&mut self, input: &b::KernelInput, budget: &mut Budget) -> Result<bool> {
        let player = input.player_slot.0 as u8;
        self.seat(player, input.seat_epoch)?;
        ensure(
            input.tick <= self.data.tick
                && self.data.tick.saturating_sub(input.tick)
                    <= b::limits::AUTHORITATIVE_HZ as u32 * 2,
        )?;
        if self
            .data
            .last_seq
            .get(&player)
            .is_some_and(|seq| input.seq <= *seq)
        {
            return Err(Error::Stale);
        }
        self.data.last_seq.insert(player, input.seq);
        self.execute(&input.action, &input.values, player, budget, false, None)
    }
    fn execute(
        &mut self,
        id: &str,
        values: &[f64],
        player: u8,
        budget: &mut Budget,
        command: bool,
        rewind_tick: Option<u32>,
    ) -> Result<bool> {
        let action = self.program.action(id)?;
        if *self.program.phase(&self.data.phase)?.mode == b::RuleMode::TurnBased
            && !self.data.finished
            && !super::turns::independent_reaction(action)
        {
            ensure(
                self.data.current_player == Some(player)
                    && self.data.turn_deadline.is_some_and(|t| self.data.tick < t),
            )?;
        }
        ensure(action.trigger == b::ActionDefinitionTrigger::Input)?;
        ensure(action.allowed_roles.iter().any(|r| {
            *r == b::ActionDefinitionAllowedRolesItem::Player
                || (*r == b::ActionDefinitionAllowedRolesItem::Host && player == self.data.host)
        }))?;
        let arguments = decode_arguments(&self.program, action, values, &self.data, player)?;
        let context = Context {
            action_id: action.id.to_string(),
            rewind_tick,
            actor: Some(player),
            input: true,
            arguments,
            iterators: BTreeMap::new(),
            controls: 0,
        };
        Self::run(
            &self.program,
            &mut self.data,
            &self.physics,
            action,
            &context,
            budget,
            command,
        )
    }
    fn command(&mut self, command: &b::KernelCommand, budget: &mut Budget) -> Result<bool> {
        if self.data.command_cursor.checked_add(1) != Some(command.cursor) {
            return Err(Error::Stale);
        }
        self.data.command_cursor = command.cursor;
        if self.data.recent_operations.contains(&command.operation_id) {
            return Err(Error::Stale);
        }
        if self.data.recent_operations.len() == b::limits::RECENT_OPERATION_RECEIPTS {
            self.data.recent_operations.remove(0);
        }
        self.data
            .recent_operations
            .push(command.operation_id.clone());
        ensure(uuid(&command.operation_id))?;
        self.seat(command.player_slot.0 as u8, command.seat_epoch)?;
        if command.expected_revision != self.data.revision {
            return Err(Error::Stale);
        }
        // A public revision acknowledges processing, not the secret-dependent
        // acceptance of an action. Both branches must advance the same counter.
        self.data.revision = self.data.revision.checked_add(1).ok_or(Error::Runtime)?;
        self.execute(
            &command.action,
            &command.values,
            command.player_slot.0 as u8,
            budget,
            true,
            nullable(&command.authorized_rewind_tick).copied(),
        )
    }
    fn step_mutating(&mut self, frame: b::KernelFrame) -> Result<b::KernelStepResult> {
        self.data.tick = frame.tick;
        let mut budget = Budget::new();
        let mut outcomes = Vec::with_capacity(36);
        let mut event_outcomes = Vec::with_capacity(8);
        for event in &frame.events {
            let old = self.data.clone();
            let (result, kind, player, epoch) = match event.as_ref() {
                b::KernelEvent::KernelPlayerEvent(event) => (
                    self.player_event(event, &mut budget),
                    match event.kind {
                        b::KernelPlayerEventKind::PlayerJoined => {
                            b::KernelEventOutcomeKind::PlayerJoined
                        }
                        b::KernelPlayerEventKind::PlayerLeft => {
                            b::KernelEventOutcomeKind::PlayerLeft
                        }
                    },
                    event.player_slot.clone(),
                    event.seat_epoch,
                ),
                b::KernelEvent::KernelTurnTimeout(event) => (
                    super::turns::timeout(&self.program, &mut self.data, event),
                    b::KernelEventOutcomeKind::TurnTimeout,
                    event.player_slot.clone(),
                    event.seat_epoch,
                ),
            };
            let (accepted, code) = match result {
                Ok(()) => {
                    if matches!(event.as_ref(), b::KernelEvent::KernelPlayerEvent(_)) {
                        super::turns::revision(&mut self.data)?;
                    }
                    (true, None)
                }
                Err(Error::Runtime | Error::Budget) => return Err(Error::Runtime),
                Err(e) => {
                    self.data = old;
                    (false, Some(e.code()))
                }
            };
            event_outcomes.push(Box::new(b::KernelEventOutcome {
                kind,
                player_slot: player,
                seat_epoch: epoch,
                accepted,
                code: null(code.map(Box::new)),
            }));
        }
        if self.data.players.contains(&(frame.host_slot.0 as u8)) {
            self.data.host = frame.host_slot.0 as u8;
        } else if !self.data.players.contains(&self.data.host) {
            if let Some(player) = self.data.players.iter().next() {
                self.data.host = *player;
            }
        }
        self.physics.sync(&self.program, &self.data)?;
        self.physics.refresh_contacts();
        self.enter_phase(&mut budget)?;
        self.round_events(&mut budget)?;
        for input in &frame.inputs {
            let result = self.input(input, &mut budget);
            if matches!(result, Err(Error::Runtime | Error::Budget)) {
                return Err(Error::Runtime);
            }
            outcomes.push(outcome(
                input.player_slot.0 as u8,
                input.seat_epoch,
                Some(input.seq),
                None,
                None,
                result,
            ));
        }
        for command in &frame.commands {
            let result = self.command(command, &mut budget);
            if matches!(result, Err(Error::Runtime | Error::Budget)) {
                return Err(Error::Runtime);
            }
            outcomes.push(outcome(
                command.player_slot.0 as u8,
                command.seat_epoch,
                None,
                Some(command.cursor),
                Some(command.operation_id.clone()),
                result,
            ));
        }
        self.physics.sync(&self.program, &self.data)?;
        self.physics.advance();
        self.physics.read(&self.program, &mut self.data)?;
        // Os contatos da física agora são das poses atuais: até aqui, um `transform` (da regra de
        // tick anterior ou de uma entrada deste) deixava a entidade fora dos contatos medidos.
        self.data.contacts_measured();
        self.automatic(b::ActionDefinitionTrigger::Tick, None, &mut budget)?;
        {
            let mut e = Evaluator {
                program: &self.program,
                data: &mut self.data,
                contacts: &self.physics,
                budget: &mut budget,
                effects: 0,
                command: false,
            };
            e.transition()?;
        }
        if let Some(next) = self.data.next_phase.take() {
            super::turns::revision(&mut self.data)?;
            self.data.phase = next;
            self.data.phase_started = self.data.tick;
            self.data.phase_pending = true;
            self.prepare_turn()?;
        }
        self.physics.sync(&self.program, &self.data)?;
        self.physics.refresh_contacts();
        self.program.validate_data(&self.data)?;
        self.physics.remember(&self.program, &self.data);
        let result = projection::step(&self.program, &self.data, outcomes, event_outcomes)?;
        self.data.pending.clear();
        self.data.diagnostics.clear();
        Ok(result)
    }
    pub fn checkpoint(&self) -> Result<Vec<u8>> {
        ensure(self.data.private_rng.is_some())?;
        self.program.validate_data(&self.data)?;
        self.physics.validate(&self.program, &self.data)?;
        let snapshot = Snapshot {
            version: 1,
            canonical: self.program.canonical.as_str(),
            rules_hash: self.program.hash.as_str(),
            kernel_hash: self.kernel_hash.as_str(),
            simulation_id: self.simulation_id.as_str(),
            data: &self.data,
            physics: &self.physics,
        };
        let mut buffer = vec![0u8; b::ABI_BUFFER_BYTES - 44];
        let body = postcard::to_slice(&snapshot, &mut buffer).map_err(|_| Error::Runtime)?;
        let mut out = Vec::with_capacity(body.len() + 44);
        out.extend_from_slice(b"SZMPCHK1");
        out.extend_from_slice(&(body.len() as u32).to_le_bytes());
        out.extend_from_slice(&canonical::checkpoint_tag(&self.checkpoint_key, body)?);
        out.extend_from_slice(body);
        Ok(out)
    }
    pub fn restore(&mut self, bytes: &[u8]) -> Result<()> {
        ensure(
            bytes.len() >= 44 && bytes.len() <= b::ABI_BUFFER_BYTES && &bytes[..8] == b"SZMPCHK1",
        )?;
        let length =
            u32::from_le_bytes(bytes[8..12].try_into().map_err(|_| Error::Invalid)?) as usize;
        ensure(length == bytes.len() - 44)?;
        canonical::verify_checkpoint_tag(&self.checkpoint_key, &bytes[44..], &bytes[12..44])?;
        let (snapshot, remainder): (Snapshot<Data, World, String>, &[u8]) =
            postcard::take_from_bytes(&bytes[44..]).map_err(|_| Error::Invalid)?;
        ensure(
            remainder.is_empty()
                && snapshot.version == 1
                && snapshot.rules_hash == self.program.hash
                && snapshot.kernel_hash == self.kernel_hash
                && snapshot.simulation_id == self.simulation_id
                && snapshot.canonical == self.program.canonical,
        )?;
        self.program
            .validate_data(&snapshot.data)
            .map_err(|_| Error::Invalid)?;
        ensure(snapshot.data.private_rng.is_some())?;
        snapshot
            .physics
            .validate(&self.program, &snapshot.data)
            .map_err(|_| Error::Invalid)?;
        let mut physics = snapshot.physics;
        physics.refresh_contacts();
        self.data = snapshot.data;
        self.physics = physics;
        Ok(())
    }
}
