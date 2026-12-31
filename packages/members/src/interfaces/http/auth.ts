import { timingSafeEqual } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { TEACHING_ROLES } from '@sistemazero/core/identity'
import {
  INSTITUTION_LINKS_HEADER,
  type InstitutionLinkClaim,
  parseInstitutionLinkClaims,
  parseInstitutionLinksHeader,
} from '@sistemazero/core/institutions'
import {
  parseSessionApp,
  REGULAR_SESSION_HEADER,
  SESSION_APP_HEADER,
} from '@sistemazero/core/security'
import { familyStudioAdmin } from '@sistemazero/core/studio/session-access'
import type { CourseSession } from '../../domain/course/course-distribution'
import { ownPersonaActor } from './own-persona-actor'

// Os ids de identidade vão a colunas `uuid` (gamification_profiles.user_id/account_id,
// lesson_progress, course_ratings, …). Validar o FORMATO na borda (como os params em
// dtos.ts) — um id lixo chegaria ao Postgres como 22P02 e viraria 500 em vez de 400.
const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

/**
 * Papéis com acesso ao painel admin. O RBAC REAL é do gateway (JWT + `authorize.roles`);
 * aqui conferimos os headers `X-Auth-User-*` confiáveis injetados pelo gateway — defesa
 * em profundidade (o serviço nunca deve ser exposto direto, só atrás do gateway).
 */
const ADMIN_ROLES = new Set(['superadmin', 'admin', 'staff'])

/**
 * Quem trabalha no conteúdo: a equipe e o professor (melhoria do admin, Lote 16). Só as rotas
 * de conteúdo que a borda libera usam esta régua, e elas restringem o professor aos cursos em que
 * ele é autor ou revisor.
 */
const TEACHING = new Set<string>(TEACHING_ROLES)

export function requireTeaching(
  headers: Record<string, string | undefined>,
  requireAdminEnabled: boolean,
): void {
  if (!requireAdminEnabled) return
  const role = headers['x-auth-user-role']
  if (!role) throw new UnauthorizedError('Autenticação necessária')
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa')
  if (!TEACHING.has(role)) throw new ForbiddenError('Permissão insuficiente')
}

/**
 * Garante que a requisição vem de um admin/staff ativo. Desligada (`requireAdminEnabled=false`,
 * dev fora do gateway) → passa direto. Espelha o `requireAdmin` do catálogo.
 */
export function requireAdmin(
  headers: Record<string, string | undefined>,
  requireAdminEnabled: boolean,
): void {
  if (!requireAdminEnabled) return
  const role = headers['x-auth-user-role']
  if (!role) throw new UnauthorizedError('Autenticação necessária')
  // Status AUSENTE = não-confiável → trata como inativo (o gateway SEMPRE injeta
  // `x-auth-user-status`; a falta dele indica chamada que não passou pela borda).
  const status = headers['x-auth-user-status']
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (!ADMIN_ROLES.has(role)) throw new ForbiddenError('Permissão insuficiente')
}

/**
 * Equipe interna com acesso IRRESTRITO aos cursos (decisão 06/2026): superadmin/
 * admin/staff na área do aluno enxergam TODO curso publicado como se tivessem uma
 * chave-mestra `all_courses` virtual (rascunho continua 404 — mesma régua do aluno).
 * O header `x-auth-user-role` é confiável pelo mesmo motivo do `x-auth-user-id`:
 * o gateway o injeta após verificar o JWT (e o `x-internal-token` prova a origem).
 */
const PRIVILEGED_ROLES = new Set(['superadmin', 'admin', 'staff'])

/** Requisição vem de equipe interna (superadmin/admin/staff)? Status já é `active` (gateway). */
export function isPrivilegedActor(headers: Record<string, string | undefined>): boolean {
  const role = headers['x-auth-user-role']
  return (
    headers['x-auth-user-status'] === 'active' && role !== undefined && PRIVILEGED_ROLES.has(role)
  )
}

/**
 * Sessão de suporte/impersonação (`x-auth-impersonator-id`, injetado SÓ pelo gateway) nunca age
 * numa oficina ao vivo: o atendente entraria na sala com o nome da criança, poderia ligar a
 * própria câmera para a turma e tomar o lugar do aparelho dela. Leitura continua livre.
 */
