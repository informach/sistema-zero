import { getSession } from '@/server/session'
import { OpsClient } from './ops-client'

export const dynamic = 'force-dynamic'

export default async function OperacoesPage() {
  const session = await getSession()
  return <OpsClient currentRole={session?.role ?? ''} />
}
