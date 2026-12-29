//! Estado completo do Rapier, com handles próprios preservados nos checkpoints.
use super::bindings_generated::limits;
use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
    model::{Data, EventKind, Handle},
    program::Program,
    rules::Contacts,
    tiles2d::{cell_of, Aabb, ActorKind, Harm, TileActor, TileBody, TileWorld},
};
use rapier2d::prelude::*;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Serialize, Deserialize)]
pub struct World2D {
    pub history: super::rewind::History,
    pub physics: PhysicsWorld,
    pub entities: BTreeMap<u32, RigidBodyHandle>,
    pub contacts: BTreeSet<(Handle, Handle)>,
    pub grounded: BTreeSet<Handle>,
    /// Corpos de peças (`tile-platformer`, `tiles2d.rs`): a pose deles é decidida aqui, em f64.
    pub tiles: BTreeMap<u32, TileBody>,
    /// Os contatos dos corpos de peças com as peças do mapa no último `advance` (MP-35, peças da
    /// campanha): com uma caixa sólida, só a cabeçada (a célula que ele bateu subindo); com uma
    /// zona (água, escada, plataforma de passar por baixo, espinhos), a célula do CENTRO dele, como
    /// a campanha lê a peça do herói. Valem no lugar dos contatos do Rapier com essas peças.
    pub tile_contacts: BTreeSet<(Handle, Handle)>,
    /// As entidades que são peças do mapa para os corpos de peças (as caixas sólidas paradas e as
    /// zonas) e os inimigos da campanha (MP-35, parte 2: o encostão é o do passo, não o do Rapier),
    /// refeitas a cada `sync`; guardadas para o `refresh_contacts` depois de um restore.
    pub tile_pieces: BTreeSet<Handle>,
    /// As caixas sólidas paradas (corpos estáticos não-sensores), refeitas a cada `sync`, e a
    /// entidade de cada uma (na mesma ordem).
    #[serde(skip)]
    solids: Vec<Aabb>,
    #[serde(skip)]
    solid_handles: Vec<Handle>,
    /// As zonas das peças (`tile-one-way`, `tile-water`, `tile-ladder`, `tile-zone`), na pose de
    /// cada uma, com a entidade; e as caixas de cada tipo para o resolvedor.
    #[serde(skip)]
    zones: Vec<(Handle, Aabb)>,
    #[serde(skip)]
    one_way: Vec<Aabb>,
    #[serde(skip)]
    water: Vec<Aabb>,
    #[serde(skip)]
    ladder: Vec<Aabb>,
    /// As caixas cinemáticas não-sensoras (a plataforma), relativas à pose do corpo no `sync`.
    #[serde(skip)]
    movers: Vec<(RigidBodyHandle, Aabb)>,
    /// Os inimigos da campanha (MP-35, parte 2) neste avanço, na ordem das entidades: refeitos dos
    /// campos a cada `sync` e escritos de volta no `read` (os campos são o estado deles).
    #[serde(skip)]
    actors: Vec<TileActor>,
    /// O tick do `sync` (o pisca do dano conta em ticks) e os passos da fase antes dele (o relógio
    /// dos inimigos de caminho, o `timer` da campanha, que começa com a fase).
    #[serde(skip)]
    tick: u32,
    #[serde(skip)]
    phase_steps: f64,
}
fn pair(a: Handle, b: Handle) -> (Handle, Handle) {
    if a < b {
        (a, b)
    } else {
        (b, a)
    }
}

impl World2D {
    pub fn new() -> Self {
        let mut physics = PhysicsWorld::new();
        physics.bodies = RigidBodySet::with_capacity(limits::MAX_ENTITIES);
        physics.colliders = ColliderSet::with_capacity(limits::MAX_COLLIDERS);
        physics.integration_parameters.dt = 1.0 / limits::PHYSICS_HZ as f32;
        Self {
            history: super::rewind::History::default(),
            physics,
            entities: BTreeMap::new(),
            contacts: BTreeSet::new(),
            grounded: BTreeSet::new(),
            tiles: BTreeMap::new(),
            tile_contacts: BTreeSet::new(),
            tile_pieces: BTreeSet::new(),
            solids: Vec::new(),
            solid_handles: Vec::new(),
            zones: Vec::new(),
            one_way: Vec::new(),
            water: Vec::new(),
            ladder: Vec::new(),
            movers: Vec::new(),
            actors: Vec::new(),
            tick: 0,
            phase_steps: 0.0,
        }
    }

