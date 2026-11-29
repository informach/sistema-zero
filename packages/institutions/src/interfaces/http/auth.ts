import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import {
  assignmentAccessFor,
  INSTITUTION_LINKS_HEADER,
  type InstitutionAreaLink,
  type InstitutionLinkClaim,
  institutionAreaLinks,
  isCourtesyStaffRole,
  isInstitutionAreaKind,
  isInstitutionAreaRole,
  isInstitutionStaffRole,
  isMuralToggleRole,
  normalizeInvitationEmail,
  parseInstitutionLinksHeader,
} from '@sistemazero/core/institutions'
import { safeEqual } from '@sistemazero/core/security'
import {
  AREA_FORBIDDEN_MESSAGES,
  type AreaActor,
  type AreaViewer,
  type ChildProfileActor,
  type TeamVisitor,
} from '../../domain/area'
import { ASSIGNMENT_FORBIDDEN_MESSAGES, type AssignmentActor } from '../../domain/assignment'
import type { InstitutionManager } from '../../domain/courtesy'
import type { StaffActor } from '../../domain/institution'
import type { MuralManager } from '../../domain/mural'

const TEAM = new Set<string>(TEAM_ROLES)
const TEAM_ADMIN = new Set<string>(TEAM_ADMIN_ROLES)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
/** Quem age sem gateway (dev local com `REQUIRE_ADMIN=false`). */
const LOCAL_ACTOR_ID = '00000000-0000-0000-0000-000000000000'

type Headers = Record<string, string | undefined>

/**
 * Defesa em profundidade das rotas da equipe. O RBAC real é do gateway (JWT + roles); aqui
 * conferimos os `X-Auth-User-*` injetados. FAIL-CLOSED: papel e situação precisam estar
 * PRESENTES (o gateway sempre injeta os dois; ausente = não passou pelo gateway).
 */
export function requireTeam(
  headers: Headers,
  requireAdminEnabled: boolean,
  opts: { admin?: boolean } = {},
): void {
  if (!requireAdminEnabled) return
  const role = headers['x-auth-user-role']
  const status = headers['x-auth-user-status']
  if (!role || !status) throw new UnauthorizedError('Autenticação necessária')
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (!(opts.admin ? TEAM_ADMIN : TEAM).has(role))
    throw new ForbiddenError('Permissão insuficiente')
}

/** `x-auth-user-name` chega URI-encoded quando tem acento (regra do gateway). */
export function decodeIdentityHeader(value: string | undefined): string | null {
  if (!value) return null
  try {
    return value.includes('%') ? decodeURIComponent(value) : value
  } catch {
    return value
  }
}

/** Quem da equipe agiu. Sem o id (só no dev local, sem a conferência) vale o id zerado. */
export function staffActor(headers: Headers, requireAdminEnabled: boolean): StaffActor {
  const id = headers['x-auth-user-id']
  const name = decodeIdentityHeader(headers['x-auth-user-name'])?.slice(0, 160) ?? null
  if (id && UUID.test(id)) return { id, name }
  if (!requireAdminEnabled && !id) return { id: LOCAL_ACTOR_ID, name }
  throw new UnauthorizedError('Autenticação necessária')
}

/**
 * Sessões que NÃO aceitam convite (cabeçalhos de identidade que a borda injeta): a de perfil (a
 * criança, `x-auth-account-id`), a de suporte (a equipe entrando como a pessoa,
 * `x-auth-impersonator-id`), a do Kids (`x-auth-kids-context`) e a do computador do Marketing.
 */
const SESSIONS_THAT_CANNOT_ACCEPT = [
  'x-auth-account-id',
  'x-auth-impersonator-id',
  'x-auth-kids-context',
  'x-auth-desktop-device-id',
] as const

/**
 * A conta que aceita o convite, dos `x-auth-user-*` da borda (JWT de conta ativa, qualquer papel).
 * Sempre exigida, também no dev local: sem conta e e-mail não há o que aceitar. A borda já recusa
 * a sessão do Kids; aqui a defesa em profundidade recusa as quatro.
 */
export function inviteeAccount(headers: Headers): {
  userId: string
  email: string
  name: string | null
} {
  const userId = headers['x-auth-user-id']
  const email = headers['x-auth-user-email']
  const status = headers['x-auth-user-status']
  if (!userId || !UUID.test(userId) || !email || !status) {
    throw new UnauthorizedError('Autenticação necessária')
  }
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (SESSIONS_THAT_CANNOT_ACCEPT.some((name) => Boolean(headers[name]))) {
    throw new ForbiddenError('Aceite o convite entrando com a sua própria conta.')
  }
  const name = decodeIdentityHeader(headers['x-auth-user-name'])?.trim().slice(0, 160) || null
  // O e-mail chega URI-encoded quando tem caractere fora do ASCII (regra da borda, como o nome).
  return { userId: userId.toLowerCase(), email: decodeIdentityHeader(email) ?? email, name }
}

