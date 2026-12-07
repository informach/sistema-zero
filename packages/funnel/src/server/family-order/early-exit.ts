import {
  type EarlyExitAcceptanceRecord,
  type FamilyEarlyExitCandidate,
  type FamilyEarlyExitLine,
  type FamilyEarlyExitOverview,
  FamilyEarlyExitRequestSchema,
  type FamilyEarlyExitState,
  type FamilyEarlyExitView,
  type FamilyWorkshopRefundView,
  type LicenseEarlyEndSource,
  type PartialRefundReceipt,
} from '@sistemazero/core/commerce/family-order'
import {
  isFamilyBaseDelivery,
  type PurchasedOfferComponent,
  refundUnusedDays,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import type { CurrentEarlyExitAuthority } from './early-exit-authority'
import {
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  PartialRefundRefusedError,
  type PartialRefunds,
} from './ports'

/**
 * Saída antecipada do plano de 12 meses e das crianças extras dele (proposta Família, "Perfis
 * extras e devolução por componente"). A equipe pede; o Members encerra a fonte na hora (a base
 * leva as extras vinculadas, a extra sozinha não toca a base) e devolve, por fonte, o período que
 * ela comprou; aqui cada fonte vira a memória de cálculo de `refundUnusedDays` sobre o dinheiro
 * que o componente efetivamente pagou (crédito não é dinheiro) e uma devolução no Payments, com a
 * chave da operação e da fonte. Devolução só é concluída com a liquidação confirmada pelo provedor.
 */
export type EarlyExitRole = 'base' | 'extra'

/** Fatos do componente pedido, lidos do pedido gravado. */
export type EarlyExitComponentFacts = Readonly<{
  familyId: string
  expectedState: string
  basis: EarlyExitAcceptanceRecord['basis'] | null
  component: PurchasedOfferComponent
  /** Prova local do contrato original da base; coterminalidade não basta. */
  annualParent: boolean
  fundingKind: 'recurring' | 'one_time'
  funded: boolean
  reviewReason: string | null
  /** Período da entrega concluída (geração 1), quando houver. */
  period: Readonly<{ startsAt: string; endsAt: string }> | null
  /** Renovação já paga da mesma família começando no fim deste período. */
  renewalPaid: boolean
}>

/** Dinheiro de um componente: os pagamentos confirmados que o financiam (sem crédito). */
export type EarlyExitMoney = Readonly<{
  orderId: string
  componentId: string
  /** `null`: financiamento confirmado sem o pagamento identificado. */
  paymentIds: readonly (string | null)[]
  paidCents: number
}>

export type EarlyExitCandidateFacts = EarlyExitMoney &
  Readonly<{
    component: PurchasedOfferComponent
    annualParent: boolean
    fundingKind: 'recurring' | 'one_time'
    period: Readonly<{ startsAt: string; endsAt: string }>
  }>

export type EarlyExitRecord = FamilyEarlyExitView

export interface EarlyExitStore {
  componentFacts(
    orderId: string,
    componentId: string,
    authority: CurrentEarlyExitAuthority,
  ): Promise<EarlyExitComponentFacts | null>
  /** Grava o pedido. Mesma operação com outros dados → `FamilyOrderConflictError`. */
  begin(
    input: Readonly<{
      operationId: string
      familyId: string
      orderId: string
      componentId: string
      actorId: string
      reason: string
      endsAt: Date
      now: Date
      expectedState: string
      basis: EarlyExitAcceptanceRecord['basis']
    }>,
    authority: CurrentEarlyExitAuthority,
  ): Promise<EarlyExitRecord>
  get(operationId: string, authority?: CurrentEarlyExitAuthority): Promise<EarlyExitRecord | null>
  acceptance(operationId: string): Promise<EarlyExitAcceptanceRecord | null>
  rearm(operationId: string, authority: CurrentEarlyExitAuthority): Promise<EarlyExitRecord>
  /** Dinheiro de cada fonte do Members, pela entrega concluída que a criou. */
  sourceMoney(sourceIds: readonly string[]): Promise<ReadonlyMap<string, readonly EarlyExitMoney[]>>
  /** Já devolvido (ou saindo) por outras saídas, por `pedido:componente`. */
  refundedBefore(
    operationId: string,
    pairs: readonly Readonly<{ orderId: string; componentId: string }>[],
  ): Promise<ReadonlyMap<string, number>>
  /** Resposta do Members gravada uma vez: só sai de `requested`. */
  settle(
    operationId: string,
    input: Readonly<{
      state: FamilyEarlyExitState
      note: string | null
      lines: FamilyEarlyExitLine[]
    }>,
    now: Date,
  ): Promise<EarlyExitRecord>
  /** Atualiza uma linha ainda pendente e recalcula o estado; linha terminal não muda. */
  updateLine(
    operationId: string,
    sourceId: string,
    patch: Pick<FamilyEarlyExitLine, 'refundState' | 'providerStatus' | 'note'>,
    now: Date,
  ): Promise<EarlyExitRecord>
  candidates(
    familyId: string,
    now: Date,
    authority?: CurrentEarlyExitAuthority,
  ): Promise<readonly EarlyExitCandidateFacts[]>
  list(familyId: string, authority?: CurrentEarlyExitAuthority): Promise<readonly EarlyExitRecord[]>
  /** Saídas em aberto sem movimento desde `cutoff`. */
  due(cutoff: Date, limit: number, attemptedAt: Date): Promise<readonly string[]>
}

export type EarlyExitDeps = Readonly<{
  store: EarlyExitStore
  members: Pick<MembersDelivery, 'endLicenseEarly'>
  refunds: PartialRefunds
  clock(): Date
  log(message: string, meta?: Record<string, unknown>): void
  /** As devoluções de oficina da família, mostradas na mesma visão (`workshop-refund-overview.ts`). */
  workshopRefunds?: (familyId: string) => Promise<FamilyWorkshopRefundView[]>
}>

const OverviewBody = z.strictObject({ familyId: z.uuid() })
const ResumeBody = z.strictObject({ operationId: z.uuid() })
/** Saída sem movimento por 2 minutos volta pelo ciclo; o Payments nunca reenvia a mesma chave. */
const RESUME_AFTER_MS = 2 * 60_000

/** Base ou extra do plano de 12 meses; o resto não tem saída antecipada aqui. */
export function earlyExitRole(
  component: PurchasedOfferComponent,
  fundingKind: 'recurring' | 'one_time',
  annualParent = false,
): EarlyExitRole | null {
  if (fundingKind !== 'one_time') return null
  const duration = component.duration
  const annual =
    (duration.kind === 'calendar_months' && duration.months === 12) || duration.kind === 'co_termed'
  if (!annual) return null
  if (component.delivery.kind === 'family_profile_extension') return annualParent ? 'extra' : null
  if (isFamilyBaseDelivery(component.delivery) && duration.kind === 'calendar_months') return 'base'
  return null
}

/** Estado da saída pelas linhas: pendente segura; sem pendência, qualquer problema é revisão. */
export function earlyExitState(lines: readonly FamilyEarlyExitLine[]): FamilyEarlyExitState {
  if (lines.some((line) => line.refundState === 'pending')) return 'refunding'
  if (lines.some((line) => line.refundState === 'rejected' || line.refundState === 'needs_review'))
    return 'needs_review'
  return 'completed'
}

const pairKey = (orderId: string, componentId: string) => `${orderId}:${componentId}`

/**
 * Uma linha por fonte encerrada pelo Members. Sem um único componente pago por um único
 * pagamento, a linha vai para a equipe: nunca se devolve um valor que não foi conferido.
 */
export function planEarlyExitLines(
  input: Readonly<{
    endsAt: string
    sources: readonly LicenseEarlyEndSource[]
    money: ReadonlyMap<string, readonly EarlyExitMoney[]>
    refundedBefore: ReadonlyMap<string, number>
  }>,
): FamilyEarlyExitLine[] {
  return input.sources.map((source) => {
    const empty = {
      sourceId: source.id,
      role: source.role,
      orderId: null,
      componentId: null,
      paymentId: null,
      memory: null,
      refundCents: 0,
      providerStatus: null,
    } as const
    const owners = input.money.get(source.id) ?? []
    const owner = owners[0]
    if (owners.length !== 1 || !owner)
      return {
        ...empty,
        refundState: 'needs_review',
        note: 'Fonte encerrada sem um pedido da família que a pague.',
      }
    const located = { ...empty, orderId: owner.orderId, componentId: owner.componentId }
    if (owner.paymentIds.length > 1)
      return {
        ...located,
        refundState: 'needs_review',
        note: 'Mais de um pagamento financia este componente.',
      }
    let memory: ReturnType<typeof refundUnusedDays>
    try {
      memory = refundUnusedDays({
        paidCents: owner.paidCents,
        alreadyRefundedCents:
          input.refundedBefore.get(pairKey(owner.orderId, owner.componentId)) ?? 0,
        purchasedStart: source.purchasedStart,
        purchasedEnd: source.purchasedEnd,
        exitAt: input.endsAt,
      })
    } catch (error) {
      return {
        ...located,
        refundState: 'needs_review',
        note: error instanceof Error ? error.message.slice(0, 300) : 'Cálculo recusado.',
      }
    }
    const paymentId = owner.paymentIds[0] ?? null
    if (memory.refundCents > 0 && !paymentId)
      return { ...located, memory, refundState: 'needs_review', note: 'Sem pagamento conferível.' }
    return {
      ...located,
      paymentId,
      memory: { ...memory },
      refundCents: memory.refundCents,
      refundState: memory.refundCents > 0 ? 'pending' : 'nothing_to_refund',
      note: null,
    }
  })
}

const brl = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`

export function earlyExitRefundReason(line: FamilyEarlyExitLine): string {
  const memory = line.memory
  if (!memory) throw new Error('Linha sem memória de cálculo.')
  const what = line.role === 'base' ? 'Plano de 12 meses' : 'Criança extra anual'
  return `${what}: saída antecipada, ${memory.unusedDays} de ${memory.purchasedDays} dias não usados sobre ${brl(memory.paidCents)} pagos.`
}

function refundStateOf(receipt: PartialRefundReceipt): FamilyEarlyExitLine['refundState'] {
  const state = receipt.refund.state
  return state === 'succeeded' ? 'succeeded' : state === 'rejected' ? 'rejected' : 'pending'
}

export function createEarlyExits(deps: EarlyExitDeps) {
  const { store, clock, log } = deps

  async function refundLine(record: EarlyExitRecord, line: FamilyEarlyExitLine) {
    if (line.refundState !== 'pending' || !line.paymentId) return record
    if (!line.orderId || !line.componentId)
      return store.updateLine(
        record.operationId,
        line.sourceId,
        {
          refundState: 'needs_review',
          providerStatus: null,
          note: 'Componente da devolução não comprovado.',
        },
        clock(),
      )
    try {
      const receipt = await deps.refunds.request({
        paymentId: line.paymentId,
        key: `early-exit:${record.operationId}:${line.sourceId}`,
        amountCents: line.refundCents,
        reason: earlyExitRefundReason(line),
        attribution: {
          kind: 'family_component_v1',
          familyId: record.familyId,
          orderId: line.orderId,
          componentId: line.componentId,
        },
      })
      const refundState = refundStateOf(receipt)
      return store.updateLine(
        record.operationId,
        line.sourceId,
        {
          refundState,
          providerStatus: receipt.refund.providerStatus,
          note: refundState === 'rejected' ? 'O provedor não realizou a devolução.' : null,
        },
        clock(),
      )
    } catch (error) {
      if (error instanceof PartialRefundRefusedError)
        return store.updateLine(
          record.operationId,
          line.sourceId,
          { refundState: 'needs_review', providerStatus: null, note: error.message.slice(0, 300) },
          clock(),
        )
      // Sem resposta: a linha continua pendente e o ciclo consulta pela mesma chave depois.
      log('family_order.early_exit.refund_pending', {
        operationId: record.operationId,
        sourceId: line.sourceId,
        error: error instanceof Error ? error.message : 'erro',
      })
      return record
    }
  }

  async function run(operationId: string): Promise<EarlyExitRecord> {
    let record = await store.get(operationId)
    if (!record) throw new FamilyOrderNotFoundError('Saída antecipada não encontrada.')
    if (record.state === 'requested') {
      const acceptance = await store.acceptance(operationId)
      if (!acceptance)
        return store.settle(
          operationId,
          {
            state: 'needs_review',
            note: 'Pedido histórico sem aceite atual comprovado; requer nova revisão explícita.',
            lines: [],
          },
          clock(),
        )
      const receipt = await deps.members.endLicenseEarly(
        {
          operationId: record.operationId,
          orderId: record.orderId,
          componentId: record.componentId,
          endsAt: record.endsAt,
        },
        acceptance,
      )
      if (receipt.status === 'not_active') {
        record = await store.settle(
          operationId,
          { state: 'not_active', note: receipt.reason, lines: [] },
          clock(),
        )
      } else {
        const ids = receipt.sources.map((source) => source.id)
        const money = await store.sourceMoney(ids)
        const pairs = [...money.values()].flat()
        const lines = planEarlyExitLines({
          endsAt: record.endsAt,
          sources: receipt.sources,
          money,
          refundedBefore: await store.refundedBefore(operationId, pairs),
        })
        record = await store.settle(
          operationId,
          { state: earlyExitState(lines), note: null, lines },
          clock(),
        )
        log('family_order.early_exit.ended', {
          operationId,
          sources: lines.length,
          refundCents: lines.reduce((sum, line) => sum + line.refundCents, 0),
        })
      }
    }
    for (const line of record.lines) record = await refundLine(record, line)
    return record
  }

  return {
    /** Componentes que a equipe pode encerrar (com a prévia de hoje) e as saídas da família. */
    async overview(
      body: unknown,
      authority: CurrentEarlyExitAuthority,
    ): Promise<FamilyEarlyExitOverview> {
      authority.assertFor('early-exits', body)
      const { familyId } = OverviewBody.parse(body)
      const now = clock()
      const [facts, exits, workshopRefunds] = await Promise.all([
        store.candidates(familyId, now, authority),
        store.list(familyId, authority),
        deps.workshopRefunds ? deps.workshopRefunds(familyId) : Promise.resolve(null),
      ])
      if (facts.length > 200 || exits.length > 200)
        throw new FamilyOrderConflictError(
          'Inventário da visão excede o limite; confira antes de continuar.',
        )
      const candidates = facts.flatMap<FamilyEarlyExitCandidate>((fact) => {
        const role = earlyExitRole(fact.component, fact.fundingKind, fact.annualParent)
        if (!role) return []
        let preview: FamilyEarlyExitCandidate['preview'] = null
        if (fact.paymentIds.length <= 1)
          try {
            preview = {
              ...refundUnusedDays({
                paidCents: fact.paidCents,
                purchasedStart: fact.period.startsAt,
                purchasedEnd: fact.period.endsAt,
                exitAt: now.toISOString(),
              }),
            }
          } catch {
            preview = null
          }
        return [
          {
            orderId: fact.orderId,
            componentId: fact.componentId,
            role,
            title: fact.component.description.slice(0, 200),
            periodStartsAt: fact.period.startsAt,
            periodEndsAt: fact.period.endsAt,
            paidCents: fact.paidCents,
            preview,
          },
        ]
      })
      authority.assertCurrent()
      return {
        candidates,
        exits: [...exits],
        ...(workshopRefunds ? { workshopRefunds } : {}),
      }
    },

    /** Pede a saída agora (ou retoma a mesma operação). */
    async request(
      body: unknown,
      actorId: string,
      authority: CurrentEarlyExitAuthority,
    ): Promise<EarlyExitRecord> {
      authority.assertFor('early-exit', body)
      if (actorId !== authority.actorId) throw new FamilyOrderConflictError('Ator divergente.')
      const command = FamilyEarlyExitRequestSchema.parse(body)
      const existing = await store.get(command.operationId, authority)
      if (existing) {
        if (
          existing.orderId !== command.orderId ||
          existing.componentId !== command.componentId ||
          existing.reason !== command.reason
        )
          throw new FamilyOrderConflictError('Esta saída já foi pedida com outros dados.')
        return existing
      }
      const facts = await store.componentFacts(command.orderId, command.componentId, authority)
      if (!facts) throw new FamilyOrderNotFoundError('Componente não encontrado neste pedido.')
      if (!earlyExitRole(facts.component, facts.fundingKind, facts.annualParent))
        throw new FamilyOrderValidationError(
          'Só o plano de 12 meses e as crianças extras dele têm saída antecipada com devolução.',
        )
      if (!facts.funded || facts.reviewReason || !facts.period || !facts.basis)
        throw new FamilyOrderValidationError('Este componente ainda não foi pago e entregue.')
      const now = clock()
      if (Date.parse(facts.period.endsAt) <= now.getTime())
        throw new FamilyOrderValidationError('O período deste componente já terminou.')
      if (facts.renewalPaid)
        throw new FamilyOrderConflictError(
          'A família já pagou a renovação deste plano; trate a renovação antes da saída.',
        )
      const accepted = await store.begin(
        {
          operationId: command.operationId,
          familyId: facts.familyId,
          orderId: command.orderId,
          componentId: command.componentId,
          actorId,
          reason: command.reason,
          endsAt: now,
          now,
          expectedState: facts.expectedState,
          basis: facts.basis,
        },
        authority,
      )
      log('family_order.early_exit.requested', {
        operationId: command.operationId,
        orderId: command.orderId,
        componentId: command.componentId,
      })
      authority.assertCurrent()
      return accepted
    },

    async resume(body: unknown, authority: CurrentEarlyExitAuthority): Promise<EarlyExitRecord> {
      authority.assertFor('early-exit-resume', body)
      return store.rearm(ResumeBody.parse(body).operationId, authority)
    },

    /** Ciclo: retoma saídas paradas (Members sem resposta, devolução ainda sem liquidação). */
    async cycle(): Promise<number> {
      const attemptedAt = clock()
      const due = await store.due(
        new Date(attemptedAt.getTime() - RESUME_AFTER_MS),
        20,
        attemptedAt,
      )
      for (const operationId of due)
        try {
          await run(operationId)
        } catch (error) {
          // Uma saída com problema não segura as outras; ela volta na próxima volta.
          log('family_order.early_exit.resume_failed', {
            operationId,
            dependency: error instanceof OrderDependencyUnavailableError ? error.dependency : null,
            error: error instanceof Error ? error.message : 'erro',
          })
        }
      return due.length
    },
  }
}

export type EarlyExits = ReturnType<typeof createEarlyExits>
