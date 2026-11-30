use super::{
    bindings_generated as b,
    error::{ensure, Error, Result},
    program::Program,
};
pub fn collider2d(program: &Program, id: &str) -> Result<rapier2d::prelude::ColliderBuilder> {
    use rapier2d::prelude::*;
    for asset in &program.rules.assets {
        let builder = match asset.as_ref() {
            b::CollisionAsset::BoxCollisionAsset(v) if v.id.as_str() == id => {
                ensure(
                    v.half_extents[0] > 0.0 && v.half_extents[1] > 0.0 && v.half_extents[2] == 0.0,
                )?;
                ColliderBuilder::cuboid(v.half_extents[0] as f32, v.half_extents[1] as f32)
            }
            b::CollisionAsset::SphereCollisionAsset(v) if v.id.as_str() == id => {
                ColliderBuilder::ball(v.radius as f32)
            }
            b::CollisionAsset::CapsuleCollisionAsset(v) if v.id.as_str() == id => {
                ColliderBuilder::capsule_y(v.half_height as f32, v.radius as f32)
            }
            b::CollisionAsset::ConvexCollisionAsset(v) if v.id.as_str() == id => {
                ensure(v.vertices.iter().all(|v| v[2] == 0.0))?;
                let points = v
                    .vertices
                    .iter()
                    .map(|v| Vector::new(v[0] as f32, v[1] as f32))
                    .collect::<Vec<_>>();
                ColliderBuilder::convex_hull(&points).ok_or(Error::Invalid)?
            }
            b::CollisionAsset::HeightfieldCollisionAsset(v) if v.id.as_str() == id => {
                return Err(Error::Invalid)
            }
            _ => continue,
        };
        return Ok(builder);
    }
    Err(Error::Invalid)
}
