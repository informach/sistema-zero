import {
  type AuthorizedLicenseEarlyEndV2,
  AuthorizedLicenseEarlyEndV2Schema,
  type AuthorizedProfileSelection,
  AuthorizedProfileSelectionSchema,
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  type ProfileSelectionCommand,
  ProfileSelectionCommandSchema,
  type PurchaseRefundCommand,
  PurchaseRefundCommandSchema,
  type SubscriptionEndCommand,
  SubscriptionEndCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  AcceptedEarlyExit,
  type EarlyExitIntentReader,
  EarlyExitIntentUnavailableError,
} from '../../domain/commerce/accepted-early-exit'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyCommerceAuthorityReader } from '../../domain/ports/family-commerce-authority.port'
import type { PurchaseFulfillment } from '../../domain/ports/purchase-fulfillment.port'
import { invalidateToolOwnership } from '../creations/tool-ownership-cache'
import { WorkshopTicketFulfillment } from './workshop-ticket-fulfillment'

/** The repository owns one commercial operation, never N independently committed subcommands. */
export class FulfillPurchasedComponentsService {
  constructor(
    private readonly deps: {
      purchases: PurchaseFulfillment
      clock: () => Date
      earlyExitIntents?: EarlyExitIntentReader
      authority?: FamilyCommerceAuthorityReader
      /** Ingresso de oficina oficial; ausente = segue `awaiting_dependency` no repositório. */
      workshops?: Pick<WorkshopTicketFulfillment, 'fulfill'>
    },
  ) {}

  async fulfill(input: ComponentFulfillmentCommand) {
    const command = ComponentFulfillmentCommandSchema.parse(input)
    // O ingresso confirma a vaga reservada no serviço das oficinas (sob a trava da turma).
    if (this.deps.workshops && WorkshopTicketFulfillment.handles(command))
      return this.deps.workshops.fulfill(command)
    return this.deps.purchases.fulfill(command, this.deps.clock())
  }

  async selectProfiles(input: ProfileSelectionCommand) {
    return this.deps.purchases.selectProfiles(
      ProfileSelectionCommandSchema.parse(input),
      this.deps.clock(),
    )
  }

  async endSubscription(input: SubscriptionEndCommand) {
    return this.deps.purchases.endSubscription(
      SubscriptionEndCommandSchema.parse(input),
      this.deps.clock(),
    )
  }

  /**
   * Estorno total de um pagamento do pedido (decisão 5): revoga a entrega que ele financiou. Quando
   * algo mudou, as contas indicadas esquecem a posse em cache e o Multiplayer reconfere as salas
   * delas na hora (`access_ended`, o caminho da matrícula revogada).
   */
  async refundPurchase(input: PurchaseRefundCommand) {
    const command = PurchaseRefundCommandSchema.parse(input)
    const receipt = await this.deps.purchases.refundPurchase(command, this.deps.clock())
    if (receipt.status === 'completed' && receipt.effect !== 'unchanged')
      invalidateToolOwnership(command.notifyAccountIds)
    return receipt
  }

  async endLicenseEarly(input: AuthorizedLicenseEarlyEndV2) {
    const delivery = AuthorizedLicenseEarlyEndV2Schema.parse(input)
    if (!this.deps.earlyExitIntents) throw new EarlyExitIntentUnavailableError()
    const accepted = await AcceptedEarlyExit.capture(
      delivery,
      this.deps.earlyExitIntents,
      this.deps.clock,
    )
    const result = await this.deps.purchases.endLicenseEarly(
      delivery.command,
      this.deps.clock(),
      accepted,
    )
    accepted.assertCurrent()
    return result
  }

  /** O ator é transporte S2S: o comando/recibo e seu hash histórico não recebem o atestado. */
  async selectProfilesAuthorized(input: AuthorizedProfileSelection) {
    const { accountId, command } = AuthorizedProfileSelectionSchema.parse(input),
      startedAt = this.deps.clock()
    if (!this.deps.authority) throw new ParentAuthorityUnavailableError()
    if (command.beneficiary.kind !== 'family')
      throw new ForbiddenError('A seleção exige a família da compra.')
    const familyId = command.beneficiary.familyId
    const scope = await this.deps.authority.selectionScope(accountId, familyId, command.profileIds)
    const assertCurrent = () => {
      if (
        scope.accountId !== accountId ||
        scope.familyId !== familyId ||
        JSON.stringify(scope.profileIds) !== JSON.stringify(command.profileIds) ||
        !isCurrentFamilyCommerceProof(scope, startedAt, this.deps.clock())
      )
        throw new ParentAuthorityUnavailableError()
      if (!scope.allowed)
        throw new ForbiddenError('A conta não administra estes perfis da família.')
    }
    assertCurrent()
    const receipt = await this.deps.purchases.selectProfiles(command, this.deps.clock(), {
      assertCurrent,
      currentTime: () => {
        assertCurrent()
        return this.deps.clock()
      },
    })
    assertCurrent()
    return receipt
  }
}
