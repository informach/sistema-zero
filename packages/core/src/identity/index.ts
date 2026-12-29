import { z } from 'zod'

/** Existing Auth/HTTP/Postgres identity contract: format only, without RFC version/variant gates. */
export const IDENTITY_UUID_PATTERN =
  '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
export const IdentityUuidSchema = z
  .string()
  .regex(new RegExp(IDENTITY_UUID_PATTERN))
  .transform((value) => value.toLowerCase())

/**
 * Papéis globais da conta (RBAC). É a fonte da lista no monorepo: o `auth` grava um destes valores
 * no usuário e a borda autoriza cada rota contra eles. ⚠️ Alguns pacotes ainda têm cópia escrita à
 * mão; elas migram para cá quando o pacote for mexido. Os papéis dentro de uma instituição (gestão,
 * professor, coordenação, profissional) NÃO entram aqui: moram no vínculo com a instituição. O
 * `professor` desta lista é outro: quem faz o conteúdo do Sistema Zero (melhoria do admin, Lote 16),
 * não o professor de uma escola.
 * ⚠️ Mudar esta lista exige migration do enum `auth.user_role`.
 */
export const USER_ROLES = ['superadmin', 'admin', 'staff', 'professor', 'customer'] as const
export type UserRole = (typeof USER_ROLES)[number]

/** Papel de quem se cadastra pela rota pública (cliente final). */
export const DEFAULT_USER_ROLE: UserRole = 'customer'

/** A equipe interna inteira: superadmin, admin e staff. */
export const TEAM_ROLES = ['superadmin', 'admin', 'staff'] as const satisfies readonly UserRole[]
export type TeamRole = (typeof TEAM_ROLES)[number]

/** A parte da equipe que administra (sem o staff). */
export const TEAM_ADMIN_ROLES = ['superadmin', 'admin'] as const satisfies readonly TeamRole[]

/**
 * Quem trabalha no conteúdo: a equipe e o professor (melhoria do admin, Lote 16). O professor
 * fica FORA de `TEAM_ROLES` (não vê cobrança, contas, famílias nem auditoria) e alcança só as
 * rotas de conteúdo que a borda libera para esta lista; o Members ainda restringe aos cursos em
 * que ele é autor ou revisor.
 */
export const TEACHING_ROLES = [
  'superadmin',
  'admin',
  'staff',
  'professor',
] as const satisfies readonly UserRole[]
export type TeachingRole = (typeof TEACHING_ROLES)[number]

/** Só o superadmin. */
export const SUPERADMIN_ONLY = ['superadmin'] as const satisfies readonly TeamRole[]

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value)
}

export function isTeamRole(value: unknown): value is TeamRole {
  return typeof value === 'string' && (TEAM_ROLES as readonly string[]).includes(value)
}

export function isTeachingRole(value: unknown): value is TeachingRole {
  return typeof value === 'string' && (TEACHING_ROLES as readonly string[]).includes(value)
}
