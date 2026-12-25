import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { RightsInterval } from '@sistemazero/core/multiplayer/hosted-play'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import type { EntitlementState } from '../../domain/entitlement/entitlement.aggregate'
import { type HostedPlayAdultFamilyPackage, HostedPlayService } from './hosted-play.service'

/**
 * MP-28: a prévia (somente leitura) do que a regra de hospedagem muda nas contas existentes. Roda a
 * MESMA `HostedPlayService` do `/jogar`, com a regra ligada, sobre cada jogo do Mural, sem escrever
 * nada. Nada é apagado pela regra: o jogo adormecido guarda fonte, capa e endereço.
 */
export interface PreviewPublication {
  playId: string
  audience: 'kids' | 'adult'
  /** O estado do post no Mural (`visible`, `hidden`, `pending`, ...). */
  status: string
  authorId: string
  authorAccountId: string | null
}

export type PreviewState =
  /** Alguma fonte vale agora. */
  | 'no-ar'
  /** A fonte acabou em T; segue no ar até T + 12 meses. */
  | 'no-ar-na-cauda'
  /** Passou de T + 12 meses: adormeceria com a regra ligada. */
  | 'adormeceria'
  /** Sem fonte ou sem dono comprovado: não existe T, nada muda; revisão humana. */
  | 'ambiguo'
  /** O post não está visível no Mural: a regra não se aplica (o link já não abre). */
  | 'fora-do-mural'

export interface PreviewEntry {
  playId: string
  audience: 'kids' | 'adult'
  muralStatus: string
  authorId: string
  accountId: string | null
  ownership: 'verified' | 'unresolved' | null
  state: PreviewState
  reason: string
  /** T: o fim da cobertura atual ou da última que acabou. */
  rightsEnd: string | null
  /** T + 12 meses. */
  singlePlayerEnd: string | null
  sources: { sourceId: string; startsAt: string; endsAt: string | null }[]
}

export interface HostingRulePreview {
  version: 1
  generatedAt: string
  readOnly: true
  totals: Record<PreviewState, number>
  accounts: { accountId: string; entries: PreviewEntry[] }[]
  sha256: string
}

const REASONS: Record<Exclude<PreviewState, 'fora-do-mural'>, string> = {
  'no-ar': 'Uma fonte do autor vale agora.',
  'no-ar-na-cauda': 'A última fonte acabou (T); o jogo segue no ar até T + 12 meses.',
  adormeceria: 'Passou de T + 12 meses sem fonte nova: o jogo ficaria guardado (nada é apagado).',
  ambiguo: 'Nenhuma fonte do autor valeu até agora: não existe T e nada muda.',
}

