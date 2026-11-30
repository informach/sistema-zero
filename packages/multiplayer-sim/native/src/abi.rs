//! Uma instância por sala/worker. Entrada fixa, saída limitada e zero imports do host.
use super::{
    bindings_generated as b, canonical,
    error::{Error, Result},
    projection,
    session::Simulation,
};
use std::cell::RefCell;
struct State {
    input: Vec<u8>,
    output: Vec<u8>,
    game: Option<Simulation>,
    prediction: Option<super::prediction::Prediction>,
}
impl State {
    fn new() -> Self {
        Self {
            input: vec![0; b::ABI_BUFFER_BYTES],
            output: Vec::with_capacity(4096),
            game: None,
            prediction: None,
        }
    }
}
thread_local! {static STATE:RefCell<State>=RefCell::new(State::new());}
fn json(bytes: &[u8]) -> Result<serde_json::Value> {
    serde_json::from_slice(bytes).map_err(|_| Error::Invalid)
}
fn call(action: impl FnOnce(&mut State) -> Result<Vec<u8>>) -> i32 {
    STATE.with(|state| {
        let mut state = state.borrow_mut();
        state.output.fill(0);
        state.output.clear();
        match action(&mut state) {
            Ok(output) => {
                if output.len() > b::ABI_BUFFER_BYTES {
                    state.game = None;
                    state.prediction = None;
                    return b::STATUS_RUNTIME_BUDGET_EXCEEDED;
                }
                state.output = output;
                b::STATUS_OK
            }
            Err(e) => {
                if e == Error::Runtime {
                    state.game = None;
                    state.prediction = None;
                }
                e.status()
            }
        }
    })
}
#[no_mangle]
pub extern "C" fn sz_buffer_ptr() -> u32 {
    STATE.with(|s| s.borrow_mut().input.as_mut_ptr() as u32)
}
#[no_mangle]
pub extern "C" fn sz_buffer_capacity() -> u32 {
    b::ABI_BUFFER_BYTES as u32
}
#[no_mangle]
pub extern "C" fn sz_output_ptr() -> u32 {
    STATE.with(|s| s.borrow().output.as_ptr() as u32)
}
#[no_mangle]
pub extern "C" fn sz_output_len() -> u32 {
    STATE.with(|s| s.borrow().output.len() as u32)
}
#[no_mangle]
pub extern "C" fn sz_init(length: u32) -> i32 {
    call(|s| {
        if s.game.is_some() || s.prediction.is_some() || length as usize > b::ABI_BUFFER_BYTES {
            return Err(Error::Invalid);
        }
        let init = b::parse_kernel_init(&json(&s.input[..length as usize])?)
            .map_err(|_| Error::Invalid)?;
        let game = Simulation::new(init)?;
        let output = canonical::json(&projection::public(&game.program, &game.data)?)?;
        s.game = Some(game);
        Ok(output)
    })
}
#[no_mangle]
pub extern "C" fn sz_step(length: u32) -> i32 {
    call(|s| {
        if length as usize > b::limits::MAX_KERNEL_STEP_BYTES {
            return Err(Error::Invalid);
        }
        let frame = b::parse_kernel_frame(&json(&s.input[..length as usize])?)
            .map_err(|_| Error::Invalid)?;
        let result = s.game.as_mut().ok_or(Error::Invalid)?.step(frame)?;
        canonical::json(&result)
    })
}
#[no_mangle]
pub extern "C" fn sz_export_state(slot: u32) -> i32 {
    call(|s| {
        let game = s.game.as_ref().ok_or(Error::Invalid)?;
        if slot == 0 {
            canonical::json(&projection::public(&game.program, &game.data)?)
        } else if slot <= b::limits::PLAYERS_PER_ROOM as u32 {
            canonical::json(&projection::private(&game.program, &game.data, slot as u8)?)
        } else {
            Err(Error::Invalid)
        }
    })
}
#[no_mangle]
pub extern "C" fn sz_checkpoint() -> i32 {
    call(|s| s.game.as_ref().ok_or(Error::Invalid)?.checkpoint())
}
#[no_mangle]
pub extern "C" fn sz_restore(length: u32) -> i32 {
    call(|s| {
        if length as usize > b::ABI_BUFFER_BYTES {
            return Err(Error::Invalid);
        }
        let game = s.game.as_mut().ok_or(Error::Invalid)?;
        game.restore(&s.input[..length as usize])?;
        canonical::json(&projection::public(&game.program, &game.data)?)
    })
}
#[no_mangle]
pub extern "C" fn sz_dispose() -> i32 {
    STATE.with(|s| {
        let mut state = s.borrow_mut();
        state.game = None;
        state.prediction = None;
        state.input.fill(0);
        state.output.fill(0);
        state.output.clear();
        b::STATUS_OK
    })
}

#[no_mangle]
pub extern "C" fn sz_prediction_init(length: u32) -> i32 {
    call(|s| {
        if s.game.is_some() || s.prediction.is_some() || length as usize > b::ABI_BUFFER_BYTES {
            return Err(Error::Invalid);
        }
        let init = b::parse_prediction_init(&json(&s.input[..length as usize])?)
            .map_err(|_| Error::Invalid)?;
        let prediction = super::prediction::Prediction::new(init)?;
        let output = canonical::json(&prediction.render()?)?;
        s.prediction = Some(prediction);
        Ok(output)
    })
}
#[no_mangle]
pub extern "C" fn sz_prediction_accept(length: u32) -> i32 {
    call(|s| {
        if length as usize > b::ABI_BUFFER_BYTES {
            return Err(Error::Invalid);
        }
        let state = b::parse_public_state(&json(&s.input[..length as usize])?)
            .map_err(|_| Error::Invalid)?;
        canonical::json(&s.prediction.as_mut().ok_or(Error::Invalid)?.accept(state)?)
    })
}
#[no_mangle]
pub extern "C" fn sz_prediction_step(length: u32) -> i32 {
    call(|s| {
        if length as usize > b::limits::MAX_KERNEL_STEP_BYTES {
            return Err(Error::Invalid);
        }
        let frame = b::parse_prediction_frame(&json(&s.input[..length as usize])?)
            .map_err(|_| Error::Invalid)?;
        canonical::json(&s.prediction.as_mut().ok_or(Error::Invalid)?.step(frame)?)
    })
}
