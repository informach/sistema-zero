import { z } from 'zod'
import { FamilyIdentityBackfillCommandSchema } from '../src/domain/family/family-identity-backfill'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyIdentityBackfillRepository } from '../src/infrastructure/persistence/drizzle/family-identity-backfill.repository'

async function main() {
  const args = process.argv.slice(2)
  const flags = new Map<string, string>()
  let apply = false
  let dryRun = false
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    if (flag === '--apply') {
      if (dryRun) throw new Error('Escolha somente um modo de execução.')
      if (apply) throw new Error('Flag repetida.')
      apply = true
      continue
    }
    if (flag === '--dry-run') {
      if (apply || dryRun) throw new Error('Escolha somente um modo de execução.')
      dryRun = true
      continue
    }
    if (!flag || !['--environment', '--run-id', '--profiles', '--limit'].includes(flag))
      throw new Error('Use --environment, --dry-run, --apply, --run-id, --profiles e --limit.')
    const value = args[++i]
    if (!value || value.startsWith('--') || flags.has(flag))
      throw new Error('Argumento ausente ou repetido.')
    flags.set(flag, value)
  }
  const target = z.enum(['local', 'staging', 'production']).parse(flags.get('--environment'))
  const databaseUrl = z
    .url()
    .refine((raw) => ['postgres:', 'postgresql:'].includes(new URL(raw).protocol))
    .parse(process.env.DATABASE_URL)
  const address = new URL(databaseUrl)
  if (target === 'local') {
    if (
      !['localhost', '127.0.0.1', '[::1]'].includes(address.hostname) ||
      process.env.RAILWAY_ENVIRONMENT_NAME
    )
      throw new Error('O alvo local exige PostgreSQL local fora dos ambientes Railway.')
  } else if (process.env.RAILWAY_ENVIRONMENT_NAME !== target)
    throw new Error('O ambiente declarado difere dos metadados do ambiente Railway.')
  const limit = z.coerce
    .number()
    .int()
    .min(1)
    .max(200)
    .parse(flags.get('--limit') ?? '50')
  if (!apply && (flags.has('--run-id') || flags.has('--profiles')))
    throw new Error('Sem --apply, esta ferramenta faz somente leitura do inventário atual.')
  const command = apply
    ? FamilyIdentityBackfillCommandSchema.parse({
        runId: flags.get('--run-id'),
        selection: flags.has('--profiles')
          ? { kind: 'profiles', profileIds: flags.get('--profiles')?.split(',') }
          : { kind: 'all_existing' },
      })
    : null
  const connection = createDbConnection(databaseUrl, { max: 2 })
  try {
    const repository = new DrizzleFamilyIdentityBackfillRepository(connection.db, () =>
      crypto.randomUUID(),
    )
    if (!command)
      console.log(
        JSON.stringify({ environment: target, ...(await repository.preview(new Date())) }),
      )
    else {
      await repository.start(command, new Date())
      let report = await repository.report(command.runId)
      for (let processed = 0; processed < limit && report?.state === 'running'; processed++) {
        const result = await repository.next(command.runId, new Date())
        report = result.summary
        if (!result.processed) break
      }
      console.log(JSON.stringify({ mode: 'apply', environment: target, ...report }))
      if (!report || report.state === 'needs_review') process.exitCode = 2
    }
  } catch (error) {
    console.error(
      JSON.stringify({
        error: 'FAMILY_IDENTITY_BACKFILL_FAILED',
        code:
          error && typeof error === 'object' && 'code' in error
            ? String(error.code)
            : 'UNEXPECTED_ERROR',
      }),
    )
    process.exitCode = 1
  } finally {
    await connection.close()
  }
}

void main().catch(() => {
  console.error(JSON.stringify({ error: 'FAMILY_IDENTITY_BACKFILL_CONFIGURATION_FAILED' }))
  process.exitCode = 1
})
