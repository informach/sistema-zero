import { z } from 'zod'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import {
  parseAccessAuditRequest,
  readEntitlementAccessAuditPage,
} from '../src/infrastructure/persistence/drizzle/entitlement-access-audit'

export function parseAccessAuditArgs(args: readonly string[]) {
  const values: { accountId?: string; afterId?: string; limit?: number } = {}
  const seen = new Set<string>()
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index],
      value = args[index + 1]
    if (
      !flag ||
      !['--account', '--after', '--limit'].includes(flag) ||
      seen.has(flag) ||
      !value ||
      value.startsWith('--')
    )
      throw new Error('ACCESS_AUDIT_ARGS_INVALID')
    seen.add(flag)
    if (flag === '--account') values.accountId = value
    else if (flag === '--after') values.afterId = value
    else {
      if (!/^[0-9]{1,3}$/.test(value)) throw new Error('ACCESS_AUDIT_ARGS_INVALID')
      values.limit = Number(value)
    }
  }
  return parseAccessAuditRequest(values)
}

export async function runAccessAuditCli(args: readonly string[], env: NodeJS.ProcessEnv) {
  const request = parseAccessAuditArgs(args)
  const raw = env.MEMBERS_ACCESS_AUDIT_DATABASE_URL
  if (!raw) throw new Error('ACCESS_AUDIT_DATABASE_REQUIRED')
  let target: URL
  try {
    target = new URL(raw)
  } catch {
    throw new Error('ACCESS_AUDIT_DATABASE_INVALID')
  }
  if (!['postgres:', 'postgresql:'].includes(target.protocol))
    throw new Error('ACCESS_AUDIT_DATABASE_INVALID')
  const connection = createDbConnection(target.toString(), {
    max: 1,
    ssl: target.searchParams.get('sslmode') === 'require',
    statementTimeoutMs: 5000,
  })
  try {
    return await readEntitlementAccessAuditPage(connection.db, request)
  } finally {
    await connection.close()
  }
}

if (import.meta.main) {
  try {
    const page = await runAccessAuditCli(process.argv.slice(2), process.env)
    console.log(JSON.stringify(page))
  } catch (error) {
    // No DSN, SQL parameters, contact, original body or connection stack in this diagnostic.
    const code =
      error instanceof z.ZodError
        ? 'ACCESS_AUDIT_INPUT_INVALID'
        : error instanceof Error && /^ACCESS_AUDIT_[A-Z_]+$/.test(error.message)
          ? error.message
          : 'ACCESS_AUDIT_FAILED'
    console.error(code)
    process.exitCode = 1
  }
}
