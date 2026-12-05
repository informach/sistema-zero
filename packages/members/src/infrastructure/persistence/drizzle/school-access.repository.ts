import { randomUUID } from 'node:crypto'
import type { ResourceRef } from '@sistemazero/core/access-rights'
import type {
  SchoolContractLicenseCommand,
  SchoolSeatsCommand,
  SchoolSeatsReceipt,
  SchoolStaffLicenseCommand,
} from '@sistemazero/core/institutions'
import { SCHOOL_MODULE_LIBRARY_SLUGS } from '@sistemazero/core/institutions'
import { and, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type {
  SchoolAccessRepository,
  SchoolLicenseChange,
} from '../../../domain/ports/school-access-repository.port'
import {
  SCHOOL_JOURNEY_RESOURCE,
  SCHOOL_STAFF_JOURNEY_RESOURCE,
  type SchoolSourceRef,
  type SchoolSourceState,
  schoolContractWindow,
  schoolGrant,
  schoolJourneySource,
  schoolLibraryResource,
  schoolLibrarySource,
  schoolSourceCapacity,
  schoolSourceMatches,
  schoolStaffSource,
} from '../../../domain/school-access/school-license'
import { applyAccessSourceInTransaction } from './access-rights.repository'
import { type AccessSourceTransaction, lockSource, sourceKey } from './access-source-ledger'
import type { Database } from './db'
import { allocateProfileInSource, endProfileAllocation } from './profile-allocation-state'
import { accessGrantSources, accessGrants, activityLibraries, profileAllocations } from './schema'

/** A Biblioteca Escolar no Members, pelo slug imutável (`biblioteca-escolar`). */
const SCHOOL_LIBRARY_SLUG = SCHOOL_MODULE_LIBRARY_SLUGS.biblioteca_escolar

async function readSourceState(
  tx: AccessSourceTransaction,
  source: SchoolSourceRef,
): Promise<SchoolSourceState | null> {
  const [row] = await tx.select().from(accessGrantSources).where(sourceKey(source))
  if (!row) return null
  const [grant] = await tx
    .select({
      resource: accessGrants.resource,
      startsAt: accessGrants.startsAt,
      endsAt: accessGrants.endsAt,
    })
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.sourceKind, source.kind),
        eq(accessGrants.sourceId, source.id),
        eq(accessGrants.sourceVersion, row.version),
        eq(accessGrants.status, 'active'),
      ),
    )
    .limit(1)
  return {
    version: row.version,
    state: row.state === 'revoked' ? 'revoked' : 'confirmed',
    capacity: row.profileCapacity,
    grant: grant ?? null,
  }
}

async function activeAllocations(tx: AccessSourceTransaction, source: SchoolSourceRef) {
  return tx
    .select({
      id: profileAllocations.id,
      profileId: profileAllocations.profileId,
      version: profileAllocations.version,
    })
    .from(profileAllocations)
    .where(
      and(
        eq(profileAllocations.sourceKind, source.kind),
        eq(profileAllocations.sourceId, source.id),
        eq(profileAllocations.state, 'active'),
      ),
    )
}

/**
 * Revisão da E6: as escolas (entre as pedidas) com um contrato em vigor no Members. Uma fonte
 * `institution_contract` confirmada da escola, com a concessão da Jornada Kids ativa da revisão de
 * agora e ainda não vencida. Com `started`, a vigência também já começou (a leitura do acesso); sem
 * ele, vale o contrato que ainda vai começar (a gravação da Jornada do professor, que a leitura só
 * abre quando o contrato começa).
 */
async function schoolsWithContractInForce(
  store: Pick<Database, 'selectDistinct'> | AccessSourceTransaction,
  institutionIds: readonly string[],
  now: Date,
  options: { started: boolean },
): Promise<Set<string>> {
  if (institutionIds.length === 0) return new Set()
  const rows = await store
    .selectDistinct({ institutionId: accessGrantSources.beneficiaryId })
    .from(accessGrantSources)
    .innerJoin(
      accessGrants,
      and(
        eq(accessGrants.sourceKind, accessGrantSources.kind),
        eq(accessGrants.sourceId, accessGrantSources.id),
        eq(accessGrants.sourceVersion, accessGrantSources.version),
      ),
    )
    .where(
      and(
        eq(accessGrantSources.kind, 'institution_contract'),
        eq(accessGrantSources.beneficiaryKind, 'institution'),
        inArray(accessGrantSources.beneficiaryId, [...institutionIds]),
        eq(accessGrantSources.state, 'confirmed'),
        eq(accessGrants.status, 'active'),
        sql`${accessGrants.resource} = ${JSON.stringify(SCHOOL_JOURNEY_RESOURCE)}::jsonb`,
        options.started ? lte(accessGrants.startsAt, now) : undefined,
        or(isNull(accessGrants.endsAt), gt(accessGrants.endsAt, now)),
      ),
    )
  return new Set(rows.map((row) => row.institutionId))
}

