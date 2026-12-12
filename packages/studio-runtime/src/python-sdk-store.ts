import { canonicalJson } from '@sistemazero/core/creations'
import {
  PYTHON_SDK_SERVICE_LIMITS as limits,
  StudioPythonSdkReceiptSchema,
  type StudioPythonSdkReference,
  type StudioPythonSdkState,
  StudioPythonSdkStateSchema,
} from '@sistemazero/core/studio/python-sdk-service'
import { z } from 'zod'
import { PythonInputError } from './python-inputs'
import { createPythonPrivateMetadata } from './python-private-metadata'

const patchSchema = z.strictObject({
  status: z.enum(['prepared', 'running', 'succeeded', 'failed', 'cancelled']).optional(),
  deadline: z.number().int().nonnegative().optional(),
  retired: z.boolean().optional(),
  sandboxCreated: z.boolean().optional(),
  cleanupConfirmed: z.boolean().optional(),
  receipt: StudioPythonSdkReceiptSchema.optional(),
})
export function createPythonSdkStore(
  storage: Pick<DurableObjectStorage, 'sql' | 'transactionSync'>,
) {
  const sql = storage.sql
  sql.exec(
    'CREATE TABLE IF NOT EXISTS sdk_job (slot INTEGER PRIMARY KEY CHECK(slot=1), version INTEGER NOT NULL, state TEXT NOT NULL)',
  )
  const metadata = createPythonPrivateMetadata(sql, 'sdk', limits.requestBytes)
  const read = () => {
    const row = sql.exec<{ state: string }>('SELECT state FROM sdk_job WHERE slot=1').toArray()[0]
    return row ? StudioPythonSdkStateSchema.parse(JSON.parse(row.state)) : undefined
  }
  const same = (a: StudioPythonSdkState, b: StudioPythonSdkReference) =>
    canonicalJson(a.reference) === canonicalJson(b)
  function requireState(
    reference: StudioPythonSdkReference,
    statuses: StudioPythonSdkState['status'][],
    now = Date.now(),
  ) {
    const state = read()
    if (!state) throw new PythonInputError(404, 'Curadoria privada não encontrada.')
    if (!same(state, reference))
      throw new PythonInputError(409, 'Curadoria de outro contexto/geração.')
    if (
      state.retired ||
      now >= state.reference.scope.expiresAt ||
      (state.status === 'running' && now >= (state.deadline ?? 0))
    )
      throw new PythonInputError(410, 'Curadoria privada encerrada.')
    if (!statuses.includes(state.status))
      throw new PythonInputError(409, 'Fase de curadoria alterada.')
    return state
  }
  function claim(raw: StudioPythonSdkState, request?: unknown) {
    const state = StudioPythonSdkStateSchema.parse(raw)
    if (state.stateVersion !== 1) throw new Error('A curadoria exige a versão inicial.')
    return storage.transactionSync(() => {
      const changed = sql
        .exec(
          'INSERT OR IGNORE INTO sdk_job(slot,version,state) VALUES(1,?,?) RETURNING slot',
          state.stateVersion,
          JSON.stringify(state),
        )
        .toArray().length
      if (!changed) return false
      if (request !== undefined) metadata.write(request)
      return true
    })
  }
  function update(expected: StudioPythonSdkState, raw: unknown) {
    const patch = patchSchema.parse(raw)
    const current = read()
    if (
      !current ||
      current.stateVersion !== expected.stateVersion ||
      !same(current, expected.reference)
    )
      return undefined
    for (const key of ['retired', 'sandboxCreated', 'cleanupConfirmed'] as const)
      if (current[key] && patch[key] === false)
        throw new Error('A curadoria não pode reabrir seu ciclo.')
    if (current.status === 'running' && patch.status === 'prepared')
      throw new Error('Curadoria em execução não pode voltar à admissão.')
    if (
      !['prepared', 'running'].includes(current.status) &&
      patch.status &&
      patch.status !== current.status
    )
      throw new Error('Resultado terminal imutável.')
    if (
      patch.sandboxCreated &&
      !current.sandboxCreated &&
      (current.status !== 'running' || current.retired || current.cleanupConfirmed)
    )
      throw new Error('Curadoria encerrada não pode criar sandbox.')
    if (
      current.receipt &&
      patch.receipt &&
      canonicalJson(current.receipt) !== canonicalJson(patch.receipt)
    )
      throw new Error('Comprovante imutável.')
    const next = StudioPythonSdkStateSchema.parse({
      ...current,
      ...patch,
      stateVersion: current.stateVersion + 1,
    })
    return sql
      .exec(
        'UPDATE sdk_job SET version=?,state=? WHERE slot=1 AND version=? RETURNING slot',
        next.stateVersion,
        JSON.stringify(next),
        current.stateVersion,
      )
      .toArray().length
      ? next
      : undefined
  }
  function finish(expected: StudioPythonSdkState, patch: unknown) {
    return storage.transactionSync(() => {
      const next = update(expected, patch)
      if (next) metadata.erase()
      return next
    })
  }
  function retire(expected: StudioPythonSdkState) {
    return finish(expected, {
      retired: true,
      ...(['prepared', 'running'].includes(expected.status) ? { status: 'cancelled' } : {}),
      ...(!expected.sandboxCreated ? { cleanupConfirmed: true } : {}),
    })
  }
  function purge(expected: StudioPythonSdkState, now = Date.now()) {
    return storage.transactionSync(() => {
      const current = read()
      if (
        !Number.isSafeInteger(now) ||
        !current ||
        current.stateVersion !== expected.stateVersion ||
        !same(current, expected.reference) ||
        !current.cleanupConfirmed ||
        now < current.reference.scope.expiresAt + limits.retentionMs
      )
        return false
      metadata.erase()
      sql.exec('DELETE FROM sdk_job WHERE slot=1 AND version=?', current.stateVersion)
      return true
    })
  }
  return {
    read,
    claim,
    update,
    finish,
    retire,
    purge,
    requireState,
    request(reference: StudioPythonSdkReference) {
      requireState(reference, ['prepared', 'running'])
      return metadata.read()
    },
  }
}
