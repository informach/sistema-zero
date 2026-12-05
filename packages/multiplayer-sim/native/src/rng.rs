//! Streams ChaCha20 independentes. A entropia privada vem do host autorizado.
use super::{
    bindings_generated as b,
    error::{Error, Result},
};
use rand_chacha::ChaCha20Rng;
use rand_core::{RngCore, SeedableRng};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Rng {
    engine: ChaCha20Rng,
}
impl Rng {
    pub fn from_public(state: &b::PublicRngState) -> Self {
        let mut seed = [0u8; 32];
        for (i, word) in state.key.iter().enumerate() {
            seed[i * 4..i * 4 + 4].copy_from_slice(&word.to_le_bytes());
        }
        let mut engine = ChaCha20Rng::from_seed(seed);
        engine.set_word_pos(state.position[0] as u128 | ((state.position[1] as u128) << 32));
        Self { engine }
    }
    pub fn new(words: &[u32], domain: &[u8]) -> Self {
        let mut digest = Sha256::new();
        digest.update(domain);
        for word in words {
            digest.update(word.to_le_bytes());
        }
        let seed: [u8; 32] = digest.finalize().into();
        Self {
            engine: ChaCha20Rng::from_seed(seed),
        }
    }
    pub fn public_state(&self) -> b::PublicRngState {
        let seed = self.engine.get_seed();
        let mut key = [0u32; 8];
        for (i, bytes) in seed.chunks_exact(4).enumerate() {
            key[i] = u32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]);
        }
        let position = self.engine.get_word_pos();
        b::PublicRngState {
            key,
            position: [position as u32, (position >> 32) as u32],
        }
    }
    pub fn validate(&self) -> Result<()> {
        if self.engine.get_word_pos() <= u64::MAX as u128 && self.engine.get_stream() == 0 {
            Ok(())
        } else {
            Err(Error::Runtime)
        }
    }
    pub fn next(&mut self) -> Result<u32> {
        self.validate()?;
        if self.engine.get_word_pos() == u64::MAX as u128 {
            return Err(Error::Runtime);
        }
        Ok(self.engine.next_u32())
    }
    pub fn unit(&mut self) -> Result<f64> {
        Ok((self.next()? >> 8) as f64 / 16777216.0)
    }
    pub fn choose(&mut self, count: usize) -> Result<usize> {
        if count == 0 || count > 32 {
            return Err(Error::Invalid);
        }
        let n = count as u32;
        let threshold = n.wrapping_neg() % n;
        for _ in 0..16 {
            let product = self.next()? as u64 * n as u64;
            if product as u32 >= threshold {
                return Ok((product >> 32) as usize);
            }
        }
        Err(Error::Runtime)
    }
}