/**
 * E6: as vagas e as licenças da escola. Cada pedido compara o que quer com o que está gravado, com
 * a fonte travada (a mesma trava da compra e da bolsa), e só então grava: repetir não abre revisão
 * nova nem aloca de novo. As revisões passam por `applyAccessSourceInTransaction` (o mesmo ledger,
 * as mesmas regras de capacidade e o primeiro encerramento gravado).
 */
export class DrizzleSchoolAccessRepository implements SchoolAccessRepository {
  constructor(
    private readonly db: Database,
    private readonly id: () => string = randomUUID,
  ) {}

  async libraryId(): Promise<string | null> {
    const [row] = await this.db
      .select({ id: activityLibraries.id })
      .from(activityLibraries)
      .where(eq(activityLibraries.slug, SCHOOL_LIBRARY_SLUG))
      .limit(1)
    return row?.id ?? null
  }

  async applyContract(
    command: SchoolContractLicenseCommand,
    libraryId: string | null,
    now: Date,
  ): Promise<{ journey: SchoolLicenseChange; library: SchoolLicenseChange }> {
    const window = schoolContractWindow(command)
    const journeySource = schoolJourneySource(command.contractId)
    const librarySource = schoolLibrarySource(command.contractId)
    return this.db.transaction(async (tx) => {
      // Sempre a mesma ordem: a Jornada, depois a biblioteca.
      await lockSource(tx, journeySource)
      await lockSource(tx, librarySource)
      const journey = await this.reviseContractSource(tx, {
        source: journeySource,
        institutionId: command.institutionId,
        ended: command.state === 'ended',
        seats: command.seats,
        resource: SCHOOL_JOURNEY_RESOURCE,
        window,
        now,
      })
      // A biblioteca tirada do contrato não revoga a fonte (uma fonte revogada não volta): as vagas
      // dela saem pela conciliação das vagas, que manda `library: false`.
      const library =
        command.state === 'ended' || (command.library && libraryId)
          ? await this.reviseContractSource(tx, {
              source: librarySource,
              institutionId: command.institutionId,
              ended: command.state === 'ended',
              seats: command.seats,
              resource: libraryId ? schoolLibraryResource(libraryId) : SCHOOL_JOURNEY_RESOURCE,
              window,
              now,
            })
          : 'unchanged'
      return { journey, library }
    })
  }

  private async reviseContractSource(
    tx: AccessSourceTransaction,
    input: {
      source: SchoolSourceRef
      institutionId: string
      ended: boolean
      seats: number
      resource: ResourceRef
      window: { startsAt: Date; endsAt: Date | null }
      now: Date
    },
  ): Promise<SchoolLicenseChange> {
    const current = await readSourceState(tx, input.source)
    const beneficiary = { kind: 'institution' as const, institutionId: input.institutionId }
    if (input.ended) {
      if (!current || current.state === 'revoked') return 'unchanged'
      await applyAccessSourceInTransaction(
        tx,
        {
          operationId: this.id(),
          expectedVersion: current.version,
          source: { ...input.source, version: current.version + 1 },
          beneficiary,
          profileCapacity: current.capacity ?? 1,
          state: 'revoked',
          endCause: 'commercial_end',
          grants: [],
        },
        input.now,
      )
      return 'ended'
    }
    if (current?.state === 'revoked')
      throw new EntitlementConflictError('O contrato da escola já foi encerrado no Members.')
    const allocated = (await activeAllocations(tx, input.source)).length
    const wanted = {
      capacity: schoolSourceCapacity(input.seats, allocated),
      resource: input.resource,
      startsAt: input.window.startsAt,
      endsAt: input.window.endsAt,
    }
    if (schoolSourceMatches(current, wanted)) return 'unchanged'
    const version = (current?.version ?? 0) + 1
    await applyAccessSourceInTransaction(
      tx,
      {
        operationId: this.id(),
        expectedVersion: current?.version ?? 0,
        source: { ...input.source, version },
        beneficiary,
        profileCapacity: wanted.capacity,
        state: 'confirmed',
        grants: [
          schoolGrant({
            source: input.source,
            version,
            institutionId: input.institutionId,
            resource: input.resource,
            startsAt: wanted.startsAt,
            endsAt: wanted.endsAt,
          }),
        ],
      },
      input.now,
    )
    return current ? 'updated' : 'created'
  }