export async function previewHostingRule(input: {
  publications: readonly PreviewPublication[]
  kidsRegistry: {
    owners(ids: readonly string[]): Promise<readonly { userId: string; accountId: string | null }[]>
  }
  entitlements: { listByUserId(userId: string): Promise<{ toSnapshot(): EntitlementState }[]> }
  profileEvidence: (profileId: string) => Promise<readonly GrantEvidence[]>
  /** MP-11 (Passo 2): o pacote da Família do adulto, quando o script tem o Auth. */
  adultFamilyPackage?: HostedPlayAdultFamilyPackage
  now: Date
}): Promise<HostingRulePreview> {
  const byKey = new Map(input.publications.map((p) => [`${p.audience}:${p.playId}`, p]))
  const service = new HostedPlayService({
    hub: {
      async checkPlay(playId, audience) {
        const found = byKey.get(`${audience}:${playId}`)
        return found
          ? {
              visible: found.status === 'visible',
              authorId: found.authorId,
              authorAccountId: found.authorAccountId,
            }
          : { visible: false, authorId: null, authorAccountId: null }
      },
    },
    kidsRegistry: input.kidsRegistry,
    entitlements: input.entitlements,
    profileEvidence: input.profileEvidence,
    ...(input.adultFamilyPackage ? { adultFamilyPackage: input.adultFamilyPackage } : {}),
    clock: () => input.now,
    rule: 'enforced',
  })
  const entries: PreviewEntry[] = []
  for (const publication of input.publications) {
    const base = {
      playId: publication.playId,
      audience: publication.audience,
      muralStatus: publication.status,
      authorId: publication.authorId.toLowerCase(),
    }
    if (publication.status !== 'visible') {
      entries.push({
        ...base,
        accountId: publication.authorAccountId?.toLowerCase() ?? null,
        ownership: null,
        state: 'fora-do-mural',
        reason: `O post está "${publication.status}" no Mural: o link já não abre o jogo.`,
        rightsEnd: null,
        singlePlayerEnd: null,
        sources: [],
      })
      continue
    }
    const decision = await service.decide({
      version: 1,
      playId: publication.playId,
      audience: publication.audience,
      revision: null,
      surface: 'play',
    })
    const binding = decision.binding
    const execution = decision.execution
    let sources: RightsInterval[] = []
    if (binding?.ownership === 'verified' && binding.accountId)
      sources = await service.intervalsOf(
        publication.audience,
        binding.authorId,
        binding.accountId,
        input.now,
      )
    const state: PreviewState =
      execution?.state === 'covered'
        ? 'no-ar'
        : execution?.state === 'tail'
          ? 'no-ar-na-cauda'
          : execution?.state === 'dormant'
            ? 'adormeceria'
            : 'ambiguo'
    entries.push({
      ...base,
      accountId: binding?.accountId ?? null,
      ownership: binding?.ownership ?? null,
      state,
      reason:
        state === 'ambiguo' && binding?.ownership === 'unresolved'
          ? 'Dono não comprovado (a conta do post não bate com o registro do perfil): não existe T e nada muda.'
          : REASONS[state as Exclude<PreviewState, 'fora-do-mural'>],
      rightsEnd: execution?.rightsEnd ?? null,
      singlePlayerEnd: execution?.singlePlayerEnd ?? null,
      sources: sources.map(({ sourceId, startsAt, endsAt }) => ({ sourceId, startsAt, endsAt })),
    })
  }
  const groups = new Map<string, PreviewEntry[]>()
  for (const entry of entries) {
    const key = entry.accountId ?? `sem-conta:${entry.authorId}`
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  const accounts = [...groups.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([accountId, list]) => ({
      accountId,
      entries: list.sort((a, b) => (a.playId < b.playId ? -1 : a.playId > b.playId ? 1 : 0)),
    }))
  const totals: Record<PreviewState, number> = {
    'no-ar': 0,
    'no-ar-na-cauda': 0,
    adormeceria: 0,
    ambiguo: 0,
    'fora-do-mural': 0,
  }
  for (const entry of entries) totals[entry.state]++
  const body = {
    version: 1 as const,
    generatedAt: input.now.toISOString(),
    readOnly: true as const,
    totals,
    accounts,
  }
  return { ...body, sha256: await sha256Hex(canonicalJson(body)) }
}

/** A prévia em Markdown, para mostrar à dona. */
export function hostingRulePreviewMarkdown(preview: HostingRulePreview): string {
  const label: Record<PreviewState, string> = {
    'no-ar': 'No ar',
    'no-ar-na-cauda': 'No ar (cauda de 12 meses)',
    adormeceria: 'Adormeceria',
    ambiguo: 'Ambíguo (sem T)',
    'fora-do-mural': 'Fora do Mural',
  }
  const day = (value: string | null) => (value ? value.slice(0, 10) : '-')
  const lines = [
    '# Prévia da regra de hospedagem (somente leitura)',
    '',
    `Gerada em ${preview.generatedAt}. SHA-256: \`${preview.sha256}\`. Nada foi escrito nem apagado.`,
    '',
    '| Estado | Jogos |',
    '| --- | --- |',
    ...(Object.keys(label) as PreviewState[]).map(
      (state) => `| ${label[state]} | ${preview.totals[state]} |`,
    ),
    '',
  ]
  for (const account of preview.accounts) {
    lines.push(`## Conta ${account.accountId}`, '')
    lines.push('| Jogo | Público | Estado | T | T + 12 meses | Motivo |')
    lines.push('| --- | --- | --- | --- | --- | --- |')
    for (const entry of account.entries)
      lines.push(
        `| ${entry.playId} | ${entry.audience} | ${label[entry.state]} | ${day(entry.rightsEnd)} | ${day(entry.singlePlayerEnd)} | ${entry.reason} |`,
      )
    lines.push('')
  }
  return `${lines.join('\n')}`
}
