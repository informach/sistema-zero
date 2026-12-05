import type {
  CourseBenefitContext,
  GiftAccessPolicy,
  GiftAttribution,
  GiftAudience,
  GiftSource,
  ReferralBonusAmounts,
} from '@sistemazero/core/referrals'
import type { CampaignReferralSnapshot } from '../campaign-referral'

export type AmbassadorStatus = 'active' | 'disabled'
export type CodeOwnerKind = 'ambassador' | 'account' | 'campaign' | 'benefit'
export type RedemptionStatus = 'pending' | 'completed' | 'failed'
export type InviteStatus = 'pending' | 'sent' | 'failed'

export interface AmbassadorRecord {
  id: string
  name: string
  email: string
  pageToken: string
  /** Conta do auth quando o embaixador é um pai/responsável (auto-cadastro). */
  accountUserId: string | null
  /** Chave Pix p/ o bônus (cadastrada pelo próprio embaixador). */
  pixKey: string | null
  status: AmbassadorStatus
  linkEmailCount: number
  linkEmailSentAt: Date | null
  createdAt: Date
}

export interface CodeRecord {
  id: string
  code: string
  ownerKind: CodeOwnerKind
  ambassadorId: string | null
  accountUserId: string | null
  campaignId?: string | null
  benefitId?: string | null
  displayName: string
  ownerEmail: string | null
  status: string
  /** Público do presente que o código entrega (campanha espelha a campanha). */
  audience: GiftAudience
}

export interface RedemptionRecord {
  benefitContext?: CourseBenefitContext | null
  id: string
  codeId: string
  email: string
  /** Público do presente resgatado; históricos são `kids`. */
  audience: GiftAudience
  name: string
  phone: string | null
  sourceSnapshot?: GiftSource | null
  campaignReferral?: CampaignReferralSnapshot | null
  bonusAmounts?: ReferralBonusAmounts | null
  courseSlug?: string | null
  attribution?: GiftAttribution | null
  welcomeAcceptedAt?: Date | null
  userId: string | null
  buyerCreated: boolean | null
  grantedAt: Date | null
  welcomeSentAt: Date | null
  status: RedemptionStatus
  failedReason: string | null
  /** Último erro de upstream (diagnóstico do pending preso — aflora no admin). */
  lastError: string | null
  attemptCount: number
  completedAt: Date | null
  /**
   * Dias do presente, incluindo os dias de calendário calculados dos meses aceitos.
   * Null nos resgates históricos sem prazo e nas ofertas vitalícias.
   */
  accessDurationDays: number | null
  /** Política congelada no claim. Ausente nos resgates históricos, que conservam os dias. */
  giftAccessPolicy?: GiftAccessPolicy | null
  /** Prazo DIVULGADO gravado no resgate (menor que o real), ou null. Só para mostrar. */
  advertisedDays: number | null
  /**
   * Null identifica resgates anteriores à visita permanente ao Mural; `trial`/`visitor` são o
   * caminho antigo (curso + Mural concedidos em separado); `offer` (15/11/2026) concede a oferta
   * `giftOfferId` inteira pelo members.
   */
  muralVisitorPolicy: string | null
  muralVisitorGrantedAt: Date | null
  /** Oferta concedida pelos resgates `offer`; null nos anteriores. */
  giftOfferId?: string | null
  /** Vaga do presente (`giftSlotOf`); ausente = `main`. */
  giftSlot?: string
  createdAt: Date
}

/** A vaga do presente do público: um por e-mail e público. */
export const MAIN_GIFT_SLOT = 'main'

/**
 * A vaga que um presente ocupa (18/11/2026). Curso para pais não ocupa a vaga do presente do
 * público: quem recebe o curso ainda pode receber o presente da criança com o mesmo e-mail, e
 * vice-versa. Vale um resgate por curso para pais.
 */
