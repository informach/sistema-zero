import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  type RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivityInteractionDefinition,
  type ActivityInteractionSupport,
  mergeActivityInteractionSupport,
} from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import {
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import { materializeActivityManifestContent } from '@sistemazero/core/activity-manifests'
import { ActivityRequestError } from '../../src/components/activity-library/activity-player-api'

/**
 * O Simulado do Explorador em memória, com as regras do Members para a prova (modo avaliação):
 * salvar não tem resultado; entregar fica "pendente" sem retorno; encerrar exige todas
 * entregues e só então devolve o resultado, o porquê e o `assessmentReview`. Serve ao teste de
 * DOM do player e à prévia local do Kids (nada sai da máquina).
 */

const PASTA = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/explorador/matematica-olimpica/simulados/importacao',
)
export const PROVAS_DO_SIMULADO = [
  'mirim-1-fase-1',
  'mirim-1-fase-2',
  'adaptado-canguru-p',
] as const

/** O caminho do manifesto da versão 2 da prova (`importacao/<prova>.v2.json`), se existir. */
export function manifestoDoSimulado(prova: string): string | null {
  if (!(PROVAS_DO_SIMULADO as readonly string[]).includes(prova)) return null
  const caminho = resolve(PASTA, `${prova}.v2.json`)
  return existsSync(caminho) ? caminho : null
}

/** A prova publicada, materializada do manifesto como o importador faz. */
export function simuladoPublicado(prova = 'mirim-1-fase-1'): ActivityPublicationContent {
  const caminho = manifestoDoSimulado(prova)
  if (!caminho) throw new Error(`Prova sem manifesto v2: ${prova}`)
  const manifesto = JSON.parse(readFileSync(caminho, 'utf8')) as {
    activities: [{ content: unknown }]
  }
  return ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifesto.activities[0].content as never, () =>
      randomUUID(),
    ),
  )
}

type Resposta = {
  state: Extract<RecordActivityInteractionCommand['state'], { kind: 'choice' }>
  submitted: boolean
  recordedAt: string
  withSupport: boolean
  support?: ActivityInteractionSupport
}
export type Chamada = Readonly<{
  metodo: 'get' | 'interact' | 'complete' | 'pause' | 'resume'
  action?: 'save' | 'submit'
  stepId?: string
  choiceId?: string | null
  operationId?: string
  support?: ActivityInteractionSupport
}>

const IDS = {
  profile: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c02',
  activity: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c03',
  library: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c04',
  revision: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c05',
  family: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0b',
  license: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0c',
} as const

/**
 * Uma tentativa da prova. `respostas` (opcional) já entrega e encerra com essas escolhas (a
 * prévia do resultado). `falhar` derruba a próxima chamada desse método uma vez (rede caída).
 */
