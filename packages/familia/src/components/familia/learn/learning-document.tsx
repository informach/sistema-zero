import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { getSession } from '@/server/session'

/** Cursos e oficinas têm o mesmo dono documental, inclusive nas ações fora do editor. */
export async function LearningDocument({
  children,
  href,
}: {
  children: React.ReactNode
  href: string
}) {
  const parent = parentSessionOf(await getSession())
  if (parent?.carrier !== 'regular') return children
  return (
    <>
      <meta name="sz-session" content={parent.sessionId} />
      <DocumentSessionBoundary
        checkUrl="/api/familia/sessao"
        storageKey="sz:familia:session-change"
        copy={{
          title: 'A sua sessão mudou',
          text: 'Esta página foi aberta com outra sessão. Abra de novo para continuar com a sua conta.',
          action: 'Abrir de novo',
          href,
        }}
      />
      {children}
    </>
  )
}
