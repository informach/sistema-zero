import {
  type AuthorizedLicenseEarlyEndV2,
  AuthorizedLicenseEarlyEndV2Schema,
  type AuthorizedProfileSelection,
  AuthorizedProfileSelectionSchema,
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  type ProfileSelectionCommand,
  ProfileSelectionCommandSchema,
  type SubscriptionEndCommand,
  SubscriptionEndCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import { ForbiddenError } from '@sistemazero/core/http'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import {
  AcceptedEarlyExit,
  type EarlyExitIntentReader,
  EarlyExitIntentUnavailableError,
} from '../../domain/commerce/accepted-early-exit'
import { purchaseSourceId } from '../../domain/commerce/purchase-delivery'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyCommerceAuthorityReader } from '../../domain/ports/family-commerce-authority.port'
import type { PurchaseFulfillment } from '../../domain/ports/purchase-fulfillment.port'
import type { FamilyDependencyAdmission } from '../profile-admission/family-dependency-admission'
import { WorkshopTicketFulfillment } from './workshop-ticket-fulfillment'

/** The repository owns one commercial operation, never N independently committed subcommands. */
export class FulfillPurchasedComponentsService {
  constructor(
    private readonly deps: {
      purchases: PurchaseFulfillment
      clock: () => Date
      earlyExitIntents?: EarlyExitIntentReader
      authority?: FamilyCommerceAuthorityReader
      dependency?: Pick<
        FamilyDependencyAdmission,
        'prepare' | 'prepareRequired' | 'prepareInherited'
      >
      /** Ingresso de oficina oficial; ausente = segue `awaiting_dependency` no repositório. */
      workshops?: Pick<WorkshopTicketFulfillment, 'fulfill'>
    },
  ) {}

  async fulfill(input: ComponentFulfillmentCommand) {
    const command = ComponentFulfillmentCommandSchema.parse(input)
    // O ingresso confirma a vaga reservada no serviço das oficinas (sob a trava da turma).
    if (this.deps.workshops && WorkshopTicketFulfillment.handles(command))
      return this.deps.workshops.fulfill(command)
    const dependency = await this.prepareDependency(command)
    const result = await this.deps.purchases.fulfill(
      command,
      dependency?.assertCurrent() ?? this.deps.clock(),
      dependency,
    )
    dependency?.assertCurrent()
    return result
  }

  private async prepareDependency(command: ComponentFulfillmentCommand) {
    const delivery = command.component.delivery
    if (
      command.generation !== 1 ||
      command.beneficiary.kind !== 'family' ||
      delivery.kind !== 'family_profile_extension' ||
      delivery.allocation.kind !== 'selected_profiles'
    )
      return undefined
    const source = {
      kind: 'purchase' as const,
      id: purchaseSourceId(command.orderId, command.componentId),
    }
    if (delivery.parent.kind === 'existing_family_license') {
      const prepared = await this.deps.dependency?.prepareInherited(
        source,
        { kind: 'purchase', id: delivery.parent.licenseId },
        delivery.allocation.profileIds,
      )
      return prepared?.required ? prepared : undefined
    }
    const parent = command.parentComponent?.delivery
    if (
      parent?.kind !== 'resource_access' ||
      !parent.resources.some(
        (resource) => resource.kind === 'digital_catalog' && resource.audience === 'family',
      )
    )
      return undefined
    if (!this.deps.dependency) throw new FamilyDependencyUnavailableError()
    return this.deps.dependency.prepareRequired(source, delivery.allocation.profileIds)
  }

  async selectProfiles(input: ProfileSelectionCommand) {
    const command = ProfileSelectionCommandSchema.parse(input)
    const captured = await this.deps.dependency?.prepare(
      { kind: 'purchase', id: purchaseSourceId(command.orderId, command.componentId) },
      command.profileIds,
    )
    const dependency = captured?.required ? captured : undefined
    const result = await this.deps.purchases.selectProfiles(
      command,
      dependency?.assertCurrent() ?? this.deps.clock(),
      undefined,
      dependency,
    )
    dependency?.assertCurrent()
    return result
  }

  async endSubscription(input: SubscriptionEndCommand) {
    return this.deps.purchases.endSubscription(
      SubscriptionEndCommandSchema.parse(input),
      this.deps.clock(),
    )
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
    const window = createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new ParentAuthorityUnavailableError(),
    })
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
        !isCurrentFamilyCommerceProof(scope, startedAt, window.current())
      )
        throw new ParentAuthorityUnavailableError()
      if (!scope.allowed)
        throw new ForbiddenError('A conta não administra estes perfis da família.')
    }
    assertCurrent()
    window.narrow(scope.validUntil)
    const dependency = await this.deps.dependency?.prepare(
      { kind: 'purchase', id: purchaseSourceId(command.orderId, command.componentId) },
      command.profileIds,
      window,
    )
    const receipt = await this.deps.purchases.selectProfiles(
      command,
      this.deps.clock(),
      {
        assertCurrent,
        remainingMs: window.remainingMs,
        currentTime: () => {
          assertCurrent()
          return window.current()
        },
      },
      dependency,
    )
    assertCurrent()
    return receipt
  }
}