export function tentativaDoSimulado(
  publicacao: ActivityPublicationContent,
  opcoes: Readonly<{ attemptId?: string; respostas?: readonly (string | null)[] }> = {},
) {
  const variant = publicacao.variants[0]
  if (!variant) throw new Error('Prova sem variante.')
  const content = toLearnerActivityContent(publicacao, variant.id)
  if (!content) throw new Error('Prova sem conteúdo da criança.')
  const definicoes = new Map<string, ActivityInteractionDefinition>(
    variant.steps.flatMap((step) =>
      step.workspace.kind === 'interactive' ? [[step.id, step.workspace.interaction] as const] : [],
    ),
  )
  const attemptId = opcoes.attemptId ?? randomUUID()
  const respostas = new Map<string, Resposta>()
  let version = 1
  let state: 'created' | 'in_progress' | 'paused' | 'completed' = 'created'
  const chamadas: Chamada[] = []
  const falhas = new Set<Chamada['metodo']>()
  /** Rede que cai DEPOIS de o servidor gravar: a resposta se perde, a gravação fica. */
  const falhasDepois = new Set<Chamada['metodo']>()
  /** O livro das operações: o mesmo id com outro conteúdo é recusado; igual, repete o recibo. */
  const operacoes = new Map<string, string>()
  const relogio = () => new Date(Date.UTC(2027, 1, 1, 13, 0, chamadas.length)).toISOString()

  function montar(): ActivityPlayerView {
    const encerrada = state === 'completed'
    const steps = content!.steps.map((step) => {
      const r = respostas.get(step.id)
      return {
        stepId: step.id,
        stage: 'explore' as const,
        latestRevision: 0,
        done: !!r?.submitted,
      }
    })
    const interactions = content!.steps.flatMap((step) => {
      const r = respostas.get(step.id)
      if (!r) return []
      const definicao = definicoes.get(step.id)
      const avaliada =
        encerrada && r.submitted && definicao
          ? evaluateActivityInteraction(definicao, r.state)
          : null
      return [
        {
          stepId: step.id,
          state: r.state,
          result: avaliada
            ? avaliada.result
            : r.submitted
              ? ('pending' as const)
              : ('saved' as const),
          submitted: r.submitted,
          feedback: avaliada?.feedback ?? '',
          summary: avaliada?.summary ?? '',
          withSupport: r.withSupport,
          ...(r.support ? { support: r.support } : {}),
          recordedAt: r.recordedAt,
        },
      ]
    })
    const origin = {
      kind: 'family_library' as const,
      familyId: IDS.family,
      libraryLicenseId: IDS.license,
    }
    return ActivityPlayerViewSchema.parse({
      attempt: {
        id: attemptId,
        profileId: IDS.profile,
        activityId: IDS.activity,
        libraryId: IDS.library,
        revisionId: IDS.revision,
        variantId: variant!.id,
        origin,
        state,
        version,
        startedAt: '2027-02-01T13:00:00.000Z',
        completedAt: encerrada ? '2027-02-01T13:45:00.000Z' : null,
        completionMode: encerrada ? 'independent' : null,
        predecessorAttemptId: null,
        sharedSessionId: null,
        continuationEndsAt: null,
        exportEndsAt: null,
      },
      activityTitle: publicacao.title,
      revisionNumber: 1,
      revisionWithdrawn: false,
      content,
      steps,
      checks: [],
      ...(interactions.length ? { interactions } : {}),
      ...(encerrada
        ? { assessmentReview: toActivityAssessmentReview(publicacao, variant!.id) }
        : {}),
      missing: steps
        .filter((step) => !step.done)
        .map((step) => ({ kind: 'interactive_response', stepId: step.stepId, criterionId: null })),
      context: {
        kind: 'activity',
        activityId: IDS.activity,
        revisionId: IDS.revision,
        variantId: variant!.id,
        attemptId,
        origin,
      },
    })
  }

  function conferir(metodo: Chamada['metodo'], expectedVersion?: number) {
    if (falhas.delete(metodo))
      throw new ActivityRequestError(
        0,
        'NETWORK',
        'Sem conexão. Seu trabalho continua aqui; tente de novo.',
      )
    if (expectedVersion !== undefined && expectedVersion !== version)
      throw new ActivityRequestError(409, 'VERSION_CONFLICT', 'A tentativa mudou em outra tela.')
  }

  if (opcoes.respostas) {
    for (const [i, step] of content.steps.entries())
      respostas.set(step.id, {
        state: { kind: 'choice', choiceId: opcoes.respostas[i] ?? 'blank' },
        submitted: true,
        recordedAt: relogio(),
        withSupport: false,
      })
    state = 'completed'
    version = 40
  }

  const api = {
    get: async (_id: string) => {
      chamadas.push({ metodo: 'get' })
      conferir('get')
      return montar()
    },
    interact: async (_id: string, command: RecordActivityInteractionCommand) => {
      chamadas.push({
        metodo: 'interact',
        action: command.action,
        stepId: command.stepId,
        choiceId: command.state.kind === 'choice' ? command.state.choiceId : undefined,
        operationId: command.operationId,
        ...(command.support ? { support: command.support } : {}),
      })
      conferir('interact')
      const pedido = JSON.stringify({ ...command, operationId: undefined })
      const recibo = operacoes.get(command.operationId)
      if (recibo !== undefined) {
        if (recibo !== pedido)
          throw new ActivityRequestError(409, 'OPERATION_REUSED', 'A operação já tem outro pedido.')
        return montar()
      }
      conferir('interact', command.expectedVersion)
      if (state === 'completed' || state === 'paused')
        throw new ActivityRequestError(409, 'ATTEMPT_NOT_OPEN', 'A tentativa não está aberta.')
      if (command.state.kind !== 'choice' || !definicoes.has(command.stepId))
        throw new ActivityRequestError(400, 'INVALID', 'Resposta inválida.')
      // O apoio junta com o anterior como o Members faz (o aparelho manda o acumulado: fica o maior).
      const anterior = respostas.get(command.stepId)
      const apoio = mergeActivityInteractionSupport(command, anterior)
      respostas.set(command.stepId, {
        state: command.state,
        submitted: command.action === 'submit',
        recordedAt: relogio(),
        withSupport: apoio.withSupport,
        ...(apoio.support ? { support: apoio.support } : {}),
      })
      operacoes.set(command.operationId, pedido)
      state = 'in_progress'
      version++
      if (falhasDepois.delete('interact'))
        throw new ActivityRequestError(
          0,
          'NETWORK',
          'Sem conexão. Seu trabalho continua aqui; tente de novo.',
        )
      return montar()
    },
    complete: async (_id: string, expectedVersion: number) => {
      chamadas.push({ metodo: 'complete' })
      conferir('complete', expectedVersion)
      if (montar().missing.length)
        throw new ActivityRequestError(409, 'MISSING', 'Ainda falta entregar alguma questão.')
      state = 'completed'
      version++
      return montar()
    },
    pause: async (_id: string, expectedVersion: number) => {
      chamadas.push({ metodo: 'pause' })
      conferir('pause', expectedVersion)
      state = 'paused'
      version++
      return montar()
    },
    resume: async (_id: string, expectedVersion: number) => {
      chamadas.push({ metodo: 'resume' })
      conferir('resume', expectedVersion)
      state = 'in_progress'
      version++
      return montar()
    },
  }
  return {
    api,
    view: montar,
    chamadas,
    /** A próxima chamada deste método cai (sem conexão), uma vez. */
    falhar: (metodo: Chamada['metodo']) => falhas.add(metodo),
    /** A próxima resposta deste método se perde depois de gravada (só `interact`), uma vez. */
    falharDepois: (metodo: 'interact') => falhasDepois.add(metodo),
    /** O apoio que o "servidor" guardou em cada questão (na ordem das questões). */
    apoios: () => content.steps.map((step) => respostas.get(step.id)?.support),
    attemptId,
    publicacao,
  }
}
export type TentativaDoSimulado = ReturnType<typeof tentativaDoSimulado>
