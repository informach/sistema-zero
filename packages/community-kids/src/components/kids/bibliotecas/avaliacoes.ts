import { ActivityAssessmentCandidatesSchema } from '@sistemazero/core/activity-learning/candidates'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'

/** Só para o atalho. A página de simulados sempre consulta as provas atuais. */
export async function verificarAvaliacoes(
  libraryId: string,
  signal: AbortSignal,
  indicador?: Promise<boolean | undefined>,
): Promise<boolean> {
  const tem = indicador === undefined ? undefined : await indicador
  signal.throwIfAborted()
  if (tem !== undefined) return tem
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
