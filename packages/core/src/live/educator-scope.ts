import type { LiveCohort } from './contracts'

/**
 * Educador com escopo por oficina (proposta Família, Etapa 4; decisões preservadas 11 e 13). Quem
 * conduz uma turma recebe AÇÕES daquela turma, com vigência: conduzir a sala, ajudar no projeto
 * da criança e revisar a gravação. Professora, tutora e monitora são rótulos; a autoridade vem
 * das ações. Nada disso dá editor de curso nem papel de equipe interna, e revogar corta na hora.
 *
 * Turma criada antes do escopo (sem `educatorScopes`) mantém o que já valia: toda professora
 * atribuída faz tudo.
 */
export const LIVE_EDUCATOR_ACTIONS = ['conduct', 'assist', 'review_recording'] as const
export type LiveEducatorAction = (typeof LIVE_EDUCATOR_ACTIONS)[number]

export const LIVE_EDUCATOR_ACTION_LABELS: Readonly<Record<LiveEducatorAction, string>> =
  Object.freeze({
    conduct: 'Conduzir a sala',
    assist: 'Ajudar no projeto da criança',
    review_recording: 'Revisar a gravação',
  })

export const LIVE_EDUCATOR_ROLES = ['professor', 'tutor', 'monitor'] as const
export type LiveEducatorRole = (typeof LIVE_EDUCATOR_ROLES)[number]
export const LIVE_EDUCATOR_ROLE_LABELS: Readonly<Record<LiveEducatorRole, string>> = Object.freeze({
  professor: 'Professora',
  tutor: 'Tutora',
  monitor: 'Monitora',
})

export interface LiveEducatorScope {
  role: LiveEducatorRole
  actions: LiveEducatorAction[]
  /** Até quando vale; `null` = enquanto estiver na turma. */
  validUntil: string | null
}

type CohortScopes = Pick<LiveCohort, 'teacherIds' | 'educatorScopes'>

/** O escopo atual de quem está na turma; `null` = fora da turma ou com o escopo vencido. */
export function liveEducatorScope(
  cohort: CohortScopes,
  educatorId: string,
  now: number,
): LiveEducatorScope | null {
  if (!cohort.teacherIds.includes(educatorId)) return null
  const scope = cohort.educatorScopes?.[educatorId]
  if (!scope) return { role: 'professor', actions: [...LIVE_EDUCATOR_ACTIONS], validUntil: null }
  if (scope.validUntil !== null && !(Date.parse(scope.validUntil) > now)) return null
  return scope
}

/** Esta pessoa pode fazer esta ação nesta turma agora. */
export function liveEducatorCan(
  cohort: CohortScopes,
  educatorId: string,
  action: LiveEducatorAction,
  now: number,
): boolean {
  return liveEducatorScope(cohort, educatorId, now)?.actions.includes(action) ?? false
}

/** Motivo da recusa dos escopos de uma turma, ou `null`. */
export function liveEducatorScopesIssue(
  teacherIds: readonly string[],
  scopes: Readonly<Record<string, LiveEducatorScope>> | null | undefined,
): string | null {
  if (!scopes) return null
  for (const [id, scope] of Object.entries(scopes)) {
    if (!teacherIds.includes(id)) return 'O escopo é de alguém que não está na turma.'
    if (!scope || !(LIVE_EDUCATOR_ROLES as readonly string[]).includes(scope.role))
      return 'Escolha se é professora, tutora ou monitora.'
    if (
      !Array.isArray(scope.actions) ||
      scope.actions.length === 0 ||
      new Set(scope.actions).size !== scope.actions.length ||
      scope.actions.some((action) => !(LIVE_EDUCATOR_ACTIONS as readonly string[]).includes(action))
    )
      return 'Escolha ao menos uma ação para cada pessoa da equipe.'
    if (scope.validUntil !== null && !Number.isFinite(Date.parse(scope.validUntil)))
      return 'Confira a data de vigência.'
  }
  const conducts = teacherIds.some((id) => {
    const scope = scopes[id]
    return !scope || scope.actions.includes('conduct')
  })
  return conducts ? null : 'A turma precisa de ao menos uma pessoa que conduza a sala.'
}