    fn translation(&self, handle: RigidBodyHandle) -> Option<[f64; 2]> {
        let p = self.physics.bodies.get(handle)?.translation();
        Some([p.x as f64, p.y as f64])
    }
    pub fn advance(&mut self) {
        // Os contatos das peças valem para os dois passos do tick (a campanha lê a cada passo).
        let mut touched = BTreeSet::new();
        for substep in 0..limits::PHYSICS_SUBSTEPS {
            // A ordem da campanha: o herói anda e bate nas peças, depois os inimigos andam e
            // encostam nele, depois o cenário anda e leva quem está em cima dele.
            let mut riders = Vec::new();
            if !self.tiles.is_empty() || !self.actors.is_empty() {
                let movers = self
                    .movers
                    .iter()
                    .map(|(h, local)| local.moved(self.translation(*h).unwrap_or([0.0, 0.0])))
                    .collect::<Vec<_>>();
                let world = TileWorld {
                    solids: &self.solids,
                    one_way: &self.one_way,
                    water: &self.water,
                    ladder: &self.ladder,
                    movers: &movers,
                };
                for (id, tile) in self.tiles.iter_mut() {
                    let outcome = tile.step(&world);
                    if let Some(index) = outcome.landed {
                        riders.push((*id, self.movers[index].0));
                    }
                    if let Some(cell) = outcome.bump {
                        for (index, solid) in self.solids.iter().enumerate() {
                            if solid.contains(cell) {
                                touched.insert(pair(tile.handle, self.solid_handles[index]));
                            }
                        }
                    }
                    let here = cell_of(tile.position);
                    for (handle, zone) in &self.zones {
                        if zone.contains(here) {
                            touched.insert(pair(tile.handle, *handle));
                        }
                    }
                }
                // Os inimigos andam e encostam nos heróis no MESMO passo (a pisada, o quique e o
                // dano saem aqui, como na campanha). O relógio da fase deste passo é o `timer`.
                let clock = (self.phase_steps + substep as f64 + 1.0) * super::tiles2d::DT;
                let tick = self.tick as f64;
                for actor in self.actors.iter_mut() {
                    if actor.defeated {
                        continue;
                    }
                    actor.step(&world, clock);
                    if actor.defeated {
                        continue;
                    }
                    for tile in self.tiles.values_mut() {
                        if actor.touch(tile, tick) {
                            touched.insert(pair(tile.handle, actor.handle));
                            if actor.defeated {
                                break;
                            }
                        }
                    }
                }
                for (id, tile) in self.tiles.iter() {
                    if let Some(body) = self
                        .entities
                        .get(id)
                        .and_then(|h| self.physics.bodies.get_mut(*h))
                    {
                        body.set_translation(
                            Vector::new(tile.position[0] as f32, tile.position[1] as f32),
                            true,
                        );
                    }
                }
                for actor in self.actors.iter() {
                    if let Some(body) = self
                        .entities
                        .get(&actor.handle.id)
                        .and_then(|h| self.physics.bodies.get_mut(*h))
                    {
                        body.set_translation(
                            Vector::new(actor.position[0] as f32, actor.position[1] as f32),
                            true,
                        );
                    }
                }
            }
            let before = riders
                .iter()
                .map(|(_, h)| self.translation(*h))
                .collect::<Vec<_>>();
            self.physics.step();
            for ((id, mover), before) in riders.iter().zip(before) {
                let (Some(before), Some(after)) = (before, self.translation(*mover)) else {
                    continue;
                };
                if let Some(tile) = self.tiles.get_mut(id) {
                    tile.position[0] += after[0] - before[0];
                    tile.position[1] += after[1] - before[1];
                    if let Some(body) = self
                        .entities
                        .get(id)
                        .and_then(|h| self.physics.bodies.get_mut(*h))
                    {
                        body.set_translation(
                            Vector::new(tile.position[0] as f32, tile.position[1] as f32),
                            true,
                        );
                    }
                }
            }
        }
        self.tile_contacts = touched;
        self.refresh_contacts();
    }
    fn handle(&self, collider: ColliderHandle) -> Option<Handle> {
        let body = self.physics.colliders.get(collider)?.parent()?;
        let raw = self.physics.bodies.get(body)?.user_data;
        let id = raw as u32;
        let generation = (raw >> 32) as u32;
        if id > 0 && generation > 0 {
            Some(Handle { id, generation })
        } else {
            None
        }
    }
    pub fn refresh_contacts(&mut self) {
        let mut contacts = BTreeSet::new();
        let mut grounded = BTreeSet::new();
        for pair in self.physics.narrow_phase.contact_pairs() {
            if !pair.has_any_active_contact() {
                continue;
            }
            if let (Some(a), Some(b)) = (self.handle(pair.collider1), self.handle(pair.collider2)) {
                contacts.insert(if a < b { (a, b) } else { (b, a) });
                for manifold in pair.manifolds() {
                    if manifold.data.normal.y < -0.5 {
                        grounded.insert(a);
                    }
                    if manifold.data.normal.y > 0.5 {
                        grounded.insert(b);
                    }
                }
            }
        }
        for (a, b, intersecting) in self.physics.narrow_phase.intersection_pairs() {
            if intersecting {
                if let (Some(a), Some(b)) = (self.handle(a), self.handle(b)) {
                    contacts.insert(if a < b { (a, b) } else { (b, a) });
                }
            }
        }
        // Um corpo de peças encosta nas peças do mapa só como a campanha lê (a cabeçada numa caixa
        // sólida, o centro numa zona): os contatos do Rapier com elas saem e entram os do resolvedor.
        if !self.tiles.is_empty() {
            let tiles = self.tiles.values().map(|t| t.handle).collect::<BTreeSet<_>>();
            let pieces = &self.tile_pieces;
            contacts.retain(|(a, b)| {
                !((tiles.contains(a) && pieces.contains(b)) || (tiles.contains(b) && pieces.contains(a)))
            });
            contacts.extend(self.tile_contacts.iter().copied());
        }
        // O chão de um corpo de peças é o do resolvedor dele, não a normal de um contato do Rapier.
        for tile in self.tiles.values() {
            grounded.remove(&tile.handle);
            if tile.on_ground {
                grounded.insert(tile.handle);
            }
        }
        self.contacts = contacts;
        self.grounded = grounded;
    }
    pub fn sync(&mut self, program: &Program, data: &Data) -> Result<()> {
        let removed = self
            .entities
            .iter()
            .filter(|(id, handle)| {
                data.entity(**id).is_none_or(|e| {
                    self.physics.bodies.get(**handle).is_none_or(|b| {
                        b.user_data != (e.handle.id as u128 | ((e.handle.generation as u128) << 32))
                    })
                })
            })
            .map(|(id, h)| (*id, *h))
            .collect::<Vec<_>>();
        for (id, h) in removed {
            self.physics.bodies.remove(
                h,
                &mut self.physics.islands,
                &mut self.physics.colliders,
                &mut self.physics.impulse_joints,
                &mut self.physics.multibody_joints,
                &mut self.physics.soft_bodies,
                true,
            );
            self.entities.remove(&id);
        }
        self.tiles
            .retain(|id, tile| data.entity(*id).is_some_and(|e| e.handle == tile.handle));
        self.solids.clear();
        self.solid_handles.clear();
        self.zones.clear();
        self.one_way.clear();
        self.water.clear();
        self.ladder.clear();
        self.movers.clear();
        self.tile_pieces.clear();
        self.actors.clear();
        self.tick = data.tick;
        self.phase_steps = data
            .tick
            .saturating_sub(data.phase_started)
            .saturating_sub(1) as f64
            * limits::PHYSICS_SUBSTEPS as f64;
        // Só as regras com corpo de peças pagam a conta das caixas.
        let tile_rules = program
            .rules
            .entities
            .iter()
            .any(|d| d.controller == b::EntityDefinitionController::TilePlatformer);
        for e in data.slots.iter().filter_map(|s| s.entity.as_ref()) {
            let d = program.definition(&e.definition)?;
            if d.body_kind == b::EntityDefinitionBodyKind::None {
                continue;
            }
            let tile = d.controller == b::EntityDefinitionController::TilePlatformer;
            // O inimigo da campanha também anda pelo passo do `tiles2d.rs`; o Rapier só o leva à
            // pose de cada passo.
            let actor = ActorKind::of(d.controller);
            let posed = tile || actor.is_some();
            let position = Vector::new(e.position[0] as f32, e.position[1] as f32);
            let velocity = if posed {
                Vector::new(0.0, 0.0)
            } else {
                Vector::new(e.velocity[0] as f32, e.velocity[1] as f32)
            };
            if let Some(handle) = self.entities.get(&e.handle.id) {
                let body = self.physics.bodies.get_mut(*handle).ok_or(Error::Invalid)?;
                body.set_translation(position, true);
                body.set_linvel(velocity, true);
                body.set_rotation(
                    Rotation::from_angle(
                        2.0 * libm::atan2f(e.rotation[2] as f32, e.rotation[3] as f32),
                    ),
                    true,
                );
                body.set_angvel(e.angular_velocity[2] as f32, true);
            } else {
                ensure(
                    self.physics.bodies.len() < limits::MAX_ENTITIES
                        && self.physics.colliders.len() + d.colliders.len()
                            <= limits::MAX_COLLIDERS,
                )?;
                let body = match d.body_kind {
                    b::EntityDefinitionBodyKind::Static => RigidBodyBuilder::fixed(),
                    // O corpo de peças anda pelo resolvedor (`tiles2d.rs`); o Rapier só o leva
                    // à pose de cada passo, para os sensores e os contatos.
                    b::EntityDefinitionBodyKind::Kinematic if posed => {
                        RigidBodyBuilder::kinematic_position_based()
                    }
                    b::EntityDefinitionBodyKind::Kinematic => {
                        RigidBodyBuilder::kinematic_velocity_based()
                    }
                    b::EntityDefinitionBodyKind::Dynamic => RigidBodyBuilder::dynamic(),
                    _ => return Err(Error::Invalid),
                };
                let angle = 2.0 * libm::atan2f(e.rotation[2] as f32, e.rotation[3] as f32);
                let body = body
                    .translation(position)
                    .rotation(angle)
                    .linvel(velocity)
                    .gravity_scale(if posed {
                        0.0
                    } else {
                        d.physics.gravity_scale as f32
                    })
                    .linear_damping(d.physics.linear_damping as f32)
                    .angular_damping(d.physics.angular_damping as f32)
                    .ccd_enabled(true)
                    .user_data(e.handle.id as u128 | ((e.handle.generation as u128) << 32));
                let body = if actor.is_some()
                    || matches!(
                        d.controller,
                        b::EntityDefinitionController::Platformer
                            | b::EntityDefinitionController::TopDown
                            | b::EntityDefinitionController::TilePlatformer
                    )
                {
                    body.lock_rotations()
                } else {
                    body
                };
                let handle = self.physics.bodies.insert(body);
                for attachment in &d.colliders {
                    let angle = 2.0
                        * libm::atan2f(
                            attachment.rotation[2] as f32,
                            attachment.rotation[3] as f32,
                        );
                    let pose = Pose::from_parts(
                        Vector::new(attachment.position[0] as f32, attachment.position[1] as f32),
                        Rotation::from_angle(angle),
                    );
                    let collider =
                        super::collision_assets::collider2d(program, &attachment.asset_id)?
                            .position(pose)
                            .sensor(d.physics.sensor)
                            .friction(d.physics.friction as f32)
                            .restitution(d.physics.restitution as f32);
                    // Cinemático contra estático e contra cinemático: sem isto o Rapier não mede o
                    // corpo de peças nos sensores (moeda, saída, espinhos) nem na plataforma.
                    let collider = if tile {
                        collider.active_collision_types(ActiveCollisionTypes::all())
                    } else {
                        collider
                    };
                    self.physics.colliders.insert_with_parent(
                        collider,
                        handle,
                        &mut self.physics.bodies,
                    );
                }
                self.entities.insert(e.handle.id, handle);
            }
            if tile {
                let box_half = tile_half(program, d)?;
                let state = self.tiles.entry(e.handle.id).or_insert(TileBody {
                    handle: e.handle,
                    position: [0.0, 0.0],
                    velocity: [0.0, 0.0],
                    half: box_half,
                    gravity: 0.0,
                    fall: 0.0,
                    walk: 0.0,
                    jump: 0.0,
                    on_ground: false,
                    coyote: 0.0,
                    buffer: 0.0,
                    held: false,
                    input: super::model::TileInput::default(),
                    harm: None,
                });
                state.position = [e.position[0], e.position[1]];
                state.velocity = [e.velocity[0], e.velocity[1]];
                state.half = box_half;
                state.gravity = super::tiles2d::GRAVITY * d.physics.gravity_scale;
                state.fall = d.physics.max_speed;
                state.walk = d.physics.move_speed;
                state.jump = d.physics.jump_speed;
                state.input = e.tile_input.unwrap_or_default();
                state.harm = Harm::read(&e.fields);
            } else if let Some(kind) = actor {
                self.actors.push(TileActor::read(
                    kind,
                    e.handle,
                    tile_half(program, d)?,
                    e.position,
                    e.velocity,
                    &e.fields,
                )?);
                self.tile_pieces.insert(e.handle);
            } else if tile_rules
                && matches!(
                    d.body_kind,
                    b::EntityDefinitionBodyKind::Static | b::EntityDefinitionBodyKind::Kinematic
                )
            {
                let zone = is_tile_zone(d.controller);
                let solid = !zone && !d.physics.sensor;
                if zone || solid {
                    let handle = *self.entities.get(&e.handle.id).ok_or(Error::Invalid)?;
                    for attachment in &d.colliders {
                        let Some(local) = box_bounds(program, e, attachment)? else {
                            continue;
                        };
                        let placed = local.moved([e.position[0], e.position[1]]);
                        match d.controller {
                            b::EntityDefinitionController::TileOneWay => self.one_way.push(placed),
                            b::EntityDefinitionController::TileWater => self.water.push(placed),
                            b::EntityDefinitionController::TileLadder => self.ladder.push(placed),
                            _ => {}
                        }
                        if zone {
                            self.zones.push((e.handle, placed));
                        } else if d.body_kind == b::EntityDefinitionBodyKind::Static {
                            self.solids.push(placed);
                            self.solid_handles.push(e.handle);
                        } else {
                            self.movers.push((handle, local));
                        }
                    }
                    if zone || d.body_kind == b::EntityDefinitionBodyKind::Static {
                        self.tile_pieces.insert(e.handle);
                    }
                }
            }
        }
        Ok(())
    }
    pub fn read(&mut self, program: &Program, data: &mut Data) -> Result<()> {
        // O herói que voltou ao ponto de retorno no passo (teletransporte) e o inimigo que saiu do
        // mundo (derrotado ou caído), avisados depois da leitura.
        let mut teleported = Vec::new();
        let mut defeated = Vec::new();
        for slot in &mut data.slots {
            if let Some(e) = &mut slot.entity {
                if let Some(tile) = self.tiles.get(&e.handle.id) {
                    e.position = [tile.position[0], tile.position[1], 0.0];
                    e.velocity = [tile.velocity[0], tile.velocity[1], 0.0];
                    if let Some(harm) = tile.harm {
                        harm.write(&mut e.fields);
                        if harm.respawned {
                            e.transform_epoch =
                                e.transform_epoch.checked_add(1).ok_or(Error::Runtime)?;
                            teleported.push(e.handle);
                        }
                    }
                } else if let Some(actor) = self.actors.iter().find(|a| a.handle == e.handle) {
                    if actor.defeated {
                        defeated.push(e.handle);
                    } else {
                        e.position = [actor.position[0], actor.position[1], 0.0];
                        e.velocity = actor.velocity();
                        actor.write(&mut e.fields);
                    }
                } else if let Some(handle) = self.entities.get(&e.handle.id) {
                    let body = self.physics.bodies.get_mut(*handle).ok_or(Error::Invalid)?;
                    let d = program.definition(&e.definition)?;
                    let mut velocity = body.linvel();
                    let norm = velocity.length();
                    if norm > d.physics.max_speed as f32 {
                        velocity *= d.physics.max_speed as f32 / norm;
                        body.set_linvel(velocity, false);
                    }
                    let p = body.translation();
                    e.position = [p.x as f64, p.y as f64, 0.0];
                    e.velocity = [velocity.x as f64, velocity.y as f64, 0.0];
                    let angle = body.rotation().angle();
                    e.rotation = [
                        0.0,
                        0.0,
                        libm::sin(angle as f64 / 2.0),
                        libm::cos(angle as f64 / 2.0),
                    ];
                    e.angular_velocity = [0.0, 0.0, body.angvel() as f64];
                } else {
                    for i in 0..2 {
                        e.position[i] += e.velocity[i] / limits::AUTHORITATIVE_HZ as f64;
                    }
                }
            }
        }
        for handle in teleported {
            data.emit(EventKind::Teleport, None, None, Some(handle), None)?;
        }
        // O inimigo derrotado sai do mundo como o `despawn` das regras (a vaga ganha geração nova).
        for handle in defeated {
            let slot = data
                .slots
                .iter_mut()
                .find(|s| s.id == handle.id)
                .ok_or(Error::Invalid)?;
            ensure(slot.entity.as_ref().is_some_and(|e| e.handle == handle))?;
            slot.entity = None;
            if slot.generation == u32::MAX {
                slot.exhausted = true;
            } else {
                slot.generation += 1;
            }
            data.emit(EventKind::Despawn, None, None, Some(handle), None)?;
        }
        program.validate_data(data)
    }
    pub fn validate(&self, program: &Program, data: &Data) -> Result<()> {
        ensure(
            self.physics.bodies.len() == self.entities.len()
                && self.physics.colliders.len() <= limits::MAX_COLLIDERS,
        )?;
        let expected = data
            .slots
            .iter()
            .filter_map(|s| s.entity.as_ref())
            .filter(|e| {
                program
                    .definition(&e.definition)
                    .is_ok_and(|d| d.body_kind != b::EntityDefinitionBodyKind::None)
            })
            .count();
        ensure(expected == self.entities.len())?;
        for (id, tile) in &self.tiles {
            let e = data.entity(*id).ok_or(Error::Invalid)?;
            ensure(
                e.handle == tile.handle
                    && self.entities.contains_key(id)
                    && program.definition(&e.definition)?.controller
                        == b::EntityDefinitionController::TilePlatformer
                    && tile.position.iter().chain(&tile.velocity).all(|v| v.is_finite())
                    && [tile.coyote, tile.buffer, tile.walk, tile.jump]
                        .iter()
                        .all(|v| v.is_finite())
                    && tile.input.validate().is_ok(),
            )?;
        }
        for (id, handle) in &self.entities {
            let e = data.entity(*id).ok_or(Error::Invalid)?;
            let body = self.physics.bodies.get(*handle).ok_or(Error::Invalid)?;
            ensure(
                body.user_data == (e.handle.id as u128 | ((e.handle.generation as u128) << 32))
                    && body.translation().is_finite()
                    && body.linvel().is_finite(),
            )?;
        }
        Ok(())
    }
}
/// As zonas das peças da campanha (MP-35): estáticas, sensoras e de caixas (`Program::validate`).
pub fn is_tile_zone(controller: b::EntityDefinitionController) -> bool {
    matches!(
        controller,
        b::EntityDefinitionController::TileOneWay
            | b::EntityDefinitionController::TileWater
            | b::EntityDefinitionController::TileLadder
            | b::EntityDefinitionController::TileZone
    )
}
/// A caixa (meia largura, meia altura) do corpo de peças: um colisor de caixa no centro, sem giro
/// (`Program::validate` recusa o resto).
fn tile_half(program: &Program, d: &b::EntityDefinition) -> Result<[f64; 2]> {
    let attachment = d.colliders.first().ok_or(Error::Invalid)?;
    match program.asset(&attachment.asset_id)? {
        b::CollisionAsset::BoxCollisionAsset(v) => Ok([v.half_extents[0], v.half_extents[1]]),
        _ => Err(Error::Invalid),
    }
}
/// A caixa alinhada aos eixos de um colisor de caixa, relativa à posição da entidade. Outras formas
/// não são caixas (`Program::validate` só as deixa onde nenhum corpo de peças as encontra).
fn box_bounds(
    program: &Program,
    e: &super::model::Entity,
    attachment: &b::ColliderAttachment,
) -> Result<Option<Aabb>> {
    let b::CollisionAsset::BoxCollisionAsset(v) = program.asset(&attachment.asset_id)? else {
        return Ok(None);
    };
    let body = 2.0 * libm::atan2(e.rotation[2], e.rotation[3]);
    let own = 2.0 * libm::atan2(attachment.rotation[2], attachment.rotation[3]);
    let (sin, cos) = (libm::sin(body), libm::cos(body));
    let center = [
        cos * attachment.position[0] - sin * attachment.position[1],
        sin * attachment.position[0] + cos * attachment.position[1],
    ];
    let (s, c) = (libm::sin(body + own).abs(), libm::cos(body + own).abs());
    let half = [
        c * v.half_extents[0] + s * v.half_extents[1],
        s * v.half_extents[0] + c * v.half_extents[1],
    ];
    Ok(Some(Aabb {
        min: [center[0] - half[0], center[1] - half[1]],
        max: [center[0] + half[0], center[1] + half[1]],
    }))
}
impl Contacts for World2D {
    fn touching(&self, a: Handle, b: Handle) -> bool {
        self.contacts.contains(&if a < b { (a, b) } else { (b, a) })
    }
    fn grounded(&self, a: Handle) -> bool {
        self.grounded.contains(&a)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scene() -> World2D {
        let mut world = World2D::new();
        let (ground, _) = world.physics.insert(
            RigidBodyBuilder::fixed().translation(Vector::new(0.0, -0.1)),
            ColliderBuilder::cuboid(20.0, 0.1),
        );
        world.entities.insert(100, ground);
        for index in 0..4 {
            let (body, _) = world.physics.insert(
                RigidBodyBuilder::dynamic()
                    .translation(Vector::new(0.0, 0.5 + index as f32 * 1.01))
                    .ccd_enabled(true),
                ColliderBuilder::ball(0.5).restitution(0.4),
            );
            world.entities.insert(index + 1, body);
        }
        world
    }

    #[test]
    fn checkpoint_keeps_contact_warmstarts_and_handles_over_ten_thousand_ticks() {
        let mut original = scene();
        for _ in 0..15 {
            original.advance();
        }
        assert!(original
            .physics
            .narrow_phase
            .contact_pairs()
            .next()
            .is_some());
        let checkpoint = postcard::to_allocvec(&original).unwrap();
        let (mut restored, remainder): (World2D, &[u8]) =
            postcard::take_from_bytes(&checkpoint).unwrap();
        assert!(remainder.is_empty());
        for tick in 15..10_000 {
            // Mantém contato ativo e testa também a atualização de velocidades depois do restore.
            if tick % 97 == 0 {
                for entity in [1, 2, 3, 4] {
                    let speed = if tick % 194 == 0 { 0.15 } else { -0.15 };
                    original.physics.bodies[original.entities[&entity]]
                        .set_linvel(Vector::new(speed, 0.0), true);
                    restored.physics.bodies[restored.entities[&entity]]
                        .set_linvel(Vector::new(speed, 0.0), true);
                }
            }
            original.advance();
            restored.advance();
            for (id, handle) in &original.entities {
                let a = &original.physics.bodies[*handle];
                let b = &restored.physics.bodies[restored.entities[id]];
                assert_eq!(a.position(), b.position(), "tick {tick}, entity {id}");
                assert_eq!(a.linvel(), b.linvel(), "tick {tick}, entity {id}");
                assert_eq!(a.angvel(), b.angvel(), "tick {tick}, entity {id}");
            }
        }
        assert_eq!(
            postcard::to_allocvec(&original).unwrap(),
            postcard::to_allocvec(&restored).unwrap()
        );
    }
}