  async applySeats(command: SchoolSeatsCommand, now: Date): Promise<SchoolSeatsReceipt> {
    const journeySource = schoolJourneySource(command.contractId)
    const librarySource = schoolLibrarySource(command.contractId)
    return this.db.transaction(async (tx) => {
      await lockSource(tx, journeySource)
      await lockSource(tx, librarySource)
      const [journey] = await tx.select().from(accessGrantSources).where(sourceKey(journeySource))
      if (
        journey?.state !== 'confirmed' ||
        journey.beneficiaryKind !== 'institution' ||
        journey.beneficiaryId !== command.institutionId
      )
        throw new EntitlementConflictError('O contrato da escola não está em vigor no Members.')
      const [library] = await tx.select().from(accessGrantSources).where(sourceKey(librarySource))
      const libraryOpen =
        library?.state === 'confirmed' &&
        library.beneficiaryKind === 'institution' &&
        library.beneficiaryId === command.institutionId
      const receipt: SchoolSeatsReceipt = { allocated: 0, released: 0, unchanged: 0 }
      const inJourney = new Map(
        (await activeAllocations(tx, journeySource)).map((row) => [row.profileId, row]),
      )
      const inLibrary = new Map(
        (library ? await activeAllocations(tx, librarySource) : []).map((row) => [
          row.profileId,
          row,
        ]),
      )
      const end = async (row: { id: string; version: number }) => {
        if (!(await endProfileAllocation(tx, row.id, row.version, now)))
          throw new EntitlementConflictError('A vaga mudou durante a conciliação; tente de novo.')
      }
      // Quem saiu primeiro: a troca do provisório pelo perfil da família cabe na mesma capacidade.
      for (const profileId of command.releases) {
        let changed = false
        const seat = inJourney.get(profileId)
        if (seat) {
          await end(seat)
          inJourney.delete(profileId)
          changed = true
        }
        const shelf = inLibrary.get(profileId)
        if (shelf) {
          await end(shelf)
          inLibrary.delete(profileId)
          changed = true
        }
        if (changed) receipt.released++
        else receipt.unchanged++
      }
      for (const seat of command.seats) {
        let changed = false
        if (!inJourney.has(seat.profileId)) {
          await allocateProfileInSource(
            tx,
            {
              operationId: this.id(),
              allocationId: this.id(),
              source: { kind: journeySource.kind, id: journeySource.id, version: journey.version },
              profileId: seat.profileId,
            },
            now,
          )
          changed = true
        }
        const shelf = inLibrary.get(seat.profileId)
        if (seat.library && libraryOpen && !shelf && library) {
          await allocateProfileInSource(
            tx,
            {
              operationId: this.id(),
              allocationId: this.id(),
              source: { kind: librarySource.kind, id: librarySource.id, version: library.version },
              profileId: seat.profileId,
            },
            now,
          )
          changed = true
        } else if (!seat.library && shelf) {
          await end(shelf)
          changed = true
        }
        if (changed) receipt.allocated++
        else receipt.unchanged++
      }
      return receipt
    })
  }

