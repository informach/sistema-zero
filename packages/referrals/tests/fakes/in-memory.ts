import { randomUUID } from 'node:crypto'
import type {
  GiftAttribution,
  GiftAudience,
  GiftSource,
  ReferralBonusAmounts,
} from '@sistemazero/core/referrals'
import type { AcquisitionRecord } from '../../src/domain/acquisition'
import { monthsSpanDays } from '../../src/domain/gift-policy'
import { bonusAfterPartialRefundCents } from '../../src/domain/partial-refund-bonus'
import type {
  EnsureBuyerInput,
  GatewayResult,
  GrantManualCourseInput,
  GrantManualOfferInput,
  GrantMuralVisitorInput,
  ReferralsGateway,
  SendEmailInput,
} from '../../src/domain/ports/gateway.port'
import type { GiftOffer, GiftOfferCatalog } from '../../src/domain/ports/gift-offer-catalog.port'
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
  RedemptionGift,
  RedemptionRecord,
  ReferralRepository,
} from '../../src/domain/ports/referral-repository.port'
import { AMBASSADOR_VISIBLE_CONVERSION_STATUSES } from '../../src/domain/ports/referral-repository.port'

/** Repo em memória — espelho fiel das regras do Drizzle (single-thread). */
export class InMemoryReferralRepository implements ReferralRepository {
  ambassadors: (AmbassadorRecord & { updatedAt: Date })[] = []
  codes: (CodeRecord & { createdAt: Date })[] = []
  redemptions: RedemptionRecord[] = []
  invites: InviteRecord[] = []
  conversions: ConversionRecord[] = []
  /** Aquisições com origem (0013), compartilhadas com o `InMemoryAcquisitionRepository`. */
  acquisitions: AcquisitionRecord[] = []
  /** Força UMA colisão de código no próximo createAmbassadorWithCode. */
  failNextCodeInsert = false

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
    if (this.ambassadors.some((a) => a.email === input.email)) return { kind: 'email_exists' }
    if (
      input.accountUserId &&
      this.ambassadors.some((a) => a.accountUserId === input.accountUserId)
    ) {
      // Espelha a UNIQUE parcial `ambassadors_account_uq` do Drizzle.
      return { kind: 'account_exists' }
    }
    if (this.failNextCodeInsert || this.codes.some((c) => c.code === input.code)) {
      this.failNextCodeInsert = false
      return { kind: 'code_collision' }
    }
    const ambassador: AmbassadorRecord & { updatedAt: Date } = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      pageToken: input.pageToken,
      accountUserId: input.accountUserId ?? null,
      pixKey: null,
      status: 'active',
      linkEmailCount: 0,
      linkEmailSentAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const code: CodeRecord & { createdAt: Date } = {
      id: randomUUID(),
      code: input.code,
      ownerKind: 'ambassador',
      ambassadorId: ambassador.id,
      accountUserId: null,
      displayName: ambassador.name,
      ownerEmail: ambassador.email,
      status: 'active',
      audience: 'kids',
      createdAt: new Date(),
    }
    this.ambassadors.push(ambassador)
    this.codes.push(code)
    return { kind: 'created', ambassador, code }
  }

  async listAmbassadors(opts: {
    audience?: GiftAudience
    q?: string
    limit: number
    offset: number
  }): Promise<{ items: AmbassadorListItem[]; total: number }> {
    const q = opts.q?.trim().toLowerCase()
    const filtered = this.ambassadors.filter(
      (a) => !q || a.name.toLowerCase().includes(q) || a.email.includes(q),
    )
    const items = filtered
      .slice()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(opts.offset, opts.offset + opts.limit)
      .map((a) => {
        const code = this.codes.find(
          (c) => c.ambassadorId === a.id && c.audience === (opts.audience ?? 'kids'),
        )
        return {
          id: a.id,
          name: a.name,
          email: a.email,
          code: code?.code ?? '',
          status: a.status,
          redemptionsCompleted: this.redemptions.filter(
            (r) =>
              r.status === 'completed' &&
              this.codes.some(
                (c) =>
                  c.id === r.codeId &&
                  (r.campaignReferral?.ambassadorId === a.id || c.ambassadorId === a.id) &&
                  (!opts.audience || c.audience === opts.audience),
              ),
          ).length,
          invitesSent: this.invites.filter(
            (i) =>
              i.ambassadorId === a.id &&
              i.status === 'sent' &&
              (!opts.audience ||
                this.codes.some((c) => c.id === i.codeId && c.audience === opts.audience)),
          ).length,
          linkEmailSentAt: a.linkEmailSentAt,
          createdAt: a.createdAt,
        }
      })
    return { items, total: filtered.length }
  }

  async findAmbassadorById(
    id: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const a = this.ambassadors.find((x) => x.id === id)
    if (!a) return null
    return { ...a, code: this.kidsCodeOf(id)?.code ?? null }
  }

  async findAmbassadorByToken(
    token: string,
  ): Promise<(AmbassadorRecord & { code: string | null; stats: AmbassadorStats }) | null> {
    const a = this.ambassadors.find((x) => x.pageToken === token)
    if (!a) return null
    const code = this.kidsCodeOf(a.id)
    return {
      ...a,
      code: code?.code ?? null,
      stats: {
        redemptionsCompleted: this.completedForAmbassador(a.id),
        invitesSent: this.invites.filter((i) => i.ambassadorId === a.id && i.status === 'sent')
          .length,
      },
    }
  }

  async bumpLinkEmail(id: string): Promise<number> {
    const a = this.ambassadors.find((x) => x.id === id)
    if (!a) throw new Error('embaixador não encontrado')
    a.linkEmailCount += 1
    return a.linkEmailCount
  }

  async markLinkEmailSent(id: string, when: Date): Promise<void> {
    const a = this.ambassadors.find((x) => x.id === id)
    if (a) a.linkEmailSentAt = when
  }

  async setAmbassadorStatus(id: string, status: AmbassadorStatus): Promise<boolean> {
    const a = this.ambassadors.find((x) => x.id === id)
    if (!a) return false
    a.status = status
    return true
  }

  async rotatePageToken(id: string, pageToken: string): Promise<boolean> {
    const a = this.ambassadors.find((x) => x.id === id)
    if (!a) return false
    a.pageToken = pageToken
    return true
  }

  async setAmbassadorCodeStatus(
    ambassadorId: string,
    status: 'active' | 'disabled',
  ): Promise<void> {
    for (const c of this.codes) if (c.ambassadorId === ambassadorId) c.status = status
  }

  async updateAmbassador(
    id: string,
    patch: { status?: AmbassadorStatus; pageToken?: string },
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const a = this.ambassadors.find((x) => x.id === id)
    if (!a) return null
    if (patch.status !== undefined) {
      a.status = patch.status
      await this.setAmbassadorCodeStatus(id, patch.status)
    }
    if (patch.pageToken !== undefined) a.pageToken = patch.pageToken
    a.updatedAt = new Date()
    return { ...a, code: this.kidsCodeOf(id)?.code ?? null }
  }

  async findCodeByCode(code: string): Promise<CodeRecord | null> {
    return this.codes.find((c) => c.code === code) ?? null
  }

  /** O `code` das leituras de embaixador é o Kids (espelha o JOIN filtrado do Drizzle). */
  kidsCodeOf(ambassadorId: string) {
    return this.codes.find((c) => c.ambassadorId === ambassadorId && c.audience === 'kids')
  }

  private completedForAmbassador(ambassadorId: string): number {
    const codeIds = new Set(
      this.codes.filter((c) => c.ambassadorId === ambassadorId).map((c) => c.id),
    )
    return this.redemptions.filter(
      (r) =>
        (r.campaignReferral?.ambassadorId === ambassadorId || codeIds.has(r.codeId)) &&
        r.status === 'completed',
    ).length
  }

  async listRedemptionsByAmbassador(ambassadorId: string, audience?: GiftAudience) {
    return this.redemptions
      .filter(
        (r) =>
          (!audience || r.audience === audience) &&
          (r.campaignReferral?.ambassadorId === ambassadorId ||
            this.codes.some((c) => c.id === r.codeId && c.ambassadorId === ambassadorId)),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 200)
  }

  async listConversionsBySubscribers(emails: string[]): Promise<ConversionRecord[]> {
    return this.conversions
      .filter((c) => c.subscriberEmail !== null && emails.includes(c.subscriberEmail))
      .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime())
  }

  async listConversionsByRedemptions(redemptionIds: string[]) {
    return this.conversions
      .filter((c) => c.redemptionId !== null && redemptionIds.includes(c.redemptionId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async listCodesByAmbassador(ambassadorId: string): Promise<CodeRecord[]> {
    return this.codes.filter((c) => c.ambassadorId === ambassadorId)
  }

  /** Força UMA colisão de código no próximo ensureAmbassadorCode. */
  failNextEnsureCode = false

  async ensureAmbassadorCode(input: {
    ambassadorId: string
    audience: GiftAudience
    code: string
  }): Promise<
    { kind: 'ok'; code: CodeRecord; created: boolean } | { kind: 'code_collision' } | null
  > {
    const existing = this.codes.find(
      (c) => c.ambassadorId === input.ambassadorId && c.audience === input.audience,
    )
    if (existing) return { kind: 'ok', code: existing, created: false }
    const ambassador = this.ambassadors.find((a) => a.id === input.ambassadorId)
    if (!ambassador) return null
    if (this.failNextEnsureCode || this.codes.some((c) => c.code === input.code)) {
      this.failNextEnsureCode = false
      return { kind: 'code_collision' }
    }
    const code: CodeRecord & { createdAt: Date } = {
      id: randomUUID(),
      code: input.code,
      ownerKind: 'ambassador',
      ambassadorId: ambassador.id,
      accountUserId: null,
      displayName: ambassador.name,
      ownerEmail: ambassador.email,
      status: ambassador.status === 'active' ? 'active' : 'disabled',
      audience: input.audience,
      createdAt: new Date(),
    }
    this.codes.push(code)
    return { kind: 'ok', code, created: true }
  }

  async findAmbassadorByAccount(
    accountUserId: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const a = this.ambassadors.find((x) => x.accountUserId === accountUserId)
    if (!a) return null
    return { ...a, code: this.kidsCodeOf(a.id)?.code ?? null }
  }

  async findAmbassadorByEmail(
    email: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null> {
    const a = this.ambassadors.find((x) => x.email === email)
    if (!a) return null
    return { ...a, code: this.kidsCodeOf(a.id)?.code ?? null }
  }

  async setAmbassadorPixByToken(pageToken: string, pixKey: string): Promise<boolean> {
    const a = this.ambassadors.find((x) => x.pageToken === pageToken && x.status === 'active')
    if (!a) return false
    a.pixKey = pixKey
    return true
  }

  async countConversionsForAmbassador(ambassadorId: string): Promise<Record<string, number>> {
    const out: Record<string, number> = {}
    for (const c of this.conversions) {
      if (c.ambassadorId === ambassadorId) out[c.status] = (out[c.status] ?? 0) + 1
    }
    return out
  }

  async getAmbassadorStats(ambassadorId: string): Promise<AmbassadorStats> {
    const codeIds = new Set(
      this.codes.filter((c) => c.ambassadorId === ambassadorId).map((c) => c.id),
    )
    return {
      redemptionsCompleted: this.redemptions.filter(
        (r) => codeIds.has(r.codeId) && r.status === 'completed',
      ).length,
      invitesSent: this.invites.filter(
        (i) => i.ambassadorId === ambassadorId && i.status === 'sent',
      ).length,
    }
  }

  async listAmbassadorVisibleConversions(
    ambassadorId: string,
    limit: number,
  ): Promise<ConversionRecord[]> {
    const visible: readonly string[] = AMBASSADOR_VISIBLE_CONVERSION_STATUSES
    return this.conversions
      .filter((c) => c.ambassadorId === ambassadorId && visible.includes(c.status))
      .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime())
      .slice(0, limit)
  }

  async insertRedemption(input: {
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
    // Espelha o UNIQUE (email, audience, gift_slot).
    const giftSlot = input.giftSlot ?? 'main'
    const existing = this.redemptions.find(
      (r) =>
        r.email === input.email &&
        r.audience === input.audience &&
        (r.giftSlot ?? 'main') === giftSlot,
    )
    if (existing) return { created: false, redemption: existing }
    const acceptedAt = new Date()
    const redemption: RedemptionRecord = {
      id: randomUUID(),
      codeId: input.codeId,
      email: input.email,
      audience: input.audience,
      name: input.name,
      phone: input.phone,
      sourceSnapshot: input.sourceSnapshot,
      bonusAmounts: input.bonusAmounts ? { ...input.bonusAmounts } : undefined,
      courseSlug: input.courseSlug,
      attribution: input.attribution,
      userId: null,
      buyerCreated: null,
      grantedAt: null,
      welcomeSentAt: null,
      welcomeAcceptedAt: null,
      status: 'pending',
      failedReason: null,
      lastError: null,
      attemptCount: 0,
      completedAt: null,
      // Com `gift` (o serviço, desde 15/11/2026): presente por oferta. Sem ele, a linha nasce
      // na forma ANTIGA (`trial` de sete dias), para semear resgates antigos em andamento.
      accessDurationDays:
        input.gift?.accessPolicy?.mode === 'fixed' &&
        input.gift.accessPolicy.durationUnit === 'months'
          ? monthsSpanDays(acceptedAt, input.gift.accessPolicy.durationValue)
          : input.gift
            ? input.gift.accessDurationDays
            : 7,
      giftAccessPolicy: input.gift?.accessPolicy ?? null,
      advertisedDays: input.gift?.advertisedDays ?? null,
      muralVisitorPolicy: input.gift ? 'offer' : 'trial',
      muralVisitorGrantedAt: null,
      giftOfferId: input.gift?.offerId ?? null,
      giftSlot,
      createdAt: acceptedAt,
    }
    this.redemptions.push(redemption)
    return { created: true, redemption }
  }

  async findCodeById(id: string): Promise<CodeRecord | null> {
    return this.codes.find((code) => code.id === id) ?? null
  }

  async markWelcomeAccepted(id: string, when: Date): Promise<void> {
    const redemption = this.redemptions.find((item) => item.id === id)
    if (redemption) redemption.welcomeAcceptedAt = when
  }

  async acquireRedemptionLease(
    id: string,
    until: Date,
    now: Date,
  ): Promise<RedemptionRecord | null> {
    const r = this.redemptions.find((x) => x.id === id)
    if (!r || r.status === 'completed') return null
    const held = (r as { processingUntil?: Date | null }).processingUntil
    if (held && held > now) return null
    ;(r as { processingUntil?: Date | null }).processingUntil = until
    r.attemptCount += 1
    return r
  }

  async releaseRedemptionLease(id: string): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) (r as { processingUntil?: Date | null }).processingUntil = null
  }

  async setRedemptionBuyer(id: string, userId: string, buyerCreated: boolean): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) {
      r.userId = userId
      r.buyerCreated = buyerCreated
    }
  }

  async markRedemptionGranted(id: string, when: Date): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) {
      r.grantedAt ??= when
      r.status = 'completed'
      r.completedAt = when
      r.failedReason = null
      r.lastError = null
    }
  }

  async markCourseGranted(id: string, when: Date): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) r.grantedAt = when
  }

  async markMuralVisitorGranted(id: string, when: Date): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) r.muralVisitorGrantedAt = when
  }

  async markRedemptionFailed(id: string, reason: string, lastError: string | null): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) {
      r.status = 'failed'
      r.failedReason = reason
      r.lastError = lastError
    }
  }

  async recordRedemptionError(id: string, lastError: string): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) r.lastError = lastError
  }

  async claimRedemptionWelcome(id: string, when: Date): Promise<boolean> {
    const r = this.redemptions.find((x) => x.id === id)
    if (!r || r.welcomeSentAt) return false
    r.welcomeSentAt = when
    return true
  }

  async releaseRedemptionWelcome(id: string): Promise<void> {
    const r = this.redemptions.find((x) => x.id === id)
    if (r) r.welcomeSentAt = null
  }

  async findRedemptionByEmail(
    email: string,
    audience: GiftAudience,
    giftSlot = 'main',
  ): Promise<RedemptionRecord | null> {
    return (
      this.redemptions.find(
        (r) => r.email === email && r.audience === audience && (r.giftSlot ?? 'main') === giftSlot,
      ) ?? null
    )
  }

  async listRedemptionsByEmail(email: string, audience: GiftAudience): Promise<RedemptionRecord[]> {
    return this.redemptions
      .filter((r) => r.email === email && r.audience === audience)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  }
  async listRedemptionsByAccount(
    userId: string,
    audience: GiftAudience,
  ): Promise<RedemptionRecord[]> {
    return this.redemptions.filter((r) => r.userId === userId && r.audience === audience)
  }

  async listRedemptionsByCode(codeId: string, limit: number): Promise<RedemptionRecord[]> {
    return this.redemptions
      .filter((r) => r.codeId === codeId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
  }

  async insertInvite(input: {
    ambassadorId: string
    codeId: string
    inviteeName: string
    inviteeEmail: string
  }): Promise<{ created: boolean; invite: InviteRecord }> {
    const existing = this.invites.find(
      (i) => i.ambassadorId === input.ambassadorId && i.inviteeEmail === input.inviteeEmail,
    )
    if (existing) return { created: false, invite: existing }
    const invite: InviteRecord = {
      id: randomUUID(),
      ambassadorId: input.ambassadorId,
      codeId: input.codeId,
      inviteeName: input.inviteeName,
      inviteeEmail: input.inviteeEmail,
      status: 'pending',
      sendCount: 0,
      sentAt: null,
      createdAt: new Date(),
    }
    this.invites.push(invite)
    return { created: true, invite }
  }

  async countInvitesSince(ambassadorId: string, since: Date): Promise<number> {
    return this.invites.filter((i) => i.ambassadorId === ambassadorId && i.createdAt >= since)
      .length
  }

  async bumpInviteSend(id: string): Promise<number> {
    const i = this.invites.find((x) => x.id === id)
    if (!i) throw new Error('convite não encontrado')
    i.sendCount += 1
    return i.sendCount
  }

  async markInviteSent(id: string, when: Date): Promise<void> {
    const i = this.invites.find((x) => x.id === id)
    if (i) {
      i.status = 'sent'
      i.sentAt = when
    }
  }

  async markInviteFailed(id: string): Promise<void> {
    const i = this.invites.find((x) => x.id === id)
    if (i) i.status = 'failed'
  }

  async countRedemptionsByStatus(): Promise<Record<string, number>> {
    const out: Record<string, number> = {}
    for (const r of this.redemptions) out[r.status] = (out[r.status] ?? 0) + 1
    return out
  }

  // ── Conversões ────────────────────────────────────────────────────────────

  async listRedemptionsWithCodeByEmail(
    email: string,
  ): Promise<{ redemption: RedemptionRecord; code: CodeRecord }[]> {
    return this.redemptions
      .filter((r) => r.email === email)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .flatMap((redemption) => {
        const code = this.codes.find((c) => c.id === redemption.codeId)
        return code ? [{ redemption, code }] : []
      })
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
    bonusBeforeRefundCents?: number | null
    status: 'pending' | 'self_blocked' | 'unrewarded'
    paidAt: Date
    maturesAt: Date
    accountUserId?: string | null
    personEmails?: readonly string[]
  }): Promise<{ created: boolean }> {
    const { accountUserId: _account, personEmails = [], ...values } = input
    if (this.conversions.some((c) => c.paymentId === input.paymentId)) return { created: false }
    const others = new Set(personEmails.filter((e) => e !== input.subscriberEmail))
    if (
      this.conversions.some(
        (c) =>
          c.subscriberEmail !== null &&
          others.has(c.subscriberEmail) &&
          c.audience === input.audience &&
          c.status !== 'canceled' &&
          c.status !== 'superseded',
      )
    )
      return { created: false }
    // A vaga é da pessoa no público (e, nas conversões antigas sem e-mail, a do resgate).
    const current = this.conversions.find(
      (c) =>
        ((c.subscriberEmail === input.subscriberEmail && c.audience === input.audience) ||
          (input.redemptionId !== null && c.redemptionId === input.redemptionId)) &&
        c.status !== 'canceled' &&
        c.status !== 'superseded',
    )
    if (current) {
      if (
        !(
          current.status === 'unrewarded' &&
          input.status === 'pending' &&
          input.bonusCents > 0 &&
          input.paidAt < current.paidAt
        )
      )
        return { created: false }
      current.status = 'superseded'
    }
    this.conversions.push({
      id: randomUUID(),
      ...values,
      acquisitionId: input.acquisitionId ?? null,
      bonusBeforeRefundCents: input.bonusBeforeRefundCents ?? null,
      eligibleAt: null,
      notifiedAt: null,
      paidMarkedAt: null,
      paidMarkedBy: null,
      note: null,
      createdAt: new Date(),
    })
    return { created: true }
  }

  async cancelPendingConversionByPayment(
    paymentId: string,
  ): Promise<
    { kind: 'canceled' } | { kind: 'not_found' } | { kind: 'not_pending'; status: ConversionStatus }
  > {
    const c = this.conversions.find((x) => x.paymentId === paymentId)
    if (!c) return { kind: 'not_found' }
    if (!['pending', 'unrewarded', 'self_blocked', 'superseded'].includes(c.status))
      return { kind: 'not_pending', status: c.status }
    c.status = 'canceled'
    return { kind: 'canceled' }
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
    const c = this.conversions.find((x) => x.paymentId === paymentId)
    if (!c) return { kind: 'not_found' }
    if (c.status !== 'pending')
      return { kind: 'not_pending', status: c.status, bonusCents: c.bonusCents }
    const agreedCents = c.bonusBeforeRefundCents ?? c.bonusCents
    const toCents = bonusAfterPartialRefundCents({ agreedCents, ...amounts })
    if (toCents >= c.bonusCents) return { kind: 'unchanged' }
    const fromCents = c.bonusCents
    c.bonusBeforeRefundCents = agreedCents
    c.bonusCents = toCents
    return { kind: 'reduced', fromCents, toCents }
  }

  async matureConversions(now: Date, limit: number): Promise<number> {
    let matured = 0
    for (const c of this.conversions) {
      if (matured >= limit) break
      if (c.status === 'pending' && c.maturesAt <= now) {
        c.status = 'eligible'
        c.eligibleAt = now
        matured++
      }
    }
    return matured
  }

  async listConversionsToNotify(limit: number): Promise<ConversionToNotify[]> {
    // Espelha o Drizzle: embaixador DESATIVADO fica fora (página 404aria o
    // link do e-mail); linha sem embaixador segue vindo (o serviço marca).
    return this.conversions
      .filter((c) => {
        if (c.status !== 'eligible' || c.notifiedAt) return false
        if (!c.ambassadorId) return true
        const a = this.ambassadors.find((x) => x.id === c.ambassadorId)
        return a?.status === 'active'
      })
      .slice(0, limit)
      .map((c) => ({ id: c.id, bonusCents: c.bonusCents, ambassadorId: c.ambassadorId }))
  }

  async markConversionNotified(id: string, when: Date): Promise<void> {
    const c = this.conversions.find((x) => x.id === id)
    if (c) c.notifiedAt = when
  }

  async listConversions(opts: {
    audience?: GiftAudience
    status?: ConversionStatus
    limit: number
    offset: number
  }): Promise<{ items: ConversionListItem[]; total: number }> {
    const filtered = this.conversions.filter(
      (c) =>
        (this.codes.find((code) => code.id === c.codeId)?.ownerKind !== 'campaign' ||
          c.bonusCents > 0) &&
        (!opts.audience ||
          this.codes.find((code) => code.id === c.codeId)?.audience === opts.audience) &&
        (!opts.status || c.status === opts.status),
    )
    const items = filtered
      .slice()
      .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime())
      .slice(opts.offset, opts.offset + opts.limit)
      .map((c) => {
        const a = this.ambassadors.find((x) => x.id === c.ambassadorId)
        const r = this.redemptions.find((x) => x.id === c.redemptionId)
        return {
          ...c,
          ambassadorName: a?.name ?? null,
          ambassadorEmail: a?.email ?? null,
          ambassadorPixKey: a?.pixKey ?? null,
          redemptionName: r?.name ?? null,
          redemptionEmail: r?.email ?? c.subscriberEmail ?? '',
        }
      })
    return { items, total: filtered.length }
  }

  async markConversionPaid(id: string, by: string, note: string | null): Promise<boolean> {
    const c = this.conversions.find((x) => x.id === id)
    if (c?.status !== 'eligible') return false
    c.status = 'paid'
    c.paidMarkedAt = new Date()
    c.paidMarkedBy = by
    if (note !== null) c.note = note
    return true
  }

  async setConversionMaturesNow(id: string): Promise<boolean> {
    const c = this.conversions.find((x) => x.id === id)
    if (c?.status !== 'pending') return false
    c.maturesAt = new Date()
    return true
  }

  async listConversionsByCode(codeId: string, limit: number): Promise<ConversionRecord[]> {
    return this.conversions
      .filter((c) => c.codeId === codeId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
  }
}

