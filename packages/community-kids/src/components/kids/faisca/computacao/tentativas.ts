import {
  ActivityAttemptCardSchema,
  type ActivityPlayerView,
  LearnerLibraryAccessSchema,
  type RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import type { Item } from './catalogo'

type View = ActivityPlayerView
const active = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])
const base = '/api/bibliotecas'
type Play = { game: number; round: number; answer: string | string[]; helped: boolean }
export function resposta(
  step: View['content']['steps'][number],
  answer: Play['answer'],
): RecordActivityInteractionCommand['state'] {
  if (step.workspace.kind !== 'interactive') throw Error()
  const { interaction } = step.workspace
  if (
    interaction.kind === 'choice' &&
    typeof answer === 'string' &&
    interaction.config.choices.some((c) => c.id === answer)
  )
    return { kind: 'choice', choiceId: answer }
  if (interaction.kind === 'ordering' && Array.isArray(answer)) {
    const steps = interaction.config.steps
    if (answer.length === steps.length && steps.every((s) => answer.includes(s.id)))
      return { kind: 'ordering', order: answer }
  }
  throw Error('Jogada incompatível com a revisão.')
}
function feitas(view: View) {
  let passed = 0
  for (const step of view.content.steps) {
    if (!view.interactions?.some((i) => i.stepId === step.id && i.result === 'passed')) break
    passed++
  }
  // Se a última conclusão falhou, a última rodada pode ser repetida para concluir a tentativa.
  return view.attempt.state === 'completed' ? 3 : Math.min(2, passed)
}

export async function conectar(
  library: string,
  items: readonly Item[],
  signal: AbortSignal,
  api = createActivityPlayerApi(base),
  request = sessionFetch,
) {
  const [access, history] = await Promise.all(
    ['acesso/' + library, 'tentativas?libraryId=' + encodeURIComponent(library)].map(
      async (path) => {
        const response = await request(base + '/' + path, { cache: 'no-store', signal })
        if (!response.ok) throw Error()
        return response.json()
      },
    ),
  )
  const license = LearnerLibraryAccessSchema.parse(access)
  if (license.libraryId !== library) throw Error()
  const cards = ActivityAttemptCardSchema.array()
    .parse(history)
    .filter((c) => !c.sharedSessionId && c.libraryId === library)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  const opened = new Map<number, string>(),
    starts = new Map<number, string>()
  const stars = await Promise.all(
    items.map(async (item, game) => {
      const mine = cards.filter((c) => c.activityId === item.activityId)
      if (mine.some((c) => c.state === 'completed')) return 3
      for (const card of mine) {
        if (!active.has(card.state)) continue
        const view = await api.get(card.attemptId)
        if (view.attempt.revisionId !== item.revisionId) continue
        validate(view, item)
        opened.set(game, card.attemptId)
        return feitas(view)
      }
      return 0
    }),
  )
  function validate(view: View, item: Item) {
    const a = view.attempt
    if (
      a.libraryId !== library ||
      a.sharedSessionId ||
      a.activityId !== item.activityId ||
      a.variantId !== item.variants[0]?.id ||
      a.revisionId !== item.revisionId ||
      view.revisionWithdrawn ||
      view.content.steps.length !== 3
    )
      throw Error()
  }
  let last = { key: '', id: '' }
  async function submit({ game, round, answer, helped }: Play) {
    const item = items[game]
    if (
      !item ||
      !Number.isInteger(game) ||
      !Number.isInteger(round) ||
      round < 0 ||
      round > 2 ||
      signal.aborted
    )
      throw Error()
    if ((stars[game] ?? 0) > round) return true
    if (stars[game] !== round) throw Error()
    let id = opened.get(game)
    if (!id) {
      const operationId = starts.get(game) ?? crypto.randomUUID()
      starts.set(game, operationId)
      const result = await request(base + '/tentativas', {
        signal,
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId,
          revisionId: item.revisionId,
          variantId: item.variants[0]?.id,
          origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
        }),
      })
      if (!result.ok) throw Error()
      const created = await result.json()
      id = created.attempt?.id
      if (!id) throw Error()
      opened.set(game, id)
    }
    let view = await api.get(id)
    validate(view, item)
    if (view.attempt.state === 'paused') view = await api.resume(id, view.attempt.version)
    const step = view.content.steps[round]
    if (!step || signal.aborted || feitas(view) < round) throw Error()
    const prior = view.interactions?.find((i) => i.stepId === step.id)
    if (prior?.result !== 'passed') {
      const solutionHint = Boolean(helped || prior?.support?.solutionHint)
      const cmd = {
        stepId: step.id,
        expectedVersion: view.attempt.version,
        state: resposta(step, answer),
        action: 'submit' as const,
        withSupport: solutionHint || !!prior?.withSupport,
        support: {
          access: !!prior?.support?.access,
          solutionHint,
          openedHints: Math.max(prior?.support?.openedHints ?? 0, solutionHint ? 1 : 0),
        },
      }
      const key = JSON.stringify([id, cmd])
      if (key !== last.key) last = { key, id: crypto.randomUUID() }
      view = await api.interact(id, { ...cmd, operationId: last.id })
      if (!view.interactions?.some((i) => i.stepId === step.id && i.result === 'passed'))
        return false
    }
    if (
      round === 2 &&
      active.has(view.attempt.state) &&
      !view.missing.length &&
      view.steps.every((s) => s.done)
    )
      view = await api.complete(id, view.attempt.version)
    if (feitas(view) <= round) throw Error()
    stars[game] = feitas(view)
    return true
  }
  return { stars, submit }
}
