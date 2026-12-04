import { getSession } from '@/server/session'
import { TrilhasClient } from './trilhas-client'

export const dynamic = 'force-dynamic'

/** Cursos e trilhas › Trilhas: listas de cursos por referência, com a prévia de como a família vê. */
export default async function TrilhasPage() {
  const session = await getSession()
  return <TrilhasClient currentRole={session?.role ?? ''} />
}
