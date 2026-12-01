import type { AccessGrant, GrantBeneficiary } from '@sistemazero/core/access-rights'
import {
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  type ComponentFulfillmentReceipt,
  type ProfileSelectionCommand,
  ProfileSelectionCommandSchema,
  type ProfileSelectionReceipt,
} from '@sistemazero/core/commerce/family-order'
import type { PurchasedOfferComponent } from '@sistemazero/core/family-commerce'
import { stableAccessId } from '../../domain/access-rights/stable-id'
import { EntitlementConflictError } from '../../domain/entitlement/entitlement.errors'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { PurchaseSourceView } from '../../infrastructure/persistence/drizzle/purchase-source.reader'

export const PURCHASE_FULFILLMENT_POLICY = 'family-purchase-fulfillment-v1'

const WORKSHOP_RESOURCES = new Set([
  'workshop_occurrence',
  'official_workshop_participation',
  'official_workshop_group',
  'workshop_package',
])

/** Fonte de compra estável por pedido e componente: a mesma em todo retry e renovação. */
export function purchaseSourceId(orderId: string, componentId: string) {
  return stableAccessId('purchase-source', orderId, componentId)
}

/**
 * Entrega de componente comprado (P1-05). A licença sai do snapshot congelado (recursos, ações,
 * capacidade, vigência), nunca do catálogo atual; a fonte é `purchase` por pedido e componente e
 * a geração vira a versão (renovação verificada = versão seguinte). Repetir a mesma operação
 * devolve o mesmo recibo e não cria segunda licença nem estende duas vezes.
 */
export class FulfillPurchasedComponentsService {
  constructor(
    private readonly deps: {
      rights: Pick<AccessRightsRepository, 'applySource' | 'allocate'>
      sources: { current(sourceId: string): Promise<PurchaseSourceView | null> }
      clock: () => Date
    },
  ) {}

  async fulfill(input: ComponentFulfillmentCommand): Promise<ComponentFulfillmentReceipt> {
    const command = ComponentFulfillmentCommandSchema.parse(input)
    const component = command.component
    const delivery = component.delivery
    const pending = (reason: string): ComponentFulfillmentReceipt => ({
      status: 'awaiting_dependency',
      operationId: command.operationId,
      dependency: 'P1-16',
      reason,
    })
    if (component.duration.kind === 'workshop_occurrences')
      return pending('Ingresso da oficina: ocorrência e participação são da P1-16.')
    if (
      delivery.kind === 'resource_access' &&
      delivery.resources.some((resource) => WORKSHOP_RESOURCES.has(resource.kind))
    )
      return pending('Recurso de oficina: ocorrência e participação são da P1-16.')

    let grantsFrom: PurchasedOfferComponent
    let capacity: number | null
    let preselected: readonly string[] = []
    if (delivery.kind === 'resource_access') {
      grantsFrom = component
      capacity = delivery.profileCapacity
    } else {
      if (delivery.parent.kind !== 'purchase_component' || !command.parentComponent)
        return {
          status: 'needs_review',
          operationId: command.operationId,
          reason: 'Perfil extra em plano já existente é da troca de plano (P1-06).',
        }
      grantsFrom = command.parentComponent
      capacity = delivery.additionalProfiles
      preselected =
        delivery.allocation.kind === 'selected_profiles' ? delivery.allocation.profileIds : []
    }
    if (grantsFrom.delivery.kind !== 'resource_access')
      return {
        status: 'needs_review',
        operationId: command.operationId,
        reason: 'O plano principal do perfil extra não concede recursos.',
      }
    const beneficiary: GrantBeneficiary =
      command.beneficiary.kind === 'family'
        ? { kind: 'family', familyId: command.beneficiary.familyId }
        : { kind: 'profile', profileId: command.beneficiary.profileId }
    if ((beneficiary.kind === 'profile') !== (capacity === null))
      return {
        status: 'needs_review',
        operationId: command.operationId,
        reason: 'Beneficiário incompatível com a capacidade comprada.',
      }

    const sourceId = purchaseSourceId(command.orderId, command.componentId)
    const source = { kind: 'purchase' as const, id: sourceId, version: command.generation }
    const grants: AccessGrant[] = grantsFrom.delivery.resources.map((resource, index) => ({
      id: stableAccessId('purchase-grant', sourceId, String(command.generation), String(index)),
      beneficiary,
      source,
      resource,
      actions: [...(grantsFrom.delivery as { actions: AccessGrant['actions'] }).actions],
      startsAt: command.period.startsAt,
      endsAt: command.period.endsAt,
      policyVersion: PURCHASE_FULFILLMENT_POLICY,
      status: 'active',
    }))
    const receipt = await this.deps.rights.applySource(
      {
        operationId: command.operationId,
        expectedVersion: command.generation - 1,
        source,
        beneficiary,
        profileCapacity: capacity,
        state: 'confirmed',
        grants,
      },
      this.deps.clock(),
    )
    const allocationIds: string[] = []
    // Perfis escolhidos na compra: alocação na mesma chave estável (a escolha tardia usa outra rota).
    if (command.generation === 1)
      for (const profileId of preselected) {
        const allocationId = stableAccessId('purchase-allocation', sourceId, profileId)
        await this.deps.rights.allocate(
          {
            operationId: stableAccessId('purchase-allocation-op', command.operationId, profileId),
            allocationId,
            source: { kind: 'purchase', id: sourceId, version: command.generation },
            profileId,
          },
          this.deps.clock(),
        )
        allocationIds.push(allocationId)
      }
    return {
      status: 'completed',
      operationId: receipt.operationId,
      source: { kind: 'purchase', id: sourceId, version: receipt.version },
      grantIds: grants.map((grant) => grant.id),
      allocationIds,
    }
  }

  /**
   * Escolha posterior dos perfis cobertos: aloca na versão atual da fonte comprada até a
   * capacidade, sem nenhuma cobrança. A fonte precisa ser da mesma família do comando.
   */
  async selectProfiles(input: ProfileSelectionCommand): Promise<ProfileSelectionReceipt> {
    const command = ProfileSelectionCommandSchema.parse(input)
    const sourceId = purchaseSourceId(command.orderId, command.componentId)
    const source = await this.deps.sources.current(sourceId)
    const ownerId =
      command.beneficiary.kind === 'family'
        ? command.beneficiary.familyId
        : command.beneficiary.profileId
    if (
      source?.state !== 'confirmed' ||
      source.profileCapacity === null ||
      source.beneficiaryKind !== command.beneficiary.kind ||
      source.beneficiaryId !== ownerId
    )
      throw new EntitlementConflictError('A compra ainda não está entregue para esta família.')
    const allocationIds: string[] = []
    for (const profileId of command.profileIds) {
      const allocationId = stableAccessId('purchase-allocation', sourceId, profileId)
      await this.deps.rights.allocate(
        {
          operationId: stableAccessId('purchase-allocation-op', command.operationId, profileId),
          allocationId,
          source: { kind: 'purchase', id: sourceId, version: source.version },
          profileId,
        },
        this.deps.clock(),
      )
      allocationIds.push(allocationId)
    }
    const after = await this.deps.sources.current(sourceId)
    return {
      operationId: command.operationId,
      allocationIds,
      capacity: source.profileCapacity,
      allocated: after?.activeAllocations ?? source.activeAllocations,
    }
  }
}
