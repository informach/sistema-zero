import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreatorCapability,
  capabilityOpensAt,
  type LearnerToolsView,
  LearnerToolsViewSchema,
  MOLDA_BAND_CAPABILITIES,
  pintaEdition,
} from '@sistemazero/core/creator-tools'
import {
  MOLDA_TOOL_BANDS,
  type MoldaToolAccess,
  type MoldaToolBandId,
  moldaToolFamilyIds,
} from '@sistemazero/molda/tools'
import { PINTA_TOOL_PRESETS } from '@sistemazero/pinta/assets'
import {
  type AcessoAsFerramentasDosCenarios,
  cenariosToolAccessFromBands,
} from './cenarios-tool-access'
import { isPrivilegedRole } from './studio-tier'

/**
 * Trilhas por faixa (T8): as ferramentas de criação vindas do Members (`tools` do
 * `/gamification/me` e do time do Pensa). Só leitura do que o Members já decidiu: este adaptador
 * não autoriza ninguém. Ausente ou malformado = `null` (indisponível), diferente de uma pessoa sem
 * ferramentas.
 */
export function learnerTools(
  body: { readonly tools?: unknown } | null | undefined,
): LearnerToolsView | null {
  const parsed = LearnerToolsViewSchema.safeParse(body?.tools)
  return parsed.success ? parsed.data : null
}

/**
 * As ferramentas para ESTA sessão: como `learnerTools`, com a defesa em profundidade do catálogo da
 * equipe. `catalog: 'all'` só vale com papel de equipe ativo e fora da sessão de suporte; em
 * qualquer outra sessão a resposta é tratada como indisponível (nunca como a paleta inteira).
 */
export function learnerToolsForSession(
  body: { readonly tools?: unknown } | null | undefined,
  session:
    | { role: string; status: string; act?: unknown; kids?: { kind: string } }
    | null
    | undefined,
): LearnerToolsView | null {
  const tools = learnerTools(body)
  if (tools?.catalog !== 'all') return tools
  if (session?.kids?.kind === 'student') return null
  return session?.status === 'active' && !session.act && isPrivilegedRole(session.role)
    ? tools
    : null
}

export function hasTool(view: LearnerToolsView, capability: CreatorCapability): boolean {
  return view.capabilities.includes(capability)
}

/**
 * O nome da faixa nas frases ("abrem na faixa Construtor"). Hoje o padrão do core; quando as telas
 * lerem os nomes editados na autoria (U1/U2), elas passam o próprio `bandName`.
 */
export type BandName = (band: AgeBand) => string
export const defaultBandName: BandName = (band) => AGE_BAND_DEFINITIONS[band].defaultName

/** A frase de quando uma ferramenta abre; sem faixa à frente que a traga, sem promessa. */
export function opensAtPhrase(band: AgeBand | null, bandName: BandName = defaultBandName) {
  return band ? `Abrem na faixa ${bandName(band)}` : 'Ainda não fazem parte da sua faixa'
}

/** As faixas do Molda (e do Molda Cenários) abertas, da mais simples à mais completa. */
export function moldaOpenBands(view: LearnerToolsView): MoldaToolBandId[] {
  return MOLDA_TOOL_BANDS.filter((band) => hasTool(view, MOLDA_BAND_CAPABILITIES[band]))
}

/** As faixas do Molda fechadas, agrupadas pela frase de quando abrem (na ordem das faixas). */
function closedMoldaBands(view: LearnerToolsView, bandName: BandName) {
  const open = moldaOpenBands(view)
  const upcoming: { when: string; bands: MoldaToolBandId[] }[] = []
  for (const band of MOLDA_TOOL_BANDS) {
    if (open.includes(band)) continue
    const when = opensAtPhrase(capabilityOpensAt(view, MOLDA_BAND_CAPABILITIES[band]), bandName)
    const last = upcoming.at(-1)
    if (last?.when === when) last.bands.push(band)
    else upcoming.push({ when, bands: [band] })
  }
  return { open, upcoming }
}

/**
 * As ferramentas do Molda que a pessoa usa. `undefined` = todas. As criações que já existem
 * continuam abrindo: isto só restringe as ferramentas de autoria; o Members confere de novo.
 */
export function moldaToolAccessFromTools(
  view: LearnerToolsView,
  bandName: BandName = defaultBandName,
): MoldaToolAccess | undefined {
  const { open, upcoming } = closedMoldaBands(view, bandName)
  if (open.length === MOLDA_TOOL_BANDS.length) return undefined
  return {
    allow: moldaToolFamilyIds(open),
    upcoming: upcoming.map(({ when, bands }) => ({ when, families: moldaToolFamilyIds(bands) })),
  }
}

/** A oficina de cenários (Molda › Cenários) segue as mesmas faixas, com as famílias dela. */
export function cenariosToolAccessFromTools(
  view: LearnerToolsView,
  bandName: BandName = defaultBandName,
): AcessoAsFerramentasDosCenarios | undefined {
  const { open, upcoming } = closedMoldaBands(view, bandName)
  return cenariosToolAccessFromBands(open, upcoming)
}

/**
 * As ferramentas da caixa do Pinta: sem o Pinta completo na faixa (Faísca e Explorador), o Pinta
 * essencial da faixa (`essencialDaFaixa`: desenhar, apagar, pintar, pegar cor e o começo do mapa);
 * com ele, `undefined` (todas). As criações que já existem continuam abrindo: a curadoria só
 * esconde ferramentas.
 */
export function pintaAllowToolsFromTools(view: LearnerToolsView): readonly string[] | undefined {
  return pintaEdition(view.capabilities) === 'essential'
    ? PINTA_TOOL_PRESETS.essencialDaFaixa
    : undefined
}
