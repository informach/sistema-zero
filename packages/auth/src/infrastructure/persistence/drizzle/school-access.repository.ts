import { randomUUID } from 'node:crypto'
import {
  SCHOOL_TICKET_MAX_BIRTH_DATE_FAILURES,
  type SchoolProfileLink,
} from '@sistemazero/core/institutions'
import { type SchoolSessionClaim, sha256Hex } from '@sistemazero/core/security'
import {
  and,
  asc,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import type {
  SchoolAccessRepository,
  SchoolAttemptSlot,
  SchoolBadgeIssueOutcome,
  SchoolBadgePreview,
  SchoolBadgeSecret,
  SchoolDeviceRecord,
  SchoolLearnerData,
  SchoolLearnerProfileOutcome,
  SchoolTicketCheckOutcome,
  SchoolTicketIssueItem,
  SchoolTicketIssueOutcome,
  SchoolTicketRedeemInput,
  SchoolTicketRedeemOutcome,
} from '../../../domain/ports/school-access-repository.port'
import { SchoolAccessUnavailableError } from '../../../domain/school-access/errors'
import {
  normalizeSchoolLearnerName,
  SCHOOL_ATTEMPT_LIMIT,
  SCHOOL_ATTEMPT_WINDOW_MS,
} from '../../../domain/school-access/policy'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  expireStaleProfileMergeRuns,
  PROFILE_MERGE_HOLDING_STATES,
  profileMergeRunsOf,
} from './profile-merge.repository'
import {
  institutionBadges as badges,
  institutionDeviceCodes as deviceCodes,
  institutionDevices as devices,
  institutionLearnerProfiles as learners,
  profileAdmissions,
  profileMergeRuns,
  profiles,
  institutionSchoolSessions as sessions,
  studyAttempts,
  institutionAccessTickets as tickets,
  users,
} from './schema'
import { currentSchoolSession as currentSession } from './school-session-state'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Reader = Pick<Database, 'select'>
type SessionEndReason = NonNullable<typeof sessions.$inferInsert.endReason>

/**
 * E5 (Sistema Zero Escola): o acesso do aluno da escola no Postgres. A ordem das travas é sempre a
 * mesma: a conta do adulto (`profile:<conta>`, como no resto do Auth), o aluno da escola
 * (`school-learner:<escola>:<cadastro>`), o tablet (linha) e só então as linhas do bilhete, do
 * crachá, do perfil e da sessão. Nenhuma chamada HTTP dentro de transação.
 */
export class DrizzleSchoolAccessRepository implements SchoolAccessRepository {
  constructor(private readonly db: Database) {}

  // ── O perfil do aluno ────────────────────────────────────────────────────────────────────────

