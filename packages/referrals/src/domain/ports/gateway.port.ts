import type { GiftAccessPolicy, GiftAudience } from '@sistemazero/core/referrals'

/**
 * Porta do api-gateway (BFF S2S). Todas as integrações do referrals passam pelo
 * gateway com HMAC de borda (consumer `referrals`) — nunca direto no serviço
 * destino. Resultados por STATUS (nunca lança por rede/timeout — o client de
 * infra converte em 502/504), no padrão do gateway-client do funil.
 */
export interface GatewayResult<T = unknown> {
  status: number
  body: T
}

/** Corpo de `POST /auth/internal/ensure-buyer` (gateway → auth). */
export interface EnsureBuyerInput {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  source?: string
}

/**
 * MP-47 (29/12/2026): quem convidou, no presente do link de convite de uma pessoa (embaixador ou
 * conta). Só o primeiro nome (`inviterFirstNameOf` do Core) e a conta, quando a pessoa tem uma: o
 * Members guarda o nome com a concessão para o cartão das salas da criança ("pelo convite de
 * Pedro") e usa a conta só para apagar o nome quando essa pessoa pede a exclusão. Campanha e
 * benefício de curso não levam.
 */
export interface GrantInviter {
  firstName: string
  accountId?: string
}

/** Corpo de `POST /members/webhooks/grant-manual` (gateway → members, resign). */
export interface GrantManualCourseInput {
  userId: string
  courseRef: string
  /** Procedência auditável (ex.: `scholarship:<redemptionId>`). */
  sourceId: string
  /** `null` = acesso sem prazo de expiração. */
  expiresAt: string | null
  /** Dedupe do members (`x-delivery-id`) — ESTÁVEL por operação. */
  deliveryId: string
  /** Só no presente adulto; ausente = Kids (o corpo Kids continua byte a byte o de antes). */
  audience?: 'adult'
  inviter?: GrantInviter
}

/**
 * Corpo de `POST /members/webhooks/grant-manual` `mode:'offer'` (15/11/2026): o members concede
 * TODOS os itens da oferta com o prazo da PRÓPRIA oferta contado de `anchorAt` (o resgate), e a
 * visita permanente ao Mural quando a oferta de prazo fixo inclui o Mural completo.
 */
export interface GrantManualOfferInput {
  userId: string
  /** UUID (ou slug) da oferta gravada no resgate. */
  offerRef: string
  sourceId: string
  /** Início do prazo: a data do resgate (ISO), estável nas re-entregas. */
  anchorAt: string
  /** Política congelada no resgate, antes de uma eventual mudança no catálogo. */
  accessPolicy?: GiftAccessPolicy
  audience: GiftAudience
  deliveryId: string
  inviter?: GrantInviter
}

export interface GrantMuralVisitorInput {
  userId: string
  sourceId: string
  deliveryId: string
  inviter?: GrantInviter
}

export interface GrantMuralTrialInput extends GrantMuralVisitorInput {
  courseRef: string
  expiresAt: string
  /** Só no presente adulto (Mural adulto); ausente = Kids. */
  audience?: 'adult'
}

/** Corpo de `POST /messaging/send` (gateway → messaging). */
export interface SendEmailInput {
  templateKey: string
  recipient: { name: string; email: string }
  variables: Record<string, string>
}

export interface ReferralsGateway {
  /**
   * `GET /members/webhooks/gift-course/:slug[?audience=adult]` — o curso do público está
   * publicado? Kids não manda query (a requisição continua idêntica à de antes). Desde
   * 15/11/2026 a resposta traz também `title` e `learner` do curso publicado.
   */
  getGiftAvailability(courseRef: string, audience?: GiftAudience): Promise<GatewayResult>
  ensureBuyer(input: EnsureBuyerInput): Promise<GatewayResult>
  /** `POST /auth/internal/password-tokens` — token de definir senha (TTL 14d). */
  createPasswordToken(email: string): Promise<GatewayResult>
  /** Presente por oferta (resgates com `muralVisitorPolicy: 'offer'`). */
  grantManualOffer(input: GrantManualOfferInput): Promise<GatewayResult>
  /** Caminho antigo (resgates `trial`/`visitor`/históricos em andamento). */
  grantManualCourse(input: GrantManualCourseInput): Promise<GatewayResult>
  grantMuralVisitor(input: GrantMuralVisitorInput): Promise<GatewayResult>
  grantMuralTrial(input: GrantMuralTrialInput): Promise<GatewayResult>
  /** Enfileira e-mail transacional (202). Idempotente por consumer+chave. */
  sendEmail(input: SendEmailInput, idempotencyKey: string): Promise<GatewayResult>
}
