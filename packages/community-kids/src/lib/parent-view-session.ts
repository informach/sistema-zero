import type { SessionUser } from './types'

// A sessão já foi validada pelo Auth. Esta regra só escolhe a superfície de leitura do Kids.
type ParentViewContext = Pick<SessionUser, 'kids' | 'act' | 'activeProfile'>

export function isParentSupportView(session: ParentViewContext | null | undefined): boolean {
  return Boolean(
    session?.act &&
      session.act.mode === 'readonly' &&
      !session.kids &&
      !session.activeProfile,
  )
}

/** A conta em suporte lê a área dos pais sem selecionar uma criança. */
export function canViewParentArea(session: ParentViewContext | null | undefined): boolean {
  if (session?.act) return isParentSupportView(session)
  return session?.kids?.kind === 'parent' && !session.activeProfile
}
