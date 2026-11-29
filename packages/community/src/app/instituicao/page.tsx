import { isTeamRole } from '@sistemazero/core/identity'
import { institutionAreaLinks } from '@sistemazero/core/institutions'
import { redirect } from 'next/navigation'
import {
  InstitutionChoice,
  NoAreaScreen,
  ReadFailedScreen,
} from '@/components/institution/institution-choice'
import { areaHref } from '@/lib/institution-area'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * `/instituicao`, a escolha da instituição (lote 19, seção 3.2; regra adotada 92): com UMA área,
 * entra direto; com mais, escolhe; sem área (inclusive só escola), a página que explica; a equipe
 * sem vínculo, a frase da visita. Sem vínculo de área, o serviço novo nem é consultado.
 */
export default async function InstitutionChoosePage() {
  const session = await getSession()
  const links = institutionAreaLinks(session?.institutions)
  if (links.length === 0) return <NoAreaScreen team={isTeamRole(session?.role)} />
  const [only] = links
  if (links.length === 1 && only) redirect(areaHref(only.institutionId))
  const spaces = await shell.institutionSpace.listSpaces()
  if (spaces === null) return <ReadFailedScreen />
  const [first] = spaces
  if (first === undefined) return <NoAreaScreen team={false} />
  if (spaces.length === 1) redirect(areaHref(first.id))
  return <InstitutionChoice spaces={spaces} />
}
