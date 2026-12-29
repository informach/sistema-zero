import 'server-only'
import { initialLibraryMap } from '@sistemazero/member-shell/routes/activity-player'
import { headers } from 'next/headers'
import { documentoDoMapa } from '@/components/kids/bibliotecas/documento-inicial'
import type { getSession } from './session'
import { shell } from './shell-context'

/** Só no primeiro HTML privado. Na navegação pelo Kids a leitura já começa no clique. */
export async function mapaInicial(
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>,
  libraryId: string,
  comAvaliacoes = false,
) {
  if (
    session.status !== 'active' ||
    session.act ||
    session.kids?.kind !== 'student' ||
    !session.activeProfile ||
    !documentoDoMapa(await headers())
  )
    return undefined
  return {
    libraryId,
    subjectKey: session.id,
    sessionId: session.kids.sessionId,
    // A promessa segue no stream do React. Não bloquear o quadro inicial nem guardar no servidor.
    dados: initialLibraryMap(shell.gateway.gatewayFetchReadonly, libraryId, comAvaliacoes).catch(
      () => null,
    ),
  }
}
