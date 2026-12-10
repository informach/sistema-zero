import { INSTITUTION_ENROLLMENT_OPEN_STATUSES } from '@sistemazero/core/institutions'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import type {
  EnrollmentInstitution,
  EnrollmentRecord,
  EnrollmentRepository,
  EnrollmentTenantRepository,
  EnrollmentWithContext,
} from '../../../domain/enrollment'
import type { Database } from './db'
import { endIdentityIntents } from './identity-intent-transitions'
import { markMuralSync } from './institution.repository'
import { enrollments, institutions } from './schema'
import { type Transaction, withInstitution, withStaff } from './tenant'

type EnrollmentRow = typeof enrollments.$inferSelect

function enrollmentRecord(row: EnrollmentRow): EnrollmentRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    accountId: row.accountId,
    profileId: row.profileId,
    childName: row.childName,
    childBirthDate: row.childBirthDate,
    childRef: row.childRef,
    grade: row.grade,
    professionalUserId: row.professionalUserId,
    professionalName: row.professionalName,
    status: row.status,
    authorizationVersion: row.authorizationVersion,
    authorizationText: row.authorizationText,
    authorizedAt: row.authorizedAt.toISOString(),
    authLinkId: row.authLinkId,
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
    endedBy: row.endedBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    muralConsentAt: row.muralConsentAt?.toISOString() ?? null,
  }
}

const institutionColumns = {
  id: institutions.id,
  name: institutions.name,
  kind: institutions.kind,
  status: institutions.status,
  contractModes: institutions.contractModes,
  muralOn: institutions.muralOn,
}

function institutionOf(row: {
  id: string
  name: string
  kind: EnrollmentInstitution['kind']
  status: EnrollmentInstitution['status']
  contractModes: EnrollmentInstitution['contractModes']
  muralOn: boolean
}): EnrollmentInstitution {
  return { ...row, contractModes: [...row.contractModes] }
}

const OPEN = [...INSTITUTION_ENROLLMENT_OPEN_STATUSES]

/**
 * A inscrição com a instituição (uma consulta, um join). E1: o código saiu; a coluna `code_id`
 * fica no banco como histórico, sem a chave estrangeira.
 */
function withContext(tx: Transaction) {
  return tx
    .select({ enrollment: enrollments, institution: institutionColumns })
    .from(enrollments)
    .innerJoin(institutions, eq(institutions.id, enrollments.institutionId))
}

function contextOf(row: {
  enrollment: EnrollmentRow
  institution: Parameters<typeof institutionOf>[0]
}): EnrollmentWithContext {
  return {
    enrollment: enrollmentRecord(row.enrollment),
    institution: institutionOf(row.institution),
  }
}

/**
 * A porta da família e do sistema (papel da EQUIPE no banco). ⚠️ Toda leitura da família filtra
 * por `account_id`: é a autorização (sem ela, uma conta leria a inscrição de outra).
 */
export class DrizzleEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly db: Database) {}

  findForAccount(enrollmentId: string, accountId: string): Promise<EnrollmentWithContext | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await withContext(tx)
        .where(and(eq(enrollments.id, enrollmentId), eq(enrollments.accountId, accountId)))
        .limit(1)
      return row ? contextOf(row) : null
    })
  }

  listForAccount(accountId: string, limit: number): Promise<EnrollmentWithContext[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await withContext(tx)
        .where(eq(enrollments.accountId, accountId))
        .orderBy(desc(enrollments.createdAt), desc(enrollments.id))
        .limit(limit)
      return rows.map(contextOf)
    })
  }

  findOpenByChild(
    institutionId: string,
    accountId: string,
    childRef: string,
  ): Promise<EnrollmentRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.institutionId, institutionId),
            eq(enrollments.accountId, accountId),
            eq(enrollments.childRef, childRef),
            inArray(enrollments.status, OPEN),
          ),
        )
        .limit(1)
      return row ? enrollmentRecord(row) : null
    })
  }
}

/**
 * A porta do ESPAÇO da instituição. ⚠️ As consultas não filtram por `institution_id` de
 * propósito: quem filtra é a política de linha do banco (`withInstitution`). As escritas da
 * família filtram pela conta (autorização) e pelo estado esperado.
 */