  async ensureLearnerProfile(input: {
    institutionId: string
    registrationId: string
    fullName: string
    birthDate: string
    requestHash: string
    now: Date
  }): Promise<SchoolLearnerProfileOutcome> {
    return this.db.transaction(async (tx) => {
      await lockLearner(tx, input.institutionId, input.registrationId)
      const [existing] = await tx
        .select()
        .from(learners)
        .where(
          and(
            eq(learners.institutionId, input.institutionId),
            eq(learners.registrationId, input.registrationId),
          ),
        )
        .limit(1)
      if (existing) {
        await reopenLearner(tx, existing, input.now)
        await refreshProvisional(tx, existing, input, input.now)
        return { outcome: 'existing' as const, link: linkOf(existing) }
      }
      const profileId = randomUUID()
      // O perfil provisório: sem conta dona, custódia da escola, pronto (o acesso da escola não
      // passa pela admissão Kids da família). Público e fala desligados, sem apelido.
      await tx.insert(profiles).values({
        id: profileId,
        accountUserId: null,
        custodyKind: 'institutional_provisional',
        custodyInstitutionId: input.institutionId,
        custodyRegistrationId: input.registrationId,
        name: normalizeSchoolLearnerName(input.fullName),
        birthDate: input.birthDate,
        status: 'active',
        admissionState: 'ready',
        sortOrder: 0,
        createdAt: input.now,
        updatedAt: input.now,
      })
      const [row] = await tx
        .insert(learners)
        .values({
          institutionId: input.institutionId,
          registrationId: input.registrationId,
          profileId,
          provisionalProfileId: profileId,
          requestHash: input.requestHash,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .returning()
      if (!row) throw new Error('O aluno da escola não foi gravado.')
      return { outcome: 'created' as const, link: linkOf(row) }
    })
  }

  async resolveByRegistrations(
    institutionId: string,
    registrationIds: readonly string[],
  ): Promise<SchoolProfileLink[]> {
    if (registrationIds.length === 0) return []
    const rows = await this.db
      .select()
      .from(learners)
      .where(
        and(
          eq(learners.institutionId, institutionId),
          inArray(learners.registrationId, [...registrationIds]),
        ),
      )
    return rows.map(linkOf)
  }

  async resolveByProfile(profileId: string, institutionId?: string): Promise<SchoolProfileLink[]> {
    const rows = await this.db
      .select()
      .from(learners)
      .where(
        and(
          eq(learners.profileId, profileId),
          institutionId ? eq(learners.institutionId, institutionId) : undefined,
        ),
      )
      .orderBy(asc(learners.institutionId))
      .limit(20)
    return rows.map(linkOf)
  }

  // ── Bilhetes e crachás (a escola emite) ─────────────────────────────────────────────────────

  async issueTickets(input: {
    institutionId: string
    institutionName: string
    issuedBy: string
    items: readonly SchoolTicketIssueItem[]
    expiresAt: Date
    now: Date
  }): Promise<SchoolTicketIssueOutcome[]> {
    return this.db.transaction(async (tx) => {
      const out = new Map<string, SchoolTicketIssueOutcome>()
      // Ordem fixa das travas (o cadastro): dois lotes ao mesmo tempo esperam, sem se travar.
      for (const item of [...input.items].sort(byRegistration)) {
        await lockLearner(tx, input.institutionId, item.registrationId)
        const learner = await findLearner(tx, input.institutionId, item.registrationId)
        if (!learner) {
          out.set(item.registrationId, {
            registrationId: item.registrationId,
            outcome: 'no_profile',
          })
          continue
        }
        // A escola só imprime para a matrícula ativa: a que tinha acabado volta a valer.
        await reopenLearner(tx, learner, input.now)
        if (learner.linkMode !== null) {
          out.set(item.registrationId, { registrationId: item.registrationId, outcome: 'redeemed' })
          continue
        }
        // O nascimento que a família vai digitar é o do cadastro de agora.
        await refreshProvisional(tx, learner, item, input.now)
        const generation = await nextGeneration(
          tx,
          tickets,
          input.institutionId,
          item.registrationId,
        )
        await tx
          .update(tickets)
          .set({ state: 'replaced', endedAt: input.now })
          .where(
            and(
              eq(tickets.institutionId, input.institutionId),
              eq(tickets.registrationId, item.registrationId),
              eq(tickets.state, 'pending'),
            ),
          )
        await tx.insert(tickets).values({
          id: randomUUID(),
          institutionId: input.institutionId,
          registrationId: item.registrationId,
          profileId: learner.provisionalProfileId,
          codeHash: item.codeHash,
          institutionName: input.institutionName,
          className: item.className,
          generation,
          state: 'pending',
          expiresAt: input.expiresAt,
          issuedBy: input.issuedBy,
          createdAt: input.now,
        })
        out.set(item.registrationId, {
          registrationId: item.registrationId,
          outcome: 'issued',
          expiresAt: input.expiresAt,
        })
      }
      return input.items.map(
        (item) =>
          out.get(item.registrationId) ?? {
            registrationId: item.registrationId,
            outcome: 'no_profile' as const,
          },
      )
    })
  }

  async issueBadges(input: {
    institutionId: string
    institutionName: string
    issuedBy: string
    validUntil: Date
    items: readonly {
      registrationId: string
      className: string
      nickname: string
      badgeId: string
      codeHash: string
      qrHash: string
    }[]
    now: Date
  }): Promise<SchoolBadgeIssueOutcome[]> {
    return this.db.transaction(async (tx) => {
      const out = new Map<string, SchoolBadgeIssueOutcome>()
      for (const item of [...input.items].sort(byRegistration)) {
        await lockLearner(tx, input.institutionId, item.registrationId)
        const learner = await findLearner(tx, input.institutionId, item.registrationId)
        if (!learner) {
          out.set(item.registrationId, {
            registrationId: item.registrationId,
            outcome: 'no_profile',
          })
          continue
        }
        await reopenLearner(tx, learner, input.now)
        const generation = await nextGeneration(
          tx,
          badges,
          input.institutionId,
          item.registrationId,
        )
        const replaced = await tx
          .update(badges)
          .set({ state: 'replaced', endedAt: input.now })
          .where(
            and(
              eq(badges.institutionId, input.institutionId),
              eq(badges.registrationId, item.registrationId),
              eq(badges.state, 'active'),
            ),
          )
          .returning({ id: badges.id })
        // Reimprimir: o crachá antigo para de funcionar na hora, também no tablet em que está.
        await endSessions(
          tx,
          inArray(
            sessions.badgeId,
            replaced.map((row) => row.id),
          ),
          'cracha_cancelado',
          input.now,
          replaced.length > 0,
        )
        await tx.insert(badges).values({
          id: item.badgeId,
          institutionId: input.institutionId,
          registrationId: item.registrationId,
          profileId: learner.profileId,
          codeHash: item.codeHash,
          qrHash: item.qrHash,
          nickname: item.nickname,
          className: item.className,
          institutionName: input.institutionName,
          generation,
          state: 'active',
          validUntil: input.validUntil,
          issuedBy: input.issuedBy,
          createdAt: input.now,
        })
        out.set(item.registrationId, {
          registrationId: item.registrationId,
          outcome: 'issued',
          badgeId: item.badgeId,
        })
      }
      return input.items.map(
        (item) =>
          out.get(item.registrationId) ?? {
            registrationId: item.registrationId,
            outcome: 'no_profile' as const,
          },
      )
    })
  }

  /**
   * A matrícula acabou: o bilhete aberto é cancelado, o crachá para e a sessão aberta sai. O vínculo
   * guarda quando acabou; o provisório ainda sem família é arquivado (ativar de novo a mesma
   * matrícula o devolve) e, 90 dias depois, perde o nome e o nascimento na purga.
   */
  async revokeLearner(input: { institutionId: string; registrationId: string; now: Date }) {
    await this.db.transaction(async (tx) => {
      await lockLearner(tx, input.institutionId, input.registrationId)
      const learner = await findLearner(tx, input.institutionId, input.registrationId, true)
      if (learner) {
        if (learner.endedAt === null)
          await tx
            .update(learners)
            .set({ endedAt: input.now, updatedAt: input.now })
            .where(
              and(
                eq(learners.institutionId, input.institutionId),
                eq(learners.registrationId, input.registrationId),
              ),
            )
        if (learner.linkMode === null)
          await tx
            .update(profiles)
            .set({ status: 'archived', updatedAt: input.now })
            .where(and(provisionalOf(learner.provisionalProfileId), eq(profiles.status, 'active')))
      }
      await tx
        .update(tickets)
        .set({ state: 'cancelled', endedAt: input.now })
        .where(
          and(
            eq(tickets.institutionId, input.institutionId),
            eq(tickets.registrationId, input.registrationId),
            eq(tickets.state, 'pending'),
          ),
        )
      const revoked = await tx
        .update(badges)
        .set({ state: 'revoked', endedAt: input.now })
        .where(
          and(
            eq(badges.institutionId, input.institutionId),
            eq(badges.registrationId, input.registrationId),
            eq(badges.state, 'active'),
          ),
        )
        .returning({ id: badges.id })
      await endSessions(
        tx,
        inArray(
          sessions.badgeId,
          revoked.map((row) => row.id),
        ),
        'matricula_encerrada',
        input.now,
        revoked.length > 0,
      )
    })
  }

  // ── Tablets ─────────────────────────────────────────────────────────────────────────────────

  async createDeviceCode(input: {
    id: string
    institutionId: string
    institutionName: string
    codeHash: string
    label: string
    location: string | null
    createdBy: string
    expiresAt: Date
    now: Date
  }) {
    await this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`school-device-code:${input.institutionId}:${input.createdBy}`}, 0))`,
      )
      // "Gerar outro código": o anterior da mesma pessoa nesta escola deixa de valer.
      await tx
        .update(deviceCodes)
        .set({ revokedAt: input.now })
        .where(
          and(
            eq(deviceCodes.institutionId, input.institutionId),
            eq(deviceCodes.createdBy, input.createdBy),
            isNull(deviceCodes.consumedAt),
            isNull(deviceCodes.revokedAt),
          ),
        )
      await tx.insert(deviceCodes).values({
        id: input.id,
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        codeHash: input.codeHash,
        label: input.label,
        location: input.location,
        createdBy: input.createdBy,
        createdAt: input.now,
        expiresAt: input.expiresAt,
      })
    })
  }

  async listDevices(institutionId: string): Promise<SchoolDeviceRecord[]> {
    const rows = await this.db
      .select()
      .from(devices)
      .where(eq(devices.institutionId, institutionId))
      .orderBy(asc(devices.label), asc(devices.createdAt))
      .limit(200)
    return rows.map(deviceOf)
  }

  async revokeDevice(input: {
    institutionId: string
    deviceId: string
    revokedBy: string
    now: Date
  }): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [device] = await tx
        .select({ id: devices.id, tokenHash: devices.tokenHash })
        .from(devices)
        .where(and(eq(devices.id, input.deviceId), eq(devices.institutionId, input.institutionId)))
        .for('update')
        .limit(1)
      if (!device) return false
      if (device.tokenHash !== null) {
        await tx
          .update(devices)
          .set({
            tokenHash: null,
            revokedAt: input.now,
            revokedBy: input.revokedBy,
            revokeReason: 'equipe',
          })
          .where(eq(devices.id, device.id))
        await endSessions(tx, eq(sessions.deviceId, device.id), 'tablet_desligado', input.now)
      }
      return true
    })
  }

  async registerDevice(input: {
    codeHash: string
    deviceId: string
    tokenHash: string
    expiresAt: Date
    now: Date
  }): Promise<SchoolDeviceRecord | null> {
    return this.db.transaction(async (tx) => {
      const [code] = await tx
        .select()
        .from(deviceCodes)
        .where(
          and(
            eq(deviceCodes.codeHash, input.codeHash),
            isNull(deviceCodes.consumedAt),
            isNull(deviceCodes.revokedAt),
            gt(deviceCodes.expiresAt, input.now),
          ),
        )
        .for('update')
        .limit(1)
      if (!code) return null
      const [device] = await tx
        .insert(devices)
        .values({
          id: input.deviceId,
          institutionId: code.institutionId,
          institutionName: code.institutionName,
          label: code.label,
          location: code.location,
          tokenHash: input.tokenHash,
          createdBy: code.createdBy,
          createdAt: input.now,
          expiresAt: input.expiresAt,
        })
        .returning()
      if (!device) throw new Error('O tablet não foi gravado.')
      await tx
        .update(deviceCodes)
        .set({ consumedAt: input.now, consumedDeviceId: device.id })
        .where(eq(deviceCodes.id, code.id))
      return deviceOf(device)
    })
  }

  async findDevice(tokenHash: string, now: Date): Promise<SchoolDeviceRecord | null> {
    const [row] = await this.db.select().from(devices).where(liveDevice(tokenHash, now)).limit(1)
    return row ? deviceOf(row) : null
  }

  async disconnectDevice(tokenHash: string, now: Date) {
    await this.db.transaction(async (tx) => {
      const [device] = await tx
        .select({ id: devices.id })
        .from(devices)
        .where(eq(devices.tokenHash, tokenHash))
        .for('update')
        .limit(1)
      if (!device) return
      await tx
        .update(devices)
        .set({ tokenHash: null, revokedAt: now, revokeReason: 'tablet' })
        .where(eq(devices.id, device.id))
      await endSessions(tx, eq(sessions.deviceId, device.id), 'tablet_desligado', now)
    })
  }

  // ── O crachá e a sessão no tablet ───────────────────────────────────────────────────────────

  async findBadge(input: {
    institutionId: string
    secret: SchoolBadgeSecret
    now: Date
  }): Promise<SchoolBadgePreview | null> {
    return readBadge(this.db, input.institutionId, input.secret, input.now)
  }

  async openSession(input: {
    deviceTokenHash: string
    secret: SchoolBadgeSecret
    sessionId: string
    idleExpiresAt: Date
    expiresAt: Date
    now: Date
  }) {
    return this.db.transaction(async (tx) => {
      // O tablet primeiro (linha travada): duas entradas no mesmo tablet entram uma de cada vez.
      const [device] = await tx
        .select()
        .from(devices)
        .where(liveDevice(input.deviceTokenHash, input.now))
        .for('update')
        .limit(1)
      if (!device) return null
      const badge = await readBadge(tx, device.institutionId, input.secret, input.now)
      if (!badge) return null
      // O crachá travado e relido: a reimpressão ou a ligação do perfil ao mesmo tempo esperam
      // (ou vencem, e o crachá que mudou não abre a sessão).
      const [locked] = await tx
        .select({ id: badges.id })
        .from(badges)
        .where(
          and(
            eq(badges.id, badge.badgeId),
            eq(badges.state, 'active'),
            eq(badges.profileId, badge.profileId),
          ),
        )
        .for('update')
        .limit(1)
      if (!locked) return null
      // Um aluno por tablet e um tablet por aluno: a sessão aberta neste tablet e a deste crachá
      // em outro tablet acabam.
      await endSessions(tx, eq(sessions.deviceId, device.id), 'outro_aluno', input.now)
      await endSessions(tx, eq(sessions.badgeId, badge.badgeId), 'outro_tablet', input.now)
      await tx.insert(sessions).values({
        id: input.sessionId,
        institutionId: device.institutionId,
        deviceId: device.id,
        badgeId: badge.badgeId,
        profileId: badge.profileId,
        createdAt: input.now,
        idleExpiresAt: input.idleExpiresAt,
        expiresAt: input.expiresAt,
      })
      const [updated] = await tx
        .update(devices)
        .set({ lastEntryAt: input.now, lastClassName: badge.className })
        .where(eq(devices.id, device.id))
        .returning()
      return {
        sessionId: input.sessionId,
        badge,
        device: deviceOf(updated ?? device),
        idleExpiresAt: input.idleExpiresAt,
        expiresAt: input.expiresAt,
      }
    })
  }

  async renewSession(input: {
    claim: SchoolSessionClaim
    profileId: string
    deviceTokenHash: string
    idleMs: number
    now: Date
  }) {
    return this.db.transaction(async (tx) => {
      // A linha da sessão travada antes da conferência inteira (sair ao mesmo tempo espera).
      const [lockedSession] = await tx
        .select({ id: sessions.id })
        .from(sessions)
        .where(eq(sessions.id, input.claim.sessionId))
        .for('update')
        .limit(1)
      if (!lockedSession) return null
      const [row] = await currentSession(tx, input.claim, input.profileId, input.now, {
        deviceTokenHash: input.deviceTokenHash,
      })
      if (!row) return null
      const idleExpiresAt = new Date(
        Math.min(input.now.getTime() + input.idleMs, row.expiresAt.getTime()),
      )
      await tx
        .update(sessions)
        .set({ idleExpiresAt })
        .where(and(eq(sessions.id, input.claim.sessionId), isNull(sessions.endedAt)))
      return { idleExpiresAt, expiresAt: row.expiresAt, nickname: row.nickname }
    })
  }

  async endSessionOfDevice(deviceTokenHash: string, now: Date) {
    await this.db.transaction(async (tx) => {
      const [device] = await tx
        .select({ id: devices.id })
        .from(devices)
        .where(eq(devices.tokenHash, deviceTokenHash))
        .for('update')
        .limit(1)
      if (device) await endSessions(tx, eq(sessions.deviceId, device.id), 'saiu', now)
    })
  }

  async validateSession(claim: SchoolSessionClaim, profileId: string, now: Date) {
    const [row] = await currentSession(this.db, claim, profileId, now)
    return Boolean(row)
  }

  async schoolPlaySession(
    input: { institutionId: string; profileId: string; sessionId: string },
    now: Date,
  ) {
    // O tablet e o crachá da sessão saem da própria linha; a conferência é a mesma da borda.
    const [known] = await this.db
      .select({ deviceId: sessions.deviceId, badgeId: sessions.badgeId })
      .from(sessions)
      .where(
        and(
          eq(sessions.id, input.sessionId),
          eq(sessions.institutionId, input.institutionId),
          eq(sessions.profileId, input.profileId),
        ),
      )
      .limit(1)
    if (!known) return null
    const [row] = await currentSession(
      this.db,
      {
        kind: 'school',
        sessionId: input.sessionId,
        deviceId: known.deviceId,
        badgeId: known.badgeId,
        institutionId: input.institutionId,
      },
      input.profileId,
      now,
    )
    return row ? { endsAt: row.expiresAt } : null
  }

  // ── O bilhete (a família resgata) ──────────────────────────────────────────────────────────

  async checkTicket(input: {
    codeHash: string
    birthDate: string
    actorId: string
    now: Date
  }): Promise<SchoolTicketCheckOutcome> {
    return this.db.transaction(async (tx) => {
      const found = await lockTicket(tx, input.codeHash)
      if (!found) return { outcome: 'invalid' as const }
      const verdict = await verifyTicket(tx, found, input.birthDate, input.actorId, input.now)
      if (verdict.outcome !== 'ok') return verdict
      return {
        outcome: 'ok' as const,
        ticketId: found.ticket.id,
        institutionId: found.ticket.institutionId,
        registrationId: found.ticket.registrationId,
        fullName: verdict.fullName,
        className: found.ticket.className,
        institutionName: found.ticket.institutionName,
        expiresAt: found.ticket.expiresAt,
      }
    })
  }

  async redeemTicket(input: SchoolTicketRedeemInput): Promise<SchoolTicketRedeemOutcome> {
    return this.db.transaction(async (tx) => {
      // A conta do adulto primeiro, como em todo o Auth (`profile:<conta>`).
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${input.actorId}`}, 0))`,
      )
      const [account] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, input.actorId), activeAccountPredicate()))
        .for('update')
        .limit(1)
      if (!account) return { outcome: 'link_unavailable' as const }
      const [hint] = await tx
        .select({ institutionId: tickets.institutionId, registrationId: tickets.registrationId })
        .from(tickets)
        .where(eq(tickets.codeHash, input.codeHash))
        .limit(1)
      if (!hint) return { outcome: 'invalid' as const }
      await lockLearner(tx, hint.institutionId, hint.registrationId)
      const found = await lockTicket(tx, input.codeHash)
      if (!found) return { outcome: 'invalid' as const }
      const verdict = await verifyTicket(tx, found, input.birthDate, input.actorId, input.now)
      if (verdict.outcome === 'redeemed')
        return {
          outcome: 'redeemed' as const,
          mode: verdict.mode,
          profileId: verdict.profileId,
          institutionId: found.ticket.institutionId,
          registrationId: found.ticket.registrationId,
          replay: true,
        }
      if (verdict.outcome !== 'ok') return verdict
      const { ticket } = found
      const learner = await findLearner(tx, ticket.institutionId, ticket.registrationId, true)
      if (!learner || learner.linkMode !== null || learner.profileId !== ticket.profileId)
        return { outcome: 'used' as const }
      let profileId = ticket.profileId
      // Lote M: enquanto uma junção prende o perfil da escola (a prévia, o consentimento, os passos
      // ou a volta que não terminou), assumir o provisório é recusado como bilhete já usado. Ligar
      // outro perfil segue para a pergunta do trabalho, e a junção do mesmo adulto é devolvida igual.
      // A prévia abandonada (vencida ou parada) solta o bilhete aqui mesmo, sob as travas.
      await expireStaleProfileMergeRuns(tx, input.now, profileMergeRunsOf([ticket.profileId]))
      const [merging] = await tx
        .select({ id: profileMergeRuns.id })
        .from(profileMergeRuns)
        .where(
          and(
            eq(profileMergeRuns.sourceProfileId, ticket.profileId),
            inArray(profileMergeRuns.state, [...PROFILE_MERGE_HOLDING_STATES]),
          ),
        )
        .limit(1)
      if (merging && input.mode === 'take_provisional') return { outcome: 'used' as const }
      if (input.mode === 'take_provisional') {
        // O provisório vira filho da família: a conta passa a ser a dona (o legado de hoje), a
        // custódia da escola sai e a admissão Kids roda como na criação de um perfil.
        const [order] = await tx
          .select({ max: sql<number>`coalesce(max(${profiles.sortOrder}), -1)::int` })
          .from(profiles)
          .where(and(eq(profiles.accountUserId, input.actorId), eq(profiles.status, 'active')))
        const [moved] = await tx
          .update(profiles)
          .set({
            accountUserId: input.actorId,
            custodyKind: null,
            custodyInstitutionId: null,
            custodyRegistrationId: null,
            admissionState: 'pending',
            sortOrder: (order?.max ?? -1) + 1,
            updatedAt: input.now,
          })
          .where(
            and(
              eq(profiles.id, ticket.profileId),
              isNull(profiles.accountUserId),
              eq(profiles.custodyKind, 'institutional_provisional'),
              eq(profiles.status, 'active'),
            ),
          )
          .returning({ id: profiles.id })
        if (!moved) return { outcome: 'used' as const }
        await tx.insert(profileAdmissions).values({
          profileId: ticket.profileId,
          accountUserId: input.actorId,
          requestId: ticket.id,
          requestHash: sha256Hex(`school-ticket:${ticket.id}`),
          nextAttemptAt: input.now,
          createdAt: input.now,
          updatedAt: input.now,
        })
      } else {
        const targetId = input.targetProfileId
        if (!targetId || targetId === ticket.profileId)
          return { outcome: 'link_unavailable' as const }
        const [target] = await tx
          .select({ id: profiles.id })
          .from(profiles)
          .where(
            and(
              eq(profiles.id, targetId),
              isNotNull(profiles.accountUserId),
              eq(profiles.status, 'active'),
              eq(profiles.admissionState, 'ready'),
              or(
                isNull(profiles.custodyKind),
                ne(profiles.custodyKind, 'institutional_provisional'),
              ),
            ),
          )
          .for('update')
          .limit(1)
        if (!target) return { outcome: 'link_unavailable' as const }
        const [taken] = await tx
          .select({ registrationId: learners.registrationId })
          .from(learners)
          .where(
            and(eq(learners.institutionId, ticket.institutionId), eq(learners.profileId, targetId)),
          )
          .limit(1)
        if (taken) return { outcome: 'link_conflict' as const }
        // Revisão final: o trabalho da escola do provisório (no Members) ficaria preso a ele, porque a
        // matrícula, os relatórios e o mural leem o perfil de agora. Com trabalho, nada muda: a
        // família usa o perfil da escola. A pergunta vem aqui, com o aluno e o bilhete travados.
        if (!input.provisionalHasWork) return { outcome: 'link_unavailable' as const }
        if (await input.provisionalHasWork(ticket.profileId))
          return { outcome: 'provisional_has_work' as const, ticketId: ticket.id }
        profileId = targetId
        // O provisório fica arquivado (sem somar); o crachá passa para o perfil da família e a
        // sessão aberta do provisório acaba.
        await tx
          .update(profiles)
          .set({ status: 'archived', updatedAt: input.now })
          .where(eq(profiles.id, ticket.profileId))
        await tx
          .update(badges)
          .set({ profileId: targetId })
          .where(
            and(
              eq(badges.institutionId, ticket.institutionId),
              eq(badges.registrationId, ticket.registrationId),
              eq(badges.state, 'active'),
            ),
          )
        await endSessions(tx, eq(sessions.profileId, ticket.profileId), 'perfil_ligado', input.now)
      }
      await tx
        .update(learners)
        .set({
          profileId,
          linkMode: input.mode,
          linkedBy: input.actorId,
          linkedAt: input.now,
          updatedAt: input.now,
        })
        .where(
          and(
            eq(learners.institutionId, ticket.institutionId),
            eq(learners.registrationId, ticket.registrationId),
          ),
        )
      await tx
        .update(tickets)
        .set({
          state: 'redeemed',
          redeemedBy: input.actorId,
          redeemedAt: input.now,
          redeemedProfileId: profileId,
          redemptionMode: input.mode,
        })
        .where(eq(tickets.id, ticket.id))
      // A autorização do adulto sobre o perfil escolhido vale até o fim do SQL: vencida aqui, nada
      // fica gravado e o pedido pode ser repetido. Só no `link_existing` (o relógio é o do serviço).
      if (input.authorizationCurrent && !input.authorizationCurrent())
        throw new SchoolAccessUnavailableError()
      return {
        outcome: 'redeemed' as const,
        mode: input.mode,
        profileId,
        institutionId: ticket.institutionId,
        registrationId: ticket.registrationId,
        replay: false,
      }
    })
  }

  // ── Tentativas e purga ──────────────────────────────────────────────────────────────────────

  /**
   * Reserva uma tentativa ANTES da conferência (a mesma tabela e a mesma régua do estudo, chaves
   * próprias): o INSERT ... ON CONFLICT DO UPDATE ... RETURNING conta e devolve o total numa
   * instrução só, sob a trava da linha. Pedidos ao mesmo tempo recebem 1, 2, 3...; só os que
   * cabem no limite conferem o código. A janela vencida recomeça do 1.
   */
  async reserveAttempt(keyHash: string, now: Date): Promise<SchoolAttemptSlot | null> {
    const resetsAt = new Date(now.getTime() + SCHOOL_ATTEMPT_WINDOW_MS)
    const [attempt] = await this.db
      .insert(studyAttempts)
      .values({ keyHash, count: 1, resetsAt })
      .onConflictDoUpdate({
        target: studyAttempts.keyHash,
        set: {
          count: sql`case when ${studyAttempts.resetsAt} <= ${now.toISOString()}::timestamptz then 1 else ${studyAttempts.count} + 1 end`,
          resetsAt: sql`case when ${studyAttempts.resetsAt} <= ${now.toISOString()}::timestamptz then ${resetsAt.toISOString()}::timestamptz else ${studyAttempts.resetsAt} end`,
        },
      })
      .returning({ count: studyAttempts.count, resetsAt: studyAttempts.resetsAt })
    if (!attempt || attempt.count > SCHOOL_ATTEMPT_LIMIT) return null
    return { keyHash, resetsAt: attempt.resetsAt }
  }

  /** Devolve a tentativa só na janela em que ela foi contada (a janela nova não ganha vaga). */
  async releaseAttempt(slot: SchoolAttemptSlot): Promise<void> {
    await this.db
      .update(studyAttempts)
      .set({ count: sql`${studyAttempts.count} - 1` })
      .where(
        and(
          eq(studyAttempts.keyHash, slot.keyHash),
          eq(studyAttempts.resetsAt, slot.resetsAt),
          gt(studyAttempts.count, 0),
        ),
      )
  }

  /**
   * Os códigos de tablet vencidos e as sessões que acabaram (ou venceram) antes do corte, e a purga
   * dos alunos cuja matrícula acabou antes de `learnersEndedBefore` (os 90 dias do serviço das
   * escolas).
   */
  async deleteExpired(before: Date, learnersEndedBefore: Date, now: Date) {
    const codes = await this.db
      .delete(deviceCodes)
      .where(lt(deviceCodes.expiresAt, before))
      .returning({ id: deviceCodes.id })
    const ended = await this.db
      .delete(sessions)
      .where(
        or(
          lt(sessions.endedAt, before),
          and(isNull(sessions.endedAt), lt(sessions.expiresAt, before)),
        ),
      )
      .returning({ id: sessions.id })
    const purged = await this.purgeEndedLearners(learnersEndedBefore, now)
    return { codes: codes.length, sessions: ended.length, learners: purged }
  }

  /**
   * 90 dias depois do fim da matrícula, o provisório que ficou sem conta (nunca resgatado, ou
   * arquivado quando a família ligou o perfil dela) perde o nome e o nascimento, e os bilhetes, os
   * crachás e as sessões daquele aluno saem. ⚠️ O perfil e o vínculo não são apagados: o serviço das
   * escolas guarda o `profile_id` nas matrículas e as tentativas da escola (Members) apontam para
   * ele. Ativar de novo a mesma matrícula devolve o mesmo perfil e o cadastro de agora volta pelo
   * hash do pedido (marcado como apagado). O perfil que a família assumiu é dela e nunca entra aqui.
   */
  private async purgeEndedLearners(endedBefore: Date, now: Date): Promise<number> {
    const due = await this.db
      .select({ institutionId: learners.institutionId, registrationId: learners.registrationId })
      .from(learners)
      .innerJoin(profiles, eq(profiles.id, learners.provisionalProfileId))
      .where(
        and(
          isNotNull(learners.endedAt),
          lt(learners.endedAt, endedBefore),
          ne(learners.requestHash, PURGED_REQUEST_HASH),
          isNull(profiles.accountUserId),
        ),
      )
      .orderBy(asc(learners.endedAt))
      .limit(LEARNER_PURGE_BATCH)
    let purged = 0
    for (const row of due) {
      const done = await this.db.transaction(async (tx) => {
        // A mesma trava da ativação: quem volta à escola agora não perde o cadastro.
        await lockLearner(tx, row.institutionId, row.registrationId)
        const learner = await findLearner(tx, row.institutionId, row.registrationId, true)
        if (
          !learner?.endedAt ||
          learner.endedAt >= endedBefore ||
          learner.requestHash === PURGED_REQUEST_HASH
        )
          return false
        const own = and(
          eq(badges.institutionId, row.institutionId),
          eq(badges.registrationId, row.registrationId),
        )
        const badgeIds = (await tx.select({ id: badges.id }).from(badges).where(own)).map(
          (badge) => badge.id,
        )
        await tx
          .delete(sessions)
          .where(
            or(
              eq(sessions.profileId, learner.provisionalProfileId),
              badgeIds.length ? inArray(sessions.badgeId, badgeIds) : undefined,
            ),
          )
        await tx.delete(badges).where(own)
        await tx
          .delete(tickets)
          .where(
            and(
              eq(tickets.institutionId, row.institutionId),
              eq(tickets.registrationId, row.registrationId),
            ),
          )
        await tx
          .update(profiles)
          .set({
            name: PURGED_LEARNER_NAME,
            birthDate: null,
            publicNickname: null,
            avatarUrl: null,
            status: 'archived',
            ageVersion: sql`${profiles.ageVersion} + 1`,
            updatedAt: now,
          })
          .where(provisionalOf(learner.provisionalProfileId))
        await tx
          .update(learners)
          .set({ requestHash: PURGED_REQUEST_HASH, updatedAt: now })
          .where(
            and(
              eq(learners.institutionId, row.institutionId),
              eq(learners.registrationId, row.registrationId),
            ),
          )
        return true
      })
      if (done) purged++
    }
    return purged
  }
}

// ── Leitores e travas compartilhados ──────────────────────────────────────────────────────────

/** Até quantos alunos a purga dos 90 dias trata por ciclo (o resto fica para o próximo). */
const LEARNER_PURGE_BATCH = 100
/** O hash do pedido de um aluno purgado: nunca bate com um pedido de verdade (64 zeros). */
const PURGED_REQUEST_HASH = '0'.repeat(64)
/** O nome que sobra no provisório purgado (sem dado pessoal). */
const PURGED_LEARNER_NAME = 'Aluno da escola'

/** O perfil provisório ainda sem conta, com a guarda da escola. */
function provisionalOf(profileId: string): SQL | undefined {
  return and(
    eq(profiles.id, profileId),
    isNull(profiles.accountUserId),
    eq(profiles.custodyKind, 'institutional_provisional'),
  )
}

/**
 * Ativar de novo a matrícula que acabou: o vínculo volta a valer e o provisório ainda sem família,
 * arquivado no fim, volta a ser o perfil do aluno (o mesmo, nunca um novo).
 */
async function reopenLearner(tx: Tx, learner: typeof learners.$inferSelect, now: Date) {
  if (learner.endedAt === null) return
  await tx
    .update(learners)
    .set({ endedAt: null, updatedAt: now })
    .where(
      and(
        eq(learners.institutionId, learner.institutionId),
        eq(learners.registrationId, learner.registrationId),
      ),
    )
  if (learner.linkMode === null)
    await tx
      .update(profiles)
      .set({ status: 'active', updatedAt: now })
      .where(and(provisionalOf(learner.provisionalProfileId), eq(profiles.status, 'archived')))
}

function byRegistration(a: { registrationId: string }, b: { registrationId: string }) {
  return a.registrationId < b.registrationId ? -1 : a.registrationId > b.registrationId ? 1 : 0
}

async function lockLearner(tx: Tx, institutionId: string, registrationId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`school-learner:${institutionId}:${registrationId}`}, 0))`,
  )
}

