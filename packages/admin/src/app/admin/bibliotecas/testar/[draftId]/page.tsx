import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { ActivityTryClient } from './try-client'

export const dynamic = 'force-dynamic'
export default async function ActivityTryPage({
  params,
}: {
  params: Promise<{ draftId: string }>
}) {
  if (!(await getSession())) redirect('/login')
  const { draftId } = await params
  return <ActivityTryClient key={draftId} draftId={draftId} />
}