export function giftSlotOf(
  course: { slug: string; learner: 'child' | 'parents' | null } | null | undefined,
  offerId?: string,
): string {
  if (course?.learner === 'parents') return `parents:${course.slug}`
  // O Cadê conserva a vaga histórica, inclusive nos links de embaixadores.
  if (course && ['cade-todo-mundo', 'cade-todo-mundo-adulto'].includes(course.slug))
    return MAIN_GIFT_SLOT
  if (course) return `course:${course.slug}`
  return offerId ? `offer:${offerId}` : MAIN_GIFT_SLOT
}

/** O que um resgate NOVO grava sobre o presente (resolvido no catálogo antes do claim). */
export interface RedemptionGift {
  offerId: string
  /** Dias da oferta; o repositório recalcula meses a partir do instante exato da aceitação. */
  accessDurationDays: number | null
  accessPolicy?: GiftAccessPolicy
  /** O prazo divulgado da oferta no claim (menor que o real), ou null. */
  advertisedDays?: number | null
}

export interface InviteRecord {
  id: string
  ambassadorId: string
  codeId: string
  inviteeName: string
  inviteeEmail: string
  status: InviteStatus
  sendCount: number
  sentAt: Date | null
  createdAt: Date
}

export interface AmbassadorListItem {
  id: string
  name: string
  email: string
  code: string
  status: AmbassadorStatus
  redemptionsCompleted: number
  invitesSent: number
  linkEmailSentAt: Date | null
  createdAt: Date
}

export interface AmbassadorStats {
  redemptionsCompleted: number
  invitesSent: number
}

/** Fonte ÚNICA do union (o admin espelha por teste de conformance). */
export const CONVERSION_STATUSES = [
  'pending',
  'eligible',
  'paid',
  'canceled',
  'self_blocked',
  'unrewarded',
  'superseded',
] as const
export type ConversionStatus = (typeof CONVERSION_STATUSES)[number]

/**
 * O que o EMBAIXADOR enxerga (página + card dos pais): `self_blocked` e
 * `canceled` ficam de fora — só confundem quem espera dinheiro. Dono único da
 * regra; repo e rotas derivam daqui.
 */
export const AMBASSADOR_VISIBLE_CONVERSION_STATUSES = ['pending', 'eligible', 'paid'] as const

/**
 * Conversão: bolsista que ASSINOU a Comunidade. O bônus nunca é saldo — o
 * status sinaliza elegibilidade e o Pix é pago manualmente (admin marca pago).
 */
export interface ConversionRecord {
  id: string
  /** Resgate de onde veio o embaixador; nulo na venda pelo link (atribuída pela aquisição). */
  redemptionId: string | null
  /** Aquisição com a origem que ganhou o bônus (0013); nula nas conversões anteriores. */
  acquisitionId: string | null
  /** Quem assinou (lower) e o público: uma primeira assinatura por pessoa e público. */
  subscriberEmail: string | null
  audience: GiftAudience | null
  codeId: string
  ambassadorId: string | null
  paymentId: string
  subscriptionId: string | null
  offerSlug: string
  amountCents: bigint
  bonusCents: number
  /** Bônus combinado antes da primeira devolução parcial (as reduções partem dele); null sem devolução. */
  bonusBeforeRefundCents: number | null
  status: ConversionStatus
  paidAt: Date
  maturesAt: Date
  eligibleAt: Date | null
  notifiedAt: Date | null
  paidMarkedAt: Date | null
  paidMarkedBy: string | null
  note: string | null
  createdAt: Date
}

/** Linha da listagem admin (joins de exibição). */
export interface ConversionListItem extends ConversionRecord {
  ambassadorName: string | null
  ambassadorEmail: string | null
  ambassadorPixKey: string | null
  /** Nome do resgate de onde veio; nulo na venda pelo link (sem presente). */
  redemptionName: string | null
  /** E-mail de quem assinou: o do resgate ou, sem resgate, o `subscriberEmail`. */
  redemptionEmail: string
}

/**
 * Item do ciclo de notificação (eligible ainda não avisado). Só o ID do
 * embaixador: nome/e-mail/token são RELIDOS na hora do envio (entre listar e
 * enviar o admin pode desativar ou rotacionar o token, e o mark-after-send
 * tornaria permanente um e-mail com link morto).
 */
export interface ConversionToNotify {
  id: string
  bonusCents: number
  ambassadorId: string | null
}

