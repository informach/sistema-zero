/**
 * Trilhas por faixa (T8): as ferramentas de quem aprende.
 * - Criança: a política da faixa efetiva ∪ o que alguma faixa já liberou (guardado) ∪ o que a
 *   Jornada do Criador concedeu (histórico). Nada liberado é retirado.
 * - Sem faixa conhecida (sem data de nascimento e sem turma): a política da primeira faixa, para a
 *   criança nunca ficar sem as ferramentas de começo.
 * - Adulto: Realizador (a política padrão do Realizador tem tudo).
 * - `upcoming`: cada faixa à frente que acrescenta algo, com o que ela acrescenta (a primeira que
 *   traz uma ferramenta é a do "chega na faixa X").
 */
import { z } from 'zod'
import {
  AGE_BAND_DEFAULT_CAPABILITIES,
  AGE_BANDS,
  type AgeBand,
  AgeBandSchema,
  ageBandIndex,
} from '../age-bands'
import {
  type CreatorCapability,
  CreatorCapabilitySchema,
  effectiveCapabilities,
  normalizeCapabilities,
} from './capabilities'

export interface UpcomingBandTools {
  readonly band: AgeBand
  readonly adds: readonly CreatorCapability[]
}

export interface LearnerToolsView {
  readonly band: AgeBand | null
  readonly capabilities: readonly CreatorCapability[]
  readonly upcoming: readonly UpcomingBandTools[]
  /**
   * A paleta do Estúdio: `earned` = só os blocos conquistados nos cursos; `all` = o catálogo inteiro
   * (só a equipe, decidido pelo Members; quem lê nunca deduz isso do papel da sessão).
   */
  readonly catalog: 'earned' | 'all'
}

/** O contrato `tools` do `/gamification/me`, conferido por quem o lê (member-shell e apps). */
export const LearnerToolsViewSchema = z
  .object({
    band: AgeBandSchema.nullable(),
    capabilities: z.array(CreatorCapabilitySchema),
    upcoming: z.array(z.object({ band: AgeBandSchema, adds: z.array(CreatorCapabilitySchema) })),
    catalog: z.enum(['earned', 'all']),
  })
  .readonly() satisfies z.ZodType<LearnerToolsView>

/** A política de uma faixa: a gravada na autoria, ou o padrão do core. */
export function bandTools(
  policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>,
  band: AgeBand,
): readonly CreatorCapability[] {
  return normalizeCapabilities(policy.get(band) ?? AGE_BAND_DEFAULT_CAPABILITIES[band])
}

export function learnerToolsView(input: {
  readonly band: AgeBand | null
  readonly policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>
  readonly retained: readonly CreatorCapability[]
  readonly legacyJourney: readonly CreatorCapability[]
}): LearnerToolsView {
  const policyBand = input.band ?? (AGE_BANDS[0] as AgeBand)
  const capabilities = effectiveCapabilities({
    band: bandTools(input.policy, policyBand),
    retained: input.retained,
    legacyJourney: input.legacyJourney,
  })
  // Sem faixa conhecida nada é prometido: a criança não sabe em que faixa está.
  const ahead = input.band === null ? [] : AGE_BANDS.slice(ageBandIndex(input.band) + 1)
  const seen = new Set(capabilities)
  const upcoming: UpcomingBandTools[] = []
  for (const band of ahead) {
    const adds = bandTools(input.policy, band).filter((capability) => !seen.has(capability))
    for (const capability of adds) seen.add(capability)
    if (adds.length > 0) upcoming.push({ band, adds })
  }
  return { band: input.band, capabilities, upcoming, catalog: 'earned' }
}

/** A faixa em que a capacidade chega para quem ainda não a tem; nula se já tem ou se nenhuma traz. */
export function capabilityOpensAt(
  view: LearnerToolsView,
  capability: CreatorCapability,
): AgeBand | null {
  if (view.capabilities.includes(capability)) return null
  return view.upcoming.find((step) => step.adds.includes(capability))?.band ?? null
}

/** As ferramentas de criação que a criança abre, e as capacidades que cada uma pede. */
export const CREATIVE_TOOL_CAPABILITIES = {
  'estudio-completo': ['studio'],
  pinta: ['pinta'],
  // O Pensa conversa com o Zappy: sem a IA ele não funciona.
  pensa: ['pensa', 'ai'],
  molda: ['molda'],
} as const satisfies Record<string, readonly CreatorCapability[]>
export type CreativeTool = keyof typeof CREATIVE_TOOL_CAPABILITIES

/**
 * Como a ferramenta aparece: liberada, fora do que a família contratou, esperando uma faixa
 * (`opensAt`: a faixa em que todas as capacidades que faltam já chegaram; nula se nenhuma faixa à
 * frente traz) ou indisponível (sem a leitura das ferramentas ou da compra). Só apresentação: o
 * servidor confere de novo em cada pedido.
 */
export type CreativeToolState =
  | { readonly state: 'available' | 'not-included' | 'unavailable'; readonly opensAt: null }
  | { readonly state: 'band-locked'; readonly opensAt: AgeBand | null }

export function creativeToolState(input: {
  readonly tool: CreativeTool
  readonly owned: boolean | null
  readonly tools: LearnerToolsView | null
}): CreativeToolState {
  if (!input.tools || input.owned === null) return { state: 'unavailable', opensAt: null }
  if (!input.owned) return { state: 'not-included', opensAt: null }
  const tools = input.tools
  const missing = CREATIVE_TOOL_CAPABILITIES[input.tool].filter(
    (capability) => !tools.capabilities.includes(capability),
  )
  if (missing.length === 0) return { state: 'available', opensAt: null }
  let opensAt: AgeBand | null = null
  for (const capability of missing) {
    const band = capabilityOpensAt(tools, capability)
    if (band === null) return { state: 'band-locked', opensAt: null }
    if (opensAt === null || ageBandIndex(band) > ageBandIndex(opensAt)) opensAt = band
  }
  return { state: 'band-locked', opensAt }
}

/** O Pinta inteiro ou o essencial (as ferramentas de começo). Sem o Pinta, nenhum. */
export function pintaEdition(
  capabilities: readonly CreatorCapability[],
): 'complete' | 'essential' | null {
  if (!capabilities.includes('pinta')) return null
  return capabilities.includes('pinta-complete') ? 'complete' : 'essential'
}
