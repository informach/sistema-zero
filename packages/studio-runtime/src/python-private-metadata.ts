import { PythonInputError } from './python-inputs'
/** Shared bounded SQL metadata storage. Call write/erase inside the owning job's
 * synchronous transaction so retirement and payload deletion are indivisible. */
export function createPythonPrivateMetadata(
  sql: SqlStorage,
  kind: 'source' | 'sdk',
  maximum: number,
) {
  const table = kind === 'source' ? 'source_metadata' : 'sdk_metadata'
  const chunkBytes = 64 * 1024
  sql.exec(`CREATE TABLE IF NOT EXISTS ${table} (part INTEGER PRIMARY KEY, body BLOB NOT NULL)`)
  const erase = () => {
    sql.exec(`DELETE FROM ${table}`)
  }
  return {
    erase,
    write(value: unknown) {
      const text = JSON.stringify(value)
      if (text === undefined) throw new Error('Metadados privados ausentes.')
      const bytes = new TextEncoder().encode(text)
      if (bytes.byteLength > maximum)
        throw new PythonInputError(413, 'Metadados privados excessivos.')
      erase()
      for (let offset = 0, part = 0; offset < bytes.byteLength; offset += chunkBytes, part++)
        sql.exec(
          `INSERT INTO ${table}(part,body) VALUES(?,?)`,
          part,
          bytes.slice(offset, offset + chunkBytes).buffer,
        )
    },
    read(): unknown {
      const rows = sql
        .exec<{ part: number; body: ArrayBuffer }>(
          `SELECT part,body FROM ${table} ORDER BY part LIMIT ?`,
          Math.ceil(maximum / chunkBytes) + 1,
        )
        .toArray()
      let total = 0
      for (const [index, row] of rows.entries()) {
        if (row.part !== index || row.body.byteLength > chunkBytes)
          throw new Error('Metadados privados incompletos.')
        total += row.body.byteLength
      }
      if (!rows.length || total > maximum) throw new Error('Metadados privados inválidos.')
      const bytes = new Uint8Array(total)
      let offset = 0
      for (const row of rows) {
        bytes.set(new Uint8Array(row.body), offset)
        offset += row.body.byteLength
      }
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    },
  }
}
