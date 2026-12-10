import { FamilyContinuityTokenCommandSchema } from '@sistemazero/core/family-continuity'
import { createFragmentInvitation } from '@sistemazero/member-shell/lib/fragment-invitation'

/** O segredo da continuidade nunca se mistura com um convite para assumir guarda. */
export const continuityInvitation = createFragmentInvitation({
  key: 'sz:family-continuity:v1',
  path: '/continuidade',
  parameter: 'convite',
  token: FamilyContinuityTokenCommandSchema.shape.token,
})
