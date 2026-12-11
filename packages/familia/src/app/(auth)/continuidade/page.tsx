import { AuthSplitShell } from '@/components/community/auth-split-shell'
import { ContinuityEntry } from '@/components/familia/continuity/continuity-entry'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Continue com seu acesso próprio', robots: { index: false } }
export default function ContinuityEntryPage() {
  return (
    <AuthSplitShell>
      <ContinuityEntry />
    </AuthSplitShell>
  )
}
