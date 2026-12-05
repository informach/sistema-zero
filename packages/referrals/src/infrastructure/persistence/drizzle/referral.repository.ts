import type {
  CourseBenefitContext,
  GiftAttribution,
  GiftAudience,
  GiftSource,
  ReferralBonusAmounts,
} from '@sistemazero/core/referrals'
import { and, count, desc, eq, gte, ilike, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm'
import {
  CampaignUnavailableError,
  campaignSource,
  campaignState,
  GiftOfferChangedError,
} from '../../../domain/campaign'
import type { CampaignReferralSnapshot } from '../../../domain/campaign-referral'
import { CourseBenefitUnavailableError } from '../../../domain/course-benefit'
import { monthsSpanDays } from '../../../domain/gift-policy'
import { bonusAfterPartialRefundCents } from '../../../domain/partial-refund-bonus'
import type {
  AmbassadorListItem,
  AmbassadorRecord,
  AmbassadorStats,
  AmbassadorStatus,
  CodeRecord,
  ConversionListItem,
  ConversionRecord,
  ConversionStatus,
  ConversionToNotify,
  InviteRecord,
  InviteStatus,
  RedemptionGift,
  RedemptionRecord,
  RedemptionStatus,
  ReferralRepository,
} from '../../../domain/ports/referral-repository.port'
import {
  AMBASSADOR_VISIBLE_CONVERSION_STATUSES,
  MAIN_GIFT_SLOT,
} from '../../../domain/ports/referral-repository.port'
import type { Database } from './db'
import { escapeLike, isUniqueViolation, uniqueConstraintName } from './pg-errors'
import {
  ambassadors,
  campaigns,
  codes,
  conversions,
  courseBenefits,
  invites,
  scholarshipRedemptions,
} from './schema'

/**
 * Advisory lock do sweep de conversões — espaço GLOBAL do Postgres compartilhado
 * (não colide com members 30792292938117747-49, payments 8103081227979411315,
 * fiscal 5821743099124577, funnel 47713920114417).
 */
const CONVERSION_SWEEP_LOCK_KEY = '7429184620031201'

/**
 * Classe do advisory lock de DUAS chaves (int, int) que serializa a vaga de conversão por
 * pessoa e público: `(classe, hashtext(email|público))`. O espaço de duas chaves não se sobrepõe
 * ao de uma chave bigint (sweep e poda acima).
 */
const CONVERSION_SLOT_LOCK_CLASS = 742918462

type AmbassadorRow = typeof ambassadors.$inferSelect
type CodeRow = typeof codes.$inferSelect
type RedemptionRow = typeof scholarshipRedemptions.$inferSelect
type InviteRow = typeof invites.$inferSelect
type ConversionRow = typeof conversions.$inferSelect

/**
 * O `code` das leituras de embaixador é o código KIDS (o link histórico, `shareUrl`). Desde a
 * 0005 o embaixador pode ter também o adulto; sem este filtro o JOIN duplicaria a linha.
 */
function kidsCodeOf() {
  return and(eq(codes.ambassadorId, ambassadors.id), eq(codes.audience, 'kids'))
}

/** Campanhas preservam o beneficiário aceito, mesmo depois de uma edição. */
function redemptionAmbassadorId() {
  return sql<string>`coalesce(${scholarshipRedemptions.campaignReferral}->>'ambassadorId', ${codes.ambassadorId}::text)`
}

function toAmbassador(row: AmbassadorRow): AmbassadorRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    pageToken: row.pageToken,
    accountUserId: row.accountUserId,
    pixKey: row.pixKey,
    status: row.status as AmbassadorStatus,
    linkEmailCount: row.linkEmailCount,
    linkEmailSentAt: row.linkEmailSentAt,
    createdAt: row.createdAt,
  }
}

function toConversion(row: ConversionRow): ConversionRecord {
  return {
    id: row.id,
    redemptionId: row.redemptionId,
    acquisitionId: row.acquisitionId,
    subscriberEmail: row.subscriberEmail,
    audience: (row.audience as GiftAudience | null) ?? null,
    codeId: row.codeId,
    ambassadorId: row.ambassadorId,
    paymentId: row.paymentId,
    subscriptionId: row.subscriptionId,
    offerSlug: row.offerSlug,
    amountCents: row.amountCents,
    bonusCents: row.bonusCents,
    bonusBeforeRefundCents: row.bonusBeforeRefundCents,
    status: row.status as ConversionStatus,
    paidAt: row.paidAt,
    maturesAt: row.maturesAt,
    eligibleAt: row.eligibleAt,
    notifiedAt: row.notifiedAt,
    paidMarkedAt: row.paidMarkedAt,
    paidMarkedBy: row.paidMarkedBy,
    note: row.note,
    createdAt: row.createdAt,
  }
}

export function toCode(row: CodeRow): CodeRecord {
  return {
    id: row.id,
    code: row.code,
    ownerKind: row.ownerKind as CodeRecord['ownerKind'],
    campaignId: row.campaignId,
    benefitId: row.benefitId,
    ambassadorId: row.ambassadorId,
    accountUserId: row.accountUserId,
    displayName: row.displayName,
    ownerEmail: row.ownerEmail,
    status: row.status,
    audience: row.audience,
  }
}

export function toRedemption(row: RedemptionRow): RedemptionRecord {
  return {
    id: row.id,
    codeId: row.codeId,
    email: row.email,
    audience: row.audience,
    name: row.name,
    phone: row.phone,
    sourceSnapshot: row.sourceSnapshot,
    benefitContext: row.benefitContext ?? null,
    campaignReferral: row.campaignReferral,
    bonusAmounts: row.bonusAmounts,
    courseSlug: row.courseSlug,
    attribution: row.attribution,
    welcomeAcceptedAt: row.welcomeAcceptedAt,
    userId: row.userId,
    buyerCreated: row.buyerCreated,
    grantedAt: row.grantedAt,
    welcomeSentAt: row.welcomeSentAt,
    status: row.status as RedemptionStatus,
    failedReason: row.failedReason,
    lastError: row.lastError,
    attemptCount: row.attemptCount,
    completedAt: row.completedAt,
    accessDurationDays: row.accessDurationDays,
    giftAccessPolicy: row.giftAccessPolicy,
    advertisedDays: row.advertisedDays ?? null,
    muralVisitorPolicy: row.muralVisitorPolicy,
    muralVisitorGrantedAt: row.muralVisitorGrantedAt,
    giftOfferId: row.giftOfferId,
    giftSlot: row.giftSlot,
    createdAt: row.createdAt,
  }
}