  async applyStaff(command: SchoolStaffLicenseCommand, now: Date): Promise<SchoolLicenseChange> {
    const source = schoolStaffSource(command.institutionId, command.userId)
    return this.db.transaction(async (tx) => {
      await lockSource(tx, source)
      const current = await readSourceState(tx, source)
      const at = now.getTime()
      const open =
        current?.state === 'confirmed' &&
        current.grant !== null &&
        current.grant.startsAt.getTime() <= at &&
        (current.grant.endsAt === null || current.grant.endsAt.getTime() > at)
      // Revisão da E6: a licença só existe com um contrato da escola em vigor (ativo ou em aviso,
      // ainda não vencido). Sem ele, o pedido de abrir vira fechar (o estado desejado).
      const active =
        command.active &&
        (
          await schoolsWithContractInForce(tx, [command.institutionId], now, { started: false })
        ).has(command.institutionId)
      if (active === open) return 'unchanged'
      if (current?.state === 'revoked')
        throw new EntitlementConflictError('A licença do professor foi revogada no Members.')
      // A saída não revoga a fonte (revogada não volta): a revisão nova fecha a concessão agora, e a
      // volta para a escola (ou o contrato novo) abre outra revisão com a concessão sem fim.
      const startsAt = active ? now : (current?.grant?.startsAt ?? now)
      const endsAt = active ? null : new Date(Math.max(at, startsAt.getTime() + 1))
      const version = (current?.version ?? 0) + 1
      await applyAccessSourceInTransaction(
        tx,
        {
          operationId: this.id(),
          expectedVersion: current?.version ?? 0,
          source: { ...source, version },
          beneficiary: { kind: 'institution', institutionId: command.institutionId },
          profileCapacity: 1,
          state: 'confirmed',
          grants: [
            schoolGrant({
              source,
              version,
              institutionId: command.institutionId,
              resource: SCHOOL_STAFF_JOURNEY_RESOURCE,
              startsAt,
              endsAt,
            }),
          ],
        },
        now,
      )
      return active ? (current ? 'updated' : 'created') : 'ended'
    })
  }

  async staffJourneyLicensed(
    userId: string,
    institutionIds: readonly string[],
    now: Date,
  ): Promise<boolean> {
    if (institutionIds.length === 0) return false
    const ids = institutionIds.map((institutionId) => schoolStaffSource(institutionId, userId).id)
    const rows = await this.db
      .selectDistinct({ institutionId: accessGrants.beneficiaryId })
      .from(accessGrants)
      .innerJoin(
        accessGrantSources,
        and(
          eq(accessGrantSources.kind, accessGrants.sourceKind),
          eq(accessGrantSources.id, accessGrants.sourceId),
        ),
      )
      .where(
        and(
          eq(accessGrants.sourceKind, 'institution_link'),
          inArray(accessGrants.sourceId, ids),
          eq(accessGrantSources.state, 'confirmed'),
          eq(accessGrants.sourceVersion, accessGrantSources.version),
          eq(accessGrants.status, 'active'),
          sql`${accessGrants.resource} = ${JSON.stringify(SCHOOL_STAFF_JOURNEY_RESOURCE)}::jsonb`,
          eq(accessGrants.beneficiaryKind, 'institution'),
          lte(accessGrants.startsAt, now),
          or(isNull(accessGrants.endsAt), gt(accessGrants.endsAt, now)),
        ),
      )
    if (rows.length === 0) return false
    // Revisão da E6: a licença vale só enquanto o contrato da escola está em vigor agora (o contrato
    // que venceu pelo fim combinado, sem o encerramento, também fecha).
    const inForce = await schoolsWithContractInForce(
      this.db,
      rows.map((row) => row.institutionId),
      now,
      { started: true },
    )
    return rows.some((row) => inForce.has(row.institutionId))
  }

  /**
   * As escolas em que o perfil tem vaga agora. Revisão da E6: a fonte confirmada, a alocação ativa e
   * a concessão da revisão de agora dentro da vigência (o contrato que passou do fim combinado não
   * aplica mais a regra da escola).
   */
  async seatInstitutions(profileId: string, now: Date): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ institutionId: profileAllocations.beneficiaryId })
      .from(profileAllocations)
      .innerJoin(
        accessGrantSources,
        and(
          eq(accessGrantSources.kind, profileAllocations.sourceKind),
          eq(accessGrantSources.id, profileAllocations.sourceId),
        ),
      )
      .innerJoin(
        accessGrants,
        and(
          eq(accessGrants.sourceKind, accessGrantSources.kind),
          eq(accessGrants.sourceId, accessGrantSources.id),
          eq(accessGrants.sourceVersion, accessGrantSources.version),
        ),
      )
      .where(
        and(
          eq(profileAllocations.profileId, profileId),
          eq(profileAllocations.state, 'active'),
          eq(profileAllocations.sourceKind, 'institution_contract'),
          eq(profileAllocations.beneficiaryKind, 'institution'),
          eq(accessGrantSources.state, 'confirmed'),
          eq(accessGrants.status, 'active'),
          lte(accessGrants.startsAt, now),
          or(isNull(accessGrants.endsAt), gt(accessGrants.endsAt, now)),
        ),
      )
      .limit(10)
    return rows.map((row) => row.institutionId).sort()
  }
}
