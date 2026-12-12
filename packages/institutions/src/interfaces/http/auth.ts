import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import {
  assignmentAccessFor,
  INSTITUTION_LINKS_HEADER,
  type InstitutionLinkClaim,
  isInstitutionStaffRole,
  isMuralToggleRole,
  isSchoolStaffRole,
  parseInstitutionLinksHeader,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import {
  guardianSessionFromGatewayHeaders,
  KIDS_IDENTITY_HEADERS,
  safeEqual,
} from '@sistemazero/core/security'
import { ASSIGNMENT_FORBIDDEN_MESSAGES, type AssignmentActor } from '../../domain/assignment'
import type { StaffActor } from '../../domain/institution'
import type { MuralManager } from '../../domain/mural'
import { SCHOOL_FORBIDDEN_MESSAGES, type SchoolActor } from '../../domain/school'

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
 * A conta da família na inscrição (lote 14), dos `x-auth-user-*` da borda (JWT de conta ativa).
 * Passam o responsável do Kids (`x-auth-kids-context: parent`) e a conta adulta. Recusa a sessão
 * de perfil (`x-auth-account-id`), o aluno do Kids e o computador do Marketing; com `write`,
 * também a sessão de suporte (a equipe entrando como a família só lê). E1: o e-mail (que achava a
 * indicação da cortesia) saiu.
 */
export function familyAccount(
  headers: Headers,
  opts: { write?: boolean } = {},
): { userId: string } {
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
  return { userId: userId.toLowerCase() }
}

/**
 * Revisão do lote F: a sessão de RESPONSÁVEL que a borda declarou (a regular própria do Família ou a
 * adulta do Kids; nunca perfil, aluno, suporte ou desktop: `guardianSessionFromGatewayHeaders`, a
 * mesma regra do Auth e do Members), ou `null`. Só identifica a sessão: quem decide a guarda é o
 * Auth, a cada pedido.
 */
export function familyGuardianSession(headers: Headers): string | null {
  return guardianSessionFromGatewayHeaders(headers)?.sessionId ?? null
}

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

const NOT_A_MURAL_MANAGER = 'Esta parte é da coordenação da clínica.'

/**
 * Lote 17: o mural da clínica pelo espaço dela (ligar e desligar). Quem trabalha nela com o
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

/** E2: com mais de um vínculo na escola, o de maior alcance vem primeiro. */
const SCHOOL_ROLE_RANK: Readonly<Record<SchoolStaffRole, number>> = {
  gestao: 3,
  coordenacao: 2,
  professor: 1,
}

/**
 * E2 (Sistema Zero Escola): quem trabalha na escola, pelo vínculo do cabeçalho
 * `x-auth-institutions` (o id da URL só escolhe, nunca autoriza): um vínculo de ESCOLA com papel de
 * gestão, coordenação ou professor. Conta ativa; recusa a sessão de perfil, o Kids, o computador e,
 * nas escritas, o suporte. Devolve TODOS os papéis de escola daquela escola, do maior alcance para o
 * menor: o serviço usa o mais alto que ainda tem o convite aceito no banco (a cada pedido) e, nas
 * escritas, confere o vínculo de novo no auth.
 */
export function schoolActor(
  headers: Headers,
  institutionId: string,
  opts: { write?: boolean } = {},
): SchoolActor {
  const { userId, name } = staffLinkFor(headers, institutionId, opts, {
    accepts: (claim) => claim.k === 'escola' && isSchoolStaffRole(claim.r),
    notAllowed: SCHOOL_FORBIDDEN_MESSAGES.notAllowed,
    supportWrite: SCHOOL_FORBIDDEN_MESSAGES.supportWrite,
  })
  const target = institutionId.toLowerCase()
  const roles = [
    ...new Set(
      parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER])
        .filter((claim) => claim.i === target && claim.k === 'escola')
        .map((claim) => claim.r)
        .filter(isSchoolStaffRole),
    ),
  ].sort((a, b) => SCHOOL_ROLE_RANK[b] - SCHOOL_ROLE_RANK[a])
  if (!roles.length) throw new ForbiddenError(SCHOOL_FORBIDDEN_MESSAGES.notAllowed)
  return { userId, name, roles }
}

