/** Permissão do Estúdio livre, derivada exclusivamente de uma sessão verificada no servidor.
 * Não é uma conquista nem dá acesso a outras ferramentas, aulas ou créditos. */
export type StudioGrant = 'family-admin' | 'staff-preview'

export function familyStudioAdmin(session: {
  role?: string
  status?: string
  app?: string
  regularSessionId?: string
  act?: unknown
  activeProfile?: unknown
  kids?: unknown
}): boolean {
  return (
    session.app === 'familia' &&
    session.status === 'active' &&
    (session.role === 'admin' || session.role === 'superadmin') &&
    Boolean(session.regularSessionId) &&
    !session.act &&
    !session.activeProfile &&
    !session.kids
  )
}
