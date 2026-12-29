/**
 * Zip sem compressão (método 0, "guardado") e reproduzível: mesma entrada, mesmos bytes em qualquer
 * sistema. Data fixa (1980-01-01), permissões fixas (0644), nomes em ordem. É o formato dos
 * artefatos do lançamento do Multiplayer (MP-53); a leitura serve também para o zip do pacote local
 * (montado pelo `zipfile` do Python com as mesmas regras).
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index++) {
    let value = index
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[index] = value >>> 0
  }
  return table
})()

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const DOS_DATE_1980_01_01 = (0 << 9) | (1 << 5) | 1
const UNIX_FILE_0644 = (0o100644 << 16) >>> 0

export function storedZip(files: Readonly<Record<string, Uint8Array | string>>): Uint8Array {
  const encoder = new TextEncoder()
  const names = Object.keys(files).sort()
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0
  for (const name of names) {
    if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(name))
      throw new Error(`Nome fora do formato no zip: ${name}`)
    const content = files[name]!
    const data = typeof content === 'string' ? encoder.encode(content) : content
    const nameBytes = encoder.encode(name)
    const crc = crc32(data)
    const local = new Uint8Array(30 + nameBytes.length)
    const view = new DataView(local.buffer)
    view.setUint32(0, 0x04034b50, true)
    view.setUint16(4, 20, true)
    view.setUint16(6, 0, true)
    view.setUint16(8, 0, true)
    view.setUint16(10, 0, true)
    view.setUint16(12, DOS_DATE_1980_01_01, true)
    view.setUint32(14, crc, true)
    view.setUint32(18, data.length, true)
    view.setUint32(22, data.length, true)
    view.setUint16(26, nameBytes.length, true)
    view.setUint16(28, 0, true)
    local.set(nameBytes, 30)
    const central = new Uint8Array(46 + nameBytes.length)
    const cview = new DataView(central.buffer)
    cview.setUint32(0, 0x02014b50, true)
    cview.setUint16(4, (3 << 8) | 20, true)
    cview.setUint16(6, 20, true)
    cview.setUint16(8, 0, true)
    cview.setUint16(10, 0, true)
    cview.setUint16(12, 0, true)
    cview.setUint16(14, DOS_DATE_1980_01_01, true)
    cview.setUint32(16, crc, true)
    cview.setUint32(20, data.length, true)
    cview.setUint32(24, data.length, true)
    cview.setUint16(28, nameBytes.length, true)
    cview.setUint32(38, UNIX_FILE_0644, true)
    cview.setUint32(42, offset, true)
    central.set(nameBytes, 46)
    locals.push(local, data)
    centrals.push(central)
    offset += local.length + data.length
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0)
  const end = new Uint8Array(22)
  const eview = new DataView(end.buffer)
  eview.setUint32(0, 0x06054b50, true)
  eview.setUint16(8, names.length, true)
  eview.setUint16(10, names.length, true)
  eview.setUint32(12, centralSize, true)
  eview.setUint32(16, offset, true)
  const out = new Uint8Array(offset + centralSize + end.length)
  let position = 0
  for (const part of [...locals, ...centrals, end]) {
    out.set(part, position)
    position += part.length
  }
  return out
}

/** Lê um zip guardado (sem compressão), conferindo o CRC de cada arquivo. */
export function readStoredZip(bytes: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('Zip sem diretório central.')
  const count = view.getUint16(end + 10, true)
  let position = view.getUint32(end + 16, true)
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const files = new Map<string, Uint8Array>()
  for (let index = 0; index < count; index++) {
    if (view.getUint32(position, true) !== 0x02014b50) throw new Error('Zip corrompido.')
    const method = view.getUint16(position + 10, true)
    const crc = view.getUint32(position + 16, true)
    const size = view.getUint32(position + 20, true)
    const nameLength = view.getUint16(position + 28, true)
    const extraLength = view.getUint16(position + 30, true)
    const commentLength = view.getUint16(position + 32, true)
    const localOffset = view.getUint32(position + 42, true)
    const name = decoder.decode(bytes.subarray(position + 46, position + 46 + nameLength))
    if (method !== 0) throw new Error(`${name}: o artefato precisa ser guardado sem compressão.`)
    const localName = view.getUint16(localOffset + 26, true)
    const localExtra = view.getUint16(localOffset + 28, true)
    const start = localOffset + 30 + localName + localExtra
    const data = bytes.subarray(start, start + size)
    if (crc32(data) !== crc) throw new Error(`${name}: CRC não confere.`)
    if (files.has(name)) throw new Error(`${name} repetido no zip.`)
    files.set(name, data)
    position += 46 + nameLength + extraLength + commentLength
  }
  return files
}
