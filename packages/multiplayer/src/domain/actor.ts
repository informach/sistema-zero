import type {
  HostingEdgeIdentity,
  HostingSession,
} from '@sistemazero/core/multiplayer/hosting-decision'

/**
 * Quem pede, como a borda o identifica. Só o gateway injeta esses dados (`x-auth-*`); o serviço
 * nunca aceita identidade do corpo da requisição. `subjectId` é o perfil que ocupa slots de autor,
 * a vaga de anfitrião e o lugar na sala.
 */
export interface MultiplayerActor {
  readonly subjectId: string
  readonly accountId: string
  readonly role: string
  /** Sessões que não falam por si: perfil de criança dentro da conta, suporte, Kids, computador. */
  readonly delegatedSession: boolean
  /**
   * Os `x-auth-*` de identidade que a borda injetou neste pedido, para a regra de direitos
   * (Members) refazer a decisão do editor. Ausente fora do HTTP da borda.
   */
  readonly edge?: HostingEdgeIdentity
  /**
   * MP-45: o nome de exibição da conta (`x-auth-user-name`, o `firstName lastName` que a borda
   * injeta; pode chegar URI-encoded). Só para o primeiro nome do adulto de outra família: a sessão
   * regular do adulto não tem `x-auth-profile-name`. Fica fora do `edge` (o contrato com o Members
   * não muda).
   */
  readonly accountName?: string
  /**
   * A sessão própria deste pedido (5.5), que a sala guarda para a reconferência provar no Auth:
   * a regular do adulto ou a de estudo da criança. Ausente em suporte, computador, perfil dentro da
   * conta e prévia da equipe no Kids (sem sessão própria, a reconferência nega).
   */
  readonly session?: HostingSession
  /**
   * Multiplayer na escola (23/12/2026): o aluno na sessão do crachá do tablet. A escola é a da claim
   * (`x-auth-kids-institution-id`), nunca do corpo nem da URL; a turma de agora quem diz é o serviço
   * das escolas (`SchoolPlay`). Ausente fora da sessão do crachá.
   */
  readonly school?: SchoolActorSession
}

/** A sessão do crachá de quem pede (a escola da claim e a sessão no Auth). */
export interface SchoolActorSession {
  readonly institutionId: string
  readonly sessionId: string
}

/**
 * A sessão que um lugar guarda (5.5): as da família e do convidado, ou a do crachá da escola
 * (`school`, com o próprio perfil no lugar da conta: o aluno da escola não tem conta). A
 * reconferência a prova na fonte de cada uma (o Members, ou o serviço das escolas para o crachá).
 */
export type SeatSession =
  | HostingSession
  | { readonly kind: 'school'; readonly sessionId: string; readonly accountId: string }

/** A sessão que o lugar de quem pede vai guardar. */
export function seatSessionOf(actor: MultiplayerActor): SeatSession | null {
  if (actor.school)
    return {
      kind: 'school',
      sessionId: actor.school.sessionId,
      accountId: actor.subjectId.toLowerCase(),
    }
  return actor.session ?? null
}

/**
 * O nome que a família da sala vê: o nome de exibição do perfil que a borda injetou (pode vir
 * URI-encoded), ou um rótulo neutro para o adulto da família. Nunca e-mail ou dado do corpo.
 */
export function actorDisplayLabel(actor: MultiplayerActor): string {
  const raw = actor.edge?.['x-auth-profile-name']
  if (raw) {
    let name = raw
    try {
      name = decodeURIComponent(raw)
    } catch {}
    const clean = name
      .replace(/[\p{Cc}\p{Cf}]/gu, '')
      .trim()
      .slice(0, 60)
    if (clean) return clean
  }
  return 'Adulto da família'
}

/**
 * MP-45/MP-46: o primeiro nome público do adulto de outra família (o que quem abriu a sala vê no
 * pedido e na lista dos lugares), do nome de exibição que a borda injetou: o do perfil, quando há,
 * ou o da conta (a sessão regular do adulto só traz `x-auth-user-name`). Sem nome, `null`: o
 * pedido não nasce (a tela pede para completar o nome na Conta).
 */
export function actorFirstName(actor: MultiplayerActor): string | null {
  const raw = actor.edge?.['x-auth-profile-name'] ?? actor.accountName
  if (!raw) return null
  let name = raw
  try {
    name = decodeURIComponent(raw)
  } catch {}
  const first = name
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .split(/\s+/u)[0]
    ?.slice(0, 60)
  return first ? first : null
}
