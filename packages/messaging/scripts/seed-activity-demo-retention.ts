import type { TemplateRepository } from '../src/domain/ports/template-repository.port'
import { Template } from '../src/domain/template/template.aggregate'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleTemplateRepository } from '../src/infrastructure/persistence/drizzle/template.repository'
import { seeds } from './seed-templates'

/** One template only; preview by default, preserving disabled state and every sender. No delivery. */
export async function seedActivityDemoRetention(
  repository: Pick<TemplateRepository, 'findByChannelAndKey' | 'create' | 'update'>,
  options: { apply: boolean; now: Date },
) {
  const selected = seeds.filter((seed) => seed.key === 'activity-demo-retention')
  const seed = selected[0]
  if (
    selected.length !== 1 ||
    !seed ||
    seed.channel !== 'email' ||
    !Number.isFinite(options.now.getTime())
  )
    throw new Error('DEMO_TEMPLATE_CONTRACT')
  let existing = await repository.findByChannelAndKey(seed.channel, seed.key)
  const matches = (value: Template) =>
    value.state.body === seed.body &&
    value.state.subject === seed.subject &&
    JSON.stringify(value.state.variables) === JSON.stringify(seed.variables)
  if (options.apply) {
    if (existing) {
      if (!matches(existing)) {
        existing.update(
          { name: seed.name, subject: seed.subject, body: seed.body, variables: seed.variables },
          options.now,
        )
        await repository.update(existing)
      }
    } else {
      existing = Template.create({ id: crypto.randomUUID(), ...seed, now: options.now })
      await repository.create(existing)
    }
  }
  return {
    key: seed.key,
    mode: options.apply ? 'apply' : 'preview',
    ready: Boolean(existing?.state.active && matches(existing)),
  }
}

async function main() {
  const [flag, environment, ...rest] = process.argv.slice(2)
  if (
    flag !== '--environment' ||
    !environment ||
    !['local', 'staging', 'production'].includes(environment) ||
    rest.some((arg) => arg !== '--apply') ||
    rest.length > 1
  )
    throw new Error('ARGUMENTS')
  const raw = process.env.DATABASE_URL
  if (!raw) throw new Error('DATABASE_MISSING')
  const url = new URL(raw)
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('DATABASE_PROTOCOL')
  if (environment === 'local') {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('LOCAL_SCOPE')
  } else {
    const environments = {
      staging: 'f634cff6-aafb-4804-8b69-172fad4e946e',
      production: '19c212a5-85c0-493c-9630-a7a0569e8412',
    }
    if (
      process.env.RAILWAY_PROJECT_ID !== '415d5a1c-5f75-432c-8445-b395d0977ce3' ||
      process.env.RAILWAY_ENVIRONMENT_ID !== environments[environment as keyof typeof environments]
    )
      throw new Error('RAILWAY_SCOPE')
  }
  const connection = createDbConnection(raw, { max: 1 })
  try {
    console.log(
      JSON.stringify(
        await seedActivityDemoRetention(new DrizzleTemplateRepository(connection.db), {
          apply: rest.includes('--apply'),
          now: new Date(),
        }),
      ),
    )
  } finally {
    await connection.close()
  }
}
if (import.meta.main)
  main().catch(() => {
    console.error('Não foi possível preparar o aviso de retenção.')
    process.exitCode = 1
  })