function toInvite(row: InviteRow): InviteRecord {
  return {
    id: row.id,
    ambassadorId: row.ambassadorId,
    codeId: row.codeId,
    inviteeName: row.inviteeName,
    inviteeEmail: row.inviteeEmail,
    status: row.status as InviteStatus,
    sendCount: row.sendCount,
    sentAt: row.sentAt,
    createdAt: row.createdAt,
  }
}

export class DrizzleReferralRepository implements ReferralRepository {
  constructor(private readonly db: Database) {}

  async listRedemptionsByAmbassador(ambassadorId: string, audience?: GiftAudience) {
    const rows = await this.db
      .select({ redemption: scholarshipRedemptions })
      .from(scholarshipRedemptions)
      .innerJoin(codes, eq(codes.id, scholarshipRedemptions.codeId))
      .where(
        and(
          eq(redemptionAmbassadorId(), ambassadorId),
          audience ? eq(scholarshipRedemptions.audience, audience) : undefined,
        ),
      )
      .orderBy(desc(scholarshipRedemptions.createdAt))
      .limit(200)
    return rows.map((row) => toRedemption(row.redemption))
  }

  async listConversionsBySubscribers(emails: string[]): Promise<ConversionRecord[]> {
    if (emails.length === 0) return []
    const rows = await this.db
      .select()
      .from(conversions)
      .where(inArray(conversions.subscriberEmail, emails))
      .orderBy(desc(conversions.paidAt))
    return rows.map(toConversion)
  }

  async listConversionsByRedemptions(redemptionIds: string[]) {
    if (!redemptionIds.length) return []
    const rows = await this.db
      .select()
      .from(conversions)
      .where(inArray(conversions.redemptionId, redemptionIds))
      .orderBy(desc(conversions.createdAt))
    return rows.map(toConversion)
  }

  // ── Embaixadores ──────────────────────────────────────────────────────────

  async createAmbassadorWithCode(input: {
    name: string
    email: string
    pageToken: string
    code: string
    accountUserId?: string | null
  }): Promise<
    | { kind: 'created'; ambassador: AmbassadorRecord; code: CodeRecord }
    | { kind: 'email_exists' }
    | { kind: 'account_exists' }
    | { kind: 'code_collision' }
  > {
    try {
      return await this.db.transaction(async (tx) => {
        const [ambassador] = await tx
          .insert(ambassadors)
          .values({
            name: input.name,
            email: input.email,
            pageToken: input.pageToken,
            accountUserId: input.accountUserId ?? null,
          })
          .onConflictDoNothing({ target: ambassadors.email })
          .returning()
        if (!ambassador) return { kind: 'email_exists' as const }
        const [code] = await tx
          .insert(codes)
          .values({
            code: input.code,
            ownerKind: 'ambassador',
            ambassadorId: ambassador.id,
            displayName: ambassador.name,
            ownerEmail: ambassador.email,
            // O código que nasce com o embaixador é o Kids; o adulto nasce sob demanda
            // (`ensureAmbassadorCode`), quando o painel ou o convite pede.
            audience: 'kids',
          })
          .returning()
        if (!code) throw new Error('insert do código não retornou linha')
        return {
          kind: 'created' as const,
          ambassador: toAmbassador(ambassador),
          code: toCode(code),
        }
      })
    } catch (error) {
      // A UNIQUE do e-mail é tratada pelo onConflictDoNothing acima. Um 23505
      // aqui é a UNIQUE do código (colisão de sufixo; re-sorteia) OU a UNIQUE
      // parcial da CONTA (dois selfEnroll em corrida) — sem distinguir, a
      // corrida de conta viraria 5 re-sorteios inúteis e um 500.
      if (isUniqueViolation(error)) {
        return uniqueConstraintName(error) === 'ambassadors_account_uq'
          ? { kind: 'account_exists' }
          : { kind: 'code_collision' }
      }
      throw error
    }
  }

  async listAmbassadors(opts: {
    audience?: GiftAudience
    q?: string
    limit: number
    offset: number
  }): Promise<{ items: AmbassadorListItem[]; total: number }> {
    const q = opts.q?.trim()
    const search = q
      ? or(
          ilike(ambassadors.name, `%${escapeLike(q)}%`),
          ilike(ambassadors.email, `%${escapeLike(q)}%`),
        )
      : undefined

    // A identidade do embaixador é compartilhada; apenas códigos e resultados seguem a lente.
    const where = search
    const codeOf = and(
      eq(codes.ambassadorId, ambassadors.id),
      eq(codes.audience, opts.audience ?? 'kids'),
    )
    // Página + total independem entre si; contagens dependem só da página.
    const [rows, [{ value: total } = { value: 0 }]] = await Promise.all([
      this.db
        .select({ ambassador: ambassadors, code: codes })
        .from(ambassadors)
        .leftJoin(codes, codeOf)
        .where(where)
        .orderBy(desc(ambassadors.createdAt))
        .limit(opts.limit)
        .offset(opts.offset),
      this.db.select({ value: count() }).from(ambassadors).where(where),
    ])

    const ambassadorIds = rows.map((r) => r.ambassador.id)

    // Resgates de TODOS os códigos do embaixador (Kids e adulto).
    const [redemptionGroups, inviteGroups] = await Promise.all([
      ambassadorIds.length > 0
        ? this.db
            .select({ ambassadorId: redemptionAmbassadorId(), value: count() })
            .from(scholarshipRedemptions)
            .innerJoin(codes, eq(codes.id, scholarshipRedemptions.codeId))
            .where(
              and(
                inArray(redemptionAmbassadorId(), ambassadorIds),
                eq(scholarshipRedemptions.status, 'completed'),
                opts.audience ? eq(codes.audience, opts.audience) : undefined,
              ),
            )
            .groupBy(redemptionAmbassadorId())
        : Promise.resolve([]),
      ambassadorIds.length > 0
        ? this.db
            .select({ ambassadorId: invites.ambassadorId, value: count() })
            .from(invites)
            .innerJoin(codes, eq(codes.id, invites.codeId))
            .where(
              and(
                inArray(invites.ambassadorId, ambassadorIds),
                eq(invites.status, 'sent'),
                opts.audience ? eq(codes.audience, opts.audience) : undefined,
              ),
            )
            .groupBy(invites.ambassadorId)
        : Promise.resolve([]),
    ])
    const redemptionCounts = new Map(redemptionGroups.map((g) => [g.ambassadorId, g.value]))
    const inviteCounts = new Map(inviteGroups.map((g) => [g.ambassadorId, g.value]))

    return {
      items: rows.map((r) => ({
        id: r.ambassador.id,
        name: r.ambassador.name,
        email: r.ambassador.email,
        code: r.code?.code ?? '',
        status: r.ambassador.status as AmbassadorStatus,
        redemptionsCompleted: redemptionCounts.get(r.ambassador.id) ?? 0,
        invitesSent: inviteCounts.get(r.ambassador.id) ?? 0,
        linkEmailSentAt: r.ambassador.linkEmailSentAt,
        createdAt: r.ambassador.createdAt,
      })),
      total,
    }
  }

