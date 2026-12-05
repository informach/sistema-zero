import {
  SCHOOL_SEATS_SYNC_MAX,
  type SchoolContractLicenseCommand,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { isSuccess } from '../domain/invitation'
import type {
  LicenseContractRecord,
  LicenseSeatHolder,
  SchoolLicenseGateway,
  SchoolLicenseReader,
} from '../domain/school-licenses'

/** A Biblioteca Escolar cobre a turma? (o módulo no contrato, em todas as turmas ou nesta). */
export function libraryCovers(contract: LicenseContractRecord, classId: string): boolean {
  const library = contract.modules.find((m) => m.module === 'biblioteca_escolar')
  return Boolean(library && (library.allClasses || library.classIds.includes(classId)))
}

/** O contrato como o Members recebe (`null` no rascunho: o rascunho não dá acesso). */
export function contractLicenseCommand(
  institutionId: string,
  contract: LicenseContractRecord,
): SchoolContractLicenseCommand | null {
  if (contract.status === 'rascunho') return null
  return {
    institutionId,
    contractId: contract.id,
    state: contract.status === 'encerrado' ? 'ended' : 'in_force',
    seats: contract.seats,
    startsOn: contract.startsOn,
    endsOn: contract.endsOn,
    library: contract.modules.some((m) => m.module === 'biblioteca_escolar'),
  }
}

function chunks<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

/**
 * Sistema Zero Escola, lote E6: espelha no Members as vagas e as licenças da escola. O serviço das
 * escolas decide (as travas das vagas e dos professores são daqui); o Members só guarda.
 *
 * - O contrato ativado, mudado, em aviso ou encerrado, e as bibliotecas trocadas: a fonte da Jornada
 *   e a da Biblioteca Escolar no Members, e então a conciliação de todas as vagas.
 * - A matrícula ativada, encerrada ou mudada de turma, e o perfil trocado (a família ligou o perfil
 *   que já tinha): só os alunos daquele cadastro.
 * - A pessoa da equipe que entra ou sai: a Jornada do professor. Revisão: a licença só existe com um
 *   contrato ativo ou em aviso. O aceite sem contrato em vigor não abre; o contrato que entra em
 *   vigor abre a equipe de agora, e o que acaba (sem outro em vigor) fecha a equipe inteira.
 *
 * Nunca lança e nunca roda dentro de uma transação: o Members fora fica no log
 * (`institutions.school_license.*_failed`) e a próxima mudança, ou o ciclo da tarefa, refaz. As
 * vagas são o estado desejado (repetir não muda nada no Members).
 */
export class SchoolLicenseSyncService {
  constructor(
    private readonly deps: {
      reader: SchoolLicenseReader
      gateway: SchoolLicenseGateway
      logger: Logger
    },
  ) {}

  /**
   * O contrato mudou: a fonte no Members e, em vigor, todas as vagas de novo. Revisão: a Jornada do
   * professor de toda a equipe segue o contrato (abre com um em vigor, fecha sem nenhum).
   */
  async contractChanged(institutionId: string, contractId: string): Promise<void> {
    try {
      const contract = await this.deps.reader.contract(institutionId, contractId)
      if (!contract) return
      const command = contractLicenseCommand(institutionId, contract)
      if (!command) return
      const result = await this.deps.gateway.putSchoolContract(command)
      if (!isSuccess(result)) {
        this.deps.logger.warn('institutions.school_license.contract_failed', {
          institutionId,
          contractId,
          status: result.status,
        })
        return
      }
      if (command.state === 'in_force') await this.resyncSeats(institutionId)
      await this.resyncStaff(institutionId)
    } catch (error) {
      this.failed('contract_failed', institutionId, error)
    }
  }

  /**
   * Revisão da E6: a Jornada do professor de toda a equipe de agora, pelo estado desejado. Com um
   * contrato ativo ou em aviso, aberta; sem nenhum, fechada (revisão nova no Members, que reabre
   * quando outro contrato entra em vigor). Repetir não muda nada.
   */
  async resyncStaff(institutionId: string): Promise<void> {
    try {
      const inForce = (await this.deps.reader.contract(institutionId)) !== null
      for (const userId of await this.deps.reader.activeStaff(institutionId))
        await this.putStaff(institutionId, userId, inForce)
    } catch (error) {
      this.failed('staff_failed', institutionId, error)
    }
  }

  /**
   * Todas as vagas da escola de novo (as matrículas ativas com perfil). Só ocupa e acerta a
   * Biblioteca: quem perdeu a vaga sai pelo evento dele (encerrar, trocar o perfil, fechar o ano).
   */
  async resyncSeats(institutionId: string): Promise<void> {
    try {
      const contract = await this.deps.reader.contract(institutionId)
      if (!contract) return
      const holders = await this.deps.reader.openSeats(institutionId)
      await this.send(institutionId, contract, holders, [])
    } catch (error) {
      this.failed('seats_failed', institutionId, error)
    }
  }

  /**
   * As matrículas destes cadastros mudaram (ativar, encerrar, mudar de turma, fechar o ano ou trocar
   * o perfil). `work` faz a mudança; a leitura de antes e a de depois dizem quem ganha e quem perde a
   * vaga. O que `work` devolve volta igual (e o erro dele sobe igual).
   */
  async registrationsChanging<T>(
    institutionId: string,
    registrationIds: readonly string[],
    work: () => Promise<T>,
  ): Promise<T> {
    const before = await this.read(institutionId, { registrationIds })
    const value = await work()
    await this.settle(institutionId, before, { registrationIds })
    return value
  }

  /**
   * As matrículas destes cadastros acabaram de mudar (ativar, encerrar, mudar de turma): as vagas de
   * agora e, em `releases`, os perfis que podem ter perdido a vaga (saem só se não têm mais vaga).
   */
  async seatRegistrations(
    institutionId: string,
    registrationIds: readonly string[],
    releases: readonly string[] = [],
  ): Promise<void> {
    await this.settle(
      institutionId,
      releases.map((profileId) => ({
        registrationId: '',
        profileId,
        classId: '',
        status: 'ativa' as const,
      })),
      { registrationIds },
    )
  }

  /** O ano letivo vai fechar: as vagas dos alunos das turmas dele saem depois de `work`. */
  async yearClosing<T>(institutionId: string, yearId: string, work: () => Promise<T>): Promise<T> {
    const before = await this.read(institutionId, { yearId })
    const value = await work()
    await this.settle(institutionId, before, {
      registrationIds: [...new Set((before ?? []).map((h) => h.registrationId))],
    })
    return value
  }

  /**
   * A pessoa entrou na equipe (convite aceito) ou saiu: a Jornada do professor no Members. Revisão:
   * a licença só abre com um contrato ativo ou em aviso (sem contrato, o pedido é fechar).
   */
  async staffChanged(institutionId: string, userId: string, active: boolean): Promise<void> {
    try {
      const open = active && (await this.deps.reader.contract(institutionId)) !== null
      await this.putStaff(institutionId, userId, open)
    } catch (error) {
      this.failed('staff_failed', institutionId, error)
    }
  }

  private async putStaff(institutionId: string, userId: string, active: boolean): Promise<void> {
    const result = await this.deps.gateway.putSchoolStaff({ institutionId, userId, active })
    if (!isSuccess(result))
      this.deps.logger.warn('institutions.school_license.staff_failed', {
        institutionId,
        active,
        status: result.status,
      })
  }

  private async read(
    institutionId: string,
    filter: { registrationIds?: readonly string[]; yearId?: string },
  ): Promise<LicenseSeatHolder[] | null> {
    try {
      return await this.deps.reader.openSeats(institutionId, filter)
    } catch (error) {
      this.failed('seats_failed', institutionId, error)
      return null
    }
  }

  private async settle(
    institutionId: string,
    before: LicenseSeatHolder[] | null,
    filter: { registrationIds: readonly string[] },
  ): Promise<void> {
    try {
      const after = await this.deps.reader.openSeats(institutionId, filter)
      const contract = await this.deps.reader.contract(institutionId)
      if (!contract) return
      const seated = new Set(
        after.filter((h) => h.status === 'ativa' && h.profileId).map((h) => h.profileId),
      )
      const releases = [
        ...new Set(
          (before ?? [])
            .filter((h) => h.status === 'ativa' && h.profileId && !seated.has(h.profileId))
            .map((h) => h.profileId as string),
        ),
      ]
      await this.send(institutionId, contract, after, releases)
    } catch (error) {
      this.failed('seats_failed', institutionId, error)
    }
  }

  private async send(
    institutionId: string,
    contract: LicenseContractRecord,
    holders: readonly LicenseSeatHolder[],
    releases: readonly string[],
  ): Promise<void> {
    if (contract.status !== 'ativo' && contract.status !== 'em_aviso') return
    const seats = new Map<string, boolean>()
    for (const holder of holders)
      if (holder.status === 'ativa' && holder.profileId)
        seats.set(
          holder.profileId,
          (seats.get(holder.profileId) ?? false) || libraryCovers(contract, holder.classId),
        )
    const seatList = [...seats].map(([profileId, library]) => ({ profileId, library }))
    const releaseList = releases.filter((id) => !seats.has(id))
    const seatPages = chunks(seatList, SCHOOL_SEATS_SYNC_MAX)
    const releasePages = chunks(releaseList, SCHOOL_SEATS_SYNC_MAX)
    const pages = Math.max(seatPages.length, releasePages.length)
    for (let i = 0; i < pages; i++) {
      const result = await this.deps.gateway.putSchoolSeats({
        institutionId,
        contractId: contract.id,
        seats: seatPages[i] ?? [],
        releases: releasePages[i] ?? [],
      })
      if (!isSuccess(result)) {
        this.deps.logger.warn('institutions.school_license.seats_failed', {
          institutionId,
          contractId: contract.id,
          status: result.status,
        })
        return
      }
    }
  }

  private failed(event: string, institutionId: string, error: unknown) {
    this.deps.logger.warn(`institutions.school_license.${event}`, {
      institutionId,
      error: error instanceof Error ? error.name : 'unknown',
    })
  }
}
