/**
 * Matrícula POR PERÍODO (anual à vista — `sourceKind: 'payment'` + validade, SEM
 * assinatura) prestes a vencer. `offerSlug`/`name` vêm do snapshot congelado —
 * montam o link `/renovar?oferta=` e o nome do produto no e-mail.
 */
export interface ExpiringTermEntitlement {
  id: string
  userId: string
  expiresAt: Date
  offerSlug: string | null
  productName: string | null
}

export const FIXED_ACCESS_LIFECYCLE_KINDS = ['expiry_7d', 'expiry_3d', 'expired'] as const
export type FixedAccessLifecycleKind = (typeof FIXED_ACCESS_LIFECYCLE_KINDS)[number]

/**
 * Compra única do Desafio com prazo fixo em dias ou meses. O `messageKind` já vem resolvido
 * pelo repositório para a faixa vigente e ainda não enviada.
 */
export interface FixedAccessLifecycleEntitlement extends ExpiringTermEntitlement {
  courseRef: string
  messageKind: FixedAccessLifecycleKind
}

/**
 * Porta do LEMBRETE de renovação (anual à vista). Assinaturas recorrentes ficam
 * FORA (a Efí renova sozinha; falha de ciclo tem o dunning do funil).
 */
export interface RenewalReminderRepository {
  /**
   * Compra por período (payment, sem subscriptionId) cujo fim comprovado do
   * recurso está em `[from, to]`, sem lembrete registrado p/ a
   * data de vencimento corrente. `limit` conta grupos de compra
   * (usuário+oferta+data), portanto nunca divide as matrículas de uma compra
   * entre ciclos. Ordenadas pelo vencimento. `asOf` é o relógio da prova,
   * independente dos limites da janela de seleção. A continuação futura
   * encadeada é considerada; metadados desconhecidos não comprovam um fim.
   */
  listExpiringTermEntitlements(
    from: Date,
    to: Date,
    limit: number,
    asOf: Date,
  ): Promise<ExpiringTermEntitlement[]>
  /** Marca o lembrete enviado (dedupe por matrícula + data de vencimento). */
  markReminded(entitlementId: string, expiresOn: string, now: Date): Promise<void>

  /**
   * Acessos fixos do Desafio que entraram na faixa de 7 dias, 3 dias ou
   * expiração natural. Exige o fim comprovado do recurso, sem continuação
   * já comprada ou outro acesso atual. Cortes antecipados não são expiração.
   */
  listFixedAccessLifecycleEntitlements(
    now: Date,
    limit: number,
  ): Promise<FixedAccessLifecycleEntitlement[]>
  /** Dedupe por matrícula + vencimento + tipo de mensagem. */
  markLifecycleMessageSent(
    entitlementId: string,
    expiresOn: string,
    messageKind: FixedAccessLifecycleKind,
    now: Date,
  ): Promise<void>
}

/** Data (UTC `YYYY-MM-DD`) usada como chave de dedupe do lembrete. */
export function expiresOnKey(expiresAt: Date): string {
  return expiresAt.toISOString().slice(0, 10)
}

/**
 * Fim do acesso (20/10/2026). O presente de 7 dias (resgate `scholarship:`) avisa dois dias antes
 * e no dia em que termina; a assinatura da Comunidade avisa no dia em que o acesso venceu.
 * Todos usam o mesmo dedupe `entitlement_lifecycle_messages_sent` (matrícula + data + tipo).
 */
export const GIFT_LIFECYCLE_KINDS = ['gift_expiry_2d', 'gift_expired'] as const
export type GiftLifecycleKind = (typeof GIFT_LIFECYCLE_KINDS)[number]
export const SUBSCRIPTION_ENDED_KIND = 'subscription_ended' as const
/**
 * Dias de SURPRESA (25/11/2026): a oferta divulga menos dias que o prazo real
 * (`snapshot.advertisedAccessDays`); no fim do prazo divulgado, um e-mail avisa os dias a mais.
 */
export const BONUS_DAYS_KIND = 'gift_bonus_days' as const
/**
 * Fim do plano pelo código (29/11/2026, Famílias e Escolas, lote 15): a mensal que encerrou
 * (`code_plan_subscription_ended`) ou os 6 meses que venceram sem renovação (`code_plan_ended`).
 * Mesmo dedupe (coluna text, sem migration).
 */
export const CODE_PLAN_ENDED_KINDS = ['code_plan_subscription_ended', 'code_plan_ended'] as const
export type CodePlanEndedKind = (typeof CODE_PLAN_ENDED_KINDS)[number]
export type AccessEndedKind =
  | GiftLifecycleKind
  | typeof SUBSCRIPTION_ENDED_KIND
  | typeof BONUS_DAYS_KIND
  | CodePlanEndedKind

/** As ofertas do plano pelo código (catálogo do lote 13; os slugs são contrato). */
export const CODE_PLAN_MONTHLY_OFFER_SLUG = 'plano-familia-codigo-mensal'
export const CODE_PLAN_SIX_MONTHS_OFFER_SLUG = 'plano-familia-codigo-6-meses'

