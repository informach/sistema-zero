import type {
  ActivityCataloguePage,
  ActivityPlayerView,
  RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts/card'
import { LearnerLibraryAccessSchema } from '@sistemazero/core/activity-attempts/catalogue-page'
import { poseDasCelulas } from '@sistemazero/core/activity-pieces/montagem'
import {
  ActivityRequestError,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { oQueJaFez, pedir } from '../../bibliotecas/adiantado'
import type basic from './casos.json'
import { constructorLevel, type NivelDeMatematica, nivelDoCaso } from './niveis'

const carregar: Record<NivelDeMatematica, () => Promise<{ default: typeof basic }>> = {
  basico: () => import('./casos.json'),
  'realizador-basico': () => import('./realizador-basico.json'),
  'realizador-intermediario': () => import('./realizador-intermediario.json'),
  'realizador-avancado': () => import('./realizador-avancado.json'),
  'visionario-basico': () => import('./visionario-basico.json'),
  'visionario-intermediario': () => import('./visionario-intermediario.json'),
  'visionario-avancado': () => import('./visionario-avancado.json'),
  'arquiteto-avancado': () => import('./arquiteto-avancado.json'),
  'arquiteto-basico': () => import('./arquiteto-basico.json'),
  'arquiteto-intermediario': () => import('./arquiteto-intermediario.json'),
  'inventor-avancado': () => import('./inventor-avancado.json'),
  'inventor-intermediario': () => import('./inventor-intermediario.json'),
  inventor: () => import('./inventor.json'),
  intermediario: () => import('./intermediario.json'),
  avancado: () => import('./avancado.json'),
}

export { constructorLevel, isConstructorLibrary, possibleConstructorLibrary } from './niveis'

type Item = ActivityCataloguePage['items'][number]
type View = ActivityPlayerView
type State = RecordActivityInteractionCommand['state']
type Answer = {
  id: number
  answer: string
  helped: boolean
  pieces: number[][]
  labState?: Record<string, unknown>
  model?: { n: number; m: number; k: number; a: number[]; stack: number[] }
}
const active = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])
const api = createActivityPlayerApi('/api/bibliotecas')
function transferCatalogue(cases: typeof basic, level: NivelDeMatematica) {
  if (level !== 'basico' && level !== 'avancado' && level !== 'intermediario')
    return cases as ((typeof basic)[number] & { transferencia?: boolean })[]
}
function stepOf(view: View, n: number, cases: typeof basic) {
  const c = cases[n]
  if (!c || view.attempt.activityId !== c.id) throw Error()
  const step = view.content.steps[c.etapa]
  if (step?.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== c.tipo)
    throw Error()
  return {
    id: step.id,
    interaction: step.workspace.interaction,
    prior: view.interactions?.find((x) => x.stepId === step.id),
  }
}
// O navegador não informa resultado, identidade de tentativa nem chave de alternativa.
export function answerState(
  view: View,
  input: Answer,
  cases: typeof basic,
  level = nivelDoCaso(cases[0]?.id ?? ''),
): State {
  const { interaction, prior } = stepOf(view, input.id, cases)
  const { answer, pieces } = input
  switch (interaction.kind) {
    case 'numeric':
      return { kind: 'numeric', answer }
    case 'choice': {
      const choice = interaction.config.choices.find((x) => x.label === answer)
      if (!choice) throw Error()
      return { kind: 'choice', choiceId: choice.id }
    }
    case 'ordering': {
      const indexes: number[] = JSON.parse(answer)
      const steps = interaction.config.steps
      if (
        !Array.isArray(indexes) ||
        indexes.length !== steps.length ||
        new Set(indexes).size !== steps.length
      )
        throw Error()
      return {
        kind: 'ordering',
        order: indexes.map((index) => {
          const step = steps[index]
          if (!Number.isInteger(index) || !step) throw Error()
          return step.id
        }),
      }
    }
    case 'justification':
      return { kind: 'justification', answer }
    case 'pieces': {
      if (transferCatalogue(cases, level)) {
        const { challenge } = interaction.config
        if (challenge.tipo !== 'malha-espaco') throw Error()
        // O tabuleiro numera as casas por coluna, depois por linha e por camada.
        const width = 1 + Math.max(...challenge.alvo.map(([x]) => x))
        const rows = 1 + Math.max(...challenge.alvo.map(([, y]) => y))
        const layer = width * rows
        const poses = Object.fromEntries(
          challenge.pecas.map((piece, j) => {
            const cells = pieces[j]
            if (
              !cells ||
              cells.length !== piece.celulas.length ||
              cells.some((k) => !Number.isInteger(k) || k < 0 || k >= challenge.alvo.length)
            )
              throw Error()
            return [
              piece.id,
              poseDasCelulas(
                piece,
                cells.map(
                  (k) => [k % width, Math.floor(k / width) % rows, Math.floor(k / layer)] as const,
                ),
                false,
              ),
            ]
          }),
        )
        return { kind: 'pieces', arrangement: { tipo: 'malha', poses } }
      }
      const poses = Object.fromEntries(
        (level === 'avancado'
          ? ['p1', 'p2', 'p3', 'p4', 'p5']
          : level === 'basico'
            ? ['p1', 'p2', 'p3']
            : ['p1', 'p2', 'p3', 'p4']
        ).map((key, j) => {
          const anchor = pieces[j]?.[0]
          if (anchor === undefined || !Number.isInteger(anchor) || anchor < 0 || anchor >= 12)
            throw Error()
          return [
            key,
            {
              x: (anchor % 3) - (level === 'basico' && j === 2 ? 2 : 0),
              y: (Math.floor(anchor / 3) % 2) - (level === 'intermediario' && j === 0 ? 1 : 0),
              z: Math.floor(anchor / 6),
              o: 0,
            },
          ]
        }),
      )
      return { kind: 'pieces', arrangement: { tipo: 'malha', poses } }
    }
    case 'lab': {
      // A rodada trabalha o caso inicial. O registro de reflexão e a transferência pertencem ao laboratório.
      const config = interaction.config
      const labAnswer =
        level === 'intermediario' && input.id === 283 ? String(Number(answer) / 100) : answer
      const saved = prior?.state.kind === 'lab' ? prior.state : null
      const catalogue = transferCatalogue(cases, level)
      if (catalogue) {
        const transfer = catalogue[input.id]?.transferencia
        const initial = transfer ? config.transfer.initialState : config.initialState
        if (!input.labState) throw Error()
        const updated = { ...initial }
        for (const key of Object.keys(initial)) {
          if (Object.hasOwn(input.labState, key)) updated[key] = input.labState[key]
        }
        const value = config.launch.mode === 'pares-e-restos' ? answer.toLowerCase() : answer
        return {
          kind: 'lab',
          stage: transfer ? 'transfer' : 'investigate',
          toolState: transfer ? (saved?.toolState ?? config.initialState) : updated,
          transferState: transfer
            ? updated
            : (saved?.transferState ?? config.transfer.initialState),
          answer: transfer ? (saved?.answer ?? '') : value,
          transferAnswer: transfer ? value : (saved?.transferAnswer ?? ''),
          prediction: saved?.prediction ?? '',
          observation: saved?.observation ?? '',
          explanation: saved?.explanation ?? '',
        }
      }
      if (saved && level === 'basico') return { ...saved, answer }
      if (saved && (saved.observation || saved.explanation || saved.transferAnswer)) return saved
      const toolState = { ...config.initialState }
      if (level === 'avancado' && input.model) {
        const { n, a } = input.model
        if (input.id === 75) {
          // A ferramenta nativa usa seis colunas, inclusive para a região 3×3 ou 4×4.
          const side = 3 + n
          toolState.cells = Array.from({ length: 36 }, (_, j) => {
            const col = j % 6,
              row = Math.floor(j / 6)
            return col < side && row < side && !a.includes(row * side + col)
          })
        } else if (input.id === 76) toolState.commands = a.map((j) => 'ENSW'[j])
      }
      if (level === 'intermediario' && input.model) {
        const { n, m, k, a, stack } = input.model
        switch (input.id) {
          case 273:
            toolState.day = 1 + ((23 + n) % 31)
            break
          case 275:
            Object.assign(toolState, { rulerStart: 3 + m, rulerEnd: 11 + n })
            break
          case 276:
            Object.assign(toolState, { startMinute: 465 + 5 * m, endMinute: 550 + 5 * k })
            break
          case 278:
          case 279:
          case 280:
          case 281:
            toolState.commands = a.map((j) => 'ENSW'[j])
            break
          case 282:
            toolState.probe = n
            break
          // O laboratório usa centenas de gramas para manter os coeficientes no intervalo nativo.
          case 283:
            Object.assign(toolState, { b: 2, d: 12, probe: n / 100 })
            break
          case 284:
            Object.assign(toolState, { start: 20, step: -3, position: 6 })
            break
          case 285:
            Object.assign(toolState, { start: 3, step: 4, position: 7 })
            break
          case 286:
            Object.assign(toolState, { start: 5, step: 3, position: 8 })
            break
          case 287:
            toolState.start = 2
            break
          case 289:
            toolState.values = [8, Number(answer), 6, 9, 14, 10]
            break
          case 290:
            toolState.values = [8, 12 + n, 6, 9, 14, 10]
            break
          case 291:
          case 292:
            Object.assign(toolState, { stacks: stack, view: ['frente', 'lado', 'cima'][k] })
            break
        }
      }
      return {
        kind: 'lab',
        stage: 'investigate',
        toolState,
        transferState: config.transfer.initialState,
        prediction: saved?.prediction ?? '',
        observation: '',
        explanation: '',
        answer: labAnswer,
        transferAnswer: '',
      }
    }
    default:
      throw Error()
  }
}
/** Só uma resposta explícita do serviço pode encerrar a rodada. Falhas de rede admitem reenvio. */
export function impedimentoDoJogo(erro: unknown) {
  if (!(erro instanceof ActivityRequestError)) return null
  if (erro.code === 'ACTIVITY_ACCESS_DENIED') return 'fechado'
  if (erro.code === 'ACTIVITY_REVISION_WITHDRAWN' || erro.code === 'ACTIVITY_REVISION_NOT_CURRENT')
    return 'mudou'
  return null
}

