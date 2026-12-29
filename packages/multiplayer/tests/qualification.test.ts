import { expect } from 'bun:test'
import { qualifyRuntime } from '../src/qualification/runtime'
import { dbTest } from './helpers/db-test'

dbTest(
  'a combinação fixada usa reserva, schema, socket e reconexão reais',
  async () => {
    const report = await qualifyRuntime()
    expect(report.success).toBe(true)
    expect(report.checks.find((check) => check.name === 'seat-reconnect-close')?.passed).toBe(true)
  },
  60_000,
)
