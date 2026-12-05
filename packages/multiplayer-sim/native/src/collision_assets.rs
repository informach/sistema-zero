use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
    program::Program,
};
pub fn estimated_asset_bytes(program: &Program, id: &str) -> Result<usize> {
    Ok(match program.asset(id)? {
        b::CollisionAsset::BoxCollisionAsset(_)
        | b::CollisionAsset::SphereCollisionAsset(_)
        | b::CollisionAsset::CapsuleCollisionAsset(_) => b::limits::PRIMITIVE_GEOMETRY_BYTE_BUDGET,
        b::CollisionAsset::ConvexCollisionAsset(v) => {
            b::limits::CONVEX_GEOMETRY_BASE_BYTES
                + v.vertices.len() * b::limits::CONVEX_GEOMETRY_VERTEX_BYTES
        }
        b::CollisionAsset::HeightfieldCollisionAsset(v) => {
            b::limits::HEIGHTFIELD_GEOMETRY_BASE_BYTES
                + v.heights.len() * b::limits::HEIGHTFIELD_GEOMETRY_SAMPLE_BYTES
        }
    })
}
pub fn collider2d(program: &Program, id: &str) -> Result<rapier2d::prelude::ColliderBuilder> {
    use rapier2d::prelude::*;
    let minimum = 1.0 / b::limits::COLLISION_EXTENT_SCALE as f64;
    Ok(match program.asset(id)? {
        b::CollisionAsset::BoxCollisionAsset(v) => {
            ensure(
                v.half_extents[0] >= minimum
                    && v.half_extents[1] >= minimum
                    && v.half_extents[2] == 0.0,
            )?;
            ColliderBuilder::cuboid(v.half_extents[0] as f32, v.half_extents[1] as f32)
        }
        b::CollisionAsset::SphereCollisionAsset(v) => ColliderBuilder::ball(v.radius as f32),
        b::CollisionAsset::CapsuleCollisionAsset(v) => {
            ColliderBuilder::capsule_y(v.half_height as f32, v.radius as f32)
        }
        b::CollisionAsset::ConvexCollisionAsset(v) => {
            ensure(v.vertices.iter().all(|v| v[2] == 0.0))?;
            let points = v
                .vertices
                .iter()
                .map(|v| Vector::new(v[0] as f32, v[1] as f32))
                .collect::<Vec<_>>();
            ColliderBuilder::convex_hull(&points).ok_or(Error::Invalid)?
        }
        b::CollisionAsset::HeightfieldCollisionAsset(_) => return Err(Error::Invalid),
    })
}
pub fn collider3d(program: &Program, id: &str) -> Result<rapier3d::prelude::ColliderBuilder> {
    use rapier3d::prelude::*;
    let minimum = 1.0 / b::limits::COLLISION_EXTENT_SCALE as f64;
    Ok(match program.asset(id)? {
        b::CollisionAsset::BoxCollisionAsset(v) => {
            ensure(v.half_extents.iter().all(|v| *v >= minimum))?;
            ColliderBuilder::cuboid(
                v.half_extents[0] as f32,
                v.half_extents[1] as f32,
                v.half_extents[2] as f32,
            )
        }
        b::CollisionAsset::SphereCollisionAsset(v) => ColliderBuilder::ball(v.radius as f32),
        b::CollisionAsset::CapsuleCollisionAsset(v) => {
            ColliderBuilder::capsule_y(v.half_height as f32, v.radius as f32)
        }
        b::CollisionAsset::ConvexCollisionAsset(v) => {
            ensure(v.vertices.len() >= 4)?;
            let points = v
                .vertices
                .iter()
                .map(|v| Vector::new(v[0] as f32, v[1] as f32, v[2] as f32))
                .collect::<Vec<_>>();
            ColliderBuilder::convex_hull(&points).ok_or(Error::Invalid)?
        }
        b::CollisionAsset::HeightfieldCollisionAsset(v) => {
            ensure(
                v.rows >= 2
                    && v.columns >= 2
                    && (v.rows as usize) * (v.columns as usize) == v.heights.len()
                    && v.scale.iter().all(|v| *v >= minimum)
                    && v.heights.iter().all(|height| {
                        (height * v.scale[1]).abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64
                    }),
            )?;
            let samples = rapier3d::parry::utils::Array2::new(
                v.rows as usize,
                v.columns as usize,
                v.heights.iter().map(|v| *v as f32).collect(),
            );
            ColliderBuilder::heightfield(
                samples,
                Vector::new(v.scale[0] as f32, v.scale[1] as f32, v.scale[2] as f32),
            )
        }
    })
}
pub fn validate_asset(program: &Program, id: &str) -> Result<()> {
    match *program.rules.dimension {
        b::RuleDimension::V2d => {
            drop(collider2d(program, id)?);
        }
        b::RuleDimension::V3d => {
            drop(collider3d(program, id)?);
        }
    }
    Ok(())
}
