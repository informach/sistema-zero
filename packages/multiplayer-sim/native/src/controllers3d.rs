use super::{
    bindings_generated as b,
    controllers::{cap, direction, Motion},
    error::{Error, Result},
};
pub fn motion(
    controller: b::EntityDefinitionController,
    settings: &b::PhysicsSettings,
    axes: [f64; 3],
    jump: bool,
    grounded: bool,
    previous: [f64; 3],
) -> Result<Motion> {
    let mut rotation = None;
    let velocity = match controller {
        b::EntityDefinitionController::Free3d => {
            let a = direction(axes, &[0, 1, 2])?;
            [
                a[0] * settings.move_speed,
                a[1] * settings.move_speed,
                a[2] * settings.move_speed,
            ]
        }
        b::EntityDefinitionController::TopDown => {
            let a = direction(axes, &[0, 2])?;
            [a[0] * settings.move_speed, 0.0, a[2] * settings.move_speed]
        }
        b::EntityDefinitionController::Platformer | b::EntityDefinitionController::Vehicle => {
            let a = direction(axes, &[0, 2])?;
            if controller == b::EntityDefinitionController::Vehicle && (a[0] != 0.0 || a[2] != 0.0)
            {
                let half = libm::atan2(a[0], a[2]) / 2.0;
                rotation = Some([0.0, libm::sin(half), 0.0, libm::cos(half)]);
            }
            [
                a[0] * settings.move_speed,
                if controller == b::EntityDefinitionController::Platformer && jump && grounded {
                    settings.jump_speed
                } else {
                    previous[1]
                },
                a[2] * settings.move_speed,
            ]
        }
        _ => return Err(Error::Invalid),
    };
    Ok(Motion {
        velocity: cap(velocity, settings.max_speed),
        rotation,
    })
}