export function assertNoLiveSupportWrite(
  headers: Record<string, string | undefined>,
  method: string,
): void {
  if (method !== 'GET' && headers['x-auth-impersonator-id']?.trim())
    throw new ForbiddenError('A sessão de suporte não pode agir na oficina ao vivo.')
}

/**
 * As mutações exclusivas do BFF exigem o consumer HMAC `member-shell`. O gateway
 * remove o valor cru e re-injeta este header depois de validar a assinatura.
 */
export function assertMemberShellConsumer(consumerId: string | undefined): void {
  if (consumerId !== 'member-shell') {
    throw new UnauthorizedError('Consumer do member-shell inválido')
  }
}

/**
 * Identidade confiável do aluno. O gateway VERIFICA o JWT e injeta `x-auth-user-id`
 * (removendo qualquer um de entrada — anti-spoof), então o serviço só lê o header.
 * Em dev/local sem gateway, passe o header manualmente. Ausente → 401.
 */
export function resolveUserId(headers: Record<string, string | undefined>): string {
  const id = headers['x-auth-user-id']
  if (!id || id.trim().length === 0) {
    throw new UnauthorizedError('Identidade ausente (x-auth-user-id)')
  }
  // Trim (como `resolveAccountId`): o id vira chave de DADOS (progresso/XP/conclusões).
  const trimmed = id.trim()
  if (!UUID_RE.test(trimmed)) {
    throw new ValidationError('Identidade inválida (x-auth-user-id não é um uuid)')
  }
  return trimmed
}

/** Identidade OPCIONAL (auditoria leve, colunas `updated_by`): ausente ou
 * inválida → null, nunca lança — a operação não depende do ator. */
export function resolveOptionalUserId(headers: Record<string, string | undefined>): string | null {
  const id = headers['x-auth-user-id']?.trim()
  return id && UUID_RE.test(id) ? id : null
}

/**
 * Conta do responsável para resolver o ACESSO (matrícula/entitlement). Em sessão de
 * PERFIL (estilo Netflix) o gateway injeta `x-auth-account-id` (a conta) ALÉM do
 * `x-auth-user-id` (o perfil de criança, usado para atribuir DADOS — progresso/XP).
 * Ausente (sessão normal da conta / community adulto) → cai no `x-auth-user-id`
 * (a conta É o próprio id), preservando o comportamento atual.
 */
export function resolveAccountId(headers: Record<string, string | undefined>): string {
  const account = headers['x-auth-account-id']
  if (account && account.trim().length > 0) {
    const trimmed = account.trim()
    if (!UUID_RE.test(trimmed)) {
      throw new ValidationError('Conta inválida (x-auth-account-id não é um uuid)')
    }
    return trimmed
  }
  return resolveUserId(headers)
}

/**
 * O gateway URI-encoda valores de header com não-ASCII (`headerSafeValue` —
 * "André" chega como `Andr%C3%A9`). Decodifica de volta; se não for encoding válido,
 * devolve o valor cru (defensivo). Somos o 1º consumidor a LER o nome do aluno.
 */
