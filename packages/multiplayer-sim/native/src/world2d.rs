//! Estado completo do Rapier, com handles próprios preservados nos checkpoints.
use super::bindings_generated::limits;
use rapier2d::prelude::*;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Serialize, Deserialize)]
pub struct World2D {
    pub physics: PhysicsWorld,
    pub entities: BTreeMap<u32, RigidBodyHandle>,
}

impl World2D {
    pub fn new() -> Self {
        let mut physics = PhysicsWorld::new();
        physics.bodies = RigidBodySet::with_capacity(limits::MAX_ENTITIES);
        physics.colliders = ColliderSet::with_capacity(limits::MAX_COLLIDERS);
        physics.integration_parameters.dt = 1.0 / limits::PHYSICS_HZ as f32;
        Self {
            physics,
            entities: BTreeMap::new(),
        }
    }

    pub fn advance(&mut self) {
        for _ in 0..limits::PHYSICS_SUBSTEPS {
            self.physics.step();
        }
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