  async findAmbassadorById(
    id: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const [row] = await this.db
      .select({ ambassador: ambassadors, code: codes })
      .from(ambassadors)
      .leftJoin(codes, kidsCodeOf())
      .where(eq(ambassadors.id, id))
      .limit(1)
    if (!row) return null
    return { ...toAmbassador(row.ambassador), code: row.code?.code ?? null }
  }

  async findAmbassadorByToken(
    token: string,
  ): Promise<(AmbassadorRecord & { code: string | null; stats: AmbassadorStats }) | null> {
    const [row] = await this.db
      .select({ ambassador: ambassadors, code: codes })
      .from(ambassadors)
      .leftJoin(codes, kidsCodeOf())
      .where(eq(ambassadors.pageToken, token))
      .limit(1)
    if (!row) return null

    const [[c] = [], [i]] = await Promise.all([
      this.db
        .select({ value: count() })
        .from(scholarshipRedemptions)
        .innerJoin(codes, eq(codes.id, scholarshipRedemptions.codeId))
        .where(
          and(
            eq(redemptionAmbassadorId(), row.ambassador.id),
            eq(scholarshipRedemptions.status, 'completed'),
          ),
        ),
      this.db
        .select({ value: count() })
        .from(invites)
        .where(and(eq(invites.ambassadorId, row.ambassador.id), eq(invites.status, 'sent'))),
    ])
    const redemptionsCompleted = c?.value ?? 0

    return {
      ...toAmbassador(row.ambassador),
      code: row.code?.code ?? null,
      stats: { redemptionsCompleted, invitesSent: i?.value ?? 0 },
    }
  }

  async bumpLinkEmail(id: string): Promise<number> {
    const [row] = await this.db
      .update(ambassadors)
      .set({
        linkEmailCount: sql`${ambassadors.linkEmailCount} + 1`,
        updatedAt: sql`now()`,
      })
      .where(eq(ambassadors.id, id))
      .returning({ linkEmailCount: ambassadors.linkEmailCount })
    if (!row) throw new Error('embaixador não encontrado')
    return row.linkEmailCount
  }

  async markLinkEmailSent(id: string, when: Date): Promise<void> {
    await this.db
      .update(ambassadors)
      .set({ linkEmailSentAt: when, updatedAt: sql`now()` })
      .where(eq(ambassadors.id, id))
  }

  async setAmbassadorStatus(id: string, status: AmbassadorStatus): Promise<boolean> {
    const rows = await this.db
      .update(ambassadors)
      .set({ status, updatedAt: sql`now()` })
      .where(eq(ambassadors.id, id))
      .returning({ id: ambassadors.id })
    return rows.length > 0
  }

  async rotatePageToken(id: string, pageToken: string): Promise<boolean> {
    const rows = await this.db
      .update(ambassadors)
      .set({ pageToken, updatedAt: sql`now()` })
      .where(eq(ambassadors.id, id))
      .returning({ id: ambassadors.id })
    return rows.length > 0
  }

  async setAmbassadorCodeStatus(
    ambassadorId: string,
    status: 'active' | 'disabled',
  ): Promise<void> {
    await this.db.update(codes).set({ status }).where(eq(codes.ambassadorId, ambassadorId))
  }