export interface ReferralRepository {
  listRedemptionsByAmbassador(
    ambassadorId: string,
    audience?: GiftAudience,
  ): Promise<RedemptionRecord[]>
  listConversionsByRedemptions(redemptionIds: string[]): Promise<ConversionRecord[]>
  /** Conversões destas pessoas (pelo `subscriber_email`, preenchido desde a 0013). */
  listConversionsBySubscribers(emails: string[]): Promise<ConversionRecord[]>
  // ── Embaixadores ──────────────────────────────────────────────────────────
  /** Cria embaixador + código na MESMA transação. `email_exists` = UNIQUE do e-mail. */
  createAmbassadorWithCode(input: {
    name: string
    email: string
    pageToken: string
    code: string
    /** Conta do auth no auto-cadastro (pai/responsável) — null no fluxo admin. */
    accountUserId?: string | null
  }): Promise<
    | { kind: 'created'; ambassador: AmbassadorRecord; code: CodeRecord }
    | { kind: 'email_exists' }
    | { kind: 'account_exists' }
    | { kind: 'code_collision' }
  >
  findAmbassadorByAccount(
    accountUserId: string,
  ): Promise<(AmbassadorRecord & { code: string | null }) | null>
  /**
   * ⚠️ Consulta SÓ para decidir "já existe cadastro com este e-mail" — NUNCA
   * para vincular. A plataforma não verifica e-mail (`/auth/register` é público
   * e nasce `active`), então "mesmo e-mail" não prova identidade: vincular
   * daria a capability-URL do embaixador a quem registrasse o e-mail dele.
   */
  findAmbassadorByEmail(email: string): Promise<(AmbassadorRecord & { code: string | null }) | null>
  /** Chave Pix cadastrada pelo PRÓPRIO embaixador (capability da página). */
  setAmbassadorPixByToken(pageToken: string, pixKey: string): Promise<boolean>
  /** Só os 2 counts do painel (sem re-buscar o embaixador que já está em mãos). */
  getAmbassadorStats(ambassadorId: string): Promise<AmbassadorStats>
  countConversionsForAmbassador(ambassadorId: string): Promise<Record<string, number>>
  /** SÓ os status visíveis ao embaixador (filtro no SQL, ANTES do limit). */
  listAmbassadorVisibleConversions(ambassadorId: string, limit: number): Promise<ConversionRecord[]>
  listAmbassadors(opts: {
    audience?: GiftAudience
    q?: string
    limit: number
    offset: number
  }): Promise<{ items: AmbassadorListItem[]; total: number }>
  findAmbassadorById(id: string): Promise<(AmbassadorRecord & { code: string | null }) | null>
  findAmbassadorByToken(
    token: string,
  ): Promise<(AmbassadorRecord & { code: string | null; stats: AmbassadorStats }) | null>
  /** Reserva o número de sequência do e-mail do link (count++ atômico). */
  bumpLinkEmail(id: string): Promise<number>
  markLinkEmailSent(id: string, when: Date): Promise<void>
  setAmbassadorStatus(id: string, status: AmbassadorStatus): Promise<boolean>
  rotatePageToken(id: string, pageToken: string): Promise<boolean>
  /** Desativa/reativa o código do embaixador junto com ele. */
  setAmbassadorCodeStatus(ambassadorId: string, status: 'active' | 'disabled'): Promise<void>
  /**
   * PATCH atômico do embaixador (status e/ou token) — o código acompanha o
   * status na MESMA transação (sem janela "embaixador off, código on").
   */
  updateAmbassador(
    id: string,
    patch: { status?: AmbassadorStatus; pageToken?: string },
  ): Promise<(AmbassadorRecord & { code: string | null }) | null>

