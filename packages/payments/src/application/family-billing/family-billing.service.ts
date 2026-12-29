import type { ExitReason } from '@sistemazero/core/business-metrics'
import { isRecentGuardianAuth } from '@sistemazero/core/security'
import {
  type FamilyAdultContacts,
  type FamilyBillingAuthority,
  type FamilyBillingScope,
  FamilyBillingScopeRequiredError,
  type FamilySubscriptionAction,
  type FamilySubscriptionActionKind,
  type FamilySubscriptionActionRepository,
  FamilySubscriptionActionTakenError,
  type FamilySubscriptionNoticeRepository,
  type FamilySubscriptionReadRepository,
  familyIdOfSubscription,
  firstNameOf,
  ParentReauthRequiredError,
} from '../../domain/family-billing/family-billing'
import type { PaymentKind } from '../../domain/payment/payment-kind'
import type { SubscriptionMyReadRepository } from '../../domain/ports/subscription-my-read.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../domain/subscription/subscription.errors'
import type { Logger } from '../../infrastructure/logging/logger'
import type { RecordExitReasonService } from '../business-metrics/business-metrics.service'
import {
  type CancelSubscriptionService,
  SubscriptionCancellationPendingError,
} from '../cancel-subscription/cancel-subscription.service'
import type {
  FamilyPaymentListItem,
  ListMyPaymentsService,
} from '../list-my-payments/list-my-payments.service'
import type { ListMySubscriptionsService } from '../list-my-subscriptions/list-my-subscriptions.service'
import type { Paginated } from '../mappers/paginated'
import type { MySubscriptionView, PauseReminderView } from '../mappers/subscription-view'
import type { PauseSubscriptionService } from '../subscription-pause/pause-subscription.service'

const PAUSE_REAUTH_MESSAGE = 'Confirme que é você para pausar a assinatura.'
const CANCEL_REAUTH_MESSAGE = 'Confirme que é você para cancelar a renovação.'

export type FamilySubscriptionItemView = Omit<MySubscriptionView, 'card'> & {
  /**
   * Bandeira e final do cartão: só quando quem paga é um adulto ATUAL da família. Assinatura da
   * família paga por quem saiu dela (ou por conta que não está entre os adultos) vem com `null`.
   */
  card: MySubscriptionView['card'] | null
  /** Primeiro nome de quem paga, só se for adulto atual (nunca e-mail nem CPF). */
  payerFirstName: string | null
  /** A assinatura é paga por quem está vendo (o e-mail da sessão). */
  isMine: boolean
  /** Trocar o cartão: só quem paga E tem `manage_billing` na família. */
  canManageCard: boolean
}

export interface FamilySubscriptionsView {
  items: FamilySubscriptionItemView[]
  adults: Array<{ firstName: string | null; isYou: boolean }>
  principalFirstName: string | null
  callerCanManageBilling: boolean
}

/**
 * A cobrança da família (Mesa da família, lote 6). A família vem SEMPRE do Auth
 * (`billing_view_scope` da conta da sessão); a assinatura só é carregada pelo id E pela família E
 * pela origem do pedido familiar (outra família ou assinatura comum = 404). Pausar e cancelar
 * reaproveitam os serviços de sempre (`executeForFamily`) e passam pela trava da primeira ação
 * (`family_subscription_actions`): pausa e cancelamento ao mesmo tempo, ou dois adultos ao mesmo
 * tempo, aplicam UMA ação; a mesma ação repetida segue idempotente. Depois do aceite, o aviso vai
 * aos adultos atuais (inclusive pelas rotas `my` antigas, quando a assinatura é da família).
 */
