import { canonicalJson } from '@sistemazero/core/creations'
import { STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS } from '@sistemazero/core/studio/python-source-analysis'
import {
  PYTHON_SOURCE_SERVICE_LIMITS,
  type StudioPythonSourceJobState,
  StudioPythonSourceJobStateSchema,
  StudioPythonSourceReceiptSchema,
  type StudioPythonSourceReference,
} from '@sistemazero/core/studio/python-source-service'
import { z } from 'zod'
import { PythonInputError } from './python-inputs'

export type PythonSourceStorage = Pick<DurableObjectStorage, 'sql' | 'transactionSync'>
const changesSchema = z.strictObject({
  status: z.enum(['uploading', 'running', 'succeeded', 'failed', 'cancelled']).optional(),
  deadline: z.number().int().nonnegative().optional(),
  retired: z.boolean().optional(),
  sandboxCreated: z.boolean().optional(),
  cleanupConfirmed: z.boolean().optional(),
  receipt: StudioPythonSourceReceiptSchema.optional(),
})
/** All mutable bytes and retirement fences use the SAME local SQLite transaction.
 * Metadata chunks stay below historical SQL row limits; blobs are at most 1MiB.
 * No private source is copied into the project's R2/preview storage.
 */
export function createPythonSourceStore(storage: PythonSourceStorage) {
  const { sql } = storage
  sql.exec(
    'CREATE TABLE IF NOT EXISTS source_job (slot INTEGER PRIMARY KEY CHECK(slot=1), version INTEGER NOT NULL, state TEXT NOT NULL)',
  )
  sql.exec(
    'CREATE TABLE IF NOT EXISTS source_metadata (part INTEGER PRIMARY KEY, body BLOB NOT NULL)',
  )
  sql.exec('CREATE TABLE IF NOT EXISTS source_files (sha TEXT PRIMARY KEY, body BLOB NOT NULL)')
  const read = () => {
    const row = sql
      .exec<{ state: string }>('SELECT state FROM source_job WHERE slot=1')
      .toArray()[0]
    return row ? StudioPythonSourceJobStateSchema.parse(JSON.parse(row.state)) : undefined
  }
  function same(state: StudioPythonSourceJobState, reference: StudioPythonSourceReference) {
    if (canonicalJson(state.reference) !== canonicalJson(reference))
      throw new PythonInputError(409, 'A análise pertence a outro contexto ou geração.')
  }
  function requireState(
    reference: StudioPythonSourceReference,
    statuses: StudioPythonSourceJobState['status'][],
    now = Date.now(),
  ) {
    const state = read()
    if (!state) throw new PythonInputError(404, 'Análise privada não encontrada.')
    same(state, reference)
    if (
      state.retired ||
      now >= state.reference.scope.expiresAt ||
      (state.status === 'running' && now >= (state.deadline ?? 0))
    )
      throw new PythonInputError(410, 'A análise privada foi encerrada.')
    if (!statuses.includes(state.status))
      throw new PythonInputError(409, 'A fase da análise privada mudou.')
    return state
  }
  function claim(raw: StudioPythonSourceJobState, batch?: unknown) {
    const state = StudioPythonSourceJobStateSchema.parse(raw)
    if (state.stateVersion !== 1) throw new Error('A admissão privada exige a versão inicial.')
    const bytes = batch === undefined ? undefined : new TextEncoder().encode(JSON.stringify(batch))
    if (bytes && bytes.byteLength > STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.requestBytes + 1024)
      throw new PythonInputError(413, 'Metadados excessivos na análise privada.')
    return storage.transactionSync(() => {
      const inserted =
        sql
          .exec(
            'INSERT OR IGNORE INTO source_job(slot,version,state) VALUES(1,?,?) RETURNING slot',
            state.stateVersion,
            JSON.stringify(state),
          )
          .toArray().length > 0
      if (!inserted) return false
      if (bytes)
        for (
          let offset = 0, part = 0;
          offset < bytes.byteLength;
          offset += PYTHON_SOURCE_SERVICE_LIMITS.metadataChunkBytes, part++
        ) {
          const chunk = bytes.slice(
            offset,
            offset + PYTHON_SOURCE_SERVICE_LIMITS.metadataChunkBytes,
          )
          sql.exec('INSERT INTO source_metadata(part,body) VALUES(?,?)', part, chunk.buffer)
        }
      return true
    })
  }
  function update(expected: StudioPythonSourceJobState, rawChanges: unknown) {
    const changes = changesSchema.parse(rawChanges)
    const current = read()
    if (
      !current ||
      current.stateVersion !== expected.stateVersion ||
      canonicalJson(current.reference) !== canonicalJson(expected.reference)
    )
      return undefined
    if (
      (current.retired && changes.retired === false) ||
      (current.cleanupConfirmed && changes.cleanupConfirmed === false) ||
      (current.sandboxCreated && changes.sandboxCreated === false)
    )
      throw new Error('Um encerramento de análise privada não pode regredir.')
    if (
      !['uploading', 'running'].includes(current.status) &&
      changes.status &&
      changes.status !== current.status
    )
      throw new Error('Uma análise terminal não pode mudar de resultado.')
    if (
      changes.sandboxCreated &&
      !current.sandboxCreated &&
      (current.status !== 'running' || current.retired || current.cleanupConfirmed)
    )
      throw new Error('Análise encerrada não pode criar sandbox.')
    if (
      current.receipt &&
      Object.hasOwn(changes, 'receipt') &&
      canonicalJson(current.receipt) !== canonicalJson(changes.receipt)
    )
      throw new Error('O comprovante de compilação não pode ser substituído.')
    const next = StudioPythonSourceJobStateSchema.parse({
      ...current,
      ...changes,
      stateVersion: current.stateVersion + 1,
    })
    const changed = sql
      .exec(
        'UPDATE source_job SET version=?,state=? WHERE slot=1 AND version=? RETURNING slot',
        next.stateVersion,
        JSON.stringify(next),
        current.stateVersion,
      )
      .toArray().length
    return changed ? next : undefined
  }
  const eraseData = () => {
    sql.exec('DELETE FROM source_files')
    sql.exec('DELETE FROM source_metadata')
  }
  function retire(expected: StudioPythonSourceJobState) {
    return storage.transactionSync(() => {
      const next = update(expected, {
        retired: true,
        ...(['uploading', 'running'].includes(expected.status)
          ? { status: 'cancelled' as const }
          : {}),
        ...(!expected.sandboxCreated ? { cleanupConfirmed: true } : {}),
      })
      if (next) eraseData()
      return next
    })
  }
  function metadata(reference: StudioPythonSourceReference): unknown {
    requireState(reference, ['uploading', 'running'])
    const rows = sql
      .exec<{ part: number; body: ArrayBuffer }>(
        'SELECT part,body FROM source_metadata ORDER BY part',
      )
      .toArray()
    let total = 0
    for (const [index, row] of rows.entries()) {
      if (
        row.part !== index ||
        row.body.byteLength > PYTHON_SOURCE_SERVICE_LIMITS.metadataChunkBytes
      )
        throw new Error('Metadados privados incompletos.')
      total += row.body.byteLength
    }
    if (!rows.length || total > STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.requestBytes + 1024)
      throw new Error('Metadados privados inválidos.')
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const row of rows) {
      bytes.set(new Uint8Array(row.body), offset)
      offset += row.body.byteLength
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  }
  function putFile(
    reference: StudioPythonSourceReference,
    sha: string,
    bytes: Uint8Array<ArrayBuffer>,
  ) {
    return storage.transactionSync(() => {
      requireState(reference, ['uploading'])
      if (bytes.byteLength > STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.sourceBytes)
        throw new PythonInputError(413, 'Fonte privada excessiva.')
      sql.exec(
        'INSERT OR IGNORE INTO source_files(sha,body) VALUES(?,?)',
        sha,
        bytes.slice().buffer,
      )
      const existing = sql
        .exec<{ bytes: number }>('SELECT length(body) AS bytes FROM source_files WHERE sha=?', sha)
        .toArray()[0]
      if (existing?.bytes !== bytes.byteLength)
        throw new Error('A fonte imutável mudou de tamanho.')
    })
  }
  function file(reference: StudioPythonSourceReference, sha: string, length: number) {
    requireState(reference, ['uploading', 'running'])
    const row = sql
      .exec<{ body: ArrayBuffer }>('SELECT body FROM source_files WHERE sha=?', sha)
      .toArray()[0]
    if (!row || row.body.byteLength !== length)
      throw new PythonInputError(409, 'As fontes da análise ainda estão incompletas.')
    return new Uint8Array(row.body).slice()
  }
  function purge(expected: StudioPythonSourceJobState, now = Date.now()) {
    return storage.transactionSync(() => {
      const current = read()
      if (
        !Number.isSafeInteger(now) ||
        !current ||
        current.stateVersion !== expected.stateVersion ||
        canonicalJson(current.reference) !== canonicalJson(expected.reference) ||
        !current.cleanupConfirmed ||
        now < current.reference.scope.expiresAt + PYTHON_SOURCE_SERVICE_LIMITS.retentionMs
      )
        return false
      eraseData()
      sql.exec('DELETE FROM source_job WHERE slot=1 AND version=?', current.stateVersion)
      return true
    })
  }
  function finish(expected: StudioPythonSourceJobState, changes: unknown) {
    return storage.transactionSync(() => {
      const next = update(expected, changes)
      if (next) eraseData()
      return next
    })
  }
  return { read, claim, update, retire, finish, metadata, putFile, file, requireState, purge }
}
