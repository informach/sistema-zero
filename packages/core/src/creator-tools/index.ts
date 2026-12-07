/**
 * Vocabulário das capacidades das ferramentas de criação (Estúdio, Pinta, Molda, Pensa, Zappy, Ponte
 * e Pro). Este módulo diz só QUAIS capacidades existem e como dependem umas das outras. Quem decide o
 * que cada pessoa tem é a política das faixas etárias (`@sistemazero/core/age-bands`) somada às
 * capacidades que a pessoa já ganhou: nada ganho é retirado.
 */
import { z } from 'zod'

export const CREATOR_CAPABILITIES = [
  'studio',
  'pinta',
  'pinta-complete',
  'molda',
  'molda-intermediate',
  'molda-professional',
  'pensa',
  'ai',
  'bridge',
  'pro',
] as const
export type CreatorCapability = (typeof CREATOR_CAPABILITIES)[number]
export const CreatorCapabilitySchema = z.enum(CREATOR_CAPABILITIES)

/** Uma capacidade só faz sentido com a outra: a política é recusada se quebrar esta regra. */
export const CREATOR_CAPABILITY_DEPENDENCIES: Readonly<
  Partial<Record<CreatorCapability, CreatorCapability>>
> = {
  'pinta-complete': 'pinta',
  'molda-intermediate': 'molda',
  'molda-professional': 'molda-intermediate',
  // O Pensa é o planejador que conversa com o Zappy: sem a capacidade de IA ele não funciona.
  pensa: 'ai',
  bridge: 'studio',
  pro: 'studio',
}

/** Faixas de operação do Molda, da mais simples à mais completa. */
export const MOLDA_BAND_CAPABILITIES = {
  basic: 'molda',
  intermediate: 'molda-intermediate',
  professional: 'molda-professional',
} as const satisfies Record<string, CreatorCapability>

/** Nome curto de cada capacidade nas telas ("chega na faixa X: …"). */
export const CREATOR_CAPABILITY_LABELS: Readonly<Record<CreatorCapability, string>> = {
  studio: 'Estúdio',
  pinta: 'Pinta',
  'pinta-complete': 'Pinta completo',
  molda: 'Molda',
  'molda-intermediate': 'Molda intermediário',
  'molda-professional': 'Molda profissional',
  pensa: 'Pensa',
  ai: 'Zappy no Estúdio e no Pensa',
  bridge: 'Ponte',
  pro: 'Pro',
}

/**
 * Capacidades ganhas na Jornada do Criador valem pelo que davam na época. O Pinta da Jornada era o
 * Pinta inteiro (não existia o essencial), então quem o ganhou continua com o completo. Vale SÓ para o
 * que veio da Jornada: o Pinta liberado por uma faixa é o essencial.
 */
export const LEGACY_JOURNEY_CAPABILITY_IMPLIES: Readonly<
  Partial<Record<CreatorCapability, readonly CreatorCapability[]>>
> = {
  pinta: ['pinta-complete'],
}

export function isCreatorCapability(value: unknown): value is CreatorCapability {
  return typeof value === 'string' && (CREATOR_CAPABILITIES as readonly string[]).includes(value)
}

/** Ordena e tira repetidas, na ordem canônica do vocabulário. */
export function normalizeCapabilities(
  values: Iterable<CreatorCapability>,
): readonly CreatorCapability[] {
  const set = new Set(values)
  return CREATOR_CAPABILITIES.filter((capability) => set.has(capability))
}

export interface EffectiveCapabilitiesInput {
  /** O que a faixa em vigor libera hoje (a política editável). */
  readonly band: Iterable<CreatorCapability>
  /** O que a pessoa já teve por alguma faixa e fica guardado: nada liberado é retirado. */
  readonly retained: Iterable<CreatorCapability>
  /** O que a Jornada do Criador concedeu antes das faixas (histórico congelado). */
  readonly legacyJourney: Iterable<CreatorCapability>
}

/** As capacidades em vigor: a faixa de hoje, somada ao que ficou guardado e ao que veio da Jornada. */
export function effectiveCapabilities(
  input: EffectiveCapabilitiesInput,
): readonly CreatorCapability[] {
  const all = new Set<CreatorCapability>([...input.band, ...input.retained])
  for (const capability of input.legacyJourney) {
    all.add(capability)
    for (const implied of LEGACY_JOURNEY_CAPABILITY_IMPLIES[capability] ?? []) all.add(implied)
  }
  return normalizeCapabilities(all)
}

/** Capacidades cuja dependência falta no conjunto. Vazio = conjunto válido. */
export function missingCapabilityDependencies(
  capabilities: Iterable<CreatorCapability>,
): readonly { capability: CreatorCapability; requires: CreatorCapability }[] {
  const set = new Set(capabilities)
  const missing: { capability: CreatorCapability; requires: CreatorCapability }[] = []
  for (const capability of CREATOR_CAPABILITIES) {
    const requires = CREATOR_CAPABILITY_DEPENDENCIES[capability]
    if (set.has(capability) && requires && !set.has(requires))
      missing.push({ capability, requires })
  }
  return missing
}

export const CreatorCapabilitySetSchema = z
  .array(CreatorCapabilitySchema)
  .max(CREATOR_CAPABILITIES.length)
  .superRefine((values, context) => {
    if (new Set(values).size !== values.length)
      context.addIssue({ code: 'custom', message: 'Capacidade repetida.' })
    for (const { capability, requires } of missingCapabilityDependencies(values))
      context.addIssue({
        code: 'custom',
        message: `${CREATOR_CAPABILITY_LABELS[capability]} precisa de ${CREATOR_CAPABILITY_LABELS[requires]}.`,
      })
  })

export { bandTools, type LearnerToolsView, learnerToolsView } from './learner-tools'
