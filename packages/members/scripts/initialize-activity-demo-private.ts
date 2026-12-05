import { DrizzleActivityDemoPrivateRepository } from '../src/infrastructure/persistence/drizzle/activity-demo-private.repository'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { demoPrivateInitializationContext } from './activity-demo-private-context'

// Validate project/environment/service/deployment/SHA BEFORE opening any database connection.
const evidence = demoPrivateInitializationContext(process.argv.slice(2), process.env)
const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL do serviço obrigatória.')
const connection = createDbConnection(databaseUrl)
try {
  const receipt = await new DrizzleActivityDemoPrivateRepository(
    connection.db,
  ).initializeEmptySource(evidence)
  process.stdout.write(
    `${JSON.stringify({ operationId: receipt.id, state: receipt.state, requestHash: receipt.requestHash })}\n`,
  )
} finally {
  await connection.close()
}
