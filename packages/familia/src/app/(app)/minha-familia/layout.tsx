import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { FamilySessionBoundary } from '@/components/familia/parents/family-session-boundary'
import { KidsOriginProvider } from '@/components/familia/parents/kids-origin'
import { kidsBaseUrl } from '@/server/kids-url'
import { getSession } from '@/server/session'

/**
 * A área da família: as rotas `/api/familia/*` que escrevem exigem a prova da sessão do documento
 * (`x-sz-session`, que o `sessionFetch` lê deste `meta`). Cada página continua decidindo quem entra
 * (`canViewParentArea`); sem o responsável, este layout só repassa. A origem do Kids vai num
 * contexto para os links do que ainda mora lá (jogo da criança, convite de responsável).
 */
export default async function MinhaFamiliaLayout({ children }: { children: React.ReactNode }) {
  const parent = parentSessionOf(await getSession())
  if (!parent) return children
  return (
    <>
      <meta name="sz-session" content={parent.sessionId} />
      <FamilySessionBoundary />
      <KidsOriginProvider origin={kidsBaseUrl()?.origin ?? null}>{children}</KidsOriginProvider>
    </>
  )
}