function decodeHeaderValue(value: string): string {
  if (!value.includes('%')) return value
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/**
 * Nome de EXIBIÇÃO confiável do aluno para o certificado (snapshot imutável). Em sessão
 * de PERFIL (kids) o gateway injeta `x-auth-profile-name` (nome da criança); senão usa o
 * `x-auth-user-name` da conta (`firstName lastName`). Ambos URI-encodados pelo gateway.
 * Vazio se nenhum existir (o serviço barra a emissão sem nome).
 */
export function resolveStudentName(headers: Record<string, string | undefined>): string {
  const raw = headers['x-auth-profile-name'] ?? headers['x-auth-user-name'] ?? ''
  return decodeHeaderValue(raw).trim()
}

/** Comparação em tempo constante (evita timing attack no token interno). */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

/**
 * Defesa em profundidade: confirma que a chamada veio do gateway. O gateway injeta
 * `x-internal-token` (header-inject, sobrescrevendo qualquer valor do cliente); o
 * members o exige nas rotas do aluno. Sem `expected` (dev/local sem gateway) → no-op.
 * O `x-auth-user-id` só é confiável porque passou pelo gateway — este token prova isso.
 */
export function assertInternalCaller(
  provided: string | undefined,
  expected: string | undefined,
): void {
  if (!expected) {
    // Sem token configurado: no-op SÓ fora de produção (dev/local sem gateway). Em
    // produção é fail-CLOSED — defesa em profundidade que NÃO depende só do refine do
    // env: um deploy que perdesse o token jamais deve aceitar `X-Auth-*` forjado vindo
    // direto da rede interna (o gateway é a única origem confiável dessas claims).
    if (process.env.NODE_ENV === 'production') {
      throw new UnauthorizedError('Token interno não configurado — chamada rejeitada em produção')
    }
    return
  }
  if (!provided || !safeEqual(provided, expected)) {
    throw new UnauthorizedError('Chamada não autorizada (token interno ausente/inválido)')
  }
}

/**
 * Tipo do dono dos fatos de aula (Jornada única). O gateway só injeta `x-auth-account-id` em
 * sessão de PERFIL (claim `pfl`); sem ele, o `x-auth-user-id` é a própria conta adulta. Não
 * compara ids: perfil antigo com o mesmo UUID da conta continua sendo perfil.
 */
export function resolveLearnerSubjectKind(
  headers: Record<string, string | undefined>,
): 'learner_profile' | 'adult_account' {
  return headers['x-auth-account-id']?.trim() ? 'learner_profile' : 'adult_account'
}

/**
 * Jornada única (J4c): a sessão do curso, pelos cabeçalhos que só o gateway injeta: o app
 * (`x-auth-app`, J4b), o tipo do sujeito e o vínculo de equipe com uma escola (`x-auth-institutions`,
 * relido pelo Auth a cada emissão).
 */
export function resolveCourseSession(headers: Record<string, string | undefined>): CourseSession {
  return courseSessionOf({
    app: headers[SESSION_APP_HEADER],
    institutions: parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER]),
    subjectKind: resolveLearnerSubjectKind(headers),
  })
}

/** A sessão do curso pelo que a sessão atesta: o app, os vínculos (claim `inst`) e o sujeito. */
function courseSessionOf(input: {
  app: unknown
  institutions: readonly InstitutionLinkClaim[]
  subjectKind: CourseSession['subjectKind']
}): CourseSession {
  const staff = input.institutions.filter((link) => link.k === 'escola' && link.r !== 'aluno')
  return {
    app: parseSessionApp(input.app),
    subjectKind: input.subjectKind,
    schoolStaff: staff.length > 0,
    // E6: as escolas do vínculo de equipe (a Jornada do professor é a licença de cada uma).
    ...(staff.length > 0
      ? { schoolStaffInstitutionIds: [...new Set(staff.map((link) => link.i))] }
      : {}),
  }
}

/**
 * Revisão da A4: a sessão do registro do download de material (S2S, sem os cabeçalhos da sessão).
 * O member-shell, consumidor HMAC confiável, manda o app e os vínculos do token que ele verificou;
 * o sujeito vem do ator (que o Members revalida no Auth). O app precisa casar com o ator: o perfil e
 * o perfil é do Kids, a conta regular é do Família ou do Escola. Sem a sessão (BFF anterior),
 * vale a régua de antes.
 */
export function resolveDeliveryCourseSession(
  actorKind: 'learner_profile' | 'adult_account',
  session: { app: unknown; institutions: unknown } | undefined,
): CourseSession | undefined {
  if (!session) return undefined
  const app = parseSessionApp(session.app)
  if (!app || (actorKind === 'adult_account') === (app === 'kids'))
    throw new ForbiddenError('A sessão não confere com quem baixa o material.')
  return courseSessionOf({
    app,
    institutions: parseInstitutionLinkClaims(session.institutions),
    subjectKind: actorKind,
  })
}

/** Adult learners are authenticated accounts, never Kids student sessions. */
export function resolveAdultLearnerId(headers: Record<string, string | undefined>): string {
  const id = resolveUserId(headers)
  if (id !== resolveAccountId(headers) || headers['x-auth-kids-context'])
    throw new ForbiddenError('Use sua conta adulta.')
  return id
}

