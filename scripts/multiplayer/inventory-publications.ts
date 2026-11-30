import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { createDbConnection } from '../../packages/hub/src/infrastructure/persistence/drizzle/db'
import { DrizzleStudioPublicationInventoryRepository } from '../../packages/hub/src/infrastructure/persistence/drizzle/studio-publication-inventory.repository'
import { StudioProfileOwnershipGateway } from '../../packages/members/src/infrastructure/gateways/auth-profile-ownership.gateway'
import { StudioPublicationProofGateway } from '../../packages/members/src/infrastructure/gateways/studio-publication-proof.gateway'
import { StudioRevisionProofGateway } from '../../packages/members/src/infrastructure/gateways/studio-revision-proof.gateway'
import { collectPublicationInventory, writePublicationInventory } from './publication-inventory'

// Use bun --no-env-file. No DATABASE_URL, inherited application token or .env fallback.
function required(name: string) {
  const value = process.env[`MP_INVENTORY_${name}`]
  if (!value) throw new Error(`Configure MP_INVENTORY_${name} explicitamente.`)
  return value
}
const settings = {
  database: required('HUB_DATABASE_URL'),
  directory: resolve(required('OUTPUT_DIRECTORY')),
  hub: required('HUB_URL'),
  secret: required('HUB_HMAC_SECRET'),
  auth: required('AUTH_URL'),
  authToken: required('AUTH_TOKEN'),
  runtime: required('RUNTIME_URL'),
  runtimeToken: required('RUNTIME_TOKEN'),
}
const source = new StudioPublicationProofGateway({
    baseUrl: settings.hub,
    secret: settings.secret,
  }),
  profiles = new StudioProfileOwnershipGateway({
    baseUrl: settings.auth,
    internalToken: settings.authToken,
  }),
  revisions = new StudioRevisionProofGateway({
    baseUrl: settings.runtime,
    token: settings.runtimeToken,
  })
// The database role should have SELECT only. Every operation additionally opens READ ONLY transactions.
const connection = createDbConnection(settings.database, { max: 1, statementTimeoutMs: 5000 })
try {
  const report = await collectPublicationInventory({
    observations: new DrizzleStudioPublicationInventoryRepository(connection.db),
    source,
    profiles,
    revisions,
  })
  const receipt = await writePublicationInventory(
    settings.directory,
    `publications-${randomUUID()}`,
    report,
  )
  console.log(
    JSON.stringify({
      ...receipt,
      publications: report.entries.length,
      verified: report.entries.filter((entry) => entry.resolution === 'verified-evidence').length,
    }),
  )
} finally {
  await connection.close()
}