async function findLearner(
  tx: Tx,
  institutionId: string,
  registrationId: string,
  forUpdate = false,
) {
  const query = tx
    .select()
    .from(learners)
    .where(
      and(eq(learners.institutionId, institutionId), eq(learners.registrationId, registrationId)),
    )
    .limit(1)
  const [row] = forUpdate ? await query.for('update') : await query
  return row ?? null
}

/**
 * O perfil provisório (ainda sem família) acompanha o nome e o nascimento do cadastro da escola: a
 * secretaria corrige, o Auth corrige junto (o nascimento muda a versão da idade). Depois que a
 * família resgata, o perfil é da família e nada muda por aqui.
 */
async function refreshProvisional(
  tx: Tx,
  learner: typeof learners.$inferSelect,
  data: SchoolLearnerData,
  now: Date,
) {
  if (learner.linkMode !== null || learner.requestHash === data.requestHash) return
  const [profile] = await tx
    .select({ birthDate: profiles.birthDate })
    .from(profiles)
    .where(
      and(
        eq(profiles.id, learner.provisionalProfileId),
        isNull(profiles.accountUserId),
        eq(profiles.custodyKind, 'institutional_provisional'),
      ),
    )
    .for('update')
    .limit(1)
  if (!profile) return
  await tx
    .update(profiles)
    .set({
      name: normalizeSchoolLearnerName(data.fullName),
      birthDate: data.birthDate,
      ...(profile.birthDate === data.birthDate
        ? {}
        : { ageVersion: sql`${profiles.ageVersion} + 1` }),
      updatedAt: now,
    })
    .where(eq(profiles.id, learner.provisionalProfileId))
  await tx
    .update(learners)
    .set({ requestHash: data.requestHash, updatedAt: now })
    .where(
      and(
        eq(learners.institutionId, learner.institutionId),
        eq(learners.registrationId, learner.registrationId),
      ),
    )
}

