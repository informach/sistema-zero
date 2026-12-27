/**
 * MP-28/MP-61: as leituras da regra de hospedagem sobre os bancos (Hub e Members), usadas pela
 * prévia (`preview-hosting-rule.ts`), pelo plano e conferência da virada e pelo ensaio
 * (`rehearse-migration.ts`). Toda conexão abre com `default_transaction_read_only`: o próprio
 * Postgres recusa qualquer escrita.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import type {
  HostingRuleMigrationLedger,
  HostingRuleMigrationReceipt,
  HostingRuleRevalidation,
  PublicationKey,
} from '../src/application/studio/hosting-rule-migration'
import { previewRevalidation } from '../src/application/studio/hosting-rule-migration'
import {
  type HostingRulePreview,
  type PreviewPublication,
  previewHostingRule,
} from '../src/application/studio/hosting-rule-preview'
import { DrizzleAccessRightsRepository } from '../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleEntitlementRepository } from '../src/infrastructure/persistence/drizzle/entitlement.repository'
import { readKidsRegistryOwners } from '../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { schema } from '../src/infrastructure/persistence/drizzle/schema'

const PAGE = 500

/** Conexão que o próprio Postgres impede de escrever (o nome aparece no `pg_stat_activity`). */
export function readOnlyConnection(url: string, applicationName = 'mp28-previa') {
  return postgres(url, {
    max: 2,
    connect_timeout: 15,
    onnotice: () => {},
    connection: {
      application_name: applicationName,
      default_transaction_read_only: true,
      statement_timeout: 60_000,
      idle_in_transaction_session_timeout: 60_000,
    },
  })
}

type ThreadRow = {
  id: string
  play_id: string
  status: string
  author_id: string
  author_account_id: string | null
  audience: 'kids' | 'adult'
}

const toPublication = (row: ThreadRow): PreviewPublication => ({
  playId: row.play_id,
  audience: row.audience === 'adult' ? 'adult' : 'kids',
  status: row.status,
  authorId: row.author_id,
  authorAccountId: row.author_account_id,
})

/** Os jogos do Mural (todo post de vitrine com jogo), em páginas, pelo id do post. */
export async function readMuralPublications(hub: postgres.Sql): Promise<PreviewPublication[]> {
  const publications: PreviewPublication[] = []
  let after = '00000000-0000-0000-0000-000000000000'
  for (;;) {
    const rows = await hub<ThreadRow[]>`
      select t.id, t.play_id, t.status, t.author_id, t.author_account_id, s.audience
      from hub.threads t
      join hub.channels c on c.id = t.channel_id
      join hub.spaces s on s.id = c.space_id
      where t.is_showcase = true and t.play_id is not null and t.id > ${after}
      order by t.id
      limit ${PAGE}
    `
    for (const row of rows) publications.push(toPublication(row))
    if (rows.length < PAGE) break
    after = rows.at(-1)!.id
  }
  return publications
}

/** Os posts de agora destes jogos (o lote de uma conferência). Post apagado não volta. */
export async function readMuralPublicationsByKey(
  hub: postgres.Sql,
  keys: readonly PublicationKey[],
): Promise<PreviewPublication[]> {
  if (!keys.length) return []
  const wanted = new Set(keys.map((key) => `${key.audience}:${key.playId}`))
  const rows = await hub<ThreadRow[]>`
    select t.id, t.play_id, t.status, t.author_id, t.author_account_id, s.audience
    from hub.threads t
    join hub.channels c on c.id = t.channel_id
    join hub.spaces s on s.id = c.space_id
    where t.is_showcase = true and t.play_id in ${hub([...new Set(keys.map((k) => k.playId))])}
    order by t.id
  `
  return rows.map(toPublication).filter((p) => wanted.has(`${p.audience}:${p.playId}`))
}

/** As leituras do Members que a `HostedPlayService` usa (registro, matrículas e licenças). */
export function membersReaders(members: postgres.Sql) {
  const db = drizzle(members, { schema, casing: 'snake_case' })
  const entitlements = new DrizzleEntitlementRepository(db)
  const grants = new DrizzleAccessRightsRepository(db)
  return {
    kidsRegistry: { owners: (ids: readonly string[]) => readKidsRegistryOwners(db, ids) },
    entitlements,
    profileEvidence: (profileId: string) => grants.profileEvidence(profileId),
  }
}

/** A prévia da MP-28 sobre os bancos. */
export async function previewFromDatabases(input: {
  hub: postgres.Sql
  members: postgres.Sql
  now: Date
}): Promise<HostingRulePreview> {
  return previewHostingRule({
    publications: await readMuralPublications(input.hub),
    now: input.now,
    ...membersReaders(input.members),
  })
}

/** A releitura de um lote sobre os bancos, pela mesma conta da prévia. */
export function revalidationFromDatabases(input: {
  hub: postgres.Sql
  members: postgres.Sql
  now: () => Date
}): HostingRuleRevalidation {
  const readers = membersReaders(input.members)
  return (keys) =>
    previewRevalidation({
      ...readers,
      now: input.now(),
      publications: (wanted) => readMuralPublicationsByKey(input.hub, wanted),
    })(keys)
}

const SHA = /^[a-f0-9]{64}$/

/**
 * O livro dos lotes conferidos em arquivos (`<pasta>/<hash do plano>/lote-<n>.json`), fora do
 * banco: a conferência não escreve em nenhum esquema. Voltar atrás um lote apaga só o recibo.
 */
export function fileHostingRuleMigrationLedger(directory: string): HostingRuleMigrationLedger {
  const folder = (plan: string) => {
    if (!SHA.test(plan)) throw new Error('Hash de plano inválido.')
    return join(directory, plan)
  }
  const file = (plan: string, batch: number) => {
    if (!Number.isInteger(batch) || batch < 0) throw new Error('Lote inválido.')
    return join(folder(plan), `lote-${String(batch).padStart(4, '0')}.json`)
  }
  const read = async (path: string) => {
    try {
      return JSON.parse(await readFile(path, 'utf8')) as HostingRuleMigrationReceipt
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }
  return {
    read: (plan, batch) => read(file(plan, batch)),
    async write(receipt) {
      await mkdir(folder(receipt.planSha256), { recursive: true })
      await writeFile(
        file(receipt.planSha256, receipt.batch),
        `${JSON.stringify(receipt, null, 2)}\n`,
      )
    },
    async discard(plan, batch) {
      const path = file(plan, batch)
      if (!(await read(path))) return false
      await rm(path)
      return true
    },
    async list(plan) {
      let names: string[]
      try {
        names = await readdir(folder(plan))
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
        throw error
      }
      const receipts: HostingRuleMigrationReceipt[] = []
      for (const name of names.filter((n) => /^lote-\d{4}\.json$/.test(n)).sort()) {
        const receipt = await read(join(folder(plan), name))
        if (receipt) receipts.push(receipt)
      }
      return receipts
    },
  }
}
