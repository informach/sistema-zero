//! Shared bounded locomotion. No host physics or presentation callback participates.
use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
};
pub struct Motion {
    pub velocity: [f64; 3],
    pub rotation: Option<[f64; 4]>,
}
pub fn direction(mut axes: [f64; 3], used: &[usize]) -> Result<[f64; 3]> {
    ensure(axes.iter().all(|v| v.is_finite() && v.abs() <= 1.0))?;
    let length = libm::sqrt(used.iter().map(|i| axes[*i] * axes[*i]).sum());
    if length > 1.0 {
        for i in used {
            axes[*i] /= length;
        }
    }
    Ok(axes)
}
/// O que a entrada `control` move, com o controle guardado de um tick para o outro (a velocidade
/// ou, no corpo de peças, o `TileInput`). Não entram a zona das peças (parada) nem o inimigo da
/// campanha, que anda sozinho (`tiles2d.rs`).
pub fn takes_control(controller: b::EntityDefinitionController) -> bool {
    controller != b::EntityDefinitionController::None
        && !super::world2d::is_tile_zone(controller)
        && super::tiles2d::ActorKind::of(controller).is_none()
}
pub fn cap(mut velocity: [f64; 3], maximum: f64) -> [f64; 3] {
    let length = libm::sqrt(velocity.iter().map(|v| v * v).sum());
    if length > maximum {
        for value in &mut velocity {
            *value *= maximum / length;
        }
    }
    velocity
}
pub fn motion(
    dimension: b::RuleDimension,
    controller: b::EntityDefinitionController,
    settings: &b::PhysicsSettings,
    axes: [f64; 3],
    jump: bool,
    grounded: bool,
    previous: [f64; 3],
) -> Result<Motion> {
    if dimension == b::RuleDimension::V3d {
        return super::controllers3d::motion(controller, settings, axes, jump, grounded, previous);
    }
    ensure(axes[2] == 0.0)?;
    let velocity = match controller {
        b::EntityDefinitionController::Drawing | b::EntityDefinitionController::TopDown => {
            let a = direction(axes, &[0, 1])?;
            [a[0] * settings.move_speed, a[1] * settings.move_speed, 0.0]
        }
        b::EntityDefinitionController::Platformer => {
            let a = direction(axes, &[0])?;
            [
                a[0] * settings.move_speed,
                if jump && grounded {
                    settings.jump_speed
                } else {
                    previous[1]
                },
                0.0,
            ]
        }
        // O corpo de peças (`tiles2d.rs`) não recebe velocidade do controle: ele guarda o controle
        // (`TileInput`) e o resolvedor decide a velocidade a cada passo, como a campanha.
        _ => return Err(Error::Invalid),
    };
    Ok(Motion {
        velocity: cap(velocity, settings.max_speed),
        rotation: None,
    })
}
