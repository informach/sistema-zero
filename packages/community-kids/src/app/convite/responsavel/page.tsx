import { AuthSplitShell } from '@/components/kids/auth-split-shell'
import { GuardianInvitationEntry } from './guardian-invitation-entry'

export default function GuardianInvitationEntryPage() {
  return (
    <AuthSplitShell>
      <GuardianInvitationEntry />
    </AuthSplitShell>
  )
}
