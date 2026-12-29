import { ActivityAttemptError } from '../activity-attempts/attempt'
import { deterministicSourceId } from '../gamification/source-id'

/**
 * "Experimentar como adulto" (bibliotecas no Família, Etapa 3): o responsável abre a versão para
 * casa de uma atividade e mexe no projeto como a criança mexeria, sem concluir nada por ela. É um
 * agregado próprio, separado das tentativas: não gera conclusão, evidência, XP nem andamento da
 * criança. Uma demonstração por conta do adulto, revisão e variante (abrir de novo devolve a mesma).
 */
export type ActivityDemoRecord = Readonly<{
  id: string
  accountId: string
  libraryId: string
  activityId: string
  revisionId: string
  variantId: string
  operationId: string
  createdAt: Date
}>

export type ActivityDemoRevisionRecord = Readonly<{
  id: string
  demoId: string
  stepId: string
  revision: number
  sha256: string
  bytes: number
  storageKey: string
  createdAt: Date
}>

// Namespace FIXO (sorteado uma vez; mudar quebraria a identidade das demonstrações já gravadas).
const DEMO_NAMESPACE = '8f4b2d16-7c3e-4a95-b1d8-2e6f0a9c4b73'

export const demoIdFor = (
  accountId: string,
  revisionId: string,
  variantId: string,
  operationId?: string,
) =>
  deterministicSourceId(
    DEMO_NAMESPACE,
    `${accountId}:${revisionId}:${variantId}${operationId ? `:${operationId}` : ''}`,
  )

export const demoNotFound = () =>
  new ActivityAttemptError('ACTIVITY_DEMO_NOT_FOUND', 'Não encontramos esta demonstração.')
