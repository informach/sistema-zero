import type { ActivityAttemptCard, ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { isOpenAttemptState } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from './activity-player-api'

type Entrega = Pick<ActivityAttemptCard, 'attemptId' | 'state' | 'sharedSessionId' | 'variantId'>

/**
 * A forma que "Fazer outra prova" abre, com a mesma atividade em duas ou mais formas: a primeira
 * que ainda não foi entregue ou, com todas entregues, a que foi entregue há mais tempo. O histórico
 * vem do Members da entrega mais nova para a mais antiga. Com uma forma só, não há outra prova.
 */
export function proximaProva(
  formas: readonly Readonly<{ id: string }>[],
  historico: readonly Entrega[],
): string | null {
  if (formas.length < 2) return null
  const entregues = historico
    .filter((a) => a.state === 'completed' && !a.sharedSessionId)
    .map((a) => a.variantId)
  const quando = (id: string) => entregues.indexOf(id)
  const nova = formas.find(({ id }) => quando(id) < 0)
  return (nova ?? formas.reduce((a, b) => (quando(b.id) > quando(a.id) ? b : a))).id
}

/**
 * O que o resultado precisa para oferecer outra prova: confere se a atividade tem outra forma e se
 * ela pode começar agora. A resposta é o que o botão faz. `null` é "sem outra prova", e o botão não
 * aparece. Com uma prova aberta em outra tela, o botão continua nela.
 */
export async function acharOutraProva(
  api: Pick<ActivityPlayerApi, 'sheet' | 'history' | 'start'>,
  { activityId, revisionId }: Pick<ActivityPlayerView['attempt'], 'activityId' | 'revisionId'>,
  abrir: (attemptId: string) => void,
): Promise<(() => Promise<void>) | null> {
  const ficha = await api.sheet(activityId, revisionId)
  const licenca = ficha.libraryAccess?.libraryLicenseId
  if (ficha.variants.length < 2 || !ficha.current || ficha.withdrawn || !licenca) return null
  return async () => {
    const historico = await api.history(activityId)
    const aberta = historico.find((a) => !a.sharedSessionId && isOpenAttemptState(a.state))
    if (aberta) return abrir(aberta.attemptId)
    const variantId = proximaProva(ficha.variants, historico)
    if (!variantId) return
    const { attempt } = await api.start({ revisionId, variantId, libraryLicenseId: licenca })
    abrir(attempt.id)
  }
}
