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
import { hostingRulePreviewMarkdown } from '../src/application/studio/hosting-rule-preview'
import { previewFromDatabases, readOnlyConnection } from './hosting-rule-sources'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Defina ${name} (a prévia não usa nenhum valor implícito).`)
  return value
}

async function main() {
  const hubUrl = required('MP_PREVIEW_HUB_DATABASE_URL')
  const membersUrl = required('MP_PREVIEW_MEMBERS_DATABASE_URL')
  const output = resolve(required('MP_PREVIEW_OUTPUT_DIRECTORY'))
  const now = new Date(process.env.MP_PREVIEW_NOW ?? Date.now())
  if (!Number.isFinite(now.getTime())) throw new Error('MP_PREVIEW_NOW inválido.')

  const hub = readOnlyConnection(hubUrl)
  const members = readOnlyConnection(membersUrl)
  try {
    // As leituras moram em `hosting-rule-sources.ts` (as mesmas do plano e do ensaio da MP-61).
    const preview = await previewFromDatabases({ hub, members, now })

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
