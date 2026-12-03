import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type ConversationDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import type { StaffConversationRequest, StaffRecipientDirectory } from '@sistemazero/core/staff'
import { z } from 'zod'
import { canonicalJson } from '../shared/stable-json'
import { StaffConversationAuthorityUnavailableError } from './staff-conversation-authorization'
import {
  PrepareSystemTeamBroadcastSchema,
  SystemTeamBroadcastConflictError,
} from './system-team-broadcast'

export const BroadcastEligibilityRequestSchema = z.strictObject({
  broadcastId: IdentityUuidSchema,
  audience: PrepareSystemTeamBroadcastSchema.shape.audience,
  profileIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length),
})
export type BroadcastEligibilityRequest = z.infer<typeof BroadcastEligibilityRequestSchema>
export const BroadcastEligibilitySchema = z
  .strictObject({
    source: z.literal('members-broadcast-license-v1'),
    request: BroadcastEligibilityRequestSchema,
    records: z
      .array(
        z.strictObject({
          profileId: IdentityUuidSchema,
          state: z.enum([
            'eligible',
            'license_ended',
            'course_unavailable',
            'learning_locked',
            'not_applicable',
          ]),
        }),
      )
      .min(1)
      .max(100),
    /** Private source images; never projected to the staff/family DTO. */
    legacyProfiles: z.array(LearningEventDeliveryLifecycleSchema).optional(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .readonly()
export type BroadcastEligibility = z.infer<typeof BroadcastEligibilitySchema>
export interface BroadcastEligibilityReader {
  read(
    request: BroadcastEligibilityRequest,
    authority:
      | {
          kind: 'selection'
          actor: StaffConversationRequest['actor']
          directory: StaffRecipientDirectory
        }
      | { kind: 'delivery'; lifecycle: ConversationDeliveryLifecycle },
  ): Promise<BroadcastEligibility>
}
/** A source-owned, operation-correlated observation window, never a learner permission or persisted grant. */
export function captureBroadcastEligibility(
  input: BroadcastEligibility | undefined,
  expected: BroadcastEligibilityRequest,
  clock: () => Date,
) {
  const parsed = BroadcastEligibilitySchema.safeParse(input),
    started = clock().getTime()
  if (!parsed.success) throw new StaffConversationAuthorityUnavailableError()
  const facts = parsed.data,
    checked = Date.parse(facts.checkedAt),
    deadline = Date.parse(facts.validUntil)
  if (
    !Number.isFinite(started) ||
    checked > started ||
    deadline <= checked ||
    deadline > checked + 2000 ||
    deadline <= started ||
    canonicalJson(facts.request) !==
      canonicalJson(BroadcastEligibilityRequestSchema.parse(expected)) ||
    facts.records.length !== expected.profileIds.length ||
    facts.records.some((row, index) => row.profileId !== expected.profileIds[index])
  )
    throw new SystemTeamBroadcastConflictError()
  const assertCurrent = () => {
    const at = clock().getTime()
    if (!Number.isFinite(at) || at < started || at >= deadline)
      throw new StaffConversationAuthorityUnavailableError()
    return at
  }
  assertCurrent()
  return { facts, deadline, assertCurrent }
}
