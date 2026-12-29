import { SCHOOL_CONTRACT_IN_FORCE_STATUSES } from '@sistemazero/core/institutions'
import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm'
import type {
  LicenseContractRecord,
  LicenseSeatHolder,
  SchoolLicenseReader,
} from '../../../domain/school-licenses'
import type { Database } from './db'
import { classEnrollments, classes, contractModules, contracts, invitations } from './schema'
import { withInstitution } from './tenant'

/**
 * E6: as leituras das licenças, sempre pela porta do espaço da escola (`withInstitution`): as
 * políticas de linha recusam qualquer linha de outra escola. Só leitura.
 */
export class DrizzleSchoolLicenseReader implements SchoolLicenseReader {
  constructor(private readonly db: Database) {}

  contract(institutionId: string, contractId?: string): Promise<LicenseContractRecord | null> {
    return withInstitution(this.db, institutionId, async (tx) => {
      const [row] = await tx
        .select({
          id: contracts.id,
          status: contracts.status,
          seats: contracts.seats,
          startsOn: contracts.startsOn,
          endsOn: contracts.endsOn,
        })
        .from(contracts)
        .where(
          contractId
            ? eq(contracts.id, contractId)
            : inArray(contracts.status, [...SCHOOL_CONTRACT_IN_FORCE_STATUSES]),
        )
        .limit(1)
      if (!row) return null
      const modules = await tx
        .select({
          module: contractModules.module,
          allClasses: contractModules.allClasses,
          classIds: contractModules.classIds,
        })
        .from(contractModules)
        .where(eq(contractModules.contractId, row.id))
        .orderBy(asc(contractModules.module))
      return {
        ...row,
        modules: modules.map((m) => ({ ...m, classIds: [...m.classIds] })),
      }
    })
  }

  /** Revisão da E6: quem tem convite aceito nesta escola (a política de linha filtra a escola). */
  activeStaff(institutionId: string): Promise<string[]> {
    return withInstitution(this.db, institutionId, async (tx) => {
      const rows = await tx
        .selectDistinct({ userId: invitations.acceptedUserId })
        .from(invitations)
        .where(and(eq(invitations.status, 'accepted'), isNotNull(invitations.acceptedUserId)))
        .orderBy(asc(invitations.acceptedUserId))
      return rows.flatMap((row) => (row.userId ? [row.userId] : []))
    })
  }

  openSeats(
    institutionId: string,
    filter: { registrationIds?: readonly string[]; yearId?: string } = {},
  ): Promise<LicenseSeatHolder[]> {
    if (filter.registrationIds && filter.registrationIds.length === 0) return Promise.resolve([])
    return withInstitution(this.db, institutionId, async (tx) => {
      const rows = await tx
        .select({
          registrationId: classEnrollments.registrationId,
          profileId: classEnrollments.profileId,
          classId: classEnrollments.classId,
          status: classEnrollments.status,
        })
        .from(classEnrollments)
        .innerJoin(classes, eq(classes.id, classEnrollments.classId))
        .where(
          and(
            inArray(classEnrollments.status, ['solicitada', 'ativa']),
            filter.registrationIds
              ? inArray(classEnrollments.registrationId, [...filter.registrationIds])
              : undefined,
            filter.yearId ? eq(classes.schoolYearId, filter.yearId) : undefined,
          ),
        )
        .orderBy(asc(classEnrollments.registrationId))
      return rows.flatMap((row) =>
        row.status === 'solicitada' || row.status === 'ativa'
          ? [{ ...row, status: row.status }]
          : [],
      )
    })
  }
}