function linkOf(row: typeof learners.$inferSelect): SchoolProfileLink {
  return {
    institutionId: row.institutionId,
    registrationId: row.registrationId,
    profileId: row.profileId,
    provisional: row.linkMode === null,
  }
}

function deviceOf(row: typeof devices.$inferSelect): SchoolDeviceRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    institutionName: row.institutionName,
    label: row.label,
    location: row.location,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    lastEntryAt: row.lastEntryAt,
    lastClassName: row.lastClassName,
    revokedAt: row.revokedAt,
  }
}

/** O tablet que ainda vale: com o token, não desligado e no prazo. */
function liveDevice(tokenHash: string, now: Date): SQL | undefined {
  return and(
    eq(devices.tokenHash, tokenHash),
    isNull(devices.revokedAt),
    gt(devices.expiresAt, now),
  )
}

async function nextGeneration(
  tx: Tx,
  table: typeof tickets | typeof badges,
  institutionId: string,
  registrationId: string,
): Promise<number> {
  const [row] = await tx
    .select({ max: sql<number>`coalesce(max(${table.generation}), 0)::int` })
    .from(table)
    .where(and(eq(table.institutionId, institutionId), eq(table.registrationId, registrationId)))
  return (row?.max ?? 0) + 1
}

/** Encerra as sessões abertas que casam com `where` (nada a fazer quando `when` é falso). */
async function endSessions(
  tx: Tx,
  where: SQL | undefined,
  reason: SessionEndReason,
  now: Date,
  when = true,
) {
  if (!when || !where) return
  await tx
    .update(sessions)
    .set({ endedAt: now, endReason: reason })
    .where(and(where, isNull(sessions.endedAt)))
}

