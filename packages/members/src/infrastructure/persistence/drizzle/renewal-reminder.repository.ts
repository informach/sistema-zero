import { and, asc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { CHALLENGE_COURSE_REFS } from '../../../domain/entitlement/challenge-courses'
import {
  ADULT_MURAL_FULL_REF,
  ADULT_MURAL_VISITOR_REF,
} from '../../../domain/entitlement/mural-visitor'
import {
  type AccessEndedKind,
  type AccessEndedMessagesRepository,
  type BonusDaysEntitlement,
  CODE_PLAN_MONTHLY_OFFER_SLUG,
  CODE_PLAN_SIX_MONTHS_OFFER_SLUG,
  COMMUNITY_SUBSCRIPTION_OFFER_SLUGS,
  type CodePlanEndedKind,
  type EndedCodePlanEntitlement,
  type EndedSubscriptionEntitlement,
  type ExpiringTermEntitlement,
  type FixedAccessLifecycleEntitlement,
  type FixedAccessLifecycleKind,
  type GiftLifecycleEntitlement,
  type GiftLifecycleKind,
  type RenewalReminderRepository,
} from '../../../domain/ports/renewal-reminder-repository.port'
import { CHALLENGE_MASTER_KEY_FOR_ROW } from './challenge-master-key'
import type { Database } from './db'
import { entitlementAccessWindowAt } from './entitlement-access.predicate'
import { provedResourceDeadline, provedSourceResourceEnd } from './entitlement-lifecycle.predicate'
import { entitlementLifecycleMessagesSent, entitlements, renewalRemindersSent } from './schema'

const lifecycleRow = alias(entitlements, 'e')

/**
 * Repositório do lembrete de renovação (Drizzle/Postgres). O filtro "ainda sem
 * lembrete p/ ESTE vencimento" é resolvido no SQL (anti-join com a data do
 * vencimento derivada da própria linha) — um EXTEND que mova a validade torna a
 * matrícula elegível de novo, por design.
 */
export class DrizzleRenewalReminderRepository
  implements RenewalReminderRepository, AccessEndedMessagesRepository
{
  constructor(private readonly db: Database) {}

  async listExpiringTermEntitlements(
    from: Date,
    to: Date,
    limit: number,
    asOf: Date,
  ): Promise<ExpiringTermEntitlement[]> {
    const expiresOnExpression = sql<string>`(${entitlements.expiresAt} at time zone 'UTC')::date`
    const expiresOn = expiresOnExpression.as('expires_on')
    const offerSlug = sql<string | null>`${entitlements.snapshot} ->> 'offerSlug'`.as('offer_slug')
    const productName = sql<string | null>`${entitlements.snapshot} ->> 'name'`.as('product_name')
    // O limite é de COMPRAS (usuário + oferta + data), não de matrículas. Uma
    // oferta pode conceder mais matrículas que o tamanho do lote; selecionar
    // linhas diretamente dividiria a compra entre ciclos e enviaria dois e-mails.
    const eligible = this.db.$with('eligible_renewal_entitlements').as(
      this.db
        .select({
          id: entitlements.id,
          userId: entitlements.userId,
          expiresAt: entitlements.expiresAt,
          expiresOn,
          offerSlug,
          productName,
          needsMessage: sql<boolean>`${renewalRemindersSent.entitlementId} is null`.as(
            'needs_message',
          ),
        })
        .from(entitlements)
        .leftJoin(
          renewalRemindersSent,
          and(
            eq(renewalRemindersSent.entitlementId, entitlements.id),
            // Mesma derivação do `expiresOnKey` (data UTC do vencimento).
            eq(renewalRemindersSent.expiresOn, expiresOnExpression),
          ),
        )
        .where(
          and(
            provedResourceDeadline(entitlements, asOf, 'upcoming'),
            eq(entitlements.sourceKind, 'payment'),
            isNull(entitlements.subscriptionId),
            // Somente o Desafio de prazo fixo (dias ou, desde 27/11/2026, meses) possui a cadência
            // própria abaixo. Outros produtos de prazo fixo continuam no lembrete genérico.
            sql`not coalesce((
              ${entitlements.snapshot} -> 'accessPolicy' ->> 'mode' = 'fixed'
              and ${entitlements.snapshot} -> 'accessPolicy' ->> 'durationUnit' in ('days', 'months')
              and ${entitlements.snapshot} ->> 'offerSlug' like 'desafio-primeiro-jogo%'
            ), false)`,
            gte(entitlements.expiresAt, from),
            lte(entitlements.expiresAt, to),
          ),
        ),
    )
    // Referências qualificadas aos aliases do CTE. Drizzle preserva aliases de
    // expressões SQL como nomes simples, que ficam ambíguos ao juntar os CTEs.
    const eligibleExpiresOn = sql<string>`"eligible_renewal_entitlements"."expires_on"`
    const eligibleOfferSlug = sql<string | null>`"eligible_renewal_entitlements"."offer_slug"`
    const eligibleProductName = sql<string | null>`"eligible_renewal_entitlements"."product_name"`
    const selectedGroups = this.db.$with('selected_renewal_groups').as(
      this.db
        .select({
          userId: eligible.userId,
          offerSlug: eligibleOfferSlug.as('offer_slug'),
          expiresOn: eligibleExpiresOn.as('expires_on'),
        })
        .from(eligible)
        .groupBy(eligible.userId, eligibleOfferSlug, eligibleExpiresOn)
        .having(sql`bool_or("eligible_renewal_entitlements"."needs_message")`)
        .orderBy(
          asc(sql`min("eligible_renewal_entitlements"."expires_at")`),
          asc(eligible.userId),
          asc(eligibleOfferSlug),
        )
        .limit(limit),
    )
    const rows = await this.db
      .with(eligible, selectedGroups)
      .select({
        id: eligible.id,
        userId: eligible.userId,
        expiresAt: eligible.expiresAt,
        offerSlug: eligibleOfferSlug,
        productName: eligibleProductName,
      })
      .from(eligible)
      .innerJoin(
        selectedGroups,
        and(
          eq(selectedGroups.userId, eligible.userId),
          sql`"selected_renewal_groups"."expires_on" = "eligible_renewal_entitlements"."expires_on"`,
          // `offerSlug` pode ser null; `=` não casa dois nulls no Postgres.
          sql`"selected_renewal_groups"."offer_slug" is not distinct from "eligible_renewal_entitlements"."offer_slug"`,
        ),
      )
      .orderBy(asc(eligible.expiresAt), asc(eligible.id))

    return rows
      .filter((r): r is typeof r & { expiresAt: Date } => r.expiresAt != null)
      .map((r) => ({
        id: r.id,
        userId: r.userId,
        expiresAt: r.expiresAt,
        offerSlug: r.offerSlug,
        productName: r.productName,
      }))
  }

  async markReminded(entitlementId: string, expiresOn: string, now: Date): Promise<void> {
    await this.db
      .insert(renewalRemindersSent)
      .values({ entitlementId, expiresOn, sentAt: now })
      .onConflictDoNothing()
  }

  async listFixedAccessLifecycleEntitlements(
    now: Date,
    limit: number,
  ): Promise<FixedAccessLifecycleEntitlement[]> {
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 86_400_000)
    const expiresOnExpression = sql<string>`(${entitlements.expiresAt} at time zone 'UTC')::date`
    const messageKindExpression = sql<FixedAccessLifecycleKind>`case
      when ${entitlements.expiresAt} <= ${now.toISOString()}::timestamptz then 'expired'
      when ${entitlements.expiresAt} <= ${new Date(now.getTime() + 3 * 86_400_000).toISOString()}::timestamptz then 'expiry_3d'
      else 'expiry_7d'
    end`
    const offerSlug = sql<string | null>`${entitlements.snapshot} ->> 'offerSlug'`.as('offer_slug')
    const productName = sql<string | null>`${entitlements.snapshot} ->> 'name'`.as('product_name')

    const strongerAccess = entitlementAccessWindowAt(
      { id: sql`stronger.id`, userId: sql`stronger.user_id` },
      now,
      sql`${entitlements.expiresAt} - interval '1 microsecond'`,
    )

    const rows = await this.db
      .select({
        id: entitlements.id,
        userId: entitlements.userId,
        expiresAt: entitlements.expiresAt,
        offerSlug,
        productName,
        courseRef: entitlements.courseRef,
        messageKind: messageKindExpression.as('message_kind'),
      })
      .from(entitlements)
      .where(
        and(
          sql`case when ${entitlements.expiresAt} <= ${now.toISOString()}::timestamptz
            then ${provedResourceDeadline(entitlements, now, 'ended')}
            else ${provedResourceDeadline(entitlements, now, 'upcoming')} end`,
          eq(entitlements.sourceKind, 'payment'),
          isNull(entitlements.subscriptionId),
          eq(entitlements.accessType, 'course'),
          inArray(entitlements.courseRef, CHALLENGE_COURSE_REFS),
          sql`${entitlements.snapshot} -> 'accessPolicy' ->> 'mode' = 'fixed'`,
          sql`${entitlements.snapshot} -> 'accessPolicy' ->> 'durationUnit' in ('days', 'months')`,
          lte(entitlements.expiresAt, sevenDaysFromNow),
          // Só a mensagem da faixa ATUAL participa do anti-join. Quem entrou
          // direto na faixa de 3 dias não recebe o aviso atrasado de 7 dias.
          sql`not exists (
            select 1
              from members.entitlement_lifecycle_messages_sent sent
             where sent.entitlement_id = ${entitlements.id}
               and sent.expires_on = ${expiresOnExpression}
               and sent.message_kind = ${messageKindExpression}
          )`,
          // Outra matrícula ativa que cobre o mesmo curso e termina depois (ou
          // nunca termina) torna este prazo irrelevante para o comprador.
          sql`not exists (
            select 1
              from members.entitlements stronger
              cross join lateral ${strongerAccess} stronger_window
             where stronger.id <> ${entitlements.id}
               and stronger.user_id = ${entitlements.userId}
               and stronger_window.status = 'active'
               and (
                 (stronger.access_type = 'course' and stronger.course_ref = ${entitlements.courseRef})
                 or stronger.access_type::text = ${CHALLENGE_MASTER_KEY_FOR_ROW}
               )
               and (
                 stronger_window.ends_at is null
                 or stronger_window.ends_at > ${entitlements.expiresAt}
                 or (
                   stronger_window.ends_at = ${entitlements.expiresAt}
                   and (
                     stronger.source_kind = 'subscription'
                     or stronger.access_type::text = ${CHALLENGE_MASTER_KEY_FOR_ROW}
                     or stronger.id < ${entitlements.id}
                   )
                 )
               )
          )`,
        ),
      )
      .orderBy(asc(entitlements.expiresAt), asc(entitlements.id))
      .limit(limit)

    return rows
      .filter(
        (
          row,
        ): row is typeof row & {
          expiresAt: Date
          courseRef: string
          messageKind: FixedAccessLifecycleKind
        } =>
          row.expiresAt != null &&
          row.courseRef != null &&
          (row.messageKind === 'expiry_7d' ||
            row.messageKind === 'expiry_3d' ||
            row.messageKind === 'expired'),
      )
      .map((row) => ({
        id: row.id,
        userId: row.userId,
        expiresAt: row.expiresAt,
        offerSlug: row.offerSlug,
        productName: row.productName,
        courseRef: row.courseRef,
        messageKind: row.messageKind,
      }))
  }

  async markLifecycleMessageSent(
    entitlementId: string,
    expiresOn: string,
    messageKind: FixedAccessLifecycleKind,
    now: Date,
  ): Promise<void> {
    await this.db
      .insert(entitlementLifecycleMessagesSent)
      .values({ entitlementId, expiresOn, messageKind, sentAt: now })
      .onConflictDoNothing()
  }

  async listGiftLifecycleEntitlements(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<GiftLifecycleEntitlement[]> {
    const nowIso = now.toISOString()
    const sinceIso = new Date(now.getTime() - windowMs).toISOString()
    // O limite conta PRESENTES (conta + resgate + vencimento): o curso e o Mural temporário do
    // mesmo resgate saem juntos no mesmo ciclo, um e-mail só.
    const list = (slugs: readonly string[]) =>
      sql.join(
        slugs.map((slug) => sql`${slug}`),
        sql`, `,
      )
    const adultMuralRefs = list([ADULT_MURAL_FULL_REF, ADULT_MURAL_VISITOR_REF])
    const rows = await this.db.execute(sql`
      with gifts as (
        select e.id, e.user_id, e.source_id, e.expires_at, e.course_ref, e.access_type,
          -- O título do curso presenteado (15/11/2026): o e-mail nomeia o curso, sem copy fixa.
          (select c.title from members.courses c where c.slug = e.course_ref and e.access_type = 'course') as course_title,
          case when e.expires_at <= ${nowIso}::timestamptz then 'gift_expired' else 'gift_expiry_2d' end
            as message_kind,
          -- Read audience only from this proved receipt/resource, not an unproved sibling.
          case when e.snapshot ->> 'giftAudience' = 'adult'
            or e.course_ref in (${adultMuralRefs})
            or (e.access_type = 'course' and exists (
              select 1 from members.courses c where c.slug = e.course_ref and c.audience::text = 'adult'
            )) then 'adult' else 'kids' end as audience
          from members.entitlements e
         where e.source_kind = 'manual'
           and e.source_id like 'scholarship:%'
           and e.expires_at is not null
           and case when e.expires_at <= ${nowIso}::timestamptz
             then ${provedResourceDeadline(lifecycleRow, now, 'ended')}
             else ${provedResourceDeadline(lifecycleRow, now, 'upcoming')} end
           and (
             -- No dia: venceu há pouco (a janela impede avisar presentes antigos no deploy).
             (e.expires_at <= ${nowIso}::timestamptz and e.expires_at > ${sinceIso}::timestamptz)
             -- Dois dias antes, no calendário de São Paulo, só com o presente ainda ativo.
             or (
               e.expires_at > ${nowIso}::timestamptz
               and (e.expires_at at time zone 'America/Sao_Paulo')::date
                 - (${nowIso}::timestamptz at time zone 'America/Sao_Paulo')::date <= 2
             )
           )
      ), eligible as (
        select e.*, not exists (
             select 1 from members.entitlement_lifecycle_messages_sent sent
              where sent.entitlement_id = e.id
                and sent.expires_on = (e.expires_at at time zone 'UTC')::date
                and sent.message_kind = e.message_kind
           ) as needs_message from gifts e
      ), groups as (
        select user_id, source_id, expires_at, message_kind from eligible
         group by user_id, source_id, expires_at, message_kind
         -- These templates announce the course end. Mural-only expiry cannot claim that.
         having bool_or(access_type = 'course') and bool_or(needs_message)
         order by expires_at, user_id, source_id
         limit ${limit}
      )
      select eligible.* from eligible
        join groups using (user_id, source_id, expires_at, message_kind)
       order by eligible.expires_at, eligible.id
    `)
    return rows.flatMap((row) => {
      const kind = row.message_kind
      if (kind !== 'gift_expired' && kind !== 'gift_expiry_2d') return []
      return [
        {
          id: String(row.id),
          userId: String(row.user_id),
          sourceId: String(row.source_id),
          expiresAt: new Date(row.expires_at as string),
          messageKind: kind as GiftLifecycleKind,
          audience: row.audience === 'adult' ? ('adult' as const) : ('kids' as const),
          courseRef: typeof row.course_ref === 'string' ? row.course_ref : null,
          courseTitle: typeof row.course_title === 'string' ? row.course_title : null,
        },
      ]
    })
  }

  async listBonusDaysEntitlements(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<BonusDaysEntitlement[]> {
    const nowIso = now.toISOString()
    const sinceIso = new Date(now.getTime() - windowMs).toISOString()
    // Fim divulgado: o gravado na concessão (`advertisedEndsAt`); matrícula anterior a ele cai na
    // conta pelo fim real de hoje. Os dias a mais são os que faltam do fim divulgado ao fim real
    // de AGORA (uma extensão depois conta a favor). Só matrícula de CURSO.
    const rows = await this.db.execute(sql`
      with candidates as (
        select e.id, e.user_id, e.source_id, e.expires_at,
          case when e.snapshot ? 'advertisedEndsAt' then
            case when length(e.snapshot ->> 'advertisedEndsAt') <= 40
              and e.snapshot ->> 'advertisedEndsAt' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]{1,6})?(Z|[+-][0-9]{2}:[0-9]{2})$'
              and pg_input_is_valid(e.snapshot ->> 'advertisedEndsAt', 'timestamp with time zone')
              then (e.snapshot ->> 'advertisedEndsAt')::timestamptz end
          else
            -- Missing on an actual old original is different from a present, invalid promise.
            -- Bound the arithmetic before using it; even malformed originals cannot overflow.
            case when e.expires_at >= '0100-01-01T00:00:00Z'::timestamptz
                + extra.days * interval '24 hours'
              then e.expires_at - extra.days * interval '24 hours' end
          end as advertised_ends_at,
          c.title as course_title,
          case when e.snapshot ->> 'giftAudience' = 'adult' or c.audience::text = 'adult'
            then 'adult' else 'kids' end as audience
          from members.entitlements e
          left join members.courses c on c.slug = e.course_ref
          cross join lateral (select
            case when pg_input_is_valid(e.snapshot -> 'accessPolicy' ->> 'durationValue', 'integer')
              then (e.snapshot -> 'accessPolicy' ->> 'durationValue')::int end as real_days,
            case when pg_input_is_valid(e.snapshot ->> 'advertisedAccessDays', 'integer')
              then (e.snapshot ->> 'advertisedAccessDays')::int end as advertised_days
          ) policy
          cross join lateral (select case when policy.advertised_days > 0
              and policy.real_days::bigint - policy.advertised_days between 1 and 3660000
            then (policy.real_days::bigint - policy.advertised_days)::int end as days
          ) extra
         where e.access_type = 'course'
           and e.expires_at is not null
           and e.expires_at > ${nowIso}::timestamptz
           and ${provedResourceDeadline(lifecycleRow, now, 'upcoming')}
           and extra.days is not null
           and e.snapshot -> 'accessPolicy' ->> 'mode' = 'fixed'
           and e.snapshot -> 'accessPolicy' ->> 'durationUnit' = 'days'
      ), due as (
        select c.*, not exists (
             select 1 from members.entitlement_lifecycle_messages_sent sent
              where sent.entitlement_id = c.id
                and sent.expires_on = (c.expires_at at time zone 'UTC')::date
                and sent.message_kind = 'gift_bonus_days'
           ) as needs_message from candidates c
         where c.advertised_ends_at <= ${nowIso}::timestamptz
           and c.advertised_ends_at > ${sinceIso}::timestamptz
           and c.expires_at > c.advertised_ends_at
           and c.advertised_ends_at >= '0100-01-01T00:00:00Z'::timestamptz
      ), groups as (
        select user_id, source_id, expires_at from due
         group by user_id, source_id, expires_at
         having bool_or(needs_message)
         order by expires_at, user_id, source_id
         limit ${limit}
      )
      select due.* from due
        join groups using (user_id, source_id, expires_at)
       order by due.expires_at, due.id
    `)
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      sourceId: String(row.source_id),
      expiresAt: new Date(row.expires_at as string),
      audience: row.audience === 'adult' ? ('adult' as const) : ('kids' as const),
      courseTitle: typeof row.course_title === 'string' ? row.course_title : null,
      extraDays: Math.max(
        1,
        Math.round(
          (new Date(row.expires_at as string).getTime() -
            new Date(row.advertised_ends_at as string).getTime()) /
            86_400_000,
        ),
      ),
    }))
  }

  async listEndedCommunitySubscriptions(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<EndedSubscriptionEntitlement[]> {
    const nowIso = now.toISOString()
    const sinceIso = new Date(now.getTime() - windowMs).toISOString()
    const list = (slugs: readonly string[]) =>
      sql.join(
        slugs.map((slug) => sql`${slug}`),
        sql`, `,
      )
    const kids = list(COMMUNITY_SUBSCRIPTION_OFFER_SLUGS.kids)
    const adult = list(COMMUNITY_SUBSCRIPTION_OFFER_SLUGS.adult)
    const rows = await this.db.execute(sql`
      with candidates as (
        select e.id, e.user_id, e.subscription_id,
          e.expires_at as ended_at,
          case when e.snapshot ->> 'offerSlug' in (${adult}) then 'adult' else 'kids' end as audience
          from members.entitlements e
         where e.subscription_id is not null
           and e.expires_at > ${sinceIso}::timestamptz
           and e.expires_at <= ${nowIso}::timestamptz
           and ${provedResourceDeadline(lifecycleRow, now, 'ended')}
           and ${provedSourceResourceEnd(lifecycleRow, now)}
           and e.snapshot ->> 'offerSlug' in (${kids}, ${adult})
      ), eligible as (
        select c.*, not exists (
             select 1 from members.entitlement_lifecycle_messages_sent sent
              where sent.entitlement_id = c.id
                and sent.expires_on = (c.ended_at at time zone 'UTC')::date
                and sent.message_kind = 'subscription_ended'
           ) as needs_message from candidates c
      ), groups as (
        select user_id, subscription_id, audience from eligible
         group by user_id, subscription_id, audience
         having bool_or(needs_message)
         order by min(ended_at), user_id, subscription_id
         limit ${limit}
      )
      select eligible.* from eligible
        join groups using (user_id, subscription_id, audience)
       order by eligible.ended_at, eligible.id
    `)
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      subscriptionId: String(row.subscription_id),
      audience: row.audience === 'adult' ? ('adult' as const) : ('kids' as const),
      endedAt: new Date(row.ended_at as string),
    }))
  }

  async listEndedCodePlans(
    now: Date,
    windowMs: number,
    limit: number,
  ): Promise<EndedCodePlanEntitlement[]> {
    const nowIso = now.toISOString()
    const sinceIso = new Date(now.getTime() - windowMs).toISOString()
    const rows = await this.db.execute(sql`
      with candidates as (
        -- A mensal pelo código que encerrou agora (a assinatura venceu: validade + carência, ou
        -- o sinal de expiração). Nada de avisar vencimentos antigos quando o job estreia.
        select e.id, e.user_id, e.source_id, e.source_id as group_id,
          e.expires_at as ended_at,
          'code_plan_subscription_ended' as message_kind
          from members.entitlements e
         where e.subscription_id is not null
           and e.source_kind = 'subscription'
           and e.expires_at > ${sinceIso}::timestamptz
           and e.expires_at <= ${nowIso}::timestamptz
           and ${provedResourceDeadline(lifecycleRow, now, 'ended')}
           and ${provedSourceResourceEnd(lifecycleRow, now)}
           and e.snapshot ->> 'offerSlug' = ${CODE_PLAN_MONTHLY_OFFER_SLUG}
        union all
        -- Os 6 meses que venceram agora, sem a renovação: outra compra ativa da mesma oferta que
        -- vá mais longe (a renovação antecipada começa no fim deste período).
        select e.id, e.user_id, e.source_id, e.source_id as group_id,
          e.expires_at as ended_at,
          'code_plan_ended' as message_kind
          from members.entitlements e
         where e.subscription_id is null
           and e.source_kind = 'payment'
           and e.expires_at is not null
           and e.expires_at <= ${nowIso}::timestamptz
           and e.expires_at > ${sinceIso}::timestamptz
           and e.snapshot ->> 'offerSlug' = ${CODE_PLAN_SIX_MONTHS_OFFER_SLUG}
           and e.snapshot -> 'accessPolicy' ->> 'mode' = 'fixed'
           and ${provedResourceDeadline(lifecycleRow, now, 'ended')}
           and ${provedSourceResourceEnd(lifecycleRow, now)}
      ), eligible as (
        select c.*, not exists (
             select 1 from members.entitlement_lifecycle_messages_sent sent
              where sent.entitlement_id = c.id
                and sent.expires_on = (c.ended_at at time zone 'UTC')::date
                and sent.message_kind = c.message_kind
           ) as needs_message from candidates c
      ), groups as (
        select user_id, group_id, message_kind from eligible
         group by user_id, group_id, message_kind
         having bool_or(needs_message)
         order by min(ended_at), user_id, group_id
         limit ${limit}
      )
      select eligible.* from eligible
        join groups using (user_id, group_id, message_kind)
       order by eligible.ended_at, eligible.id
    `)
    return rows.flatMap((row) => {
      const kind = row.message_kind
      if (kind !== 'code_plan_subscription_ended' && kind !== 'code_plan_ended') return []
      return [
        {
          id: String(row.id),
          userId: String(row.user_id),
          groupId: String(row.group_id),
          messageKind: kind as CodePlanEndedKind,
          endedAt: new Date(row.ended_at as string),
        },
      ]
    })
  }

  async markAccessEndedMessageSent(
    entitlementId: string,
    expiresOn: string,
    messageKind: AccessEndedKind,
    now: Date,
  ): Promise<void> {
    await this.db
      .insert(entitlementLifecycleMessagesSent)
      .values({ entitlementId, expiresOn, messageKind, sentAt: now })
      .onConflictDoNothing()
  }
}
