//! A clock is an admitted journal event, never a host clock read from inside WASM.
use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
    model::{Atom, Data, Entity, EventKind, TileInput},
    program::{nullable, Program},
};
/// Fixed reactions do not play a turn, mutate game fields or consume a random stream.
pub fn independent_reaction(action: &b::ActionDefinition) -> bool {
    matches!(action.condition.as_ref(),b::RuleExpression::LiteralExpression(v) if matches!(v.value.as_ref(),b::SharedValue::Boolean(true)))
        && !action.effects.is_empty()
        && action
            .effects
            .iter()
            .all(|effect| matches!(effect.as_ref(), b::RuleEffect::ReactionEffect(_)))
}
pub fn revision(data: &mut Data) -> Result<()> {
    if data.tick > 0 {
        data.revision = data.revision.checked_add(1).ok_or(Error::Runtime)?;
    }
    Ok(())
}
/// Solta o controle de uma entidade: a mesma entrada neutra que a soltura da seta mandaria (eixos
/// zero, sem pulo). O andar para e o que é da física (a queda, o pulo no ar) continua. Só age no que
/// a entrada `control` move (`controllers::takes_control`).
fn release_entity(program: &Program, entity: &mut Entity) -> Result<()> {
    let definition = program.definition(&entity.definition)?;
    if !super::controllers::takes_control(definition.controller) {
        return Ok(());
    }
    // O corpo de peças guarda o controle: a soltura é o controle neutro (sem andar, sem cima ou
    // baixo e com o pulo solto, que corta a subida como na campanha).
    if definition.controller == b::EntityDefinitionController::TilePlatformer {
        entity.tile_input = Some(TileInput::default());
        return Ok(());
    }
    let motion = super::controllers::motion(
        *program.rules.dimension,
        definition.controller,
        &definition.physics,
        [0.0; 3],
        false,
        false,
        entity.velocity,
    )?;
    entity.velocity = motion.velocity;
    Ok(())
}
/// Quem perde a vez solta o controle (lote C2 do passo 3, 26/12/2026). Fora da vez a entrada é
/// recusada, INCLUSIVE a soltura da seta; sem isto a velocidade que o controle gravou ficava e o
/// personagem seguia andando a vez inteira do outro. O kernel aplica nas entidades da vaga a mesma
/// entrada neutra que a soltura mandaria.
pub fn release(program: &Program, data: &mut Data, player: u8) -> Result<()> {
    for entity in data
        .slots
        .iter_mut()
        .filter_map(|slot| slot.entity.as_mut())
        .filter(|entity| entity.owner == Some(player))
    {
        release_entity(program, entity)?;
    }
    Ok(())
}
/// O fim da rodada solta o controle de tudo o que a entrada `control` move (29/12/2026). Depois do
/// fim, o kernel recusa o efeito `control` (da entrada e das regras), inclusive a soltura da seta;
/// sem isto a velocidade do último controle ficava e o personagem seguia andando para sempre na
/// mesma direção (a corrida do Turtle no e2e da MP-51). Vale para as entidades de todas as vagas e
/// para as do mundo que uma regra controlava; o inimigo da campanha anda sozinho e continua.
pub fn release_all(program: &Program, data: &mut Data) -> Result<()> {
    for entity in data.slots.iter_mut().filter_map(|slot| slot.entity.as_mut()) {
        release_entity(program, entity)?;
    }
    Ok(())
}
pub fn set(program: &Program, data: &mut Data, player: Option<u8>) -> Result<()> {
    let phase = program.phase(&data.phase)?;
    ensure(*phase.mode == b::RuleMode::TurnBased)?;
    ensure(player.is_none_or(|p| data.players.contains(&p)))?;
    if let Some(previous) = data.current_player.filter(|p| Some(*p) != player) {
        release(program, data, previous)?;
    }
    data.current_player = player;
    data.turn_deadline = player
        .map(|_| {
            data.tick
                .checked_add(*nullable(&phase.turn_duration_ticks).ok_or(Error::Invalid)?)
                .ok_or(Error::Runtime)
        })
        .transpose()?;
    revision(data)?;
    if let Some(p) = player {
        data.emit(EventKind::Turn, None, None, None, Some(Atom::Player(p)))?;
    }
    Ok(())
}
pub fn next(program: &Program, data: &mut Data) -> Result<()> {
    if *program.phase(&data.phase)?.mode != b::RuleMode::TurnBased {
        return Ok(());
    }
    let player = data
        .players
        .iter()
        .copied()
        .find(|p| Some(*p) > data.current_player)
        .or_else(|| data.players.iter().copied().next());
    set(program, data, player)
}
pub fn timeout(program: &Program, data: &mut Data, event: &b::KernelTurnTimeout) -> Result<()> {
    ensure(
        !data.finished
            && data.round_ready
            && data.current_player == Some(event.player_slot.0 as u8)
            && data.seat_epochs.get(&(event.player_slot.0 as u8)) == Some(&event.seat_epoch)
            && data.revision == event.expected_revision
            && data.turn_deadline == Some(event.deadline_tick)
            && data.tick >= event.deadline_tick,
    )?;
    next(program, data)
}