/**
 * Trusted own-account team preview. Only the ROLE proves staff membership. Two shapes are
 * accepted, both without a support session:
 * - the staff account itself (no profile headers, no Kids context);
 * - a profile session of the staff's OWN account. The Kids app forces every login (staff too)
 *   to pick a profile before the learning area, so this is how the team reaches Pinta, Molda,
 *   Pensa and Estúdio. Auth signs `role`/`status` from the account named in `pfl.accountId`
 *   (`x-auth-account-id`) after checking that the profile belongs to it, so here the role and
 *   the profile's owner are the same authenticated account.
 * A support/impersonation session (`x-auth-impersonator-id`, claim `act`) carries the TARGET's
 * role and may be looking at a customer's child: it must see the child's real state, so it is
 * always refused. All `x-auth-*` headers are stripped from input and injected by the gateway.
 */
export function resolveKidsStaffPreviewActor(headers: Record<string, string | undefined>) {
  if (!isPrivilegedActor(headers))
    throw new ForbiddenError('Prévia disponível somente para a equipe ativa.')
  if (
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new ForbiddenError('A sessão de suporte vê o estado real da criança, sem prévia.')
  const userId = resolveUserId(headers)
  const accountId = resolveAccountId(headers)
  const context = headers['x-auth-kids-context']
  const profileSession = headers['x-auth-account-id'] !== undefined
  const consistent = profileSession
    ? // `pfl` exists only in profile sessions.
      context === undefined || context === 'student'
    : // Without `pfl` there is no profile: no child name/visibility and no student context.
      accountId === userId &&
      headers['x-auth-profile-name'] === undefined &&
      headers['x-auth-profile-public'] === undefined &&
      context === undefined
  if (!consistent) throw new ForbiddenError('Sessão da equipe inconsistente para a prévia.')
  return { userId, accountId, profileSession }
}

/** Só a sessão regular do próprio adulto pode confirmar blocos novos. */
export function studioAdultActor(headers: Record<string, string | undefined>, audience?: string) {
  if (audience !== 'adult' || headers['x-auth-impersonator-id'] || !headers[REGULAR_SESSION_HEADER])
    return undefined
  return ownPersonaActor(headers)
}

export function resolveStudioFreeActor(
  headers: Record<string, string | undefined>,
  audience: 'kids' | 'adult',
) {
  const userId = audience === 'adult' ? resolveAdultLearnerId(headers) : resolveUserId(headers)
  const accountId = resolveAccountId(headers)
  const privileged = isPrivilegedActor(headers)
  if (audience === 'kids' && privileged) {
    if (
      headers['x-auth-kids-institution-id'] !== undefined ||
      headers['x-auth-app'] === 'escola' ||
      headers['x-auth-desktop-device-id'] !== undefined
    )
      throw new ForbiddenError('A prévia da equipe exige uma sessão pessoal.')
    resolveKidsStaffPreviewActor(headers)
  }
  if (
    audience === 'kids' &&
    !privileged &&
    (headers['x-auth-kids-context'] !== 'student' || userId === accountId)
  )
    throw new ForbiddenError('Escolha um perfil de estudante para usar o Estúdio.')
  const learningActor = studioAdultActor(headers, audience)
  const admin =
    audience === 'adult' &&
    learningActor?.kind === 'adult_account' &&
    !headers['x-auth-desktop-device-id'] &&
    familyStudioAdmin({
      app: headers[SESSION_APP_HEADER],
      status: headers['x-auth-user-status'],
      role: headers['x-auth-user-role'],
      regularSessionId: headers[REGULAR_SESSION_HEADER],
      activeProfile: headers['x-auth-account-id'],
      kids: headers['x-auth-kids-context'],
      act: headers['x-auth-impersonator-id'] || headers['x-auth-impersonation-mode'],
    })
  return {
    userId,
    accountId,
    audience,
    privileged,
    ...(admin
      ? { studioGrant: 'family-admin' as const }
      : audience === 'kids' && privileged && headers['x-auth-user-role'] === 'staff'
        ? { studioGrant: 'staff-preview' as const }
        : {}),
    readOnly: Boolean(headers['x-auth-impersonator-id'] || headers['x-auth-impersonation-mode']),
    learningActor,
  }
}