/**
 * A conta da família na inscrição pelo código (lote 14), dos `x-auth-user-*` da borda (JWT de
 * conta ativa). Passam o responsável do Kids (`x-auth-kids-context: parent`) e a conta adulta.
 * Recusa a sessão de perfil (`x-auth-account-id`), o aluno do Kids e o computador do Marketing;
 * com `write`, também a sessão de suporte (a equipe entrando como a família só lê). Lote 16:
 * devolve também o e-mail da conta (`x-auth-user-email`, decodificado e normalizado; `null` sem
 * ele), que acha a indicação do plano de cortesia. O token do aluno não leva e-mail.
 */
export function familyAccount(
  headers: Headers,
  opts: { write?: boolean } = {},
): { userId: string; email: string | null } {
  const userId = headers['x-auth-user-id']
  const status = headers['x-auth-user-status']
  if (!userId || !UUID.test(userId) || !status) {
    throw new UnauthorizedError('Autenticação necessária')
  }
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-desktop-device-id'] ||
    (headers['x-auth-kids-context'] && headers['x-auth-kids-context'] !== 'parent')
  ) {
    throw new ForbiddenError('A inscrição é feita pela conta do responsável.')
  }
  if (opts.write && headers['x-auth-impersonator-id']) {
    throw new ForbiddenError('A sessão de suporte não faz a inscrição pela família.')
  }
  const rawEmail = decodeIdentityHeader(headers['x-auth-user-email'])
  return {
    userId: userId.toLowerCase(),
    email: rawEmail ? normalizeInvitationEmail(rawEmail) : null,
  }
}

const NOT_A_MANAGER = 'Esta parte é da gestão ou da coordenação da instituição.'

/**
 * A identidade de quem trabalha na instituição, pelo vínculo do cabeçalho `x-auth-institutions`
 * (que a borda REMOVE do que o navegador mandar e preenche a partir do token: o espaço vem do
 * vínculo, nunca do navegador; o id da URL sozinho nunca autoriza). Exige conta ativa; recusa a
 * sessão de perfil, o Kids, o computador do Marketing e, com `write`, o suporte. `accepts` diz
 * que vínculo daquela instituição vale.
 */
function staffLinkFor(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean },
  rule: {
    accepts: (claim: InstitutionLinkClaim) => boolean
    notAllowed: string
    supportWrite: string
  },
): { userId: string; name: string | null; link: InstitutionLinkClaim } {
  const userId = headers['x-auth-user-id']
  const status = headers['x-auth-user-status']
  if (!userId || !UUID.test(userId) || !status) {
    throw new UnauthorizedError('Autenticação necessária')
  }
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-kids-context'] ||
    headers['x-auth-desktop-device-id']
  ) {
    throw new ForbiddenError(rule.notAllowed)
  }
  if (opts.write && headers['x-auth-impersonator-id']) {
    throw new ForbiddenError(rule.supportWrite)
  }
  const target = institutionId.toLowerCase()
  const link = parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER]).find(
    (claim) => claim.i === target && rule.accepts(claim),
  )
  if (!link) throw new ForbiddenError(rule.notAllowed)
  const name = decodeIdentityHeader(headers['x-auth-user-name'])?.trim().slice(0, 160) || null
  return { userId: userId.toLowerCase(), name, link }
}

/**
 * As rotas do espaço da instituição (lote 16, a E6): quem trabalha nela, com o vínculo de
 * `gestao` (escola) ou `coordenacao` (clínica e parceira). As escritas conferem o vínculo de novo
 * na hora, no auth (o serviço).
 */
export function institutionManager(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean } = {},
): InstitutionManager {
  const { userId, name, link } = staffLinkFor(headers, institutionId, opts, {
    accepts: (claim) => isCourtesyStaffRole(claim.r),
    notAllowed: NOT_A_MANAGER,
    supportWrite: 'A sessão de suporte não mexe no plano de cortesia.',
  })
  if (!isCourtesyStaffRole(link.r)) throw new ForbiddenError(NOT_A_MANAGER)
  return { userId, name, role: link.r }
}

const NOT_A_MURAL_MANAGER = 'Esta parte é da coordenação da clínica.'

