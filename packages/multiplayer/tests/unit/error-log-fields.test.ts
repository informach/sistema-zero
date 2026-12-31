import { describe, expect, test } from 'bun:test'
import postgres from 'postgres'
import { redactLogDetails } from '../../src/application/privacy/log-redaction'
import { errorLogFields, isLockTimeout } from '../../src/infrastructure/observability/error-fields'

/** O erro do driver como o postgres.js o monta (campos do protocolo do Postgres). */
function driverError(fields: Record<string, string>) {
  return new postgres.PostgresError({ severity: 'ERROR', ...fields } as never)
}

/** O Drizzle embrulha o erro do driver numa `Error` com `cause`. */
function wrapped(cause: unknown) {
  return new Error('Failed query: select pg_advisory_xact_lock(...)', { cause })
}

describe('campos de erro dos registros (falha de 30/12/2026)', () => {
  test('o lock timeout do Postgres sai com o SQLSTATE e a frase do banco, mesmo embrulhado', () => {
    const error = wrapped(
      driverError({ code: '55P03', message: 'canceling statement due to lock timeout' }),
    )
    expect(isLockTimeout(error)).toBe(true)
    expect(errorLogFields(error)).toEqual({
      name: 'Error',
      sqlstate: '55P03',
      dbMessage: 'canceling statement due to lock timeout',
    })
    // A redação do MP-55 deixa passar os campos novos (o nome não termina em `code`).
    expect(redactLogDetails({ ...errorLogFields(error) })).toEqual({
      name: 'Error',
      sqlstate: '55P03',
      dbMessage: 'canceling statement due to lock timeout',
    })
  })

  test('valores entre aspas na frase do banco nunca saem; a restrição e a tabela saem', () => {
    const error = wrapped(
      driverError({
        code: '23505',
        message: 'duplicate key value violates unique constraint "room_participants_pkey"',
        detail: 'Key (profile_id)=(ana@example.com) already exists.',
        constraint_name: 'room_participants_pkey',
        table_name: 'room_participants',
      }),
    )
    const fields = errorLogFields(error)
    expect(fields).toEqual({
      name: 'Error',
      sqlstate: '23505',
      dbMessage: 'duplicate key value violates unique constraint "…"',
      dbConstraint: 'room_participants_pkey',
      dbTable: 'room_participants',
    })
    expect(JSON.stringify(fields)).not.toContain('example.com')
    expect(isLockTimeout(error)).toBe(false)
  })

  test('erro sem Postgres na cadeia continua só com o nome (rede do Node não vira SQLSTATE)', () => {
    const network = Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' })
    expect(errorLogFields(wrapped(network))).toEqual({ name: 'Error' })
    expect(errorLogFields('texto')).toEqual({ name: 'unknown' })
    expect(isLockTimeout(network)).toBe(false)
  })
})