  // ── Códigos ───────────────────────────────────────────────────────────────
  findCodeByCode(code: string): Promise<CodeRecord | null>
  findCodeById(id: string): Promise<CodeRecord | null>
  /** Todos os códigos do embaixador (um por público). */
  listCodesByAmbassador(ambassadorId: string): Promise<CodeRecord[]>
  /**
   * Código do embaixador para o público, criado se faltar. Idempotente e seguro em
   * corrida: o UNIQUE parcial (ambassador_id, audience) decide, e quem perde relê o
   * vencedor. `code_collision` = o código sorteado já existe (re-sortear).
   */
  ensureAmbassadorCode(input: {
    ambassadorId: string
    audience: GiftAudience
    code: string
  }): Promise<
    { kind: 'ok'; code: CodeRecord; created: boolean } | { kind: 'code_collision' } | null
  >

  // ── Resgates de bolsa ─────────────────────────────────────────────────────
  /**
   * Claim da bolsa: `INSERT ... ON CONFLICT (email, audience) DO NOTHING`. `created:false`
   * devolve a linha EXISTENTE daquele público (retomada ou 409 — decisão do serviço).
   * Com `gift`, grava a política `offer` (oferta + dias). Em código de campanha, a oferta é
   * conferida sob o lock da campanha: precisa ser a dela (ou a padrão, se ela não tem oferta).
   */
  insertRedemption(input: {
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
    /** Vaga do presente (`giftSlotOf`); ausente = `main`. */
    giftSlot?: string
  }): Promise<{ created: boolean; redemption: RedemptionRecord }>
  /**
   * Lease atômico: só vence quem encontra `processing_until` NULL/expirado e a
   * linha não-completed. `null` = outra execução está com a bolsa (202).
   */
  acquireRedemptionLease(id: string, until: Date, now: Date): Promise<RedemptionRecord | null>
  releaseRedemptionLease(id: string): Promise<void>
  setRedemptionBuyer(id: string, userId: string, buyerCreated: boolean): Promise<void>
  markCourseGranted(id: string, when: Date): Promise<void>
  markMuralVisitorGranted(id: string, when: Date): Promise<void>
  /** granted_at + status completed + completed_at (o acesso é o produto). */
  markRedemptionGranted(id: string, when: Date): Promise<void>
  markRedemptionFailed(id: string, reason: string, lastError: string | null): Promise<void>
  /** Grava o último erro de upstream SEM mudar o status (pending segue retryável). */
  recordRedemptionError(id: string, lastError: string): Promise<void>
  /** Claim atômico do welcome (UPDATE ... WHERE welcome_sent_at IS NULL RETURNING). */
  claimRedemptionWelcome(id: string, when: Date): Promise<boolean>
  /** Libera o claim SÓ quando nada foi emitido (falha na emissão do token). */
  releaseRedemptionWelcome(id: string): Promise<void>
  markWelcomeAccepted(id: string, when: Date): Promise<void>
  /** Resgate do e-mail NAQUELE público (o mesmo e-mail pode ter um Kids e um adulto). */
  /** O resgate do e-mail numa vaga do público; sem `giftSlot`, a vaga do presente (`main`). */
  findRedemptionByEmail(
    email: string,
    audience: GiftAudience,
    giftSlot?: string,
  ): Promise<RedemptionRecord | null>
  /** Todos os resgates do e-mail no público (todas as vagas), do mais antigo ao mais novo. */
  listRedemptionsByEmail(email: string, audience: GiftAudience): Promise<RedemptionRecord[]>
  listRedemptionsByAccount(userId: string, audience: GiftAudience): Promise<RedemptionRecord[]>
  listRedemptionsByCode(codeId: string, limit: number): Promise<RedemptionRecord[]>

  // ── Convites ──────────────────────────────────────────────────────────────
  /** `created:false` devolve o convite EXISTENTE (UNIQUE ambassador+e-mail). */
  insertInvite(input: {
    ambassadorId: string
    codeId: string
    inviteeName: string
    inviteeEmail: string
  }): Promise<{ created: boolean; invite: InviteRecord }>
  countInvitesSince(ambassadorId: string, since: Date): Promise<number>
  /** Reserva o número de sequência do envio (send_count++ atômico). */
  bumpInviteSend(id: string): Promise<number>
  markInviteSent(id: string, when: Date): Promise<void>
  markInviteFailed(id: string): Promise<void>

