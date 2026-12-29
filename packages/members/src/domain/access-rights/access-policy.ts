import {
  ACCESS_ACTIONS,
  type AccessAction,
  type ResourceRef,
} from '@sistemazero/core/access-rights'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import type { AccessPolicyFacts } from './access-facts'

export const ACCESS_POLICY_VERSION = 'family-access-policy-v1'

/** Ações que o limite diário dos pais interrompe; consultar e exportar continuam. */
const TIME_LIMITED_ACTIONS: readonly AccessAction[] = [
  'start',
  'continue',
  'edit',
  'execute',
  'publish',
]

/**
 * Fora do limite diário da área da criança: encontros ao vivo comprados têm horário próprio e o
 * Arquipélago tem o limite de tempo livre que a família define no próprio jogo.
 */
const OWN_TIME_RULES: readonly ResourceRef['kind'][] = [
  'arquipelago',
  'workshop_package',
  'workshop_occurrence',
  'official_workshop_participation',
  'official_workshop_group',
]

export type AccessPolicyInput = Readonly<{
  actorKind: 'adult' | 'learner'
  resource: ResourceRef
  /** Chaves dos pais do perfil; `null` quando a leitura não respondeu. */
  controls: ParentControls | null
  /** Limite diário atingido hoje (somente sessão da própria criança conta tempo). */
  dailyLimitReached: boolean | null
  /** Pertença do trabalho próprio ao perfil, conferida pelo dono do conteúdo. */
  workOwnedByProfile: boolean | null
  validUntil: Date
}>

/**
 * Camadas separadas da licença (proposta técnica, cap. 02 §3): controle parental e escopo de
 * contexto só retiram ações. Nada aqui concede o que a licença não cobre, e a licença nunca
 * substitui estas camadas. Leitura indisponível devolve `null` (temporariamente indisponível).
 */
export function accessPolicyFacts(input: AccessPolicyInput): AccessPolicyFacts | null {
  if (input.controls === null) return null
  if (input.actorKind === 'learner' && input.dailyLimitReached === null) return null
  if (input.resource.kind === 'created_work' && input.workOwnedByProfile === null) return null
  let actions = new Set<AccessAction>(ACCESS_ACTIONS)
  const drop = (removed: readonly AccessAction[]) => {
    actions = new Set([...actions].filter((action) => !removed.includes(action)))
  }
  if (input.actorKind === 'learner') {
    drop(['manage', 'mediate'])
    if (input.resource.kind === 'community' && !input.controls.clube) drop(ACCESS_ACTIONS)
    if (input.dailyLimitReached && !OWN_TIME_RULES.includes(input.resource.kind))
      drop(TIME_LIMITED_ACTIONS)
  }
  if (input.resource.kind === 'created_work' && !input.workOwnedByProfile) drop(ACCESS_ACTIONS)
  return {
    state: 'available',
    actions: ACCESS_ACTIONS.filter((action) => actions.has(action)),
    validUntil: input.validUntil.toISOString(),
  }
}
