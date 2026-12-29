import {
  parseSchoolContractLicenseCommand,
  parseSchoolSeatsCommand,
  parseSchoolStaffLicenseCommand,
  type SchoolSeatsReceipt,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import type {
  SchoolAccessRepository,
  SchoolLicenseChange,
} from '../../domain/ports/school-access-repository.port'
import { SchoolAccessInvalidError } from '../../domain/school-access/school-access.errors'

/**
 * Sistema Zero Escola, lote E6: o que o serviço das escolas (consumidor HMAC `institutions`) grava
 * no Members. Os pedidos são o estado desejado: repetir não muda nada.
 *
 * - `contract`: o contrato em vigor abre (ou revisa) a fonte da Jornada da escola e, com a
 *   Biblioteca Escolar no contrato, a fonte da biblioteca. O contrato encerrado revoga as duas e
 *   encerra as vagas na mesma transação.
 * - `seats`: quem tem vaga agora e quem perdeu (o provisório trocado pelo perfil da família solta a
 *   vaga antes de o perfil da família ocupar a sua).
 * - `staff`: a Jornada do professor abre com o vínculo aceito e fecha quando a pessoa sai. Revisão:
 *   só abre com um contrato da escola em vigor no Members (sem ele, o pedido de abrir fecha), e a
 *   leitura do acesso confere o contrato em vigor de novo.
 */
export class SchoolAccessService {
  constructor(
    private readonly deps: {
      repository: SchoolAccessRepository
      clock: () => Date
      logger: Logger
    },
  ) {}

  async contract(input: unknown): Promise<{
    journey: SchoolLicenseChange
    library: SchoolLicenseChange
    libraryMissing: boolean
  }> {
    const command = parseSchoolContractLicenseCommand(input)
    if (!command) throw new SchoolAccessInvalidError()
    const libraryId = command.library ? await this.deps.repository.libraryId() : null
    const result = await this.deps.repository.applyContract(command, libraryId, this.deps.clock())
    const libraryMissing = command.library && libraryId === null
    this.deps.logger.info('members.school_access.contract', {
      institutionId: command.institutionId,
      contractId: command.contractId,
      state: command.state,
      seats: command.seats,
      journey: result.journey,
      library: result.library,
      libraryMissing,
    })
    if (libraryMissing)
      this.deps.logger.warn('members.school_access.library_missing', {
        institutionId: command.institutionId,
        contractId: command.contractId,
      })
    return { ...result, libraryMissing }
  }

  async seats(input: unknown): Promise<SchoolSeatsReceipt> {
    const command = parseSchoolSeatsCommand(input)
    if (!command) throw new SchoolAccessInvalidError()
    const receipt = await this.deps.repository.applySeats(command, this.deps.clock())
    // Nunca os ids dos perfis no log.
    this.deps.logger.info('members.school_access.seats', {
      institutionId: command.institutionId,
      contractId: command.contractId,
      ...receipt,
    })
    return receipt
  }

  async staff(input: unknown): Promise<{ change: SchoolLicenseChange }> {
    const command = parseSchoolStaffLicenseCommand(input)
    if (!command) throw new SchoolAccessInvalidError()
    const change = await this.deps.repository.applyStaff(command, this.deps.clock())
    this.deps.logger.info('members.school_access.staff', {
      institutionId: command.institutionId,
      active: command.active,
      change,
    })
    return { change }
  }
}
