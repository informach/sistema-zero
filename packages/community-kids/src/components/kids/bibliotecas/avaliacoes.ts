import { ActivityAssessmentCandidatesSchema } from '@sistemazero/core/activity-learning/candidates'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import type { MapaInicial } from './documento-inicial'

/** Só para o atalho. A página de simulados sempre consulta as provas atuais. */
export async function verificarAvaliacoes(
  libraryId: string,
  signal: AbortSignal,
  documento?: MapaInicial['dados'],
): Promise<boolean> {
  const dados = documento === undefined ? undefined : await documento
  signal.throwIfAborted()
  if (dados === null) return false
  if (dados && 'page' in dados && dados.hasAssessments !== undefined) return dados.hasAssessments
  const resposta = await sessionFetch(
    `/api/bibliotecas/avaliacoes?${new URLSearchParams({ libraryId })}`,
    {
      cache: 'no-store',
      signal,
    },
  )
  if (!resposta.ok) return false
  return ActivityAssessmentCandidatesSchema.parse(await resposta.json()).items.length > 0
}
