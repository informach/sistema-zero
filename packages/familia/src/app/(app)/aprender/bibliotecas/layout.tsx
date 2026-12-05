import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { FamilySessionBoundary } from '@/components/familia/parents/family-session-boundary'
import { getSession } from '@/server/session'

/** O guia e as sugestões pertencem ao documento da sessão adulta, como Minha família. */
export default async function LibraryDocumentLayout({ children }: { children: React.ReactNode }) {
  const parent = parentSessionOf(await getSession())
  if (!parent) return children
  return (
    <>
      <meta name="sz-session" content={parent.sessionId} />
      <FamilySessionBoundary />
      {children}
    </>
  )
}
