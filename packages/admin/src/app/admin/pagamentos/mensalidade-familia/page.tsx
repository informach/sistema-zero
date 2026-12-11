import { getSession } from '@/server/session'
import { MonthlyReviewClient } from './monthly-review-client'
import { FamilyRenewalReviewClient } from './renewal-review-client'

export const dynamic = 'force-dynamic'
export default async function MensalidadeFamiliaPage() {
  const session = await getSession()
  const role = session?.role ?? ''
  const canWrite = role === 'admin' || role === 'superadmin'
  return (
    <div className="space-y-6">
      <MonthlyReviewClient canWrite={canWrite} />
      {session?.regularSessionId && (
        <FamilyRenewalReviewClient
          key={session.regularSessionId}
          documentSessionId={session.regularSessionId}
          canRetry={canWrite}
        />
      )}
    </div>
  )
}
