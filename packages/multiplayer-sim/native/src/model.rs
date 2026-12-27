use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
    rng::Rng,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub struct Handle {
    pub id: u32,
    pub generation: u32,
}
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum Atom {
    Number(f64),
    Boolean(bool),
    Choice(u8),
    Entity(Handle),
    Player(u8),
}
impl Atom {
    pub fn from_shared(value: &b::SharedValue) -> Self {
        match value {
            b::SharedValue::Number(v) => Self::Number(*v),
            b::SharedValue::Boolean(v) => Self::Boolean(*v),
            b::SharedValue::ChoiceValue(v) => Self::Choice(v.id as u8),
            b::SharedValue::EntityReferenceValue(v) => Self::Entity(Handle {
                id: v.entity_id,
                generation: v.generation,
            }),
            b::SharedValue::PlayerReferenceValue(v) => Self::Player(v.slot.0 as u8),
        }
    }
    pub fn shared(&self) -> b::SharedValue {
        match self {
            Self::Number(v) => b::SharedValue::Number(*v),
            Self::Boolean(v) => b::SharedValue::Boolean(*v),
            Self::Choice(id) => b::SharedValue::ChoiceValue(Box::new(b::ChoiceValue {
                kind: b::ChoiceValueKind::Choice,
                id: *id as u32,
            })),
            Self::Entity(h) => {
                b::SharedValue::EntityReferenceValue(Box::new(b::EntityReferenceValue {
                    kind: b::EntityReferenceValueKind::EntityRef,
                    entity_id: h.id,
                    generation: h.generation,
                }))
            }
            Self::Player(slot) => {
                b::SharedValue::PlayerReferenceValue(Box::new(b::PlayerReferenceValue {
                    kind: b::PlayerReferenceValueKind::PlayerRef,
                    slot: Box::new(b::PlayerSlot(*slot as u32)),
                }))
            }
        }
    }
    pub fn number(&self) -> Result<f64> {
        if let Self::Number(v) = self {
            Ok(*v)
        } else {
            Err(Error::Invalid)
        }
    }
    pub fn boolean(&self) -> Result<bool> {
        if let Self::Boolean(v) = self {
            Ok(*v)
        } else {
            Err(Error::Invalid)
        }
    }
    pub fn player(&self) -> Result<u8> {
        if let Self::Player(v) = self {
            ensure((1..=4).contains(v))?;
            Ok(*v)
        } else {
            Err(Error::Invalid)
        }
    }
}
pub fn finite(value: f64) -> Result<f64> {
    if value.is_finite() && value.abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64 {
        Ok(if value == 0.0 { 0.0 } else { value })
    } else {
        Err(Error::Invalid)
    }
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Entity {
    pub transform_epoch: u32,
    /// O `transform_epoch` da entidade na última vez em que a física mediu os contatos (o
    /// `detect_collisions` de um passo). Diferente de `transform_epoch`, a entidade foi teleportada
    /// depois da medição: os contatos guardados são da pose antiga e não valem para ela.
    pub measured_epoch: u32,
    pub handle: Handle,
    pub definition: String,
    pub owner: Option<u8>,
    pub binding: bool,
    pub position: [f64; 3],
    pub rotation: [f64; 4],
    pub velocity: [f64; 3],
    pub angular_velocity: [f64; 3],
    pub fields: BTreeMap<String, Atom>,
    /// O último controle de um corpo de peças (`tile-platformer`); `None` nos outros controles.
    pub tile_input: Option<TileInput>,
}
/// O controle de um corpo de peças (as peças da campanha na MP-35, 27/12/2026): andar (-1 a 1),
/// cima/baixo (-1 a 1, para cima positivo) e correr (0 ou 1) nos eixos, e o pulo SEGURADO. O passo
/// do resolvedor (`tiles2d.rs`) lê o controle a cada passo de física e mede ali o aperto (a borda do
/// pulo segurado), o buffer e o corte do pulo, como a campanha lê as teclas a cada passo fixo.
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
pub struct TileInput {
    pub axes: [f64; 3],
    pub jump: bool,
}
impl TileInput {
    pub fn new(axes: [f64; 3], jump: bool) -> Result<Self> {
        let input = Self { axes, jump };
        input.validate()?;
        Ok(input)
    }
    pub fn validate(&self) -> Result<()> {
        ensure(
            self.axes[0].is_finite()
                && self.axes[0].abs() <= 1.0
                && self.axes[1].is_finite()
                && self.axes[1].abs() <= 1.0
                && (self.axes[2] == 0.0 || self.axes[2] == 1.0),
        )
    }
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Slot {
    pub id: u32,
    pub generation: u32,
    pub exhausted: bool,
    pub reserved_owner: Option<u8>,
    pub entity: Option<Entity>,
}
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub enum EventKind {
    Spawn,
    Despawn,
    Score,
    Turn,
    Objective,
    Reaction,
    Result,
    SharedValue,
    PlayerJoined,
    PlayerLeft,
    Phase,
    Ownership,
    Team,
    Round,
    Teleport,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Event {
    pub tick: u32,
    pub serial: u32,
    pub recipient: Option<u8>,
    pub seat_epoch: Option<u32>,
    pub kind: EventKind,
    pub subject: Option<String>,
    pub entity: Option<Handle>,
    pub value: Option<Atom>,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Team {
    pub score: f64,
    pub players: BTreeSet<u8>,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Diagnostic {
    pub action: String,
    pub code: b::KernelErrorCode,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Data {
    pub tick: u32,
    pub revision: u32,
    pub phase: String,
    pub next_phase: Option<String>,
    pub phase_started: u32,
    pub phase_pending: bool,
    pub current_player: Option<u8>,
    pub turn_deadline: Option<u32>,
    pub round: u32,
    pub round_ready: bool,
    pub round_started_pending: Option<u32>,
    pub round_ended_pending: bool,
    pub last_round_transition: Option<u32>,
    pub finished: bool,
    pub winner: Option<u8>,
    pub winner_seat_epoch: Option<u32>,
    pub join_window_through: Option<u32>,
    pub public_rng: Rng,
    pub private_rng: Option<Rng>,
    pub players: BTreeSet<u8>,
    pub host: u8,
    pub slots: Vec<Slot>,
    pub globals: BTreeMap<String, Atom>,
    pub teams: BTreeMap<String, Team>,
    pub objectives: BTreeMap<String, f64>,
    pub command_cursor: u32,
    pub seat_epochs: BTreeMap<u8, u32>,
    pub last_seq: BTreeMap<u8, u32>,
    pub shot_ticks: BTreeMap<String, u32>,
    pub recent_operations: Vec<String>,
    pub effect_serial: u32,
    pub private_serials: BTreeMap<u8, u32>,
    pub pending: Vec<Event>,
    pub reported_actions: BTreeSet<String>,
    pub diagnostics: Vec<Diagnostic>,
}
impl Data {
    pub fn entity(&self, id: u32) -> Option<&Entity> {
        self.slots
            .iter()
            .find(|s| s.id == id)
            .and_then(|s| s.entity.as_ref())
    }
    pub fn entity_mut(&mut self, id: u32) -> Result<&mut Entity> {
        self.slots
            .iter_mut()
            .find(|s| s.id == id)
            .and_then(|s| s.entity.as_mut())
            .ok_or(Error::Invalid)
    }
    pub fn resolve(&self, h: Handle) -> Option<&Entity> {
        self.entity(h.id)
            .filter(|e| e.handle.generation == h.generation)
    }
    /// A física acabou de medir os contatos com as poses atuais (depois de `sync`): toda
    /// entidade viva passa a ter contatos válidos para o `transform_epoch` que tem agora.
    pub fn contacts_measured(&mut self) {
        for e in self.slots.iter_mut().filter_map(|s| s.entity.as_mut()) {
            e.measured_epoch = e.transform_epoch;
        }
    }
    /// Os contatos da última medição valem para esta entidade: ela existe e não foi teleportada
    /// depois dela. Uma entidade teleportada só volta a encostar em algo depois da próxima medição.
    pub fn contacts_current(&self, h: Handle) -> bool {
        self.resolve(h)
            .is_some_and(|e| e.measured_epoch == e.transform_epoch)
    }
    pub fn emit(
        &mut self,
        kind: EventKind,
        recipient: Option<u8>,
        subject: Option<String>,
        entity: Option<Handle>,
        value: Option<Atom>,
    ) -> Result<()> {
        if self.pending.len() >= b::limits::MAX_EFFECTS_PER_TICK {
            return Err(Error::Runtime);
        }
        let serial = if let Some(p) = recipient {
            let n = self.private_serials.entry(p).or_default();
            *n = n.checked_add(1).ok_or(Error::Runtime)?;
            *n
        } else {
            self.effect_serial = self.effect_serial.checked_add(1).ok_or(Error::Runtime)?;
            self.effect_serial
        };
        let seat_epoch = recipient
            .map(|p| self.seat_epochs.get(&p).copied().ok_or(Error::Invalid))
            .transpose()?;
        self.pending.push(Event {
            tick: self.tick,
            serial,
            recipient,
            seat_epoch,
            kind,
            subject,
            entity,
            value,
        });
        Ok(())
    }
}
