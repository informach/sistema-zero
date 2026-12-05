import { getSession } from '@/server/session'
import { MonthlyReviewClient } from './monthly-review-client'

export const dynamic = 'force-dynamic'
export default async function MensalidadeFamiliaPage() {
  const session = await getSession()
  const role = session?.role ?? ''
  return <MonthlyReviewClient canWrite={role === 'admin' || role === 'superadmin'} />
}
