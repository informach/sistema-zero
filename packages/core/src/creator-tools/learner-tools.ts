/**
 * Trilhas por faixa (T8): as ferramentas de quem aprende.
 * - Criança: a política da faixa efetiva ∪ o que alguma faixa já liberou (guardado) ∪ o que a
 *   Jornada do Criador concedeu (histórico). Nada liberado é retirado.
 * - Sem faixa conhecida (sem data de nascimento e sem turma): a política da primeira faixa, para a
 *   criança nunca ficar sem as ferramentas de começo.
 * - O Zappy (`ai`) que a política da faixa efetiva libera só vale se a política da faixa da IDADE
 *   também libera (`AGE_GATED_CAPABILITIES`, decisão de 07/12/2026, proteção do menor): a turma decide
 *   o conteúdo, a idade decide a conversa com IA. Sem data de nascimento, sem Zappy pela faixa. O que
 *   depende dele (o planejador do Pensa) sai junto; o quadro manual não depende de IA. A política
 *   da faixa da idade vale sempre (numa turma de faixa
 *   menor também). O guardado chega já filtrado pela idade (o members lê só o guardado até a faixa
 *   da idade). A Jornada antiga também passa pela idade nessas capacidades (decisão da Helena, 07/12:
 *   "em casa, a IA segue a faixa da idade"): o Zappy e o planejador congelados da Jornada só valem se a
 *   faixa da idade os libera (sem idade, não valem); o resto da Jornada continua, nada mais é tirado.
 *   Quem é Realizador pela idade (o adulto e o perfil de 18 anos ou mais) fica fora dessa régua: o
 *   que a Jornada adulta deu nunca é retirado (lote FA), mesmo com o Realizador editado na autoria.
 * - Adulto: Realizador (a política padrão do Realizador tem tudo).
 * - `upcoming`: cada faixa à frente que acrescenta algo, com o que ela acrescenta (a primeira que
 *   traz uma ferramenta é a do "chega na faixa X").
 */
import { z } from 'zod'
import {
  ADULT_AGE_BAND,
  AGE_BAND_DEFAULT_CAPABILITIES,
  AGE_BANDS,
  type AgeBand,
  AgeBandSchema,
  ageBandIndex,
} from '../age-bands'
import {
  CREATOR_CAPABILITIES,
  CREATOR_CAPABILITY_DEPENDENCIES,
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

/**
 * As capacidades que só a faixa da IDADE libera, mesmo quando vale a faixa da turma ou o piso: o
 * guia diz que Faísca e Explorador não conversam com IA (decisão de 07/12/2026, proteção do menor).
 */
export const AGE_GATED_CAPABILITIES = ['ai'] as const satisfies readonly CreatorCapability[]

/**
 * O que a faixa da idade não deixa a política de outra faixa dar: as capacidades de
 * `AGE_GATED_CAPABILITIES` que a política da faixa da idade não libera (todas, sem idade conhecida)
 * e tudo o que depende delas.
 */
export function ageBlockedCapabilities(
  policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>,
  ageBand: AgeBand | null,
): ReadonlySet<CreatorCapability> {
  const allowed = new Set(ageBand === null ? [] : bandTools(policy, ageBand))
  const blocked = new Set<CreatorCapability>(
    AGE_GATED_CAPABILITIES.filter((capability) => !allowed.has(capability)),
  )
  let grew = blocked.size > 0
  while (grew) {
    grew = false
    for (const capability of CREATOR_CAPABILITIES) {
      const requires = CREATOR_CAPABILITY_DEPENDENCIES[capability]
      if (requires && blocked.has(requires) && !blocked.has(capability)) {
        blocked.add(capability)
        grew = true
      }
    }
  }
  return blocked
}

export function learnerToolsView(input: {
  /** A faixa efetiva (a da turma, o piso ou a da idade). */
  readonly band: AgeBand | null
  /** A faixa pela idade (a data de nascimento); `null` sem ela. Decide o Zappy. */
  readonly ageBand: AgeBand | null
  readonly policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>
  readonly retained: readonly CreatorCapability[]
  readonly legacyJourney: readonly CreatorCapability[]
}): LearnerToolsView {
  const policyBand = input.band ?? (AGE_BANDS[0] as AgeBand)
  const blocked = ageBlockedCapabilities(input.policy, input.ageBand)
  const policyTools = bandTools(input.policy, policyBand)
  // O que a faixa da IDADE libera vale sempre, também numa turma de faixa menor (é o que fica
  // guardado para sempre; aqui vale já na primeira leitura, sem esperar a gravação).
  const ageTools = input.ageBand === null ? [] : bandTools(input.policy, input.ageBand)
  // As capacidades de IA/planejador da Jornada antiga passam pela idade (menos no Realizador).
  const legacyJourney =
    input.ageBand === ADULT_AGE_BAND
      ? input.legacyJourney
      : input.legacyJourney.filter((capability) => !blocked.has(capability))
  const capabilities = effectiveCapabilities({
    band: [...policyTools.filter((capability) => !blocked.has(capability)), ...ageTools],
    retained: input.retained,
    legacyJourney,
  })
  // Sem faixa conhecida nada é prometido: a criança não sabe em que faixa está. O que a idade segura
  // (`blocked`) chega com a IDADE, não com a faixa seguinte da turma: só é prometido quando a faixa
  // que vale é a própria faixa da idade (a próxima faixa, então, só vem com a idade).
  const ahead = input.band === null ? [] : AGE_BANDS.slice(ageBandIndex(input.band) + 1)
  const promisesBlocked = input.band !== null && input.band === input.ageBand
  const seen = new Set(capabilities)
  const upcoming: UpcomingBandTools[] = []
  for (const band of ahead) {
    const adds = bandTools(input.policy, band).filter(
      (capability) => !seen.has(capability) && (promisesBlocked || !blocked.has(capability)),
    )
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
  // O quadro livre não depende de IA. O planejador mantém seus gates próprios.
  pensa: [],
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