  async updateAmbassador(
    id: string,
    patch: { status?: AmbassadorStatus; pageToken?: string },
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    return await this.db.transaction(async (tx) => {
      const [ambassador] = await tx
        .update(ambassadors)
        .set({
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.pageToken !== undefined ? { pageToken: patch.pageToken } : {}),
          updatedAt: sql`now()`,
        })
        .where(eq(ambassadors.id, id))
        .returning()
      if (!ambassador) return null
      if (patch.status !== undefined) {
        await tx.update(codes).set({ status: patch.status }).where(eq(codes.ambassadorId, id))
      }
      const [codeRow] = await tx
        .select({ code: codes.code })
        .from(codes)
        .where(and(eq(codes.ambassadorId, id), eq(codes.audience, 'kids')))
        .limit(1)
      return { ...toAmbassador(ambassador), code: codeRow?.code ?? null }
    })
  }

  async findAmbassadorByAccount(
    accountUserId: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const [row] = await this.db
      .select({ ambassador: ambassadors, code: codes })
      .from(ambassadors)
      .leftJoin(codes, kidsCodeOf())
      .where(eq(ambassadors.accountUserId, accountUserId))
      .limit(1)
    if (!row) return null
    return { ...toAmbassador(row.ambassador), code: row.code?.code ?? null }
  }

  async findAmbassadorByEmail(
    email: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const [row] = await this.db
      .select({ ambassador: ambassadors, code: codes.code })
      .from(ambassadors)
      .leftJoin(codes, kidsCodeOf())
      .where(eq(ambassadors.email, email))
      .limit(1)
    return row ? { ...toAmbassador(row.ambassador), code: row.code ?? null } : null
  }

  async setAmbassadorPixByToken(pageToken: string, pixKey: string): Promise<boolean> {
    const rows = await this.db
      .update(ambassadors)
      .set({ pixKey, updatedAt: sql`now()` })
      .where(and(eq(ambassadors.pageToken, pageToken), eq(ambassadors.status, 'active')))
      .returning({ id: ambassadors.id })
    return rows.length > 0
  }

  async getAmbassadorStats(ambassadorId: string): Promise<AmbassadorStats> {
    // Os 2 counts do painel numa ida só (o código é resolvido no próprio SQL).
    const [row] = await this.db
      .select({
        redemptionsCompleted: sql<number>`(
          select count(*)::int from ${scholarshipRedemptions} r
          join ${codes} c on c.id = r.code_id
          where coalesce(r.campaign_referral->>'ambassadorId', c.ambassador_id::text) = ${ambassadorId} and r.status = 'completed'
        )`,
        invitesSent: sql<number>`(
          select count(*)::int from ${invites} i
          where i.ambassador_id = ${ambassadorId} and i.status = 'sent'
        )`,
      })
      .from(sql`(select 1) as one`)
    return row ?? { redemptionsCompleted: 0, invitesSent: 0 }
  }

  async countConversionsForAmbassador(ambassadorId: string): Promise<Record<string, number>> {
    const rows = await this.db
      .select({ status: conversions.status, value: count() })
      .from(conversions)
      .where(eq(conversions.ambassadorId, ambassadorId))
      .groupBy(conversions.status)
    const out: Record<string, number> = {}
    for (const r of rows) out[r.status] = r.value
    return out
  }

  async listAmbassadorVisibleConversions(
    ambassadorId: string,
    limit: number,
  ): Promise<ConversionRecord[]> {
    // Filtro ANTES do limit (no SQL): canceladas/autoindicação não empurram
    // bônus visíveis para fora da página do embaixador.
    const rows = await this.db
      .select()
      .from(conversions)
      .where(
        and(
          eq(conversions.ambassadorId, ambassadorId),
          inArray(conversions.status, [...AMBASSADOR_VISIBLE_CONVERSION_STATUSES]),
        ),
      )
      .orderBy(desc(conversions.paidAt))
      .limit(limit)
    return rows.map(toConversion)
  }

  // ── Códigos ───────────────────────────────────────────────────────────────

  async findCodeByCode(code: string): Promise<CodeRecord | null> {
    const [row] = await this.db.select().from(codes).where(eq(codes.code, code)).limit(1)
    return row ? toCode(row) : null
  }

  // ── Resgates ──────────────────────────────────────────────────────────────

  async findCodeById(id: string): Promise<CodeRecord | null> {
    const [row] = await this.db.select().from(codes).where(eq(codes.id, id))
    return row ? toCode(row) : null
  }

  async listCodesByAmbassador(ambassadorId: string): Promise<CodeRecord[]> {
    const rows = await this.db
      .select()
      .from(codes)
      .where(eq(codes.ambassadorId, ambassadorId))
      .orderBy(codes.createdAt)
    return rows.map(toCode)
  }

  async ensureAmbassadorCode(input: {
    ambassadorId: string
    audience: GiftAudience
    code: string
  }): Promise<
    { kind: 'ok'; code: CodeRecord; created: boolean } | { kind: 'code_collision' } | null
  > {
    const findExisting = async () => {
      const [row] = await this.db
        .select()
        .from(codes)
        .where(and(eq(codes.ambassadorId, input.ambassadorId), eq(codes.audience, input.audience)))
        .limit(1)
      return row ?? null
    }
    const existing = await findExisting()
    if (existing) return { kind: 'ok', code: toCode(existing), created: false }
    let outcome: { inserted: CodeRow | null } | null
    try {
      // FOR SHARE no embaixador: a desativação (`updateAmbassador`, que desliga TODOS os
      // códigos dele) espera este INSERT ou é vista por ele. Sem o lock, um painel antigo
      // podia ler `active`, a desativação passar, e o código adulto nascer ativo.
      outcome = await this.db.transaction(async (tx) => {
        const [ambassador] = await tx
          .select()
          .from(ambassadors)
          .where(eq(ambassadors.id, input.ambassadorId))
          .for('share')
        if (!ambassador) return null
        // O alvo do ON CONFLICT é SÓ o UNIQUE parcial (embaixador, público): a corrida de dois
        // painéis abertos vira no-op e o perdedor relê o vencedor. Colisão do código sorteado
        // (UNIQUE do code) continua estourando como 23505 para o serviço re-sortear.
        const [inserted] = await tx
          .insert(codes)
          .values({
            code: input.code,
            ownerKind: 'ambassador',
            ambassadorId: ambassador.id,
            displayName: ambassador.name,
            ownerEmail: ambassador.email,
            audience: input.audience,
            // Embaixador desativado não ganha código ativo por um painel antigo.
            status: ambassador.status === 'active' ? 'active' : 'disabled',
          })
          .onConflictDoNothing({
            target: [codes.ambassadorId, codes.audience],
            where: sql`ambassador_id is not null`,
          })
          .returning()
        return { inserted: inserted ?? null }
      })
    } catch (error) {
      if (isUniqueViolation(error)) {
        // A corrida pode também cair aqui quando os dois sorteiam o MESMO código.
        const raced = await findExisting()
        if (raced) return { kind: 'ok', code: toCode(raced), created: false }
        return { kind: 'code_collision' }
      }
      throw error
    }
    if (!outcome) return null
    if (outcome.inserted) return { kind: 'ok', code: toCode(outcome.inserted), created: true }
    const raced = await findExisting()
    if (!raced) throw new Error('conflito no código do embaixador sem linha existente')
    return { kind: 'ok', code: toCode(raced), created: false }
  }

  async markWelcomeAccepted(id: string, when: Date): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ welcomeAcceptedAt: when })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async insertRedemption(input: {
    benefitContext?: CourseBenefitContext | null
    bonusAmounts?: ReferralBonusAmounts
    codeId: string
    email: string
    audience: GiftAudience
    name: string
    phone: string | null
    sourceSnapshot?: GiftSource
    courseSlug?: string
    attribution?: GiftAttribution | null
    gift?: RedemptionGift
    giftSlot?: string
  }): Promise<{ created: boolean; redemption: RedemptionRecord }> {
    const giftSlot = input.giftSlot ?? MAIN_GIFT_SLOT
    return this.db.transaction(async (tx) => {
      const sameGift = and(
        eq(scholarshipRedemptions.email, input.email),
        eq(scholarshipRedemptions.audience, input.audience),
        eq(scholarshipRedemptions.giftSlot, giftSlot),
      )
      const [previous] = await tx.select().from(scholarshipRedemptions).where(sameGift)
      if (previous) return { created: false, redemption: toRedemption(previous) }
      const [code] = await tx.select().from(codes).where(eq(codes.id, input.codeId))
      if (!code) throw new Error('Código de resgate inexistente')
      if (code.ownerKind === 'benefit') {
        if (!code.benefitId) throw new CourseBenefitUnavailableError()
        const [benefit] = await tx
          .select()
          .from(courseBenefits)
          .where(eq(courseBenefits.id, code.benefitId))
          .for('update')
        if (
          !benefit ||
          benefit.status !== 'active' ||
          code.status !== 'active' ||
          benefit.audience !== input.audience ||
          benefit.courseSlug !== input.benefitContext?.courseSlug ||
          benefit.id !== input.benefitContext?.benefitId ||
          !input.benefitContext.accessSource
        )
          throw new CourseBenefitUnavailableError()
        if (input.gift?.offerId !== benefit.giftOfferId) throw new GiftOfferChangedError()
      }
      let sourceSnapshot = input.sourceSnapshot
      let campaignReferral: CampaignReferralSnapshot | null = null
      let acceptedAt = new Date()
      if (code.ownerKind === 'campaign') {
        if (!code.campaignId) throw new CampaignUnavailableError('draft')
        // Mesma ordem de lock da edição: campanha antes do código. Nenhum S2S na tx.
        const [campaign] = await tx
          .select()
          .from(campaigns)
          .where(eq(campaigns.id, code.campaignId))
          .for('update')
        if (!campaign) throw new CampaignUnavailableError('draft')
        acceptedAt = new Date()
        const state = campaignState(
          { ...campaign, status: campaign.status as 'draft' | 'active' | 'paused' | 'ended' },
          acceptedAt,
        )
        if (state !== 'active') throw new CampaignUnavailableError(state)
        // O público trava fora do rascunho; divergência aqui seria um bug de quem chamou.
        if (campaign.audience !== input.audience)
          throw new Error('público do resgate diverge do público da campanha')
        // A oferta resolvida no catálogo (fora da tx) precisa ser a da campanha. Campanha
        // antiga sem oferta usa a padrão do público (o serviço resolveu por slug).
        if (input.gift && campaign.giftOfferId && campaign.giftOfferId !== input.gift.offerId)
          throw new GiftOfferChangedError()
        if (campaign.ambassadorId) {
          const [beneficiary] = await tx
            .select()
            .from(ambassadors)
            .where(eq(ambassadors.id, campaign.ambassadorId))
            .for('share')
          if (!beneficiary) throw new Error('Beneficiário da campanha inexistente')
          const commissionEnabled = campaign.commissionEnabled && beneficiary.status === 'active'
          campaignReferral = {
            ambassadorId: beneficiary.id,
            ambassadorName: beneficiary.name,
            ambassadorEmail: beneficiary.email,
            commissionEnabled,
            commissionAmountCents: commissionEnabled ? campaign.commissionAmountCents : null,
            commissionAnnualAmountCents: commissionEnabled
              ? campaign.commissionAnnualAmountCents
              : null,
            commissionWindowDays: commissionEnabled ? campaign.commissionWindowDays : null,
          }
        }
        sourceSnapshot = campaignSource({
          ...campaign,
          code: code.code,
          context: campaign.context as 'ad' | 'event' | 'other',
          status: campaign.status as 'draft' | 'active' | 'paused' | 'ended',
        })
      }
      const [inserted] = await tx
        .insert(scholarshipRedemptions)
        .values({
          codeId: input.codeId,
          email: input.email,
          audience: input.audience,
          name: input.name,
          phone: input.phone,
          sourceSnapshot,
          benefitContext: input.benefitContext ?? null,
          campaignReferral,
          bonusAmounts: input.bonusAmounts,
          courseSlug: input.courseSlug,
          attribution: input.attribution,
          createdAt: acceptedAt,
          // Presente por oferta: curso, prazo e Mural vêm da oferta gravada. Sem `gift` (só
          // usos internos/testes), a linha nasce na forma histórica sem prazo.
          accessDurationDays:
            input.gift?.accessPolicy?.mode === 'fixed' &&
            input.gift.accessPolicy.durationUnit === 'months'
              ? monthsSpanDays(acceptedAt, input.gift.accessPolicy.durationValue)
              : (input.gift?.accessDurationDays ?? null),
          giftAccessPolicy: input.gift?.accessPolicy ?? null,
          advertisedDays: input.gift?.advertisedDays ?? null,
          muralVisitorPolicy: input.gift ? 'offer' : null,
          giftOfferId: input.gift?.offerId ?? null,
          giftSlot,
        })
        .onConflictDoNothing({
          target: [
            scholarshipRedemptions.email,
            scholarshipRedemptions.audience,
            scholarshipRedemptions.giftSlot,
          ],
        })
        .returning()
      if (inserted) return { created: true, redemption: toRedemption(inserted) }
      const [existing] = await tx.select().from(scholarshipRedemptions).where(sameGift)
      if (!existing) throw new Error('conflito no insert sem linha existente (corrida de delete?)')
      return { created: false, redemption: toRedemption(existing) }
    })
  }

  async acquireRedemptionLease(
    id: string,
    until: Date,
    now: Date,
  ): Promise<RedemptionRecord | null> {
    const [row] = await this.db
      .update(scholarshipRedemptions)
      .set({
        processingUntil: until,
        attemptCount: sql`${scholarshipRedemptions.attemptCount} + 1`,
        updatedAt: sql`now()`,
      })
      .where(
        and(
          eq(scholarshipRedemptions.id, id),
          sql`${scholarshipRedemptions.status} <> 'completed'`,
          or(
            isNull(scholarshipRedemptions.processingUntil),
            lt(scholarshipRedemptions.processingUntil, now),
          ),
        ),
      )
      .returning()
    return row ? toRedemption(row) : null
  }

  async releaseRedemptionLease(id: string): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ processingUntil: null, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async setRedemptionBuyer(id: string, userId: string, buyerCreated: boolean): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ userId, buyerCreated, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async markCourseGranted(id: string, when: Date): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ grantedAt: when, lastError: null, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async markMuralVisitorGranted(id: string, when: Date): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ muralVisitorGrantedAt: when, lastError: null, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async markRedemptionGranted(id: string, when: Date): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({
        grantedAt: sql`coalesce(${scholarshipRedemptions.grantedAt}, ${when.toISOString()}::timestamptz)`,
        status: 'completed',
        completedAt: when,
        failedReason: null,
        lastError: null,
        updatedAt: sql`now()`,
      })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async markRedemptionFailed(id: string, reason: string, lastError: string | null): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ status: 'failed', failedReason: reason, lastError, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async recordRedemptionError(id: string, lastError: string): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ lastError, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async claimRedemptionWelcome(id: string, when: Date): Promise<boolean> {
    const rows = await this.db
      .update(scholarshipRedemptions)
      .set({ welcomeSentAt: when, updatedAt: sql`now()` })
      .where(and(eq(scholarshipRedemptions.id, id), isNull(scholarshipRedemptions.welcomeSentAt)))
      .returning({ id: scholarshipRedemptions.id })
    return rows.length > 0
  }

  async releaseRedemptionWelcome(id: string): Promise<void> {
    await this.db
      .update(scholarshipRedemptions)
      .set({ welcomeSentAt: null, updatedAt: sql`now()` })
      .where(eq(scholarshipRedemptions.id, id))
  }

  async findRedemptionByEmail(
    email: string,
    audience: GiftAudience,
    giftSlot: string = MAIN_GIFT_SLOT,
  ): Promise<RedemptionRecord | null> {
    const [row] = await this.db
      .select()
      .from(scholarshipRedemptions)
      .where(
        and(
          eq(scholarshipRedemptions.email, email),
          eq(scholarshipRedemptions.audience, audience),
          eq(scholarshipRedemptions.giftSlot, giftSlot),
        ),
      )
      .limit(1)
    return row ? toRedemption(row) : null
  }

  async listRedemptionsByEmail(email: string, audience: GiftAudience): Promise<RedemptionRecord[]> {
    const rows = await this.db
      .select()
      .from(scholarshipRedemptions)
      .where(
        and(eq(scholarshipRedemptions.email, email), eq(scholarshipRedemptions.audience, audience)),
      )
      .orderBy(scholarshipRedemptions.createdAt)
    return rows.map(toRedemption)
  }
  async listRedemptionsByAccount(
    userId: string,
    audience: GiftAudience,
  ): Promise<RedemptionRecord[]> {
    const rows = await this.db
      .select()
      .from(scholarshipRedemptions)
      .where(
        and(
          eq(scholarshipRedemptions.userId, userId),
          eq(scholarshipRedemptions.audience, audience),
        ),
      )
      .orderBy(scholarshipRedemptions.createdAt)
    return rows.map(toRedemption)
  }

  async listRedemptionsByCode(codeId: string, limit: number): Promise<RedemptionRecord[]> {
    const rows = await this.db
      .select()
      .from(scholarshipRedemptions)
      .where(eq(scholarshipRedemptions.codeId, codeId))
      .orderBy(desc(scholarshipRedemptions.createdAt))
      .limit(limit)
    return rows.map(toRedemption)
  }

  // ── Convites ──────────────────────────────────────────────────────────────

  async insertInvite(input: {
    ambassadorId: string
    codeId: string
    inviteeName: string
    inviteeEmail: string
  }): Promise<{ created: boolean; invite: InviteRecord }> {
    const [inserted] = await this.db
      .insert(invites)
      .values({
        ambassadorId: input.ambassadorId,
        codeId: input.codeId,
        inviteeName: input.inviteeName,
        inviteeEmail: input.inviteeEmail,
      })
      .onConflictDoNothing({ target: [invites.ambassadorId, invites.inviteeEmail] })
      .returning()
    if (inserted) return { created: true, invite: toInvite(inserted) }
    const [existing] = await this.db
      .select()
      .from(invites)
      .where(
        and(
          eq(invites.ambassadorId, input.ambassadorId),
          eq(invites.inviteeEmail, input.inviteeEmail),
        ),
      )
      .limit(1)
    if (!existing) throw new Error('conflito no insert sem convite existente')
    return { created: false, invite: toInvite(existing) }
  }

  async countInvitesSince(ambassadorId: string, since: Date): Promise<number> {
    const [row] = await this.db
      .select({ value: count() })
      .from(invites)
      .where(and(eq(invites.ambassadorId, ambassadorId), gte(invites.createdAt, since)))
    return row?.value ?? 0
  }

  async bumpInviteSend(id: string): Promise<number> {
    const [row] = await this.db
      .update(invites)
      .set({ sendCount: sql`${invites.sendCount} + 1` })
      .where(eq(invites.id, id))
      .returning({ sendCount: invites.sendCount })
    if (!row) throw new Error('convite não encontrado')
    return row.sendCount
  }

  async markInviteSent(id: string, when: Date): Promise<void> {
    await this.db.update(invites).set({ status: 'sent', sentAt: when }).where(eq(invites.id, id))
  }

  async markInviteFailed(id: string): Promise<void> {
    await this.db.update(invites).set({ status: 'failed' }).where(eq(invites.id, id))
  }

  // ── Conversões ────────────────────────────────────────────────────────────

  async listRedemptionsWithCodeByEmail(
    email: string,
  ): Promise<{ redemption: RedemptionRecord; code: CodeRecord }[]> {
    // Poucos por e-mail (um presente por público, mais os cursos para pais), do mais antigo ao
    // mais novo: o consumer fica com o primeiro do público, que mantém a atribuição original.
    const rows = await this.db
      .select({ redemption: scholarshipRedemptions, code: codes })
      .from(scholarshipRedemptions)
      .innerJoin(codes, eq(codes.id, scholarshipRedemptions.codeId))
      .where(eq(scholarshipRedemptions.email, email))
      .orderBy(scholarshipRedemptions.createdAt)
    return rows.map((row) => ({
      redemption: toRedemption(row.redemption),
      code: toCode(row.code),
    }))
  }

  async insertConversion(input: {
    redemptionId: string | null
    acquisitionId?: string | null
    subscriberEmail: string
    audience: GiftAudience
    codeId: string
    ambassadorId: string | null
    paymentId: string
    subscriptionId: string | null
    offerSlug: string
    amountCents: bigint
    bonusCents: number
    status: 'pending' | 'self_blocked' | 'unrewarded'
    paidAt: Date
    maturesAt: Date
    accountUserId?: string | null
    personEmails?: readonly string[]
  }): Promise<{ created: boolean }> {
    const { accountUserId = null, personEmails = [], ...values } = input
    const otherEmails = [...new Set(personEmails)].filter((e) => e !== input.subscriberEmail)
    try {
      return await this.db.transaction(async (tx) => {
        // A vaga é da PESSOA no público (uma primeira assinatura), com ou sem resgate: serializa
        // por (e-mail, público) num advisory lock de duas chaves (espaço distinto dos locks de
        // uma chave do sweep e da poda). Com conta, a CONTA trava antes (sempre conta, depois
        // e-mail, uma de cada por transação: sem ciclo): dois pagamentos da mesma conta com
        // e-mails diferentes não passam juntos pela conferência abaixo.
        if (accountUserId)
          await tx.execute(
            sql`select pg_advisory_xact_lock(${CONVERSION_SLOT_LOCK_CLASS}::int, hashtext(${`account:${accountUserId}|${input.audience}`}))`,
          )
        await tx.execute(
          sql`select pg_advisory_xact_lock(${CONVERSION_SLOT_LOCK_CLASS}::int, hashtext(${`${input.subscriberEmail}|${input.audience}`}))`,
        )
        const [seen] = await tx
          .select({ id: conversions.id })
          .from(conversions)
          .where(eq(conversions.paymentId, input.paymentId))
        if (seen) return { created: false }
        // A mesma CONTA com outro e-mail de cobrança já tem a primeira assinatura no público.
        if (otherEmails.length > 0) {
          const [sibling] = await tx
            .select({ id: conversions.id })
            .from(conversions)
            .where(
              and(
                inArray(conversions.subscriberEmail, otherEmails),
                eq(conversions.audience, input.audience),
                sql`${conversions.status} not in ('canceled', 'superseded')`,
              ),
            )
            .limit(1)
          if (sibling) return { created: false }
        }
        // Conversões anteriores à 0013 não têm `subscriber_email` (o backfill preenche): a vaga
        // também é ocupada pela do mesmo resgate.
        const [current] = await tx
          .select()
          .from(conversions)
          .where(
            and(
              or(
                and(
                  eq(conversions.subscriberEmail, input.subscriberEmail),
                  eq(conversions.audience, input.audience),
                ),
                input.redemptionId ? eq(conversions.redemptionId, input.redemptionId) : undefined,
              ),
              sql`${conversions.status} not in ('canceled', 'superseded')`,
            ),
          )
          .for('update')
        if (current) {
          // Um webhook tardio sem comissão não pode ocupar a vaga de uma compra
          // anterior elegível. Bônus já prometidos/pagos nunca são substituídos.
          if (
            !(
              current.status === 'unrewarded' &&
              input.status === 'pending' &&
              input.bonusCents > 0 &&
              input.paidAt < current.paidAt
            )
          )
            return { created: false }
          await tx
            .update(conversions)
            .set({ status: 'superseded', updatedAt: sql`now()` })
            .where(eq(conversions.id, current.id))
        }
        // Qualquer conflito aborta também a substituição acima: nunca liberar a
        // vaga se o paymentId já foi atribuído por outra transação.
        await tx
          .insert(conversions)
          .values({ ...values, acquisitionId: input.acquisitionId ?? null })
        return { created: true }
      })
    } catch (error) {
      if (isUniqueViolation(error)) return { created: false }
      throw error
    }
  }

  async cancelPendingConversionByPayment(
    paymentId: string,
  ): Promise<
    { kind: 'canceled' } | { kind: 'not_found' } | { kind: 'not_pending'; status: ConversionStatus }
  > {
    const rows = await this.db
      .update(conversions)
      .set({ status: 'canceled', updatedAt: sql`now()` })
      .where(
        and(
          eq(conversions.paymentId, paymentId),
          inArray(conversions.status, ['pending', 'unrewarded', 'self_blocked', 'superseded']),
        ),
      )
      .returning({ id: conversions.id })
    if (rows.length > 0) return { kind: 'canceled' }
    // O STATUS decide o desfecho: canceled é idempotente;
    // eligible/paid viram alerta de "estorno após bônus".
    const [existing] = await this.db
      .select({ status: conversions.status })
      .from(conversions)
      .where(eq(conversions.paymentId, paymentId))
      .limit(1)
    if (!existing) return { kind: 'not_found' }
    return { kind: 'not_pending', status: existing.status as ConversionStatus }
  }

  async reducePendingConversionBonusByPayment(
    paymentId: string,
    amounts: { paidCents: bigint; refundedCents: bigint },
  ): Promise<
    | { kind: 'reduced'; fromCents: number; toCents: number }
    | { kind: 'unchanged' }
    | { kind: 'not_found' }
    | { kind: 'not_pending'; status: ConversionStatus; bonusCents: number }
  > {
    // A linha travada decide sob a mesma transação: a maturação (pending → eligible) ou outra
    // devolução esperam, e o bônus só desce a partir do combinado.
    return await this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          id: conversions.id,
          status: conversions.status,
          bonusCents: conversions.bonusCents,
          bonusBeforeRefundCents: conversions.bonusBeforeRefundCents,
        })
        .from(conversions)
        .where(eq(conversions.paymentId, paymentId))
        .for('update')
        .limit(1)
      if (!row) return { kind: 'not_found' as const }
      if (row.status !== 'pending')
        return {
          kind: 'not_pending' as const,
          status: row.status as ConversionStatus,
          bonusCents: row.bonusCents,
        }
      const agreedCents = row.bonusBeforeRefundCents ?? row.bonusCents
      const toCents = bonusAfterPartialRefundCents({ agreedCents, ...amounts })
      if (toCents >= row.bonusCents) return { kind: 'unchanged' as const }
      await tx
        .update(conversions)
        .set({ bonusCents: toCents, bonusBeforeRefundCents: agreedCents, updatedAt: sql`now()` })
        .where(eq(conversions.id, row.id))
      return { kind: 'reduced' as const, fromCents: row.bonusCents, toCents }
    })
  }

  async matureConversions(now: Date, limit: number): Promise<number> {
    // Transação COM advisory xact-lock: o lock e o UPDATE precisam viver na
    // MESMA conexão (lock fora da tx do trabalho não guardaria nada) — uma
    // réplica por ciclo; as demais devolvem 0 sem esperar.
    return await this.db.transaction(async (tx) => {
      const [row] = await tx.execute<{ locked: boolean }>(
        sql`select pg_try_advisory_xact_lock(${CONVERSION_SWEEP_LOCK_KEY}::bigint) as locked`,
      )
      if (!row?.locked) return 0
      const rows = await tx
        .update(conversions)
        .set({ status: 'eligible', eligibleAt: now, updatedAt: sql`now()` })
        .where(
          and(
            eq(conversions.status, 'pending'),
            lte(conversions.maturesAt, now),
            inArray(
              conversions.id,
              tx
                .select({ id: conversions.id })
                .from(conversions)
                .where(and(eq(conversions.status, 'pending'), lte(conversions.maturesAt, now)))
                .limit(limit),
            ),
          ),
        )
        .returning({ id: conversions.id })
      return rows.length
    })
  }

  async listConversionsToNotify(limit: number): Promise<ConversionToNotify[]> {
    // SÓ embaixador ATIVO: a capability-page de desativado responde 404, e um
    // e-mail "seu bônus liberou" com link morto queimaria a notificação
    // (mark-after-send) sem o embaixador nunca a ver. Desativado fica sem
    // aviso; reativou → o próximo ciclo envia. Linhas SEM embaixador (código
    // de conta, fase futura) seguem vindo — o serviço as marca notificadas.
    const rows = await this.db
      .select({
        id: conversions.id,
        bonusCents: conversions.bonusCents,
        ambassadorId: conversions.ambassadorId,
      })
      .from(conversions)
      .leftJoin(ambassadors, eq(ambassadors.id, conversions.ambassadorId))
      .where(
        and(
          eq(conversions.status, 'eligible'),
          isNull(conversions.notifiedAt),
          or(isNull(conversions.ambassadorId), eq(ambassadors.status, 'active')),
        ),
      )
      .orderBy(conversions.eligibleAt)
      .limit(limit)
    return rows
  }

  async markConversionNotified(id: string, when: Date): Promise<void> {
    await this.db
      .update(conversions)
      .set({ notifiedAt: when, updatedAt: sql`now()` })
      .where(eq(conversions.id, id))
  }

  async listConversions(opts: {
    audience?: GiftAudience
    status?: ConversionStatus
    limit: number
    offset: number
  }): Promise<{ items: ConversionListItem[]; total: number }> {
    const where = and(
      // Campanhas sem comissão ficam no relatório da ação; com valor, entram no controle Pix.
      sql`(${codes.ownerKind} <> 'campaign' or ${conversions.bonusCents} > 0)`,
      opts.audience ? eq(codes.audience, opts.audience) : undefined,
      opts.status ? eq(conversions.status, opts.status) : undefined,
    )
    const [rows, [{ value: total } = { value: 0 }]] = await Promise.all([
      this.db
        .select({
          conversion: conversions,
          ambassadorName: ambassadors.name,
          ambassadorEmail: ambassadors.email,
          ambassadorPixKey: ambassadors.pixKey,
          redemptionName: scholarshipRedemptions.name,
          redemptionEmail: scholarshipRedemptions.email,
        })
        .from(conversions)
        .leftJoin(ambassadors, eq(ambassadors.id, conversions.ambassadorId))
        .innerJoin(codes, eq(codes.id, conversions.codeId))
        // Venda pelo link não tem resgate: LEFT join (e o total, sem o join, bate com os itens).
        .leftJoin(scholarshipRedemptions, eq(scholarshipRedemptions.id, conversions.redemptionId))
        .where(where)
        .orderBy(desc(conversions.paidAt))
        .limit(opts.limit)
        .offset(opts.offset),
      this.db
        .select({ value: count() })
        .from(conversions)
        .innerJoin(codes, eq(codes.id, conversions.codeId))
        .where(where),
    ])
    return {
      items: rows.map((r) => ({
        ...toConversion(r.conversion),
        ambassadorName: r.ambassadorName,
        ambassadorEmail: r.ambassadorEmail,
        ambassadorPixKey: r.ambassadorPixKey,
        redemptionName: r.redemptionName,
        redemptionEmail: r.redemptionEmail ?? r.conversion.subscriberEmail ?? '',
      })),
      total,
    }
  }

  async markConversionPaid(id: string, by: string, note: string | null): Promise<boolean> {
    const rows = await this.db
      .update(conversions)
      .set({
        status: 'paid',
        paidMarkedAt: sql`now()`,
        paidMarkedBy: by,
        ...(note !== null ? { note } : {}),
        updatedAt: sql`now()`,
      })
      .where(and(eq(conversions.id, id), eq(conversions.status, 'eligible')))
      .returning({ id: conversions.id })
    return rows.length > 0
  }

  async setConversionMaturesNow(id: string): Promise<boolean> {
    const rows = await this.db
      .update(conversions)
      .set({ maturesAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(conversions.id, id), eq(conversions.status, 'pending')))
      .returning({ id: conversions.id })
    return rows.length > 0
  }

  async listConversionsByCode(codeId: string, limit: number): Promise<ConversionRecord[]> {
    const rows = await this.db
      .select()
      .from(conversions)
      .where(eq(conversions.codeId, codeId))
      .orderBy(desc(conversions.createdAt))
      .limit(limit)
    return rows.map(toConversion)
  }

  // ── Métricas ──────────────────────────────────────────────────────────────

  async countRedemptionsByStatus(): Promise<Record<string, number>> {
    const rows = await this.db
      .select({ status: scholarshipRedemptions.status, value: count() })
      .from(scholarshipRedemptions)
      .groupBy(scholarshipRedemptions.status)
    const out: Record<string, number> = {}
    for (const r of rows) out[r.status] = r.value
    return out
  }
}
