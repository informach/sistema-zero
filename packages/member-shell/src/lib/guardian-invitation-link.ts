import { GuardianInvitationTokenSchema } from '@sistemazero/core/family-identity/guardian-management'
import { createFragmentInvitation } from './fragment-invitation'

/** O convite de guarda usa somente fragmento e armazenamento desta aba por até uma hora. */
const invitation = createFragmentInvitation({
  key: 'sz:guardian-invitation:v1',
  path: '/convite/responsavel',
  parameter: 'token',
  token: GuardianInvitationTokenSchema,
})

export const guardianInvitationLink = invitation.link
export const forgetGuardianInvitation = invitation.forget
export const readGuardianInvitation = invitation.read
export const captureGuardianInvitation = invitation.capture
