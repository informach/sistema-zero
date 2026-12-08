import Link from 'next/link'
import { canWriteRole } from '@/lib/types'
import { getSession } from '@/server/session'
import { ActivityTrackImport } from './activity-track-import'

export const dynamic = 'force-dynamic'
export default async function ImportTracksPage() {
  const session = await getSession()
  return (
    <div className="space-y-5">
      <Link className="underline" href="/admin/faixas/matriz">
        Voltar à matriz de trilhas
      </Link>
      <ActivityTrackImport
        key={`${session?.id}:${session?.role}`}
        canWrite={canWriteRole(session?.role ?? '')}
      />
    </div>
  )
}