export class FamilyBillingService {
  constructor(
    private readonly deps: {
      authority: FamilyBillingAuthority
      contacts: FamilyAdultContacts
      familyRead: FamilySubscriptionReadRepository
      myRead: Pick<SubscriptionMyReadRepository, 'findByEmailAndId'>
      subscriptions: Pick<SubscriptionRepository, 'findById'>
      claims: FamilySubscriptionActionRepository
      cancel: Pick<CancelSubscriptionService, 'executeForFamily'>
      pause: Pick<PauseSubscriptionService, 'executeForFamily'>
      list: Pick<ListMySubscriptionsService, 'executeForFamily'>
      payments: Pick<ListMyPaymentsService, 'executeForFamily'>
      exitReason?: Pick<RecordExitReasonService, 'executeForFamily'>
      /** Os avisos duráveis aos adultos (gravados depois do aceite). Ausente = sem aviso. */
      notices?: Pick<FamilySubscriptionNoticeRepository, 'enqueue'> | null
      /** Adianta o trabalhador dos avisos depois de gravá-los. */
      wakeNotices?: () => void
      logger: Logger
      clock?: () => Date
    },
  ) {}

  private now(): Date {
    return (this.deps.clock ?? (() => new Date()))()
  }

  /** A família da conta pelo Auth; ex-membro ou sem família = 403 com código. */
  async scopeFor(
    accountId: string,
    options?: { regularSessionId?: string },
  ): Promise<FamilyBillingScope> {
    const scope = await this.deps.authority.readScope(accountId, options)
    if (!scope?.adultAccountIds.includes(accountId)) throw new FamilyBillingScopeRequiredError()
    return scope
  }

  /**
   * Pausar e cancelar pela família: a família E a sessão regular lidas no Auth na mesma chamada.
   * O login recente vale pela hora que o Auth leu no banco para a sessão viva desta conta (não
   * só pela claim do token, que o Gateway repassa e a rota já conferiu antes).
   */
  private async scopeForAction(
    accountId: string,
    regularSessionId: string,
    message: string,
  ): Promise<FamilyBillingScope> {
    const scope = await this.scopeFor(accountId, { regularSessionId })
    if (!scope.session || !isRecentGuardianAuth(scope.session.authenticatedAt, this.now()))
      throw new ParentReauthRequiredError(message)
    return scope
  }

  async listSubscriptions(
    accountId: string,
    callerEmail: string,
  ): Promise<FamilySubscriptionsView> {
    const scope = await this.scopeFor(accountId)
    const { items } = await this.deps.list.executeForFamily(scope.familyId)
    const email = callerEmail.trim().toLowerCase()
    const others = items.some((item) => (item.customerEmail ?? '').trim().toLowerCase() !== email)
    const contacts = others
      ? await this.deps.contacts.read(scope.adultAccountIds.filter((id) => id !== accountId))
      : []
    const accountByEmail = new Map(
      contacts
        .filter((contact) => scope.adultAccountIds.includes(contact.accountId))
        .map((contact) => [contact.email.trim().toLowerCase(), contact.accountId]),
    )
    return {
      items: items.map(({ customerEmail, customerName: _name, card, ...view }) => {
        const payer = (customerEmail ?? '').trim().toLowerCase()
        const isMine = payer !== '' && payer === email
        // Quem paga precisa ser adulto ATUAL: quem saiu da família não tem nome nem cartão aqui.
        const payerAccount = isMine ? accountId : accountByEmail.get(payer)
        return {
          ...view,
          card: payerAccount ? card : null,
          payerFirstName: payerAccount
            ? (scope.adultFirstNames[payerAccount] ??
              firstNameOf(contacts.find((item) => item.accountId === payerAccount)?.firstName))
            : null,
          isMine,
          canManageCard: isMine && scope.callerCanManageBilling,
        }
      }),
      adults: scope.adultAccountIds.map((id) => ({
        firstName: scope.adultFirstNames[id] ?? null,
        isYou: id === accountId,
      })),
      principalFirstName: scope.adultFirstNames[scope.principalAccountId] ?? null,
      callerCanManageBilling: scope.callerCanManageBilling,
    }
  }