export interface RecordedCall {
  kind:
    | 'getGiftAvailability'
    | 'ensureBuyer'
    | 'createPasswordToken'
    | 'grantManualOffer'
    | 'grantManualCourse'
    | 'grantMuralVisitor'
    | 'grantMuralTrial'
    | 'sendEmail'
  input: unknown
  idempotencyKey?: string
}

/** Gateway fake: respostas configuráveis por chamada + gravação p/ asserts. */
export class FakeReferralsGateway implements ReferralsGateway {
  calls: RecordedCall[] = []
  availabilityResult: GatewayResult = {
    status: 200,
    body: { available: true, title: 'Cadê Todo Mundo?', learner: 'child' },
  }
  ensureBuyerResult: GatewayResult = { status: 201, body: { userId: randomUUID(), created: true } }
  passwordTokenResult: GatewayResult = {
    status: 201,
    body: { token: 'tok-abc', expiresAt: new Date(Date.now() + 14 * 86_400_000).toISOString() },
  }
  grantResult: GatewayResult = { status: 200, body: { ok: true, granted: 1 } }
  /** Resposta do grant por oferta; null = a mesma do `grantResult` (o "grant" do presente). */
  offerGrantResult: GatewayResult | null = null
  muralVisitorResult: GatewayResult = { status: 200, body: { ok: true, granted: 1 } }
  muralTrialResult: GatewayResult = { status: 200, body: { ok: true, granted: 2 } }
  sendEmailResult: GatewayResult = { status: 202, body: {} }

