import {
  ActivityAttemptCardSchema,
  type ActivityCataloguePage,
  type ActivityPlayerView,
  LearnerLibraryAccessSchema,
  type RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import cases from './casos.json'

type Item = ActivityCataloguePage['items'][number]
type View = ActivityPlayerView
type State = RecordActivityInteractionCommand['state']
type Answer = { id: number; answer: string; helped: boolean; pieces: number[][] }
const active = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])
const api = createActivityPlayerApi('/api/bibliotecas')
const titles = new Set(cases.map((c) => c.atividade))
export function isConstructorLibrary(items: readonly Item[]) {
  return (
    items.length === titles.size &&
    new Set(items.map((item) => item.title)).size === titles.size &&
    items.every((item) => titles.has(item.title))
  )
}
export function possibleConstructorLibrary(items: readonly Item[]) {
  return (
    !!items.length &&
    items.length < titles.size &&
    items.every((i) => titles.has(i.title)) &&
    items.some((i) => i.ageBand === 'construtor' || i.title === 'Contar sem esquecer e sem repetir')
  )
}
function stepOf(view: View, n: number) {
  const c = cases[n]
  if (!c || view.activityTitle !== c.atividade) throw Error()
  const step = view.content.steps[c.etapa]
  if (!step || step.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== c.tipo)
    throw Error()
  return {
    id: step.id,
    interaction: step.workspace.interaction,
    prior: view.interactions?.find((x) => x.stepId === step.id),
  }
}
// O navegador não informa resultado, identidade de tentativa nem chave de alternativa.
export function answerState(view: View, input: Answer): State {
  const { interaction, prior } = stepOf(view, input.id)
  const { answer, pieces } = input
  switch (interaction.kind) {
    case 'numeric':
      return { kind: 'numeric', answer }
    case 'choice': {
      const choice = interaction.config.choices.find((x) => x.label === answer)
      if (!choice) throw Error()
      return { kind: 'choice', choiceId: choice.id }
    }
    case 'justification':
      return { kind: 'justification', answer }
    case 'pieces': {
      const poses = Object.fromEntries(
        ['p1', 'p2', 'p3'].map((key, j) => {
          const anchor = pieces[j]?.[0]
          if (anchor === undefined || !Number.isInteger(anchor) || anchor < 0 || anchor >= 12)
            throw Error()
          return [
            key,
            {
              x: (anchor % 3) - (j === 2 ? 2 : 0),
              y: Math.floor(anchor / 3) % 2,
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
      if (prior?.state.kind === 'lab') return { ...prior.state, answer }
      return {
        kind: 'lab',
        stage: 'investigate',
        toolState: config.initialState,
        transferState: config.transfer.initialState,
        prediction: '',
        observation: '',
        explanation: '',
        answer,
        transferAnswer: '',
      }
    }
    default:
      throw Error()
  }
}
export async function connect(library: string, items: readonly Item[], signal: AbortSignal) {
  const [access, history] = await Promise.all([
    fetch('/api/bibliotecas/acesso/' + library, { cache: 'no-store', signal }),
    fetch('/api/bibliotecas', { cache: 'no-store', signal }),
  ])
  if (!access.ok || !history.ok) throw Error()
  const license = LearnerLibraryAccessSchema.parse(await access.json())
  if (license.libraryId !== library) throw Error()
  const cards = ActivityAttemptCardSchema.array().parse((await history.json()).attempts)
  const byTitle = new Map(items.map((i) => [i.title, i]))
  const views = new Map<string, View>()
  const opened = new Map<string, string>()
  const completed = new Set<number>()
  for (const card of cards.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))) {
    if (
      card.libraryId !== library ||
      card.sharedSessionId ||
      byTitle.get(card.activityTitle)?.activityId !== card.activityId
    )
      continue
    if (active.has(card.state) && !opened.has(card.activityId))
      opened.set(card.activityId, card.attemptId)
    if (card.state === 'completed')
      cases.forEach((c, n) => {
        if (c.atividade === card.activityTitle) completed.add(n)
      })
  }
  // Somente as atividades com várias etapas podem render estrelas parciais.
  await Promise.all(
    [...new Set(cases.filter((c) => c.etapa > 0).map((c) => c.atividade))].map(async (title) => {
      const item = byTitle.get(title)
      if (!item) return
      const attempt = opened.get(item.activityId)
      if (!attempt) return
      const view = await api.get(attempt)
      if (view.attempt.revisionId !== item.revisionId) return
      views.set(item.activityId, view)
      cases.forEach((c, n) => {
        if (c.atividade !== title) return
        const result = stepOf(view, n).prior?.result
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
      if (!response.ok) throw Error()
      const body = await response.json()
      attempt = String(body.attempt.id)
      opened.set(item.activityId, attempt)
    }
    const view = await api.get(attempt)
    if (
      view.attempt.libraryId !== library ||
      view.attempt.revisionId !== item.revisionId ||
      view.attempt.sharedSessionId ||
      view.revisionWithdrawn
    )
      throw Error()
    return view
  }
  let last = { key: '', id: '' }
  async function submit(input: Answer) {
    const item = byTitle.get(cases[input.id]?.atividade ?? '')
    if (!item || signal.aborted) throw Error()
    let view = await open(item)
    const { id } = view.attempt
    if (view.attempt.state === 'paused') view = await api.resume(id, view.attempt.version)
    const { id: stepId, prior } = stepOf(view, input.id)
    const state = answerState(view, input)
    if (signal.aborted) throw Error()
    if (prior?.result === 'passed' && (state.kind === 'numeric' || state.kind === 'choice')) {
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
    const result = stepOf(view, input.id).prior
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
    return { passed, feedback: result?.feedback, lab: state.kind === 'lab' ? id : undefined }
  }
  // A montagem local guarda o caso resolvido. Só o histórico desta sessão
  // autoriza voltar a uma tentativa individual ainda aberta.
  const labs = new Map<number, string>()
  cases.forEach((c, index) => {
    if (c.tipo !== 'lab') return
    const item = byTitle.get(c.atividade)
    const id = item && opened.get(item.activityId)
    if (id) labs.set(index, id)
  })
  return { completed: [...completed], labs, submit }
}
