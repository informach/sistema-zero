//! Kernel determinístico: regras e física 2D/3D na mesma ABI.
//! Nenhum import de relógio, rede, arquivo ou aleatoriedade é permitido na ABI.
pub mod abi;
pub mod bindings_generated;
pub mod budget;
pub mod canonical;
pub mod collision_assets;
pub mod controllers;
pub mod controllers3d;
pub mod error;
pub mod model;
pub mod program;
pub mod projection;
pub mod rng;
pub mod rules;
pub mod session;
pub mod wire;
pub mod world;
pub mod world2d;
pub mod world3d;
#[cfg(test)]
mod session_tests;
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
