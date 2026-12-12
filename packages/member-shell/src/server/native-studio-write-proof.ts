import 'server-only'
import { canonicalJson } from '@sistemazero/core/creations'
import { FreeToolAccessReadReceiptSchema } from '@sistemazero/core/creations/free-tool-access'
import { StudioSealedTicketResultSchema } from '@sistemazero/core/creations/studio-sealed-writer'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import { captureFreeToolAccessRead, type FreeToolReadObservation } from './free-tool-access-read'
import { proveStudioSealedWrite, type StudioSealedStorage } from './studio-sealed-proof'

const source = z.strictObject({
  readReceipt: FreeToolAccessReadReceiptSchema,
  result: StudioSealedTicketResultSchema,
})

/**
 * Qualifies a private lookup of an already accepted Studio intent, then verifies its
 * bytes. Verification grants no editor access and never promotes the SQL index.
 * The caller must subsequently confirm_accepted through a new current Members call.
 */
export async function proveNativeStudioWrite(input: {
  onVerifiedContent?: (content: PedagogicalVerifiedContent) => void
  raw: unknown
  user: SessionUser
  actor?: LearningDeliveryActor
  expected: { itemId: string; nonce: string; revision: number; catalogAudience: 'kids' | 'adult' }
  started: number
  observation?: FreeToolReadObservation
  storage: StudioSealedStorage
  signal: AbortSignal
  clock?: () => number
}) {
  const parsed = source.parse(input.raw),
    expected = structuredClone(input.expected),
    read = captureFreeToolAccessRead(
      parsed.readReceipt,
      input.user,
      {
        resource: { kind: 'free_tool', tool: 'studio' },
        operation: 'read_own',
        catalogAudience: expected.catalogAudience,
      },
      input.started,
      input.clock,
      input.actor,
      input.observation,
    )
  if (parsed.result.committed)
    throw new Error('A intenção já tem recibo; não deve verificar os arquivos novamente.')
  const ticket = parsed.result.ticket,
    identity = read.receipt.identity,
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    origin =
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId,
    audience = identity.kind === 'adult_account' ? 'adult' : 'kids'
  if (
    ticket.scope.userId !== id ||
    ticket.scope.accountId !== origin ||
    ticket.scope.audience !== audience ||
    ticket.scope.itemId !== expected.itemId ||
    ticket.nonce !== expected.nonce ||
    ticket.revision !== expected.revision
  )
    throw new Error('O tíquete não corresponde à intenção consultada.')
  const milliseconds = Date.parse(ticket.expiresAt) - (input.clock ?? Date.now)()
  if (!Number.isFinite(milliseconds) || milliseconds <= 0)
    throw new Error('A intenção aceita expirou.')
  read.assertCurrent()
  // This boundary deliberately ends the short lookup. Only the immutable accepted
  // ticket governs file work; no expired Auth frame is reused for final promotion.
  const proof = await proveStudioSealedWrite({
    onVerifiedContent: input.onVerifiedContent,
    ticket,
    canonicalSubject: identity,
    storage: input.storage,
    signal: AbortSignal.any([input.signal, AbortSignal.timeout(Math.ceil(milliseconds))]),
  })
  if (canonicalJson(proof.ticket) !== canonicalJson(ticket))
    throw new Error('A verificação retornou uma intenção diferente.')
  return proof
}