/**
 * Lote 17: o mural da clínica pelo espaço dela (ligar e desligar). O `institutionManager` com o
 * papel de `isMuralToggleRole` (a coordenação de uma clínica; escola e parceira têm o mural sempre
 * ligado). As escritas conferem o vínculo de novo na hora, no auth (o serviço).
 */
export function institutionMuralManager(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean } = {},
): MuralManager {
  const { userId, name, link } = staffLinkFor(headers, institutionId, opts, {
    accepts: (claim) => isMuralToggleRole(claim.k, claim.r),
    notAllowed: NOT_A_MURAL_MANAGER,
    supportWrite: 'A sessão de suporte não mexe no mural.',
  })
  if (link.r !== 'coordenacao') throw new ForbiddenError(NOT_A_MURAL_MANAGER)
  return { userId, name, role: link.r }
}

/** A ordem do vínculo quando a pessoa tem mais de um na instituição: o de maior alcance vence. */
function assignmentReachRank(claim: InstitutionLinkClaim): number {
  const access = assignmentAccessFor(claim.k, claim.r)
  if (!access) return -1
  return (access.create ? 2 : 0) + (access.scope === 'todas' ? 1 : 0)
}

/**
 * Lote 18: quem passa a tarefa, combina o plano ou vê a lista, pelo vínculo do cabeçalho
 * `x-auth-institutions` (o id da URL só escolhe, nunca autoriza): um vínculo daquela instituição
 * cujo papel tenha acesso (`assignmentAccessFor`; o aluno, a família, o Kids e o computador, nunca).
 * Conta ativa; recusa a sessão de perfil, o Kids, o computador e, nas escritas, o suporte. Com mais
 * de um vínculo, vale o de maior alcance. O serviço recalcula o acesso com o tipo do banco e, nas
 * escritas, confere o vínculo de novo na hora, no auth.
 */
export function assignmentActor(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean } = {},
): AssignmentActor {
  const { userId, name, link } = staffLinkFor(headers, institutionId, opts, {
    accepts: (claim) => assignmentReachRank(claim) >= 0,
    notAllowed: ASSIGNMENT_FORBIDDEN_MESSAGES.notAllowed,
    supportWrite: ASSIGNMENT_FORBIDDEN_MESSAGES.supportWrite,
  })
  const target = institutionId.toLowerCase()
  const best = parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER])
    .filter((claim) => claim.i === target && assignmentReachRank(claim) >= 0)
    .sort((a, b) => assignmentReachRank(b) - assignmentReachRank(a))[0]
  const role = (best ?? link).r
  if (!isInstitutionStaffRole(role))
    throw new ForbiddenError(ASSIGNMENT_FORBIDDEN_MESSAGES.notAllowed)
  return { userId, name, role }
}

// ── A área da instituição (lote 19) ─────────────────────────────────────────────────────────

/** Os vínculos de área (clínica e parceira; coordenação e profissional) do cabeçalho. */
function areaLinksOf(headers: Headers): InstitutionLinkClaim[] {
  return parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER]).filter(
    (claim) => isInstitutionAreaKind(claim.k) && isInstitutionAreaRole(claim.r),
  )
}

/**
 * Lote 19: quem trabalha na instituição, pelo vínculo de ÁREA do cabeçalho (o id da URL só
 * escolhe): papel de `INSTITUTION_AREA_ROLES` numa instituição de `INSTITUTION_AREA_KINDS`; com os
 * dois papéis, `coordenacao` (regra adotada 93). Recusa sessão de perfil, Kids e computador e, com
 * `write`, o suporte. O serviço confere ainda o convite aceito no banco (regra adotada 94).
 */
export function areaActor(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean } = {},
): AreaActor {
  const { userId, name } = staffLinkFor(headers, institutionId, opts, {
    accepts: (claim) => isInstitutionAreaKind(claim.k) && isInstitutionAreaRole(claim.r),
    notAllowed: AREA_FORBIDDEN_MESSAGES.coordinationOnly,
    supportWrite: AREA_FORBIDDEN_MESSAGES.supportWrite,
  })
  const target = institutionId.toLowerCase()
  const roles = areaLinksOf(headers)
    .filter((claim) => claim.i === target)
    .map((claim) => claim.r)
  return { userId, name, role: roles.includes('coordenacao') ? 'coordenacao' : 'profissional' }
}

/**
 * Lote 19 (regra adotada 109): a pessoa da equipe do Sistema Zero com a PRÓPRIA conta: papel de
 * `TEAM_ROLES`, conta ativa, sem sessão de perfil, Kids, computador nem suporte. `null` fora disso.
 * Quem decide se a visita vale (a entrada com motivo nas últimas 2 horas) é o serviço.
 */
