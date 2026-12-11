import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { z } from 'zod'
import { StudioPythonProjectCheckUnavailableError } from './python-project-check.errors'

const identifier = z
  .string()
  .min(1)
  .max(512)
  .refine((value) => value.trim().length > 0)
const ownerSchema = z.strictObject({ userId: identifier, accountId: identifier.nullable() })
export type PythonCheckOwner = Readonly<z.infer<typeof ownerSchema>>

/** Correlation only, never authorization. IDs come from the host's authorized
 * principal; the profile owns school facts even when its local project uses a
 * badge-session key. Preserve both existing public-grader owner recipes.
 * Missing accountId must not silently become an accountless school context.
 */
export function pythonCheckOwnerSha256(input: PythonCheckOwner): string {
  const parsed = ownerSchema.safeParse(input)
  if (!parsed.success) throw new StudioPythonProjectCheckUnavailableError()
  const { userId, accountId } = parsed.data
  return createHash('sha256')
    .update(
      canonicalJson(
        accountId === null
          ? ['institutional-profile-python-check-v1', userId]
          : [accountId, userId],
      ),
    )
    .digest('hex')
}
