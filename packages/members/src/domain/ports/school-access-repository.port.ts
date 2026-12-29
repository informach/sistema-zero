import type {
  SchoolContractLicenseCommand,
  SchoolSeatsCommand,
  SchoolSeatsReceipt,
  SchoolStaffLicenseCommand,
} from '@sistemazero/core/institutions'

/** O que um pedido da escola mudou numa fonte (sem os ids dos perfis). */
export type SchoolLicenseChange = 'created' | 'updated' | 'ended' | 'unchanged'

/**
 * E6: as fontes de acesso da escola (contrato, Biblioteca Escolar e Jornada do professor) e as
 * vagas dos alunos. Os comandos chegam só do serviço das escolas, já conferidos pelo Core.
 */
export interface SchoolAccessRepository {
  /** O id da Biblioteca Escolar no Members (slug `biblioteca-escolar`), ou `null`. */
  libraryId(): Promise<string | null>
  applyContract(
    command: SchoolContractLicenseCommand,
    libraryId: string | null,
    now: Date,
  ): Promise<{ journey: SchoolLicenseChange; library: SchoolLicenseChange }>
  applySeats(command: SchoolSeatsCommand, now: Date): Promise<SchoolSeatsReceipt>
  applyStaff(command: SchoolStaffLicenseCommand, now: Date): Promise<SchoolLicenseChange>
  /**
   * A pessoa tem a Jornada do professor vigente em alguma destas escolas? Revisão da E6: só com o
   * contrato da escola em vigor agora.
   */
  staffJourneyLicensed(
    userId: string,
    institutionIds: readonly string[],
    now: Date,
  ): Promise<boolean>
  /**
   * As escolas em que o perfil tem vaga agora (fonte confirmada, alocação ativa e a concessão da
   * revisão de agora dentro da vigência).
   */
  seatInstitutions(profileId: string, now: Date): Promise<string[]>
}