export function teamVisitor(headers: Headers): TeamVisitor | null {
  const userId = headers['x-auth-user-id']
  const role = headers['x-auth-user-role']
  if (!userId || !UUID.test(userId) || !role || !TEAM.has(role)) return null
  if (headers['x-auth-user-status'] !== 'active') return null
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-kids-context'] ||
    headers['x-auth-desktop-device-id'] ||
    headers['x-auth-impersonator-id']
  )
    return null
  const name = decodeIdentityHeader(headers['x-auth-user-name'])?.trim().slice(0, 160) || null
  return { userId: userId.toLowerCase(), name }
}

/**
 * Lote 19: quem lê uma parte da área. Com vínculo de área nesta instituição, o membro
 * (`areaActor`); sem ele, a visita da equipe (`teamVisitor`), que só lê (escrita → 403); senão, a
 * recusa do `areaActor`.
 */
export function areaViewer(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean } = {},
): AreaViewer {
  const target = institutionId.toLowerCase()
  const hasLink = areaLinksOf(headers).some((claim) => claim.i === target)
  const visitor = hasLink ? null : teamVisitor(headers)
  if (visitor) {
    if (opts.write) throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.visitReadOnly)
    return { kind: 'visitor', visitor }
  }
  return { kind: 'member', actor: areaActor(headers, institutionId, opts) }
}

/**
 * Lote 19 (`GET /institutions/space`): a conta com os vínculos de área do cabeçalho (até 10, na
 * ordem do cabeçalho; com os dois papéis, a coordenação). Conta ativa; recusa sessão de perfil,
 * Kids e computador. Sem vínculo de área, a lista vazia.
 */
export function areaAccount(headers: Headers): {
  userId: string
  name: string | null
  links: InstitutionAreaLink[]
} {
  const userId = headers['x-auth-user-id']
  const status = headers['x-auth-user-status']
  if (!userId || !UUID.test(userId) || !status) {
    throw new UnauthorizedError('Autenticação necessária')
  }
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-kids-context'] ||
    headers['x-auth-desktop-device-id']
  ) {
    throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.coordinationOnly)
  }
  const name = decodeIdentityHeader(headers['x-auth-user-name'])?.trim().slice(0, 160) || null
  return {
    userId: userId.toLowerCase(),
    name,
    links: institutionAreaLinks(parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER])),
  }
}

/**
 * Lote 19 (`GET /institutions/me/plans`, regra adotada 106): a sessão de PERFIL da criança no Kids:
 * `x-auth-account-id` (a conta do responsável), `x-auth-kids-context: student`, `x-auth-user-id` =
 * o perfil, conta ativa. Devolve os vínculos `aluno` do cabeçalho. Outra sessão → 403.
 */
export function childProfileActor(headers: Headers): ChildProfileActor {
  const profileId = headers['x-auth-user-id']
  const status = headers['x-auth-user-status']
  if (!profileId || !UUID.test(profileId) || !status) {
    throw new UnauthorizedError('Autenticação necessária')
  }
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  const accountId = headers['x-auth-account-id']
  if (
    !accountId ||
    !UUID.test(accountId) ||
    headers['x-auth-kids-context'] !== 'student' ||
    headers['x-auth-desktop-device-id'] ||
    headers['x-auth-impersonator-id']
  ) {
    throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.childSession)
  }
  return {
    profileId: profileId.toLowerCase(),
    accountId: accountId.toLowerCase(),
    links: parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER]).filter(
      (claim) => claim.r === 'aluno',
    ),
  }
}

/**
 * As rotas internas da inscrição são do funil: a borda re-injeta o `x-consumer-id` AUTENTICADO
 * (HMAC). Sem o token interno configurado, nenhum consumidor passa (molde do members em
 * `/internal/commerce/access`).
 */
export function requireFunnelConsumer(headers: Headers, internalToken: string | undefined): void {
  if (!internalToken || headers['x-consumer-id'] !== 'funnel') {
    throw new ForbiddenError('Consumidor não permitido.')
  }
}

/**
 * Prova de origem do gateway (`x-internal-token`): sem ela, qualquer processo na rede interna
 * forjaria um admin. Sem `expected` (dev/local) não confere nada.
 */
export function assertInternalCaller(
  provided: string | undefined,
  expected: string | undefined,
): void {
  if (!expected) return
  if (!provided || !safeEqual(provided, expected)) {
    throw new UnauthorizedError('Chamada não autorizada (token interno ausente/inválido)')
  }
}