  // ── Conversões (bolsista → assinatura da Comunidade) ─────────────────────
  /**
   * Resgates do e-mail (até um por público) + o CODE de cada um (owner_email alimenta o
   * anti-autoindicação). O serviço escolhe o resgate pelo público da oferta paga.
   */
  listRedemptionsWithCodeByEmail(
    email: string,
  ): Promise<{ redemption: RedemptionRecord; code: CodeRecord }[]>
  /**
   * Uma vaga por resgate e dedupe por paymentId. Compra anterior elegível pode
   * substituir atomicamente uma `unrewarded`, preservada como `superseded`.
   * Demais conflitos devolvem `created: false`; elegíveis/pagas não mudam.
   */
  insertConversion(input: {
    redemptionId: string | null
    acquisitionId?: string | null
    /** Normalizado (lower). Obrigatório nas conversões novas (UNIQUE por pessoa e público). */
    subscriberEmail: string
    audience: GiftAudience
    codeId: string
    ambassadorId: string | null
    paymentId: string
    subscriptionId: string | null
    offerSlug: string
    amountCents: bigint
    bonusCents: number
    /** O bônus combinado quando `bonusCents` já nasce reduzido por devolução parcial. */
    bonusBeforeRefundCents?: number | null
    status: 'pending' | 'self_blocked' | 'unrewarded'
    paidAt: Date
    maturesAt: Date
    /**
     * A CONTA de quem pagou e os outros e-mails dela no público (revisão final, 25/11/2026):
     * a vaga também é da conta. Sob a mesma trava, uma conversão ativa de outro e-mail da
     * pessoa impede a nova (cancelou e assinou de novo com outro e-mail de cobrança).
     */
    accountUserId?: string | null
    personEmails?: readonly string[]
  }): Promise<{ created: boolean }>
  /**
   * Estorno cancela pending e estados sem bônus, inclusive autoindicação.
   * `not_pending` devolve o STATUS corrente; eligible/paid afloram ao
   * humano (bônus já prometido/pago de assinatura estornada).
   */
  cancelPendingConversionByPayment(
    paymentId: string,
  ): Promise<
    { kind: 'canceled' } | { kind: 'not_found' } | { kind: 'not_pending'; status: ConversionStatus }
  >
  /**
   * Devolução parcial do pagamento: a conversão `pending` passa a ter o bônus combinado reduzido
   * na proporção do que foi devolvido (`bonusAfterPartialRefundCents`, só para baixo, com o
   * combinado guardado na primeira vez). Elegível ou paga não muda (`not_pending`): ajuste
   * posterior é conciliação da equipe, sem débito automático.
   */
  reducePendingConversionBonusByPayment(
    paymentId: string,
    amounts: { paidCents: bigint; refundedCents: bigint },
  ): Promise<
    | { kind: 'reduced'; fromCents: number; toCents: number }
    | { kind: 'unchanged' }
    | { kind: 'not_found' }
    | { kind: 'not_pending'; status: ConversionStatus; bonusCents: number }
  >
  /** Sweep: `pending → eligible` quando `matures_at <= now` (lote). */
  matureConversions(now: Date, limit: number): Promise<number>
  /** Elegíveis ainda não avisadas, SÓ de embaixador ATIVO (página viva). */
  listConversionsToNotify(limit: number): Promise<ConversionToNotify[]>
  markConversionNotified(id: string, when: Date): Promise<void>
  listConversions(opts: {
    audience?: GiftAudience
    status?: ConversionStatus
    limit: number
    offset: number
  }): Promise<{ items: ConversionListItem[]; total: number }>
  /** Controle do Pix manual: só `eligible` vira `paid` (idempotente por guard). */
  markConversionPaid(id: string, by: string, note: string | null): Promise<boolean>
  /** Staging/e2e: antecipa a maturação (`pending` → matures_at = now). */
  setConversionMaturesNow(id: string): Promise<boolean>
  /** Conversões dos resgates de um código (estágio no admin). */
  listConversionsByCode(codeId: string, limit: number): Promise<ConversionRecord[]>

  // ── Métricas ──────────────────────────────────────────────────────────────
  countRedemptionsByStatus(): Promise<Record<string, number>>
}