/**
 * Marco B (B3): a criança em CASA, pela sessão do perfil no Kids (`x-auth-kids-context: student`) ou
 * pelo suporte na área dela (`support`, só leitura). O perfil é o `x-auth-user-id`; a conta, o
 * `x-auth-account-id` que a borda tirou do token assinado (`pfl`). Recusa o crachá da escola (o tablet
 * tem as próprias rotas), a conta adulta e o computador do Marketing.
 */
export function homeLearner(headers: Headers): { profileId: string; accountId: string } {
  const profileId = headers['x-auth-user-id']
  const accountId = headers['x-auth-account-id']
  const context = headers[KIDS_IDENTITY_HEADERS.context]
  if (
    (context !== 'student' && context !== 'support') ||
    !headers[KIDS_IDENTITY_HEADERS.sessionId] ||
    !profileId ||
    !UUID.test(profileId) ||
    !accountId ||
    !UUID.test(accountId) ||
    headers[KIDS_IDENTITY_HEADERS.institutionId] ||
    headers['x-auth-desktop-device-id']
  )
    throw new UnauthorizedError('Autenticação necessária')
  return { profileId: profileId.toLowerCase(), accountId: accountId.toLowerCase() }
}

/**
 * E5 (Sistema Zero Escola): o aluno no tablet da escola, pela sessão do crachá que a borda conferiu
 * no Auth (`x-auth-kids-context: school`). O perfil é o `x-auth-user-id`; a escola é a da claim
 * (`x-auth-kids-institution-id`), nunca a da URL. Recusa a sessão de perfil da família, o suporte, o
 * computador do Marketing e a sessão regular: só o crachá chega às rotas do aluno.
 */
export function schoolStudent(headers: Headers): { profileId: string; institutionId: string } {
  const profileId = headers['x-auth-user-id']
  const institutionId = headers[KIDS_IDENTITY_HEADERS.institutionId]
  const status = headers['x-auth-user-status']
  if (
    headers[KIDS_IDENTITY_HEADERS.context] !== 'school' ||
    !headers[KIDS_IDENTITY_HEADERS.sessionId] ||
    !profileId ||
    !UUID.test(profileId) ||
    !institutionId ||
    !UUID.test(institutionId) ||
    !status
  )
    throw new UnauthorizedError('Entre com o seu crachá no tablet da escola.')
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-desktop-device-id'] ||
    headers['x-auth-regular-session-id']
  )
    throw new ForbiddenError('Esta parte é do aluno no tablet da escola.')
  return { profileId: profileId.toLowerCase(), institutionId: institutionId.toLowerCase() }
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

/**
 * E4: as rotas internas (S2S) que outro serviço chama pela borda (hoje, o Members na regra do Zappy):
 * o token interno configurado e o `x-consumer-id` que a borda re-injeta depois de conferir o HMAC.
 * Sem o token (dev local), recusa: a rota interna nunca fica aberta. A identidade de uma pessoa
 * (`x-auth-*`) não vale aqui.
 */
export function requireInternalConsumer(
  headers: Headers,
  consumer: string,
  expected: string | undefined,
): void {
  if (!expected) throw new UnauthorizedError('Rota interna não configurada.')
  assertInternalCaller(headers['x-internal-token'], expected)
  if (headers['x-consumer-id'] !== consumer)
    throw new ForbiddenError('Consumidor interno não autorizado.')
  if (
    headers['x-auth-user-id'] ||
    headers['x-auth-account-id'] ||
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-kids-context']
  )
    throw new ForbiddenError('Use a consulta interna do serviço.')
}