  async getGiftAvailability(courseRef: string, audience?: GiftAudience): Promise<GatewayResult> {
    this.calls.push({
      kind: 'getGiftAvailability',
      input: audience ? { courseRef, audience } : { courseRef },
    })
    return this.availabilityResult
  }

  async ensureBuyer(input: EnsureBuyerInput): Promise<GatewayResult> {
    this.calls.push({ kind: 'ensureBuyer', input })
    return this.ensureBuyerResult
  }

  async createPasswordToken(email: string): Promise<GatewayResult> {
    this.calls.push({ kind: 'createPasswordToken', input: { email } })
    return this.passwordTokenResult
  }

  async grantManualOffer(input: GrantManualOfferInput): Promise<GatewayResult> {
    this.calls.push({ kind: 'grantManualOffer', input })
    return this.offerGrantResult ?? this.grantResult
  }

  async grantManualCourse(input: GrantManualCourseInput): Promise<GatewayResult> {
    this.calls.push({ kind: 'grantManualCourse', input })
    return this.grantResult
  }

  async grantMuralVisitor(input: GrantMuralVisitorInput): Promise<GatewayResult> {
    this.calls.push({ kind: 'grantMuralVisitor', input })
    return this.muralVisitorResult
  }

  async grantMuralTrial(
    input: Parameters<ReferralsGateway['grantMuralTrial']>[0],
  ): Promise<GatewayResult> {
    this.calls.push({ kind: 'grantMuralTrial', input })
    return this.muralTrialResult
  }

