import type { ActivityAttemptCard, ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { isOpenAttemptState } from '@sistemazero/core/activity-attempts/card'
import type { ActivityPlayerApi } from './activity-player-api'

type Entrega = Pick<ActivityAttemptCard, 'attemptId' | 'state' | 'sharedSessionId' | 'variantId'>

/**
 * O nome do segundo botão da prova entregue: com uma forma só, ele abre a mesma prova de novo; com
 * duas ou mais, abre outra. O resultado antigo continua guardado nos dois casos.
 */
export const rotuloDaProxima = (formas: readonly unknown[]) =>
  formas.length > 1 ? 'Fazer outra prova' : 'Fazer de novo'

/**
 * A forma que o segundo botão abre: a primeira que ainda não foi entregue ou, com todas entregues,
 * a que foi entregue há mais tempo (com uma forma só, ela mesma). O histórico vem do Members da
 * entrega mais nova para a mais antiga.
 */
export function proximaProva(
  formas: readonly Readonly<{ id: string }>[],
  historico: readonly Entrega[],
): string | null {
  const entregues = historico
    .filter((a) => a.state === 'completed' && !a.sharedSessionId)
    .map((a) => a.variantId)
  const quando = (id: string) => entregues.indexOf(id)
  const nova = formas.find(({ id }) => quando(id) < 0)
  if (nova) return nova.id
  return [...formas].sort((a, b) => quando(b.id) - quando(a.id))[0]?.id ?? null
}

/** O segundo botão do resultado: o nome dele e o que ele faz. */
export type OutraProva = Readonly<{ rotulo: string; abrir: () => Promise<void> }>

/**
 * O que o resultado precisa para oferecer mais uma prova: confere se a atividade pode começar agora
 * e quantas formas ela tem. `null` é "não dá para começar", e o botão não aparece. Com uma prova
 * aberta em outra tela, o botão continua nela.
 */
export async function acharOutraProva(
  api: Pick<ActivityPlayerApi, 'sheet' | 'history' | 'start'>,
  { activityId, revisionId }: Pick<ActivityPlayerView['attempt'], 'activityId' | 'revisionId'>,
  abrir: (attemptId: string) => void,
): Promise<OutraProva | null> {
  const ficha = await api.sheet(activityId, revisionId)
  const licenca = ficha.libraryAccess?.libraryLicenseId
  if (!ficha.variants.length || !ficha.current || ficha.withdrawn || !licenca) return null
  const abrirAProxima = async () => {
    const historico = await api.history(activityId)
    const aberta = historico.find((a) => !a.sharedSessionId && isOpenAttemptState(a.state))
    if (aberta) return abrir(aberta.attemptId)
    const variantId = proximaProva(ficha.variants, historico)
    if (!variantId) return
    const { attempt } = await api.start({ revisionId, variantId, libraryLicenseId: licenca })
    abrir(attempt.id)
  }
  return { rotulo: rotuloDaProxima(ficha.variants), abrir: abrirAProxima }
}
