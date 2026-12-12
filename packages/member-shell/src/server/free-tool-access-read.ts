import 'server-only'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  FreeToolAccessReadReceiptSchema,
  FreeToolSelectionSchema,
} from '@sistemazero/core/creations/free-tool-access'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { matchLearningDeliveryActor } from '../lib/learning-delivery-actor'
import type { SessionUser } from '../lib/types'

/** Só correlação privada. Não concede produto nem assina endereço ou envia recibo ao browser. */
export function captureFreeToolAccessRead(
  raw: unknown,
  user: SessionUser,
  selectionInput: unknown,
  started: number,
  clock: () => number = Date.now,
  expectedActor?: LearningDeliveryActor,
) {
  const receipt = FreeToolAccessReadReceiptSchema.parse(raw),
    selection = FreeToolSelectionSchema.parse(selectionInput),
    actor = matchLearningDeliveryActor(user, expectedActor)
  if (
    !actor ||
    canonicalJson(receipt.request.actor) !== canonicalJson(actor) ||
    canonicalJson(receipt.request.selection) !== canonicalJson(selection)
  )
    throw new Error('A leitura da ferramenta não corresponde à sessão ou ao pedido.')
  const checkedAt = Date.parse(receipt.checkedAt),
    deadline = Math.min(
      started + 2000,
      Date.parse(receipt.validUntil),
      Date.parse(actor.sessionExpiresAt),
    )
  let last = started,
    closed = false
  const assertCurrent = () => {
    const now = clock()
    if (
      closed ||
      !Number.isFinite(started) ||
      !Number.isFinite(now) ||
      now < last ||
      now < checkedAt ||
      now >= deadline
    ) {
      closed = true
      throw new Error('A leitura da ferramenta expirou.')
    }
    last = now
  }
  assertCurrent()
  return { receipt, deadline, assertCurrent }
}