/**
 * O crachá que abre a sessão: em uso, no prazo, da escola do tablet, com o perfil de agora do aluno
 * (o mesmo do vínculo da escola) e esse perfil ativo. O apelido mostrado é o público do perfil da
 * família quando ele tem um; senão, o do crachá.
 */
async function readBadge(
  db: Reader,
  institutionId: string,
  secret: SchoolBadgeSecret,
  now: Date,
): Promise<SchoolBadgePreview | null> {
  const [row] = await db
    .select({
      badgeId: badges.id,
      profileId: badges.profileId,
      nickname: badges.nickname,
      publicNickname: profiles.publicNickname,
      className: badges.className,
      institutionName: badges.institutionName,
    })
    .from(badges)
    .innerJoin(
      learners,
      and(
        eq(learners.institutionId, badges.institutionId),
        eq(learners.registrationId, badges.registrationId),
        eq(learners.profileId, badges.profileId),
      ),
    )
    .innerJoin(profiles, eq(profiles.id, badges.profileId))
    .where(
      and(
        secret.kind === 'code' ? eq(badges.codeHash, secret.hash) : eq(badges.qrHash, secret.hash),
        eq(badges.institutionId, institutionId),
        eq(badges.state, 'active'),
        gt(badges.validUntil, now),
        eq(profiles.status, 'active'),
      ),
    )
    .limit(1)
  if (!row) return null
  return {
    badgeId: row.badgeId,
    profileId: row.profileId,
    nickname: row.publicNickname?.trim() || row.nickname,
    className: row.className,
    institutionName: row.institutionName,
  }
}