  async pause(
    accountId: string,
    id: string,
    days: number,
    regularSessionId: string,
  ): Promise<{ subscription: MySubscriptionView; reminder: PauseReminderView }> {
    const scope = await this.scopeForAction(accountId, regularSessionId, PAUSE_REAUTH_MESSAGE)
    const subscription = await this.deps.familyRead.findByFamilyAndId(scope.familyId, id)
    if (!subscription) throw new SubscriptionNotFoundError(id)
    return this.withClaim(
      subscription,
      scope.familyId,
      accountId,
      'pause',
      () => scope,
      days,
      (chosenDays) =>
        this.deps.pause.executeForFamily(
          scope.familyId,
          subscription.id,
          accountId,
          chosenDays ?? days,
        ),
    )
  }

  async cancel(
    accountId: string,
    id: string,
    regularSessionId: string,
    reason?: ExitReason,
  ): Promise<MySubscriptionView> {
    const scope = await this.scopeForAction(accountId, regularSessionId, CANCEL_REAUTH_MESSAGE)
    const subscription = await this.deps.familyRead.findByFamilyAndId(scope.familyId, id)
    if (!subscription) throw new SubscriptionNotFoundError(id)
    // O motivo entra só depois do pedido aceito (concluído ou aguardando a operadora).
    const remember = async () => {
      if (!reason || !this.deps.exitReason) return
      await this.deps.exitReason
        .executeForFamily({
          familyRead: this.deps.familyRead,
          familyId: scope.familyId,
          subscriptionId: subscription.id,
          reason,
          actorId: accountId,
        })
        .catch(() => undefined)
    }
    try {
      const canceled = await this.withClaim(
        subscription,
        scope.familyId,
        accountId,
        'cancel',
        () => scope,
        null,
        () => this.deps.cancel.executeForFamily(scope.familyId, subscription.id, accountId),
      )
      await remember()
      return canceled
    } catch (error) {
      if (error instanceof SubscriptionCancellationPendingError) await remember()
      throw error
    }
  }

  /**
   * As rotas `my` antigas (pelo e-mail de quem paga): quando a assinatura é do pedido familiar, o
   * pedido passa pela MESMA trava e os adultos atuais recebem o aviso. A família do aviso é a da
   * assinatura, conferida contra a do Auth para a conta que pediu (outra família: sem aviso).
   */
  async guardMyAction<T>(
    input: {
      email: string
      id: string
      accountId: string
      action: FamilySubscriptionActionKind
      reminderDays?: number
    },
    run: (chosenDays: number | null) => Promise<T>,
  ): Promise<T> {
    const subscription = await this.deps.myRead.findByEmailAndId(input.email, input.id)
    const familyId = subscription ? familyIdOfSubscription(subscription) : null
    if (!subscription || !familyId) return run(input.reminderDays ?? null)
    let scope: FamilyBillingScope | null | undefined
    const lazyScope = async () => {
      if (scope === undefined)
        scope = await this.deps.authority.readScope(input.accountId).catch(() => null)
      return scope?.familyId === familyId ? scope : null
    }
    return this.withClaim(
      subscription,
      familyId,
      input.accountId,
      input.action,
      lazyScope,
      input.reminderDays ?? null,
      run,
    )
  }

  /**
   * O histórico da família. As compras de quem vê vêm completas, como em "minhas compras"; as do
   * outro adulto só quando são da família (`metadata.familyId` ou pedido/assinatura desta
   * família) e numa visão MÍNIMA, sem Pix, boleto, cartão, descrição nem metadata. Os e-mails dos
   * adultos atuais vêm do Auth; o do leitor é o da sessão.
   */
  async listPayments(
    accountId: string,
    callerEmail: string,
    filter: { limit: number; offset: number; kind?: PaymentKind },
  ): Promise<Paginated<FamilyPaymentListItem>> {
    const scope = await this.scopeFor(accountId)
    const ownEmail = callerEmail.trim().toLowerCase()
    const others = scope.adultAccountIds.filter((id) => id !== accountId)
    const contacts = others.length ? await this.deps.contacts.read(others) : []
    const nameByEmail = new Map(
      contacts
        .filter((contact) => others.includes(contact.accountId))
        .map((contact) => [
          contact.email.trim().toLowerCase(),
          scope.adultFirstNames[contact.accountId] ?? firstNameOf(contact.firstName),
        ]),
    )
    nameByEmail.delete(ownEmail)
    return this.deps.payments.executeForFamily({
      ...filter,
      familyId: scope.familyId,
      ownEmail,
      ownFirstName: scope.adultFirstNames[accountId] ?? null,
      otherEmails: [...nameByEmail.keys()],
      payerFirstNameOf: (email) =>
        email ? (nameByEmail.get(email.trim().toLowerCase()) ?? null) : null,
    })
  }

