//! Identificação do artefato de simulação. Regras e física são entregas MP-04 a MP-06.
//! Nenhum import de relógio, rede, arquivo ou aleatoriedade é permitido na ABI.
pub mod bindings_generated;
pub mod wire;
pub mod world2d;
pub mod error;
pub mod canonical;
pub mod rng;
pub mod model;
pub mod program;
pub mod budget;
pub mod rules;
pub mod collision_assets;
pub mod projection;
pub mod session;
pub mod abi;
#[cfg(test)]mod session_tests;
#[cfg(test)]
mod wire_tests;

#[no_mangle]
pub extern "C" fn sz_abi_version() -> u32 {
    bindings_generated::ABI_VERSION
}

/// Bits 2 e 3 identificam as dimensões dos backends realmente compilados.
#[no_mangle]
pub extern "C" fn sz_dimension_mask() -> u32 {
    (1_u32 << rapier2d::math::DIM) | (1_u32 << rapier3d::math::DIM)
}
