export {
  captureGuardianInvitation,
  forgetGuardianInvitation,
  guardianInvitationLink,
  readGuardianInvitation,
} from '@sistemazero/member-shell/lib/guardian-invitation-link'

export const GUARDIAN_INVITATION_DESTINATION = '/pais/responsaveis/convite'
export const GUARDIAN_INVITATION_LOGIN = `/login/responsavel?next=${encodeURIComponent(GUARDIAN_INVITATION_DESTINATION)}`
