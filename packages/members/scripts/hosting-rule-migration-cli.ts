/**
 * MP-61: o plano e a conferência da virada da regra de hospedagem dos jogos INDIVIDUAIS do Mural.
 * SOMENTE LEITURA nos bancos (as conexões abrem com `default_transaction_read_only`); os arquivos
 * vão para pastas do operador.
 *
 *   # 1. O plano, com hash, a partir da prévia da MP-28 (mesmas variáveis da prévia):
 *   MP_PREVIEW_HUB_DATABASE_URL=... MP_PREVIEW_MEMBERS_DATABASE_URL=... \
 *   MP_PREVIEW_OUTPUT_DIRECTORY=... [MP_MIGRATION_BATCH_SIZE=25] \
 *     bun --no-env-file scripts/multiplayer/hosting-rule-migration.ts plano
 *
 *   # 2. A conferência dos lotes do plano aprovado (todos, ou os de `MP_MIGRATION_BATCHES=0,3`):
 *   MP_PREVIEW_HUB_DATABASE_URL=... MP_PREVIEW_MEMBERS_DATABASE_URL=... \
 *   MP_MIGRATION_PLAN_FILE=.../plano-regra-hospedagem-<hash>.json \
 *   MP_MIGRATION_LEDGER_DIRECTORY=... \
 *     bun --no-env-file scripts/multiplayer/hosting-rule-migration.ts conferir
 *
 * A conferência termina com código 1 se algum lote saiu `PLAN_STALE` (é preciso um plano novo) e
 * diz se a virada está liberada (todos os lotes do mesmo plano conferidos na última hora). Nenhum
 * destes comandos liga a regra, avisa alguém ou apaga alguma coisa.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import {
  applyHostingRuleMigrationBatch,
  type HostingRuleMigrationPlan,
  hostingRuleActivationReadiness,
  hostingRuleMigrationPlanMarkdown,
  planHostingRuleMigration,
} from '../src/application/studio/hosting-rule-migration'
import {
  fileHostingRuleMigrationLedger,
  previewFromDatabases,
  readOnlyConnection,
  revalidationFromDatabases,
} from './hosting-rule-sources'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Defina ${name} (o comando não usa nenhum valor implícito).`)
  return value
}

function clock(): Date {
  const now = new Date(process.env.MP_PREVIEW_NOW ?? Date.now())
  if (!Number.isFinite(now.getTime())) throw new Error('MP_PREVIEW_NOW inválido.')
  return now
}

async function plan(hub: ReturnType<typeof readOnlyConnection>, members: typeof hub) {
  const output = resolve(required('MP_PREVIEW_OUTPUT_DIRECTORY'))
  const batchSize = Number(process.env.MP_MIGRATION_BATCH_SIZE ?? 25)
  const preview = await previewFromDatabases({ hub, members, now: clock() })
  const result = await planHostingRuleMigration(preview, { batchSize })
  await mkdir(output, { recursive: true })
  const base = join(output, `plano-regra-hospedagem-${result.sha256.slice(0, 12)}`)
  await writeFile(`${base}.json`, `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' })
  await writeFile(`${base}.md`, `${hostingRuleMigrationPlanMarkdown(result)}\n`, { flag: 'wx' })
  console.log(`Plano gravado: ${base}.json e .md`)
  console.log(`SHA-256 do plano: ${result.sha256}`)
  console.log(`SHA-256 da prévia: ${result.previewSha256}`)
  console.log(JSON.stringify({ lotes: result.batches.length, classes: result.classes }))
}

async function check(hub: ReturnType<typeof readOnlyConnection>, members: typeof hub) {
  const approved = JSON.parse(
    await readFile(resolve(required('MP_MIGRATION_PLAN_FILE')), 'utf8'),
  ) as HostingRuleMigrationPlan
  const ledger = fileHostingRuleMigrationLedger(resolve(required('MP_MIGRATION_LEDGER_DIRECTORY')))
  const only = process.env.MP_MIGRATION_BATCHES?.split(',').map((n) => Number(n.trim()))
  const revalidate = revalidationFromDatabases({ hub, members, now: clock })
  let stale = false
  for (const batch of approved.batches) {
    if (only && !only.includes(batch.index)) continue
    const started = performance.now()
    const result = await applyHostingRuleMigrationBatch({
      plan: approved,
      batch: batch.index,
      revalidate,
      ledger,
      now: clock(),
    })
    const ms = Math.round(performance.now() - started)
    if (!result.applied) {
      if (result.code === 'PLAN_STALE') stale = true
      console.log(
        JSON.stringify({ lote: batch.index, ms, ...result }, (key, value) =>
          // Só a contagem dos jogos que mudaram vai ao terminal; os ids ficam no plano.
          key === 'changed' && Array.isArray(value) ? value.length : value,
        ),
      )
      if (result.code !== 'PLAN_STALE') process.exit(2)
      continue
    }
    console.log(
      JSON.stringify({
        lote: batch.index,
        ms,
        conferido: true,
        jaConferido: result.alreadyApplied,
        recibo: result.receipt.sha256,
      }),
    )
  }
  const readiness = hostingRuleActivationReadiness(
    approved,
    await ledger.list(approved.sha256),
    clock(),
  )
  console.log(JSON.stringify({ plano: approved.sha256, viradaLiberada: readiness }))
  if (stale) {
    console.log('Algum lote mudou depois do plano (PLAN_STALE): gere e aprove um plano novo.')
    process.exitCode = 1
  }
}

async function main() {
  const mode = process.argv[2]
  if (mode !== 'plano' && mode !== 'conferir') throw new Error('Use "plano" ou "conferir".')
  const hub = readOnlyConnection(required('MP_PREVIEW_HUB_DATABASE_URL'), 'mp61-virada')
  const members = readOnlyConnection(required('MP_PREVIEW_MEMBERS_DATABASE_URL'), 'mp61-virada')
  try {
    if (mode === 'plano') await plan(hub, members)
    else await check(hub, members)
  } finally {
    await Promise.all([hub.end({ timeout: 5 }), members.end({ timeout: 5 })])
  }
}

await main()
