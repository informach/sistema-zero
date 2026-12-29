import type {
  SchoolContractLicenseCommand,
  SchoolContractStatus,
  SchoolSeatsCommand,
  SchoolStaffLicenseCommand,
} from '@sistemazero/core/institutions'
import type { GatewayResult } from './invitation'
import type { ContractModuleRecord } from './school'

/**
 * Sistema Zero Escola, lote E6: as vagas e as licenças da escola no Members. O serviço das escolas é
 * a fonte (contrato, turmas cobertas, matrículas ativas com perfil, equipe); o Members guarda as
 * fontes de acesso e as alocações. As chamadas vão pela borda (HMAC do consumidor `institutions`) e
 * nunca dentro de uma transação daqui.
 */
export interface SchoolLicenseGateway {
  putSchoolContract(command: SchoolContractLicenseCommand): Promise<GatewayResult>
  putSchoolSeats(command: SchoolSeatsCommand): Promise<GatewayResult>
  putSchoolStaff(command: SchoolStaffLicenseCommand): Promise<GatewayResult>
}

/** O contrato como as licenças precisam (as bibliotecas e as turmas cobertas). */
export interface LicenseContractRecord {
  id: string
  status: SchoolContractStatus
  seats: number
  startsOn: string
  endsOn: string | null
  modules: ContractModuleRecord[]
}

/** Uma matrícula aberta com o perfil do aluno (a vaga no Members é do perfil). */
export interface LicenseSeatHolder {
  registrationId: string
  profileId: string | null
  classId: string
  status: 'solicitada' | 'ativa'
}

/**
 * As leituras das licenças, pela porta do espaço de cada escola (as políticas de linha valem):
 * o contrato (pelo id ou o em vigor), as matrículas abertas com o perfil e a equipe.
 */
export interface SchoolLicenseReader {
  contract(institutionId: string, contractId?: string): Promise<LicenseContractRecord | null>
  /** Revisão da E6: as contas com convite aceito na escola (a equipe de agora), sem repetir. */
  activeStaff(institutionId: string): Promise<string[]>
  /** As matrículas abertas da escola (ou só dos cadastros pedidos), com o perfil e a turma. */
  openSeats(
    institutionId: string,
    filter?: { registrationIds?: readonly string[]; yearId?: string },
  ): Promise<LicenseSeatHolder[]>
}
