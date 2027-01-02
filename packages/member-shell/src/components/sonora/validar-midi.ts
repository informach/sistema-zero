// Verifica os limites antes do parser: ele aceita leituras truncadas e comprimentos
// variáveis maiores que quatro bytes. Nunca entregar um tamanho inválido ao decodificador.
export function validarArquivoMidi(bytes: Uint8Array) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const invalid = () => {
    throw new Error('MIDI inválido')
  }
  if (bytes.length > 1024 * 1024 || data.getUint32(0) !== 0x4d546864 || data.getUint32(4) !== 6)
    invalid()
  const count = data.getUint16(10)
  if (!count || count > 64 || (data.getUint16(8) === 0 && count !== 1)) invalid()
  let pos = 14,
    events = 0
  for (let i = 0; i < count; i++) {
    if (data.getUint32(pos) !== 0x4d54726b) invalid()
    const end = pos + 8 + data.getUint32(pos + 4)
    if (end > bytes.length) invalid()
    pos += 8
    const byte = () => {
      if (pos >= end) invalid()
      return data.getUint8(pos++)
    }
    const variable = (): number => {
      let n = 0
      for (let j = 0; j < 4; j++) {
        const b = byte()
        n = n * 128 + (b & 127)
        if (b < 128) return n
      }
      throw new Error('Comprimento MIDI inválido')
    }
    let status = 0
    while (pos < end) {
      if (++events > 50000) invalid()
      variable()
      const b = byte()
      if (b >= 240) {
        if (b === 255) byte()
        else if (b !== 240 && b !== 247) invalid()
        const length = variable()
        pos += length
        if (pos > end) invalid()
        status = 0
      } else {
        if (b >= 128) {
          status = b
          if (byte() > 127) invalid()
        }
        if (!status) invalid()
        if ((status & 0xe0) !== 0xc0 && byte() > 127) invalid()
      }
    }
  }
  if (pos !== bytes.length) invalid()
}
