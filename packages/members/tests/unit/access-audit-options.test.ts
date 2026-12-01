import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { parseAccessAuditArgs, runAccessAuditCli } from '../../scripts/audit-entitlement-access'

describe('CLI de diagnóstico das autoridades', () => {
  test('padrão limitado e UUIDs normalizados', () => {
    const accountId = randomUUID(),
      afterId = randomUUID()
    expect(parseAccessAuditArgs([])).toEqual({ limit: 100 })
    expect(
      parseAccessAuditArgs([
        '--account',
        accountId.toUpperCase(),
        '--after',
        afterId,
        '--limit',
        '500',
      ]),
    ).toEqual({ accountId, afterId, limit: 500 })
  })
  test.each(
    [
      ['--apply'],
      ['--limit'],
      ['--limit', '0'],
      ['--limit', '501'],
      ['--limit', '1.2'],
      ['--limit', '10x'],
      ['--limit', '1e2'],
      ['--limit', '10', '--limit', '20'],
      ['--account', 'bad'],
      ['--after', 'bad'],
      ['--account', '--limit', '1'],
      ['--database-url', 'PRIVATE-DSN'],
    ].map((args) => ({ args })),
  )('recusa argumentos que não pertencem ao diagnóstico: %p', ({ args }) => {
    expect(() => parseAccessAuditArgs(args)).toThrow()
  })
  test('não usa DATABASE_URL como fallback e não ecoa URL inválida', async () => {
    for (const env of [
      { DATABASE_URL: 'postgres://PRIVATE-CONNECTION' },
      { MEMBERS_ACCESS_AUDIT_DATABASE_URL: 'PRIVATE-NOT-A-URL' },
      { MEMBERS_ACCESS_AUDIT_DATABASE_URL: 'https://PRIVATE-CONNECTION' },
    ]) {
      let caught: unknown
      try {
        await runAccessAuditCli([], env)
      } catch (error) {
        caught = error
      }
      expect(caught).toBeInstanceOf(Error)
      if (!(caught instanceof Error)) throw new Error('Missing safe CLI error')
      expect(caught.message).toMatch(/^ACCESS_AUDIT_DATABASE_(REQUIRED|INVALID)$/)
      expect(caught.message).not.toContain('PRIVATE')
    }
  })
})
