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
        // O mesmo custo do heightfield: as amostras são as mesmas, só o texto é outro.
        b::CollisionAsset::PackedHeightfieldCollisionAsset(v) => {
            b::limits::HEIGHTFIELD_GEOMETRY_BASE_BYTES
                + (v.rows as usize) * (v.columns as usize)
                    * b::limits::HEIGHTFIELD_GEOMETRY_SAMPLE_BYTES
        }
        // A malha (MP-36/38): o custo de cada vértice e de cada triângulo no checkpoint (a árvore
        // do Rapier incluída), medido em `tests/trimesh.test.ts`.
        b::CollisionAsset::PackedTrimeshCollisionAsset(v) => {
            b::limits::TRIMESH_GEOMETRY_BASE_BYTES
                + (v.vertex_count as usize) * b::limits::TRIMESH_GEOMETRY_VERTEX_BYTES
                + (v.triangle_count as usize) * b::limits::TRIMESH_GEOMETRY_TRIANGLE_BYTES
        }
    })
}
/// As alturas do heightfield empacotado (lote D): milímetros inteiros separados por vírgula, na
/// ordem das amostras do heightfield. Só a forma canônica de cada inteiro (sem `+`, sem zero à
/// esquerda, sem `-0`), exatamente `count` valores e cada um até 10⁹ mm, a régua do Core
/// (`core/src/multiplayer/packed-heightfield.ts`).
pub fn packed_heights(text: &str, count: usize) -> Result<Vec<f64>> {
    let mut heights = Vec::with_capacity(count);
    for token in text.split(',') {
        ensure(heights.len() < count)?;
        let value: i64 = token.parse().map_err(|_| Error::Invalid)?;
        ensure(value.abs() <= 1_000_000_000 && value.to_string() == token)?;
        heights.push(value as f64 / 1000.0);
    }
    ensure(heights.len() == count)?;
    Ok(heights)
}
/// Os índices da malha empacotada (MP-36/38): inteiros não negativos na forma canônica (sem `+`,
/// sem zero à esquerda), separados por vírgula, exatamente `3 × triangles` valores, cada um menor
/// que `vertices`. Um triângulo com dois índices iguais é recusado: a régua do Core
/// (`core/src/multiplayer/packed-trimesh.ts`) não o gera.
pub fn packed_indices(text: &str, triangles: usize, vertices: usize) -> Result<Vec<[u32; 3]>> {
    let mut values = Vec::with_capacity(triangles * 3);
    for token in text.split(',') {
        ensure(values.len() < triangles * 3)?;
        let value: u32 = token.parse().map_err(|_| Error::Invalid)?;
        ensure((value as usize) < vertices && value.to_string() == token)?;
        values.push(value);
    }
    ensure(values.len() == triangles * 3)?;
    let mut out = Vec::with_capacity(triangles);
    for chunk in values.chunks_exact(3) {
        ensure(chunk[0] != chunk[1] && chunk[1] != chunk[2] && chunk[0] != chunk[2])?;
        out.push([chunk[0], chunk[1], chunk[2]]);
    }
    Ok(out)
}
/// A malha de triângulos do cenário do Molda e do tabuleiro da ponte (MP-36/38): os vértices em
/// milímetros inteiros (a mesma régua do heightfield empacotado, três por vértice) e os índices.
/// Todo vértice é usado por algum triângulo, e nenhum triângulo tem área zero.
fn trimesh3d(
    vertex_count: u32,
    triangle_count: u32,
    millimetres: &str,
    indices: &str,
) -> Result<rapier3d::prelude::ColliderBuilder> {
    use rapier3d::prelude::*;
    let vertices = vertex_count as usize;
    let triangles = triangle_count as usize;
    ensure(
        vertices >= 3
            && vertices <= b::limits::MAX_TRIMESH_VERTICES
            && triangles >= 1
            && triangles <= b::limits::MAX_TRIMESH_TRIANGLES,
    )?;
    let coordinates = packed_heights(millimetres, vertices * 3)?;
    let points = coordinates
        .chunks_exact(3)
        .map(|v| [v[0], v[1], v[2]])
        .collect::<Vec<_>>();
    let triangles = packed_indices(indices, triangles, vertices)?;
    let mut used = vec![false; vertices];
    for t in &triangles {
        let [p, q, r] = [points[t[0] as usize], points[t[1] as usize], points[t[2] as usize]];
        let u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        let w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
        let cross = [
            u[1] * w[2] - u[2] * w[1],
            u[2] * w[0] - u[0] * w[2],
            u[0] * w[1] - u[1] * w[0],
        ];
        ensure(cross.iter().any(|v| *v != 0.0))?;
        for i in t {
            used[*i as usize] = true;
        }
    }
    ensure(used.iter().all(|v| *v))?;
    ColliderBuilder::trimesh(
        points
            .iter()
            .map(|v| Vector::new(v[0] as f32, v[1] as f32, v[2] as f32))
            .collect(),
        triangles,
    )
    .map_err(|_| Error::Invalid)
}
fn heightfield3d(
    rows: u32,
    columns: u32,
    scale: &[f64; 3],
    heights: &[f64],
) -> Result<rapier3d::prelude::ColliderBuilder> {
    use rapier3d::prelude::*;
    let minimum = 1.0 / b::limits::COLLISION_EXTENT_SCALE as f64;
    ensure(
        rows >= 2
            && columns >= 2
            && (rows as usize) * (columns as usize) == heights.len()
            && scale.iter().all(|v| *v >= minimum)
            && heights.iter().all(|height| {
                (height * scale[1]).abs() <= b::limits::MAX_NUMERIC_MAGNITUDE as f64
            }),
    )?;
    let samples = rapier3d::parry::utils::Array2::new(
        rows as usize,
        columns as usize,
        heights.iter().map(|v| *v as f32).collect(),
    );
    Ok(ColliderBuilder::heightfield(
        samples,
        Vector::new(scale[0] as f32, scale[1] as f32, scale[2] as f32),
    ))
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
        b::CollisionAsset::HeightfieldCollisionAsset(_)
        | b::CollisionAsset::PackedHeightfieldCollisionAsset(_)
        | b::CollisionAsset::PackedTrimeshCollisionAsset(_) => return Err(Error::Invalid),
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
            heightfield3d(v.rows, v.columns, &v.scale, &v.heights)?
        }
        b::CollisionAsset::PackedHeightfieldCollisionAsset(v) => {
            let count = (v.rows as usize) * (v.columns as usize);
            heightfield3d(
                v.rows,
                v.columns,
                &v.scale,
                &packed_heights(&v.millimetres, count)?,
            )?
        }
        b::CollisionAsset::PackedTrimeshCollisionAsset(v) => {
            trimesh3d(v.vertex_count, v.triangle_count, &v.millimetres, &v.indices)?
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