  async sendEmail(input: SendEmailInput, idempotencyKey: string): Promise<GatewayResult> {
    this.calls.push({ kind: 'sendEmail', input, idempotencyKey })
    return this.sendEmailResult
  }

  callsOf(kind: RecordedCall['kind']): RecordedCall[] {
    return this.calls.filter((c) => c.kind === kind)
  }
}

export const KIDS_GIFT_OFFER: GiftOffer = {
  offerId: '7a0f6a52-3c1e-4c55-9d1b-6f1c0a1e7d01',
  offerSlug: 'cade-todo-mundo-7-dias',
  name: 'Cadê Todo Mundo? · 7 dias',
  status: 'active',
  audience: 'kids',
  accessMode: 'fixed',
  accessDurationValue: 7,
  accessDurationUnit: 'days',
  advertisedAccessDays: null,
  courseSlug: 'cade-todo-mundo',
  includesMural: true,
}

export const ADULT_GIFT_OFFER: GiftOffer = {
  offerId: '7a0f6a52-3c1e-4c55-9d1b-6f1c0a1e7d02',
  offerSlug: 'cade-todo-mundo-adulto-7-dias',
  name: 'Cadê Todo Mundo? (adultos) · 7 dias',
  status: 'active',
  audience: 'adult',
  accessMode: 'fixed',
  accessDurationValue: 7,
  accessDurationUnit: 'days',
  advertisedAccessDays: null,
  courseSlug: 'cade-todo-mundo-adulto',
  includesMural: true,
}

/** Catálogo fake: resolve por slug ou UUID; `fail` simula o Catálogo fora do ar. */
export class FakeGiftOfferCatalog implements GiftOfferCatalog {
  offers: GiftOffer[] = [KIDS_GIFT_OFFER, ADULT_GIFT_OFFER]
  calls: string[] = []
  fail = false

  add(offer: GiftOffer): GiftOffer {
    this.offers.push(offer)
    return offer
  }

  async resolve(offerRef: string): Promise<GiftOffer | null> {
    this.calls.push(offerRef)
    if (this.fail) throw new Error('catálogo fora do ar')
    return this.offers.find((o) => o.offerId === offerRef || o.offerSlug === offerRef) ?? null
  }
}

export const silentLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}
