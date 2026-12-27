//! A clock is an admitted journal event, never a host clock read from inside WASM.
use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
    model::{Atom, Data, EventKind, TileInput},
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
/// Quem perde a vez solta o controle (lote C2 do passo 3, 26/12/2026). Fora da vez a entrada é
/// recusada, INCLUSIVE a soltura da seta; sem isto a velocidade que o controle gravou ficava e o
/// personagem seguia andando a vez inteira do outro. O kernel aplica nas entidades da vaga, com o
/// controle delas, a mesma entrada neutra que a soltura mandaria (eixos zero, sem pulo): o andar
/// para e o que é da física (a queda, o pulo no ar) continua.
pub fn release(program: &Program, data: &mut Data, player: u8) -> Result<()> {
    let dimension = *program.rules.dimension;
    for slot in &mut data.slots {
        let Some(entity) = slot.entity.as_mut() else {
            continue;
        };
        if entity.owner != Some(player) {
            continue;
        }
        let definition = program.definition(&entity.definition)?;
        if definition.controller == b::EntityDefinitionController::None {
            continue;
        }
        // O corpo de peças guarda o controle: a soltura é o controle neutro (sem andar, sem cima
        // ou baixo e com o pulo solto, que corta a subida como na campanha).
        if definition.controller == b::EntityDefinitionController::TilePlatformer {
            entity.tile_input = Some(TileInput::default());
            continue;
        }
        let motion = super::controllers::motion(
            dimension,
            definition.controller,
            &definition.physics,
            [0.0; 3],
            false,
            false,
            entity.velocity,
        )?;
        entity.velocity = motion.velocity;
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
