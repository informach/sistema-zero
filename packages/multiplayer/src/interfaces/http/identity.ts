import {
  HOSTING_EDGE_IDENTITY_HEADERS,
  type HostingEdgeIdentity,
  type HostingSession,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { GUEST_IDENTITY_HEADERS, safeEqual } from '@sistemazero/core/security'
import type { MultiplayerActor, SchoolActorSession } from '../../domain/actor'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
/**
 * Sessões em nome de outro: perfil de criança na conta, suporte, Kids, o computador da equipe e o
 * convidado gratuito (5.4).
 */
const DELEGATED_SESSION_HEADERS = [
  'x-auth-account-id',
  'x-auth-impersonator-id',
  'x-auth-kids-context',
  'x-auth-desktop-device-id',
  GUEST_IDENTITY_HEADERS.sessionId,
] as const

export class HttpAuthError extends Error {
  constructor(readonly status: 401 | 403) {
    super(status === 401 ? 'Autenticação necessária' : 'Conta inativa')
  }
}

/** Prova de que a chamada veio da borda. Sem token configurado, o serviço não sobe em produção. */
export function assertInternalCaller(headers: Headers, expected: string | undefined): void {
  if (!expected) return
  const provided = headers.get('x-internal-token')
  if (!provided || !safeEqual(provided, expected)) throw new HttpAuthError(401)
}

/** Quem pede, só dos `x-auth-*` que a borda injeta. Falha fechada sem id, papel ou situação. */
export function actorFromGateway(headers: Headers): MultiplayerActor {
  const id = headers.get('x-auth-user-id'),
    role = headers.get('x-auth-user-role'),
    status = headers.get('x-auth-user-status')
  if (!id || !UUID.test(id) || !role || !status) throw new HttpAuthError(401)
  if (status !== 'active') throw new HttpAuthError(403)
  // Na sessão de perfil, a borda põe a conta do responsável em `x-auth-account-id`; o perfil da
  // criança continua sendo quem ocupa o lugar (`subjectId`).
  const account = headers.get('x-auth-account-id')
  if (account && !UUID.test(account)) throw new HttpAuthError(401)
  const edge: Record<string, string> = {}
  for (const name of HOSTING_EDGE_IDENTITY_HEADERS) {
    const value = headers.get(name)
    if (value) edge[name] = value
  }
  const session = sessionFromGateway(headers, (account ?? id).toLowerCase())
  const school = schoolFromGateway(headers, account)
  // MP-45: o nome da conta, só para o primeiro nome do adulto (fora do `edge` do Members).
  const accountName = headers.get('x-auth-user-name')?.slice(0, 512)
  return {
    subjectId: id.toLowerCase(),
    accountId: (account ?? id).toLowerCase(),
    role,
    delegatedSession: DELEGATED_SESSION_HEADERS.some((name) => Boolean(headers.get(name))),
    edge: edge as HostingEdgeIdentity,
    ...(session ? { session } : {}),
    ...(school ? { school } : {}),
    ...(accountName ? { accountName } : {}),
  }
}

/**
 * Multiplayer na escola: a sessão do crachá (`x-auth-kids-context: school`, a sessão e a escola da
 * claim, sem conta). Faltando a escola ou a sessão, ou com algo de outra sessão junto, não é aluno
 * da escola (e o contexto `school` sem isso não vira nenhuma outra sessão).
 */
function schoolFromGateway(headers: Headers, account: string | null): SchoolActorSession | null {
  if (headers.get('x-auth-kids-context') !== 'school') return null
  const institutionId = headers.get('x-auth-kids-institution-id')
  const sessionId = headers.get('x-auth-kids-session-id')
  if (
    !institutionId ||
    !UUID.test(institutionId) ||
    !sessionId ||
    !UUID.test(sessionId) ||
    account ||
    headers.get('x-auth-impersonator-id') ||
    headers.get('x-auth-desktop-device-id') ||
    headers.get('x-auth-regular-session-id') ||
    headers.get(GUEST_IDENTITY_HEADERS.sessionId)
  )
    return null
  return { institutionId: institutionId.toLowerCase(), sessionId: sessionId.toLowerCase() }
}

/**
 * A sessão própria que a borda injetou (5.5): a de estudo da criança (`x-auth-kids-session-id`,
 * só com o contexto Kids), a regular do adulto (`x-auth-regular-session-id`, que a borda só põe
 * na sessão da própria conta) ou a do convidado gratuito (5.4, `x-auth-guest-session-id`, com a
 * conta do responsável que o criou). Valor fora do formato, ou misturado, não vira sessão.
 */
function sessionFromGateway(headers: Headers, accountId: string): HostingSession | null {
  const guest = headers.get(GUEST_IDENTITY_HEADERS.sessionId)
  if (guest)
    return UUID.test(guest) &&
      headers.get('x-auth-account-id') &&
      !headers.get('x-auth-kids-context') &&
      !headers.get('x-auth-regular-session-id')
      ? { kind: 'guest', sessionId: guest.toLowerCase(), accountId }
      : null
  const kids = headers.get('x-auth-kids-context')
  const study = headers.get('x-auth-kids-session-id')
  if (kids)
    return kids === 'student' && study && UUID.test(study)
      ? { kind: 'study', sessionId: study.toLowerCase(), accountId }
      : null
  const regular = headers.get('x-auth-regular-session-id')
  return regular && UUID.test(regular)
    ? { kind: 'regular', sessionId: regular.toLowerCase(), accountId }
    : null
}
