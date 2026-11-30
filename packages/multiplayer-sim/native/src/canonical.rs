use super::error::{Error, Result};
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};
pub fn hash(bytes: &[u8]) -> [u8; 32] {
    Sha256::digest(bytes).into()
}
pub fn hex(bytes: &[u8]) -> String {
    const CHARS: &[u8] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        out.push(CHARS[(byte >> 4) as usize] as char);
        out.push(CHARS[(byte & 15) as usize] as char);
    }
    out
}
pub fn hash_text(bytes: &[u8]) -> String {
    hex(&hash(bytes))
}
pub fn valid_hash(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}
pub fn checkpoint_key(
    words: &[u32; 8],
    simulation: &str,
    kernel: &str,
    rules: &str,
) -> Result<[u8; 32]> {
    let mut seed = [0u8; 32];
    for (i, word) in words.iter().enumerate() {
        seed[i * 4..i * 4 + 4].copy_from_slice(&word.to_le_bytes());
    }
    let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(&seed).map_err(|_| Error::Invalid)?;
    mac.update(b"SZMP checkpoint authentication v1");
    mac.update(simulation.as_bytes());
    mac.update(kernel.as_bytes());
    mac.update(rules.as_bytes());
    Ok(mac.finalize().into_bytes().into())
}
fn checkpoint_mac(key: &[u8; 32], body: &[u8]) -> Result<Hmac<Sha256>> {
    let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(key).map_err(|_| Error::Invalid)?;
    mac.update(b"SZMPCHK1");
    mac.update(&(body.len() as u32).to_le_bytes());
    mac.update(body);
    Ok(mac)
}
pub fn checkpoint_tag(key: &[u8; 32], body: &[u8]) -> Result<[u8; 32]> {
    Ok(checkpoint_mac(key, body)?.finalize().into_bytes().into())
}
pub fn verify_checkpoint_tag(key: &[u8; 32], body: &[u8], tag: &[u8]) -> Result<()> {
    checkpoint_mac(key, body)?
        .verify_slice(tag)
        .map_err(|_| Error::Invalid)
}
pub fn json<T: serde::Serialize>(value: &T) -> Result<Vec<u8>> {
    let mut output = Vec::with_capacity(4096);
    struct Limited<'a>(&'a mut Vec<u8>);
    impl std::io::Write for Limited<'_> {
        fn write(&mut self, buf: &[u8]) -> std::io::Result<usize> {
            if self.0.len() + buf.len() > super::bindings_generated::ABI_BUFFER_BYTES {
                return Err(std::io::ErrorKind::WriteZero.into());
            }
            self.0.extend_from_slice(buf);
            Ok(buf.len())
        }
        fn flush(&mut self) -> std::io::Result<()> {
            Ok(())
        }
    }
    struct JavaScriptNumbers;
    impl serde_json::ser::Formatter for JavaScriptNumbers {
        fn write_f64<W: std::io::Write + ?Sized>(
            &mut self,
            writer: &mut W,
            value: f64,
        ) -> std::io::Result<()> {
            if !value.is_finite() {
                return Err(std::io::ErrorKind::InvalidData.into());
            }
            writer.write_all(ryu_js::Buffer::new().format_finite(value).as_bytes())
        }
        fn write_f32<W: std::io::Write + ?Sized>(
            &mut self,
            writer: &mut W,
            value: f32,
        ) -> std::io::Result<()> {
            self.write_f64(writer, value as f64)
        }
    }
    let mut serializer =
        serde_json::Serializer::with_formatter(Limited(&mut output), JavaScriptNumbers);
    value
        .serialize(&mut serializer)
        .map_err(|_| Error::Runtime)?;
    Ok(output)
}