/**
 * A sessão do crachá que ainda vale, conferida inteira a cada pedido: aberta, dentro dos 10 minutos
 * parados e das 4 horas; o tablet da claim com o token (quando dado), não desligado, da escola da
 * claim; o crachá da claim em uso e no prazo; o perfil do `sub` é o de agora do aluno e está ativo.
 */

type LockedTicket = {
  ticket: typeof tickets.$inferSelect
}

async function lockTicket(tx: Tx, codeHash: string): Promise<LockedTicket | null> {
  const [ticket] = await tx
    .select()
    .from(tickets)
    .where(eq(tickets.codeHash, codeHash))
    .for('update')
    .limit(1)
  return ticket ? { ticket } : null
}

/**
 * A conferência do bilhete: o código existe; já resgatado vale só para o mesmo adulto (repetição);
 * trocado, cancelado ou vencido não vale; travado não vale; o nascimento tem de ser o do perfil
 * provisório. Nascimento errado conta no bilhete (na 5ª vez, trava) e a contagem fica gravada.
 */
async function verifyTicket(
  tx: Tx,
  found: LockedTicket,
  birthDate: string,
  actorId: string,
  now: Date,
): Promise<
  | { outcome: 'ok'; fullName: string }
  | {
      outcome: 'redeemed'
      mode: 'link_existing' | 'take_provisional'
      profileId: string
      institutionName: string
      className: string
    }
  | { outcome: 'invalid' | 'locked' | 'used' }