export class DrizzleEnrollmentTenantRepository implements EnrollmentTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  private run<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return withInstitution(this.db, this.institutionId, fn)
  }

  cancel(enrollmentId: string, accountId: string, at: Date): Promise<EnrollmentRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(enrollments)
        .set({
          status: 'cancelada',
          endedAt: at,
          endedBy: 'familia',
          // O nascimento só fica na pendente (CHECK `enrollments_birth_check`).
          childBirthDate: null,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(enrollments.id, enrollmentId),
            eq(enrollments.accountId, accountId),
            eq(enrollments.status, 'aguardando_pagamento'),
          ),
        )
        .returning()
      if (row) await endIdentityIntents(tx, 'enrollment', row.id)
      return row ? enrollmentRecord(row) : null
    })
  }

  end(enrollmentId: string, accountId: string, at: Date): Promise<EnrollmentRecord | null> {
    return this.run(async (tx) => {
      const scope = and(
        eq(enrollments.id, enrollmentId),
        eq(enrollments.accountId, accountId),
        inArray(enrollments.status, ['confirmada', 'aguardando_crianca']),
      )
      // Lote 17: a autorização do mural de antes (presa com a linha) decide se o mural sincroniza.
      const [before] = await tx
        .select({ muralConsentAt: enrollments.muralConsentAt })
        .from(enrollments)
        .where(scope)
        .for('update')
      if (!before) return null
      const [row] = await tx
        .update(enrollments)
        .set({
          status: 'encerrada',
          endedAt: at,
          endedBy: 'familia',
          // A autorização só existe na confirmada (CHECK `enrollments_mural_consent_check`).
          muralConsentAt: null,
          updatedAt: sql`now()`,
        })
        .where(scope)
        .returning()
      if (!row) return null
      await endIdentityIntents(tx, 'enrollment', row.id)
      // Encerrar uma inscrição autorizada tira a criança do mural da clínica: sincronização.
      if (before.muralConsentAt !== null) await markMuralSync(tx, null)
      return enrollmentRecord(row)
    })
  }

  findInSpace(enrollmentId: string): Promise<EnrollmentRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select()
        .from(enrollments)
        .where(eq(enrollments.id, enrollmentId))
        .limit(1)
      return row ? enrollmentRecord(row) : null
    })
  }

  endByInstitution(enrollmentId: string, at: Date): Promise<EnrollmentRecord | null> {
    return this.run(async (tx) => {
      // O molde do `end` da família, sem o filtro da conta (o espaço não o tem): a política de
      // linha mantém a inscrição nesta instituição, e o estado esperado fica na consulta.
      const scope = and(eq(enrollments.id, enrollmentId), eq(enrollments.status, 'confirmada'))
      const [before] = await tx
        .select({ muralConsentAt: enrollments.muralConsentAt })
        .from(enrollments)
        .where(scope)
        .for('update')
      if (!before) return null
      const [row] = await tx
        .update(enrollments)
        .set({
          status: 'encerrada',
          endedAt: at,
          endedBy: 'instituicao',
          // A autorização só existe na confirmada (CHECK `enrollments_mural_consent_check`).
          muralConsentAt: null,
          updatedAt: sql`now()`,
        })
        .where(scope)
        .returning()
      if (!row) return null
      await endIdentityIntents(tx, 'enrollment', row.id)
      // A criança autorizada sai do mural da clínica: o pedido de sincronização na mesma transação.
      if (before.muralConsentAt !== null) await markMuralSync(tx, null)
      return enrollmentRecord(row)
    })
  }

  setMuralConsent(
    enrollmentId: string,
    accountId: string,
    consent: boolean,
  ): Promise<{ record: EnrollmentRecord; changed: boolean } | null> {
    return this.run(async (tx) => {
      const scope = and(
        eq(enrollments.id, enrollmentId),
        eq(enrollments.accountId, accountId),
        eq(enrollments.status, 'confirmada'),
      )
      const [before] = await tx.select().from(enrollments).where(scope).for('update')
      if (!before) return null
      // Repetir o mesmo pedido não grava nada (a data da primeira autorização fica).
      if ((before.muralConsentAt !== null) === consent) {
        return { record: enrollmentRecord(before), changed: false }
      }
      const [row] = await tx
        .update(enrollments)
        .set({ muralConsentAt: consent ? sql`now()` : null, updatedAt: sql`now()` })
        .where(scope)
        .returning()
      if (!row) return null
      // A lista de participantes do mural mudou: o pedido de sincronização na mesma transação.
      await markMuralSync(tx, null)
      return { record: enrollmentRecord(row), changed: true }
    })
  }
}

/** Fábrica do espaço de cada instituição para as inscrições (uma instância por pedido). */
export function enrollmentTenantFactory(db: Database) {
  return (institutionId: string): EnrollmentTenantRepository =>
    new DrizzleEnrollmentTenantRepository(db, institutionId)
}
