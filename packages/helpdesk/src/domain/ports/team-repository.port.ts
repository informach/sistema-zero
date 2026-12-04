import type {
  TeamAbsenceView,
  TeamAssignmentView,
  TeamMemberView,
  TeamQueueView,
  TeamSettingsView,
} from '@sistemazero/core/team-operations'
import type { TeamOperationContext } from '../team/team-operation-context'
export type TeamTicketAccess = Readonly<{
  ticketId: string
  protection: 'standard' | 'protected'
  excludedUserIds: readonly string[]
}>

/**
 * Operação da equipe: a configuração de cada fila da Caixa, as ausências e o "Passar para" de
 * um item. Guardado no Helpdesk, que já é dono das filas, prazos e responsáveis do atendimento.
 */
export interface TeamRepository {
  /** Toda escrita/decisão de responsável mantém autoridade, ACL e efeito na mesma TX. */
  withAuthority<T>(
    context: TeamOperationContext,
    work: (repository: TeamRepository) => Promise<T>,
  ): Promise<T>
  ticketAccess(
    ticketIds: readonly string[],
    userIds: readonly string[],
  ): Promise<readonly TeamTicketAccess[]>
  /** O cadastro da equipe que trabalha nas filas (ativos e inativos). */
  hasMember(userId: string): Promise<boolean>
  listMembers(): Promise<TeamMemberView[]>
  saveMember(member: TeamMemberView): Promise<void>
  /** Só as filas já configuradas (as outras usam o padrão do core). */
  listQueues(): Promise<TeamQueueView[]>
  saveQueue(queue: TeamQueueView): Promise<void>
  /** Ausências que terminam no dia `fromDay` ou depois (as passadas não interessam à Caixa). */
  listAbsences(fromDay: string): Promise<TeamAbsenceView[]>
  getAbsence(id: string): Promise<TeamAbsenceView | null>
  addAbsence(absence: TeamAbsenceView): Promise<void>
  removeAbsence(id: string): Promise<boolean>
  lookupAssignments(itemKeys: readonly string[]): Promise<TeamAssignmentView[]>
  getAssignment(itemKey: string): Promise<TeamAssignmentView | null>
  /** Um item tem no máximo uma pessoa: gravar de novo troca quem recebeu. */
  saveAssignment(assignment: TeamAssignmentView): Promise<void>
  clearAssignment(itemKey: string): Promise<boolean>
  /**
   * A pessoa foi afastada do chamado protegido (pedido de afastamento ou conflito automático do
   * relato): a mesma régua da visibilidade dos chamados.
   */
  hiddenFromProtectedTicket(ticketId: string, userId: string): Promise<boolean>
  /** A configuração da equipe (`null` enquanto ninguém configurou). */
  getSettings(): Promise<TeamSettingsView | null>
  saveSettings(settings: TeamSettingsView): Promise<void>
}
