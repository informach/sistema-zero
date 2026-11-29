import {
  CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES,
  INSTITUTION_ENROLLMENT_OPEN_STATUSES,
} from '@sistemazero/core/institutions'
import { and, asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import {
  type CodeWithInstitution,
  EnrollmentConflictError,
  type EnrollmentInstitution,
  type EnrollmentPlanInput,
  type EnrollmentRecord,
  type EnrollmentRepository,
  type EnrollmentTenantRepository,
  type EnrollmentWithContext,
  type NewEnrollment,
  type PendingEnrollmentPatch,
  type ProfessionalRecord,
} from '../../../domain/enrollment'
import type { Database } from './db'
import { endIdentityIntents } from './identity-intent-transitions'
import { markMuralSync } from './institution.repository'
import { isUniqueViolation } from './pg-errors'
import {
  enrollmentAuthorizationDecisions,
  enrollmentPlans,
  enrollments,
  institutionCodes,
  institutions,
  invitations,
} from './schema'
import { type Transaction, withInstitution, withStaff } from './tenant'

type EnrollmentRow = typeof enrollments.$inferSelect

function enrollmentRecord(row: EnrollmentRow): EnrollmentRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    codeId: row.codeId,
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

/** A inscrição com o código e a instituição (uma consulta, com os dois joins). */
function withContext(tx: Transaction) {
  return tx
    .select({
      enrollment: enrollments,
      code: { code: institutionCodes.code, status: institutionCodes.status },
      institution: institutionColumns,
    })
    .from(enrollments)
    .innerJoin(institutionCodes, eq(institutionCodes.id, enrollments.codeId))
    .innerJoin(institutions, eq(institutions.id, enrollments.institutionId))
}

function contextOf(row: {
  enrollment: EnrollmentRow
  code: EnrollmentWithContext['code']
  institution: Parameters<typeof institutionOf>[0]
}): EnrollmentWithContext {
  return {
    enrollment: enrollmentRecord(row.enrollment),
    code: { code: row.code.code, status: row.code.status },
    institution: institutionOf(row.institution),
  }
}

/**
 * Grava a linha do plano, idempotente (uma por inscrição). Com `pagamento`: um pagamento conta
 * para UMA instituição só (o único parcial por `lead_id`); se o lead já conta para outra
 * inscrição, esta fica com `plano-existente`. Uma linha `plano-existente` ou `cortesia` (lote
 * 16) desta inscrição vira `pagamento` quando o lead ainda está livre (o pagamento vence o
 * "inscrever sem pagar" e a cortesia: a família que paga depois volta a contar pela instituição
 * onde pagou). `ON CONFLICT DO NOTHING` sem alvo cobre os dois únicos (a chave e o parcial do lead).
 */
export async function writePlan(
  tx: Transaction,
  enrollment: { id: string; institutionId: string; accountId: string },
  plan: EnrollmentPlanInput,
): Promise<void> {
  const values = {
    enrollmentId: enrollment.id,
    institutionId: enrollment.institutionId,
    accountId: enrollment.accountId,
    planSku: plan.sku,
    offerSlug: plan.offerSlug,
    leadId: plan.leadId,
  }
  if (plan.source === 'plano-existente' || plan.source === 'cortesia') {
    await tx
      .insert(enrollmentPlans)
      .values({ ...values, planSource: plan.source })
      .onConflictDoNothing()
    return
  }
  const inserted = await tx
    .insert(enrollmentPlans)
    .values({ ...values, planSource: 'pagamento' })
    .onConflictDoNothing()
    .returning({ id: enrollmentPlans.enrollmentId })
  if (inserted.length > 0) return
  const [own] = await tx
    .select({ planSource: enrollmentPlans.planSource })
    .from(enrollmentPlans)
    .where(eq(enrollmentPlans.enrollmentId, enrollment.id))
    .limit(1)
  if (!own) {
    // O lead já conta como pagamento de outra inscrição (o mesmo checkout pagou as duas).
    await tx
      .insert(enrollmentPlans)
      .values({ ...values, planSource: 'plano-existente' })
      .onConflictDoNothing()
    return
  }
  if (own.planSource === 'pagamento') return
  try {
    // Ponto de salvamento: se o lead passou a contar para outra inscrição no meio, a linha fica.
    await tx.transaction(async (savepoint) => {
      await savepoint
        .update(enrollmentPlans)
        .set({
          planSource: 'pagamento',
          planSku: values.planSku,
          offerSlug: plan.offerSlug,
          leadId: plan.leadId,
        })
        .where(
          and(
            eq(enrollmentPlans.enrollmentId, enrollment.id),
            inArray(enrollmentPlans.planSource, ['plano-existente', 'cortesia']),
          ),
        )
    })
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
  }
}

/**
 * A porta da família e do sistema (papel da EQUIPE no banco). ⚠️ Toda leitura da família filtra
 * por `account_id`: é a autorização (sem ela, uma conta leria a inscrição de outra).
 */
export class DrizzleEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly db: Database) {}

  findCode(code: string): Promise<CodeWithInstitution | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({
          code: {
            id: institutionCodes.id,
            code: institutionCodes.code,
            status: institutionCodes.status,
          },
          institution: institutionColumns,
        })
        .from(institutionCodes)
        .innerJoin(institutions, eq(institutions.id, institutionCodes.institutionId))
        .where(eq(institutionCodes.code, code))
        .limit(1)
      return row ? { code: row.code, institution: institutionOf(row.institution) } : null
    })
  }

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

  listOpenForAccountAt(accountId: string, institutionId: string): Promise<EnrollmentWithContext[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await withContext(tx)
        .where(
          and(
            eq(enrollments.accountId, accountId),
            eq(enrollments.institutionId, institutionId),
            inArray(enrollments.status, OPEN),
          ),
        )
        .orderBy(desc(enrollments.createdAt), desc(enrollments.id))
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

  findWithContext(enrollmentId: string): Promise<EnrollmentWithContext | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await withContext(tx).where(eq(enrollments.id, enrollmentId)).limit(1)
      return row ? contextOf(row) : null
    })
  }

  /** ⚠️ `account_id = <conta>` é a autorização: sem ele, o funil veria a inscrição de outra conta. */
  listCodePlanCandidates(accountId: string, limit: number): Promise<EnrollmentWithContext[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await withContext(tx)
        .where(
          and(
            eq(enrollments.accountId, accountId),
            inArray(enrollments.status, [...CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES]),
          ),
        )
        // As duas têm `confirmed_at` (CHECKs `enrollments_confirmed_check` e
        // `enrollments_waiting_child_check`): a ordem de confirmação é a dele.
        .orderBy(asc(enrollments.confirmedAt), asc(enrollments.id))
        .limit(limit)
      return rows.map(contextOf)
    })
  }

  async confirm(input: {
    enrollmentId: string
    profileId: string
    authLinkId: string
    plan: EnrollmentPlanInput
  }): Promise<EnrollmentRecord | null> {
    try {
      return await withStaff(this.db, async (tx) => {
        const [row] = await tx
          .update(enrollments)
          .set({
            status: 'confirmada',
            profileId: input.profileId,
            authLinkId: input.authLinkId,
            childRef: `profile:${input.profileId}`,
            childBirthDate: null,
            confirmedAt: sql`now()`,
            updatedAt: sql`now()`,
          })
          .where(
            and(
              eq(enrollments.id, input.enrollmentId),
              inArray(enrollments.status, ['aguardando_pagamento', 'aguardando_crianca']),
            ),
          )
          .returning()
        if (!row) return null
        await writePlan(tx, row, input.plan)
        return enrollmentRecord(row)
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw new EnrollmentConflictError()
      throw error
    }
  }

  waitForChild(enrollmentId: string, plan: EnrollmentPlanInput): Promise<EnrollmentRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(enrollments)
        .set({
          status: 'aguardando_crianca',
          childBirthDate: null,
          confirmedAt: sql`now()`,
          updatedAt: sql`now()`,
        })
        .where(
          and(eq(enrollments.id, enrollmentId), eq(enrollments.status, 'aguardando_pagamento')),
        )
        .returning()
      if (!row) return null
      await writePlan(tx, row, plan)
      return enrollmentRecord(row)
    })
  }

  ensurePlan(enrollmentId: string, plan: EnrollmentPlanInput): Promise<void> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({
          id: enrollments.id,
          institutionId: enrollments.institutionId,
          accountId: enrollments.accountId,
        })
        .from(enrollments)
        .where(and(eq(enrollments.id, enrollmentId), isNotNull(enrollments.confirmedAt)))
        .limit(1)
      if (row) await writePlan(tx, row, plan)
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

  professionals(): Promise<ProfessionalRecord[]> {
    return this.run(async (tx) => {
      const rows = await tx
        .select({
          invitationId: invitations.id,
          userId: invitations.acceptedUserId,
          name: invitations.acceptedName,
        })
        .from(invitations)
        .where(and(eq(invitations.status, 'accepted'), eq(invitations.role, 'profissional')))
        .orderBy(asc(invitations.acceptedAt), asc(invitations.id))
      return rows.flatMap((row) =>
        row.userId ? [{ invitationId: row.invitationId, userId: row.userId, name: row.name }] : [],
      )
    })
  }

  findProfessional(invitationId: string): Promise<ProfessionalRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select({
          invitationId: invitations.id,
          userId: invitations.acceptedUserId,
          name: invitations.acceptedName,
        })
        .from(invitations)
        .where(
          and(
            eq(invitations.id, invitationId),
            eq(invitations.status, 'accepted'),
            eq(invitations.role, 'profissional'),
          ),
        )
        .limit(1)
      return row?.userId
        ? { invitationId: row.invitationId, userId: row.userId, name: row.name }
        : null
    })
  }

  async createEnrollment(input: NewEnrollment): Promise<EnrollmentRecord> {
    try {
      return await this.run(async (tx) => {
        const [row] = await tx
          .insert(enrollments)
          .values({
            institutionId: this.institutionId,
            codeId: input.codeId,
            accountId: input.accountId,
            profileId: input.profileId,
            childName: input.childName,
            childBirthDate: input.childBirthDate,
            childRef: input.childRef,
            grade: input.grade,
            professionalUserId: input.professionalUserId,
            professionalName: input.professionalName,
            authorizationVersion: input.authorizationVersion,
            authorizationText: input.authorizationText,
            authorizedAt: input.authorizedAt,
          })
          .returning()
        if (!row) throw new Error('Inscrição não gravada')
        await recordAuthorization(tx, row)
        return enrollmentRecord(row)
      })
    } catch (error) {
      // O único parcial das abertas da mesma criança (duas abas); a transação já caiu.
      if (isUniqueViolation(error)) throw new EnrollmentConflictError()
      throw error
    }
  }

  updatePending(
    enrollmentId: string,
    accountId: string,
    patch: PendingEnrollmentPatch,
  ): Promise<EnrollmentRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(enrollments)
        .set({
          // O código do pedido novo (a instituição pode ter outro) e o nome que entra no texto.
          codeId: patch.codeId,
          childName: patch.childName,
          grade: patch.grade,
          professionalUserId: patch.professionalUserId,
          professionalName: patch.professionalName,
          authorizationVersion: patch.authorizationVersion,
          authorizationText: patch.authorizationText,
          authorizedAt: patch.authorizedAt,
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
      if (row) {
        await endIdentityIntents(tx, 'enrollment', row.id)
        await recordAuthorization(tx, row)
      }
      return row ? enrollmentRecord(row) : null
    })
  }

  async chooseChild(
    enrollmentId: string,
    accountId: string,
    child: { profileId: string; name: string; authLinkId: string },
  ): Promise<EnrollmentRecord | null> {
    try {
      return await this.run(async (tx) => {
        const [row] = await tx
          .update(enrollments)
          .set({
            status: 'confirmada',
            profileId: child.profileId,
            childName: child.name,
            childRef: `profile:${child.profileId}`,
            authLinkId: child.authLinkId,
            updatedAt: sql`now()`,
          })
          .where(
            and(
              eq(enrollments.id, enrollmentId),
              eq(enrollments.accountId, accountId),
              eq(enrollments.status, 'aguardando_crianca'),
            ),
          )
          .returning()
        return row ? enrollmentRecord(row) : null
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw new EnrollmentConflictError()
      throw error
    }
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

/** Snapshot immutable of the family decision; later nominal choices append another decision. */
async function recordAuthorization(tx: Transaction, row: EnrollmentRow): Promise<void> {
  await tx.insert(enrollmentAuthorizationDecisions).values({
    institutionId: row.institutionId,
    enrollmentId: row.id,
    profileId: row.profileId,
    actorId: row.accountId,
    version: row.authorizationVersion,
    text: row.authorizationText,
    decidedAt: row.authorizedAt,
  })
}
