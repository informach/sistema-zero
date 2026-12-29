import type { FamilyDirectoryItem } from '@sistemazero/core/family-directory'

export const FAMILY_STATE_LABELS: Record<FamilyDirectoryItem['state'], string> = {
  active: 'Ativa',
  recovery_pending: 'Em recuperação',
  closed: 'Encerrada',
}

/** "Família de Mariana Almeida": pelo titular, ou pelo primeiro responsável. */
export function familyTitle(family: Pick<FamilyDirectoryItem, 'guardians'>): string {
  const principal = family.guardians.find((guardian) => guardian.principal) ?? family.guardians[0]
  return principal ? `Família de ${principal.name}` : 'Família sem responsável ativo'
}

export const FAMILY_PERMISSION_LABELS: Record<string, string> = {
  manage_family: 'Cuida da família',
  manage_billing: 'Cuida dos pagamentos',
}

/** As fontes de acesso pelo nome que a equipe usa. */
export const ACCESS_SOURCE_LABELS: Record<string, string> = {
  purchase: 'Compra',
  subscription: 'Assinatura',
  scholarship: 'Bolsa',
  manual: 'Concessão da equipe',
  legacy: 'Matrícula antiga',
  continuity: 'Continuidade',
  institution: 'Instituição',
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PAID: 'Pago',
  PENDING: 'Esperando pagamento',
  FAILED: 'Recusado',
  EXPIRED: 'Expirou',
  REFUNDED: 'Devolvido',
  CANCELED: 'Cancelado',
}

export const TICKET_STATUS_LABELS: Record<string, string> = {
  new: 'Novo',
  open: 'Em atendimento',
  waiting: 'Esperando a família',
  resolved: 'Resolvido',
  closed: 'Fechado',
}