export async function connect(library: string, items: readonly Item[], signal: AbortSignal) {
  const level = constructorLevel(items)
  const [access, history, { default: cases }] = await Promise.all([
    pedir(oQueJaFez.acesso(library), { cache: 'no-store', signal }),
    pedir(oQueJaFez.tentativas(library), { cache: 'no-store', signal }),
    carregar[level](),
  ])
  const keys = cases.map((c) => c.id)
  if (!access.ok || !history.ok) throw Error()
  const license = LearnerLibraryAccessSchema.parse(await access.json())
  if (license.libraryId !== library) throw Error()
  const cards = ActivityAttemptCardSchema.array().parse(await history.json())
  const catalog = new Map(items.map((i) => [i.activityId, i]))
  const views = new Map<string, View>()
  const opened = new Map<string, string>()
  const completed = new Set<number>()
  for (const card of cards.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))) {
    if (card.libraryId !== library || card.sharedSessionId || !catalog.has(card.activityId))
      continue
    if (active.has(card.state) && !opened.has(card.activityId))
      opened.set(card.activityId, card.attemptId)
    if (card.state === 'completed')
      cases.forEach((_, n) => {
        if (keys[n] === card.activityId) completed.add(n)
      })
  }
  // Somente as atividades com várias etapas podem render estrelas parciais.
  await Promise.all(
    [...new Set(keys.filter((_, n) => cases[n]?.etapa))].map(async (activityId) => {
      const item = catalog.get(activityId)
      if (!item) return
      const attempt = opened.get(item.activityId)
      if (!attempt) return
      // Uma partida retirada não impede que o restante do mapa abra.
      const view = await api.get(attempt).catch((erro: unknown) => {
        if (impedimentoDoJogo(erro)) return null
        throw erro
      })
      if (!view) return
      if (view.attempt.revisionId !== item.revisionId) return
      views.set(item.activityId, view)
      cases.forEach((_, n) => {
        if (keys[n] !== activityId) return
        const result = stepOf(view, n, cases).prior?.result
        if (result === 'passed' || result === 'recorded') completed.add(n)
      })
    }),
  )
  const starts = new Map<string, string>()
  async function open(item: Item) {
    const current = views.get(item.activityId)
    if (current) return current
    let attempt = opened.get(item.activityId)
    if (!attempt) {
      const variantId = item.variants[0]?.id
      if (!variantId) throw Error()
      const operationId = starts.get(item.activityId) ?? crypto.randomUUID()
      starts.set(item.activityId, operationId)
      const response = await fetch('/api/bibliotecas/tentativas', {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId,
          revisionId: item.revisionId,
          variantId,
          origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
        }),
      })
      if (!response.ok) {
        const code = (await response.json().catch(() => null))?.error?.code
        throw new ActivityRequestError(
          response.status,
          typeof code === 'string' ? code : '',
          'Não deu para abrir o jogo.',
        )
      }
      const body = await response.json()
      attempt = String(body.attempt.id)
      opened.set(item.activityId, attempt)
    }
    let view = await api.get(attempt)
    // A atividade ganhou uma edição nova com esta partida aberta. O servidor só começa outra pelo
    // "Recomeçar", que abre na edição de agora; sem isso a criança ficaria presa num aviso de erro.
    if (view.attempt.revisionId !== item.revisionId && !view.attempt.sharedSessionId) {
      const restartId = starts.get(attempt) ?? crypto.randomUUID()
      starts.set(attempt, restartId)
      view = await api.restart(attempt, view.attempt.version, restartId)
      opened.set(item.activityId, view.attempt.id)
    }
    if (
      view.attempt.libraryId !== library ||
      view.attempt.revisionId !== item.revisionId ||
      view.attempt.sharedSessionId
    )
      throw Error()
    return view
  }
  let last = { key: '', id: '' }
  async function submit(input: Answer) {
    const item = catalog.get(keys[input.id] ?? '')
    if (!item || signal.aborted) throw Error()
    let view = await open(item)
    // Uma revisão retirada que bloqueia execução é recusada pelo serviço (410). As demais
    // continuam apenas na própria tentativa, na mesma edição e com o mesmo catálogo.
    if (view.attempt.state === 'blocked_by_policy')
      throw new ActivityRequestError(410, 'ACTIVITY_REVISION_WITHDRAWN', 'Jogo substituído.')
    const { id } = view.attempt
    if (view.attempt.state === 'paused') view = await api.resume(id, view.attempt.version)
    const { id: stepId, prior, interaction } = stepOf(view, input.id, cases)
    const state = answerState(view, input, cases, level)
    let labFeedback: string | undefined
    if (
      (level === 'visionario-basico' ||
        level === 'visionario-intermediario' ||
        level === 'visionario-avancado' ||
        level === 'arquiteto-basico' ||
        level === 'arquiteto-intermediario' ||
        level === 'arquiteto-avancado' ||
        level === 'inventor-intermediario' ||
        level === 'inventor-avancado') &&
      interaction.kind === 'lab' &&
      state.kind === 'lab'
    ) {
      // Salvar uma montagem não equivale a acertar. Avalie o caso em curso,
      // inclusive quando a criança começa pela estrela da transferência.
      const { getActivityLabEngine } = await import(
        '@sistemazero/core/activity-labs/engine/registry'
      )
      const transfer = state.stage === 'transfer'
      const { launch } = transfer ? interaction.config.transfer : interaction.config
      const result = getActivityLabEngine(launch.family).assess(
        launch,
        transfer ? state.transferState : state.toolState,
        transfer ? state.transferAnswer : state.answer,
      )
      if (
        level === 'inventor-avancado' &&
        launch.family === 'L02' &&
        launch.mode === 'argumentar-referencias'
      ) {
        // O motor deixa a justificativa em aberto. Só conferimos as duas metades e
        // a presença do registro da criança, sem classificar a explicação.
        const { fractionsSchema } = await import(
          '@sistemazero/core/activity-labs/engine/elementary/fractions'
        )
        const { first, second } = fractionsSchema.parse(
          transfer ? state.transferState : state.toolState,
        )
        const halves = [first, second].every(
          ({ pieces, painted }) =>
            pieces.reduce(
              (balance, weight, index) => balance + (painted[index] ? weight : -weight),
              0,
            ) === 0,
        )
        if (
          !halves ||
          first.whole === second.whole ||
          !(transfer ? state.transferAnswer : state.answer).trim()
        )
          return { passed: false }
      } else if (
        (level === 'arquiteto-avancado' || level === 'visionario-avancado') &&
        result.correct === null
      ) {
        // Nos laboratórios abertos, registrar a autoavaliação não valida a prova.
        if (!(transfer ? state.transferAnswer : state.answer).trim()) return { passed: false }
      } else if (result.correct !== true) return { passed: false }
      labFeedback = result.message || result.summary
    }
    if (signal.aborted) throw Error()
    if (
      transferCatalogue(cases, level) &&
      prior?.result === 'passed' &&
      state.kind === 'numeric' &&
      prior.state.kind === 'numeric'
    ) {
      const value = (a: string) => {
        const [n, d = '1'] = a.replace('−', '-').replace(',', '.').split('/')
        return Number(n) / Number(d)
      }
      return { passed: value(state.answer) === value(prior.state.answer), feedback: prior.feedback }
    }
    if (
      prior?.result === 'passed' &&
      state.kind === 'ordering' &&
      prior.state.kind === 'ordering'
    ) {
      const old = prior.state.order
      if (
        !state.order.every(
          (v, j) =>
            v === old[j] ||
            (((level === 'intermediario' && [58, 78, 102, 219, 255].includes(input.id)) ||
              (level === 'avancado' && [18, 73].includes(input.id)) ||
              (level === 'inventor-intermediario' && [254, 296, 306, 397].includes(input.id))) &&
              j < 2 &&
              old.slice(0, 2).includes(v)) ||
            // As duas contas do meio não dependem uma da outra.
            (level === 'inventor-avancado' &&
              input.id === 259 &&
              (j === 1 || j === 2) &&
              old.slice(1, 3).includes(v)) ||
            // No jogo Pares inevitáveis, verificação e resolução dependem
            // da representação, mas não uma da outra.
            (level === 'inventor-avancado' &&
              input.id === 50 &&
              j >= 2 &&
              old.slice(2).includes(v)),
        )
      )
        return { passed: false }
    } else if (
      prior?.result === 'passed' &&
      (state.kind === 'numeric' || state.kind === 'choice')
    ) {
      const old = prior.state
      const same =
        (state.kind === 'numeric' &&
          old.kind === 'numeric' &&
          Number(old.answer.replace(',', '.')) === Number(state.answer)) ||
        (state.kind === 'choice' && old.kind === 'choice' && state.choiceId === old.choiceId)
      if (!same) return { passed: false }
    } else if (prior?.result !== 'passed' && prior?.result !== 'recorded') {
      const solutionHint = input.helped || !!prior?.support?.solutionHint
      const command = {
        expectedVersion: view.attempt.version,
        stepId,
        state,
        action: state.kind === 'lab' ? ('save' as const) : ('submit' as const),
        withSupport: solutionHint || !!prior?.withSupport,
        support: {
          access: !!prior?.support?.access,
          solutionHint,
          openedHints: Math.max(prior?.support?.openedHints ?? 0, solutionHint ? 1 : 0),
        },
      }
      const key = JSON.stringify([id, command])
      if (last.key !== key) last = { key, id: crypto.randomUUID() }
      views.delete(item.activityId)
      view = await api.interact(id, { ...command, operationId: last.id })
    }
    views.set(item.activityId, view)
    const result = stepOf(view, input.id, cases).prior
    const passed =
      result?.result === 'passed' ||
      result?.result === 'recorded' ||
      (state.kind === 'lab' && result?.result === 'saved')
    if (
      passed &&
      active.has(view.attempt.state) &&
      !view.missing.length &&
      view.steps.every((s) => s.done)
    ) {
      views.delete(item.activityId)
      views.set(item.activityId, await api.complete(id, view.attempt.version))
    }
    return {
      passed,
      feedback: labFeedback ?? result?.feedback,
      novaVersao: view.revisionWithdrawn,
      lab: state.kind === 'lab' ? id : undefined,
    }
  }
  // A montagem local guarda o caso resolvido. Só o histórico desta sessão
  // autoriza voltar a uma tentativa individual ainda aberta.
  const labs = new Map<number, string>()
  cases.forEach((c, index) => {
    if (c.tipo !== 'lab') return
    const item = catalog.get(keys[index] ?? '')
    const id = item && opened.get(item.activityId)
    if (id) labs.set(index, id)
  })
  return {
    completed: [...completed],
    labs,
    submit,
    /** As tentativas da pessoa nesta biblioteca, para os jogos que não rodam no quadro. */
    partidas: cards.filter((card) => card.libraryId === library && !card.sharedSessionId),
  }
}
