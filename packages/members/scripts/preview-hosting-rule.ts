/**
 * MP-28: a prévia (dry-run) do que a regra de hospedagem dos jogos individuais do Mural
 * (T + 12 meses) muda nas contas existentes. SOMENTE LEITURA: as duas conexões abrem com
 * `default_transaction_read_only`, então qualquer escrita falha no próprio Postgres.
 *
 * Uso (variáveis explícitas, sem cair em `DATABASE_URL` nem em token de outra aplicação):
 *
 *   MP_PREVIEW_HUB_DATABASE_URL=postgres://...      (leitura do schema `hub`)
 *   MP_PREVIEW_MEMBERS_DATABASE_URL=postgres://...  (leitura do schema `members`)
 *   MP_PREVIEW_OUTPUT_DIRECTORY=./.cache/mp28        (criado se faltar; os arquivos são novos)
 *   MP_PREVIEW_NOW=2027-01-01T00:00:00Z              (opcional; padrão: agora)
 *   bun --no-env-file scripts/multiplayer/preview-hosting-rule.ts
 *
 * Usa a MESMA `HostedPlayService` do `/jogar`, com a regra ligada, sobre cada jogo do Mural. Saída:
 * `previa-regra-hospedagem-<carimbo>.json` e `.md` (criação exclusiva) e o SHA-256 no terminal.
 * Ninguém é avisado, nada é apagado, nenhuma regra é ligada por este comando.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import {
  hostingRulePreviewMarkdown,
  type PreviewPublication,
  previewHostingRule,
} from '../src/application/studio/hosting-rule-preview'
import { DrizzleAccessRightsRepository } from '../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleEntitlementRepository } from '../src/infrastructure/persistence/drizzle/entitlement.repository'
import { readKidsRegistryOwners } from '../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { schema } from '../src/infrastructure/persistence/drizzle/schema'

const PAGE = 500

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Defina ${name} (a prévia não usa nenhum valor implícito).`)
  return value
}

/** Conexão que o próprio Postgres impede de escrever. */
function readOnly(url: string) {
  return postgres(url, {
    max: 2,
    connect_timeout: 15,
    connection: {
      default_transaction_read_only: true,
      statement_timeout: 60_000,
      idle_in_transaction_session_timeout: 60_000,
    },
  })
}

async function main() {
  const hubUrl = required('MP_PREVIEW_HUB_DATABASE_URL')
  const membersUrl = required('MP_PREVIEW_MEMBERS_DATABASE_URL')
  const output = resolve(required('MP_PREVIEW_OUTPUT_DIRECTORY'))
  const now = new Date(process.env.MP_PREVIEW_NOW ?? Date.now())
  if (!Number.isFinite(now.getTime())) throw new Error('MP_PREVIEW_NOW inválido.')

  const hub = readOnly(hubUrl)
  const members = readOnly(membersUrl)
  try {
    // Os jogos do Mural (todo post de vitrine com jogo), em páginas, pelo id do post.
    const publications: PreviewPublication[] = []
    let after = '00000000-0000-0000-0000-000000000000'
    for (;;) {
      const rows = await hub<
        {
          id: string
          play_id: string
          status: string
          author_id: string
          author_account_id: string | null
          audience: 'kids' | 'adult'
        }[]
      >`
        select t.id, t.play_id, t.status, t.author_id, t.author_account_id, s.audience
        from hub.threads t
        join hub.channels c on c.id = t.channel_id
        join hub.spaces s on s.id = c.space_id
        where t.is_showcase = true and t.play_id is not null and t.id > ${after}
        order by t.id
        limit ${PAGE}
      `
      for (const row of rows)
        publications.push({
          playId: row.play_id,
          audience: row.audience === 'adult' ? 'adult' : 'kids',
          status: row.status,
          authorId: row.author_id,
          authorAccountId: row.author_account_id,
        })
      if (rows.length < PAGE) break
      after = rows.at(-1)!.id
    }

    const db = drizzle(members, { schema, casing: 'snake_case' })
    const entitlements = new DrizzleEntitlementRepository(db)
    const grants = new DrizzleAccessRightsRepository(db)
    const preview = await previewHostingRule({
      publications,
      now,
      kidsRegistry: { owners: (ids) => readKidsRegistryOwners(db, ids) },
      entitlements,
      profileEvidence: (profileId) => grants.profileEvidence(profileId),
    })

    await mkdir(output, { recursive: true })
    const stamp = now.toISOString().replace(/[:.]/g, '-')
    const base = join(output, `previa-regra-hospedagem-${stamp}`)
    await writeFile(`${base}.json`, `${JSON.stringify(preview, null, 2)}\n`, { flag: 'wx' })
    await writeFile(`${base}.md`, `${hostingRulePreviewMarkdown(preview)}\n`, { flag: 'wx' })
    console.log(`Prévia gravada: ${base}.json e .md`)
    console.log(`SHA-256: ${preview.sha256}`)
    console.log(JSON.stringify(preview.totals))
  } finally {
    await Promise.all([hub.end({ timeout: 5 }), members.end({ timeout: 5 })])
  }
}

await main()
