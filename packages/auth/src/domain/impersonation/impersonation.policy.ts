import { normalizeStaffEntryReason } from '@sistemazero/core/institutions'
import type { UserRole } from '../user/user.role'

/** Papéis que um `admin` pode impersonar (`superadmin` pode qualquer um). */
const ADMIN_IMPERSONABLE_ROLES: ReadonlySet<UserRole> = new Set<UserRole>(['customer', 'staff'])

/**
 * Matriz de impersonação (suporte): `superadmin` entra como qualquer um; `admin`
 * só como customer/staff (não escala para agir como outro admin/superadmin).
 * É re-checada na EMISSÃO do handoff **e** no EXCHANGE — o ator pode ser rebaixado
 * na janela (~60s) entre os dois passos (full review F5); o exchange usa o papel
 * FRESCO do ator, então um admin rebaixado a customer não completa a impersonação.
 */
export function canImpersonate(actorRole: UserRole, targetRole: UserRole): boolean {
  if (actorRole === 'superadmin') return true
  return actorRole === 'admin' && ADMIN_IMPERSONABLE_ROLES.has(targetRole)
}

/**
 * O MOTIVO do "entrar como" (Famílias e Escolas, lote 10): opcional por enquanto (o Admin passa
 * a mandar no lote 11). Quando vem: aparado, espaços juntados, de 10 a 500 caracteres (a mesma régua
 * do motivo da entrada da equipe no espaço da instituição). `undefined` = não veio; `null` = veio
 * fora da régua.
 */
export function normalizeImpersonationReason(
  raw: string | null | undefined,
): string | null | undefined {
  // Em branco vale como não enviado (o formulário do Admin manda o campo vazio).
  if (raw === undefined || raw === null || raw.trim() === '') return undefined
  return normalizeStaffEntryReason(raw)
}
