import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { LibraryTryClient } from './library-try-client'

export const dynamic = 'force-dynamic'
export default async function LibraryTryPage({
  params,
}: {
  params: Promise<{ libraryId: string }>
}) {
  if (!(await getSession())) redirect('/login')
  const { libraryId } = await params
  return <LibraryTryClient key={libraryId} libraryId={libraryId} />
}
