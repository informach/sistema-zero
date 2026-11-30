import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { HostingBenefitsPlanSelectionSchema } from '../../packages/core/src/multiplayer/hosting-benefits'
import { createHostingBenefitsAuditConnection } from '../../packages/members/src/infrastructure/persistence/drizzle/hosting-benefits-audit'
import { collectCatalogBenefitsPlan } from './catalog-benefits-plan'

// bun --no-env-file. Explicit audit credentials, preferably SELECT-only roles. Never DATABASE_URL.
function required(name: string) {
  const value = process.env[`MP_BENEFITS_${name}`]
  if (!value) throw new Error(`Configure MP_BENEFITS_${name} explicitamente.`)
  return value
}
const selectionBytes = await readFile(resolve(required('SELECTION_FILE')))
if (selectionBytes.byteLength > 256 * 1024) throw new Error('A seleção excede o limite de tamanho.')
const selection = HostingBenefitsPlanSelectionSchema.parse(
  JSON.parse(selectionBytes.toString('utf8')),
)
const clients: Array<{ close(): Promise<void> }> = []
try {
  const catalog = selection.offers.length
    ? createHostingBenefitsAuditConnection(required('CATALOG_DATABASE_URL'))
    : undefined
  if (catalog) clients.push(catalog)
  const members = selection.institutionEntitlements.length
    ? createHostingBenefitsAuditConnection(required('MEMBERS_DATABASE_URL'))
    : undefined
  if (members) clients.push(members)
  const report = await collectCatalogBenefitsPlan({
    selection,
    now: new Date(),
    ...(catalog ? { catalog: catalog.sql } : {}),
    ...(members ? { members: members.sql } : {}),
  })
  const directory = resolve(required('OUTPUT_DIRECTORY'))
  await mkdir(directory, { recursive: true })
  const path = resolve(directory, `hosting-benefits-${randomUUID()}.json`),
    file = await open(path, 'wx', 0o600)
  try {
    await file.writeFile(`${JSON.stringify(report, null, 2)}\n`, 'utf8')
  } finally {
    await file.close()
  }
  console.log(
    JSON.stringify({
      path,
      mode: report.mode,
      offers: report.offers.length,
      institutionEntitlements: report.institutionEntitlements.length,
      activation: report.activation,
    }),
  )
} finally {
  await Promise.all(clients.map((client) => client.close()))
}