/** Uma matrícula do plano pelo código que acabou de terminar. */
export interface EndedCodePlanEntitlement {
  id: string
  userId: string
  /** Agrupa as matrículas da mesma compra: a assinatura (mensal) ou o pagamento (6 meses). */
  groupId: string
  messageKind: CodePlanEndedKind
  /** Fim natural comprovado; atualização física da linha não cria essa data. */
  endedAt: Date
}

/** Uma matrícula de curso cujo prazo divulgado acabou e que ainda tem os dias de surpresa. */
export interface BonusDaysEntitlement {
  id: string
  userId: string
  /** Agrupa as matrículas da mesma entrega (resgate `scholarship:` ou a compra). */
  sourceId: string
  /** O fim REAL do acesso (chave do dedupe e a data do e-mail). */
  expiresAt: Date
  /** Público do curso (o do presente, ou o do curso comprado). */
  audience: 'kids' | 'adult'
  courseTitle: string | null
  /** Os dias a mais (prazo real menos o divulgado). */
  extraDays: number
}

/** Ofertas da assinatura da Comunidade por audiência (snapshot `offerSlug`, igual ao catálogo). */
export const COMMUNITY_SUBSCRIPTION_OFFER_SLUGS = {
  kids: ['comunidade-dos-criadores-mensal', 'comunidade-dos-criadores-anual'],
  adult: ['comunidade-dos-criadores-adulto-mensal', 'comunidade-dos-criadores-adulto-anual'],
} as const satisfies Record<'kids' | 'adult', readonly string[]>

/** Uma linha de um presente (o curso e o Mural temporário do mesmo resgate vêm juntos). */
export interface GiftLifecycleEntitlement {
  id: string
  userId: string
  /** `scholarship:<id>`: o resgate; agrupa as matrículas do mesmo presente. */
  sourceId: string
  expiresAt: Date
  messageKind: GiftLifecycleKind
  /**
   * Público do presente (20/10/2026), igual em todas as linhas do resgate: `adult` quando o curso
   * presenteado gravou `giftAudience: 'adult'` no snapshot ou o resgate tem as chaves do Mural
   * adulto; resgates antigos são `kids`. Escolhe template, link e o "acesso mais forte".
   */
  audience: 'kids' | 'adult'
  /** A chave da matrícula (curso ou comunidade): o Mural completo no grupo pede a frase do Mural. */
  courseRef: string | null
  /** Título do curso desta matrícula (null fora de curso): o e-mail nomeia o curso do presente. */
  courseTitle: string | null
}

/** Uma matrícula de assinatura da Comunidade que acabou de vencer. */
export interface EndedSubscriptionEntitlement {
  id: string
  userId: string
  subscriptionId: string
  audience: 'kids' | 'adult'
  /** Fim natural comprovado, incluindo a carência original. */
  endedAt: Date
}

export interface AccessEndedMessagesRepository {
  /**
   * Presentes com aviso devido: `gift_expiry_2d` até 2 dias antes no calendário
   * de São Paulo; `gift_expired` no fim natural comprovado dentro de `windowMs`.
   * A janela efetiva e a continuidade de cada recurso devem ter prova completa.
   * Os templates anunciam o curso: Mural sozinho não produz aviso de fim do curso.
   * Curso e itens elegíveis do mesmo resgate saem juntos; o limite conta resgates.
   */
  listGiftLifecycleEntitlements(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<GiftLifecycleEntitlement[]>
  /**
   * Fim natural comprovado da Comunidade nos últimos `windowMs`, incluindo carência.
   * Não depende do sweep de status nem usa `updated_at` como fim. Só anuncia
   * perda total quando todos os recursos finitos do combo têm fim comprovado.
   * `limit` conta grupos (conta + assinatura), nunca divide um combo entre ciclos.
   */
  listEndedCommunitySubscriptions(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<EndedSubscriptionEntitlement[]>
  /**
   * Matrículas de curso com prazo divulgado (`snapshot.advertisedAccessDays` menor que o prazo
   * real em dias) cujo fim DIVULGADO passou há no máximo `windowMs` ms. Exige
   * janela ativa comprovada, sem acesso mais longo já coberto para o recurso.
   * Promessa gravada inválida não é substituída pelo cálculo legado; só a ausência
   * no original comprovado permite esse cálculo. `limit` conta entregas.
   */
  listBonusDaysEntitlements(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<BonusDaysEntitlement[]>
  /**
   * Fim natural comprovado do plano pelo código nos últimos `windowMs`:
   * mensal (`code_plan_subscription_ended`) ou compra fixa (`code_plan_ended`).
   * Todos os recursos finitos da origem precisam ter terminado, sem renovação
   * contínua nem recurso atualmente coberto. Cortesia escolar não é assinatura.
   * `limit` conta grupos (conta + origem); retry parcial conserva o combo inteiro.
   */
  listEndedCodePlans(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<EndedCodePlanEntitlement[]>
  markAccessEndedMessageSent(
    entitlementId: string,
    expiresOn: string,
    messageKind: AccessEndedKind,
    now: Date,
  ): Promise<void>
}
