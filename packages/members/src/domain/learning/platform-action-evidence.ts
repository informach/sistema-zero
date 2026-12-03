import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { PLATFORM_ACTIONS, type PlatformActionResult } from '@sistemazero/core/learning'
import { PALETTES } from '@sistemazero/core/palette'
import { z } from 'zod'

/** These four coordinates are UUIDs in persistence; fingerprints remain opaque tokens. */
export const PlatformActionRequestSchema = z.strictObject({
  id: IdentityUuidSchema,
  lessonId: IdentityUuidSchema,
  sectionId: IdentityUuidSchema,
  structureRevision: IdentityUuidSchema,
})

/** Projection drops evidence metadata only after the complete stored payload has been validated. */
export const PlatformActionOutcomeSchema = z.object({
  action: z.enum(PLATFORM_ACTIONS),
  passed: z.boolean(),
  feedback: z.string(),
  avatarSlots: z.record(z.string(), z.string()).optional(),
  palette: z.enum(PALETTES).optional(),
}) satisfies z.ZodType<PlatformActionResult>

export const PlatformActionEvidenceSchema = PlatformActionOutcomeSchema.extend({
  sectionTitle: z.string(),
  structureRevision: IdentityUuidSchema,
}).strict()