  private async withClaim<T>(
    subscription: SubscriptionAggregate,
    familyId: string,
    accountId: string,
    action: FamilySubscriptionActionKind,
    scopeOf: () => FamilyBillingScope | null | Promise<FamilyBillingScope | null>,
    reminderDays: number | null,
    run: (chosenDays: number | null) => Promise<T>,
  ): Promise<T> {
    let claim: FamilySubscriptionAction | null = await this.deps.claims.find(subscription.id)
    let mine = false
    if (claim && claim.action !== action) throw new FamilySubscriptionActionTakenError(claim.action)
    // Sem trava gravada e sem pedido de encerramento: esta é a primeira ação. Uma assinatura já
    // encerrada (ou pedida antes deste lote) segue o caminho idempotente de sempre, sem aviso.
    if (!claim && subscription.status === 'ACTIVE' && !subscription.cancelRequestedAt) {
      const outcome = await this.deps.claims.claim({
        subscriptionId: subscription.id,
        familyId,
        action,
        actorAccountId: accountId,
        requestedAt: this.now(),
        reminderDays: action === 'pause' ? reminderDays : null,
      })
      if (outcome.current.action !== action)
        throw new FamilySubscriptionActionTakenError(outcome.current.action)
      claim = outcome.current
      mine = outcome.claimed
    }
    // A segunda aba não muda a escolha que o primeiro adulto já registrou.
    const chosenDays = claim?.reminderDays ?? reminderDays
    let accepted = false
    try {
      const result = await run(chosenDays)
      accepted = true
      return result
    } catch (error) {
      if (error instanceof SubscriptionCancellationPendingError) accepted = true
      else if (mine && claim) await this.releaseIfNotRequested(claim)
      throw error
    } finally {
      if (accepted && claim) await this.notify(claim, scopeOf, chosenDays)
    }
  }

  /** Desfaz a trava só quando o pedido de encerramento não chegou a ser gravado. */
  private async releaseIfNotRequested(claim: FamilySubscriptionAction): Promise<void> {
    try {
      const fresh = await this.deps.subscriptions.findById(claim.subscriptionId)
      if (!fresh?.cancelRequestedAt) await this.deps.claims.release(claim)
    } catch {
      this.deps.logger.warn('family_subscription.claim_release_failed', {
        subscriptionId: claim.subscriptionId,
      })
    }
  }

  /**
   * Grava um aviso por adulto atual (durável; o trabalhador entrega e repete). Sem a família agora
   * (Auth fora) ou com a gravação falhando, a ação fica sem aviso gravado e a varredura do
   * trabalhador grava depois: o pedido já aceito nunca muda por causa do aviso.
   */
  private async notify(
    claim: FamilySubscriptionAction,
    scopeOf: () => FamilyBillingScope | null | Promise<FamilyBillingScope | null>,
    reminderDays: number | null,
  ): Promise<void> {
    if (!this.deps.notices) return
    try {
      const scope = await scopeOf()
      if (!scope || scope.familyId !== claim.familyId) return
      await this.deps.notices.enqueue({
        action: claim,
        recipients: scope.adultAccountIds,
        reminderDays,
        now: this.now(),
      })
      this.deps.wakeNotices?.()
    } catch {
      this.deps.logger.warn('family_subscription.notice_enqueue_pending', {
        subscriptionId: claim.subscriptionId,
        action: claim.action,
      })
    }
  }
}