> {
  const { ticket } = found
  const [profile] = await tx
    .select({ birthDate: profiles.birthDate, name: profiles.name })
    .from(profiles)
    .where(eq(profiles.id, ticket.profileId))
    .limit(1)
  const birthMatches = Boolean(profile?.birthDate && profile.birthDate === birthDate)
  if (ticket.state === 'redeemed') {
    if (!birthMatches) return { outcome: 'invalid' }
    if (ticket.redeemedBy !== actorId || !ticket.redeemedProfileId || !ticket.redemptionMode)
      return { outcome: 'used' }
    return {
      outcome: 'redeemed',
      mode: ticket.redemptionMode,
      profileId: ticket.redeemedProfileId,
      institutionName: ticket.institutionName,
      className: ticket.className,
    }
  }
  if (ticket.state !== 'pending' || ticket.expiresAt <= now) return { outcome: 'invalid' }
  if (ticket.lockedAt) return { outcome: 'locked' }
  if (!profile || !birthMatches) {
    const failed = ticket.failedAttempts + 1
    const locked = failed >= SCHOOL_TICKET_MAX_BIRTH_DATE_FAILURES
    await tx
      .update(tickets)
      .set({ failedAttempts: failed, lockedAt: locked ? now : null })
      .where(eq(tickets.id, ticket.id))
    return { outcome: locked ? 'locked' : 'invalid' }
  }
  return { outcome: 'ok', fullName: profile.name }
}
