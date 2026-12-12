import 'server-only'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  FreeToolAccessReadReceiptSchema,
  FreeToolSelectionSchema,
} from '@sistemazero/core/creations/free-tool-access'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { matchLearningDeliveryActor } from '../lib/learning-delivery-actor'
import type { SessionUser } from '../lib/types'
import { captureLearningReadWindow } from './learning-read-window'

export type FreeToolReadObservation = {
  monotonicStarted: number
  monotonic: () => number
  assertSourceCurrent?: () => void
}

/** Só correlação privada. Não concede produto nem assina endereço ou envia recibo ao browser. */
export function captureFreeToolAccessRead(
  raw: unknown,
  user: SessionUser,
  selectionInput: unknown,
  started: number,
  clock: () => number = Date.now,
  expectedActor?: LearningDeliveryActor,
  observation?: FreeToolReadObservation,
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
  const monotonic = observation?.monotonic ?? (() => performance.now()),
    current = captureLearningReadWindow({
      receipt,
      started,
      monotonicStarted: observation?.monotonicStarted ?? monotonic(),
      jwtExpiresAt: actor.sessionExpiresAt,
      clock,
      monotonic,
      assertSession: observation?.assertSourceCurrent ?? (() => {}),
    })
  return { receipt, ...current }
}
