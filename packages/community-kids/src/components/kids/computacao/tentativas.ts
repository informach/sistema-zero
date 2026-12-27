import type {
  ActivityPlayerView,
  RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts/card'
import { LearnerLibraryAccessSchema } from '@sistemazero/core/activity-attempts/catalogue-page'
import {
  ActivityRequestError,
  createActivityPlayerApi,
  retryActivityWrite,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { oQueJaFez, pedir } from '../bibliotecas/adiantado'
import {
  avancado,
  type Convite,
  convites,
  estacao,
  estudio,
  festas,
  type Item,
  intermediario,
  parque,
  vila,
} from './catalogo'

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
  if (interaction.kind === 'numeric' && typeof answer === 'string' && /^\d{1,3}$/.test(answer))
    return { kind: 'numeric', answer }
  if (interaction.kind === 'grid_path' && Array.isArray(answer)) {
    const { allowedCommands, maxCommands } = interaction.config
    const commands = answer.map((cmd) => allowedCommands.find((x) => x === cmd))
    if (
      commands.length &&
      commands.length <= maxCommands &&
      commands.every((cmd) => cmd !== undefined)
    )
      return { kind: 'grid_path', commands }
    throw Error('Caminho incompatível com a revisão.')
  }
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
  request = pedir,
) {
  const [access, history] = await Promise.all(
    [oQueJaFez.acesso(library), oQueJaFez.tentativas(library)].map(async (endereco) => {
      const response = await request(endereco, { cache: 'no-store', signal })
      if (!response.ok) throw Error()
      return response.json()
    }),
  )
  const license = LearnerLibraryAccessSchema.parse(access)
  if (license.libraryId !== library) throw Error()
  const cards = ActivityAttemptCardSchema.array()
    .parse(history)
    .filter((c) => !c.sharedSessionId && c.libraryId === library)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  const opened = new Map<number, string>(),
    starts = new Map<number, string>()
  /** Partidas abertas numa edição anterior da atividade, por jogo. */
  const antigas = new Map<number, { id: string; version: number }>()
  // O primeiro cartão de cada etapa confirmada identifica o sinal escolhido.
  const signs: { gesture?: 'clap' | 'hand'; drawing?: 'leaf' | 'star' } = {}
  const memoria: { plan?: readonly string[]; stamp?: number } = {}
  const cartao: { event: keyof typeof festas; theme?: 'sky' | 'garden' | 'space' } = {
    event: 'ride',
  }
  const criacao = { fruit: 'apple', light: 'pinklight', verb: '' }
  let cartaz: { art: number; copy: number; palette: number } | undefined
  function recuperarEscolhas(view: View, item: Item) {
    if (item.title === estudio[9]) {
      const state = view.interactions?.find(
        (i) => i.stepId === view.content.steps[0]?.id && i.result === 'passed',
      )?.state
      if (state?.kind === 'ordering') {
        const art = ['serra', 'orbita'].indexOf(state.order[0]!)
        const copy = ['luz', 'sessao'].indexOf(state.order[3]!)
        const palette = ['festival', 'sol', 'floresta'].indexOf(state.order[5]!)
        if (art >= 0 && copy >= 0 && palette >= 0) cartaz = { art: art + 1, copy, palette }
      }
      return
    }
    // O histórico pode vir em outra ordem. Use a etapa que criou cada escolha.
    if (item.title === parque[2] || item.title === parque[5]) {
      const escolhido = (round: number, position = 0) => {
        const state = view.interactions?.find(
          (i) => i.stepId === view.content.steps[round]?.id && i.result === 'passed',
        )?.state
        return state?.kind === 'ordering' ? state.order[position] : undefined
      }
      if (item.title === parque[2]) {
        const fruit = escolhido(1)
        const verb = escolhido(2, 2)
        if (fruit === 'apple' || fruit === 'grape' || fruit === 'banana') criacao.fruit = fruit
        if (verb === 'saw' || verb === 'picked') criacao.verb = verb
      } else {
        const light = escolhido(0)
        if (light === 'pinklight' || light === 'bluelight' || light === 'sunlight')
          criacao.light = light
      }
      return
    }
    if (item.title === estacao[4]) {
      const variant = item.variants.find((v) => v.id === view.attempt.variantId)
      cartao.event = variant?.title === festas.dance ? 'dance' : 'ride'
      const stepId = view.content.steps[1]?.id
      const saved = view.interactions?.find(
        (i) => i.stepId === stepId && i.result === 'passed',
      )?.state
      if (saved?.kind === 'ordering') {
        const theme = saved.order[0]
        if (theme === 'sky' || theme === 'garden' || theme === 'space') cartao.theme = theme
      }
      return
    }
    // Tanto a rota quanto o carimbo são criações da segunda rodada, reutilizadas na terceira.
    if (item.title === vila[0] || item.title === vila[3]) {
      const step = view.content.steps[1]
      const saved = view.interactions?.find(
        (i) => i.stepId === step?.id && i.result === 'passed',
      )?.state
      if (item.title === vila[0] && saved?.kind === 'grid_path') {
        const arrows = { N: 'U', E: 'R', S: 'D', W: 'L' }
        memoria.plan = saved.commands.map((c) => arrows[c])
      }
      if (item.title === vila[3] && saved?.kind === 'ordering') {
        const index = ['house', 'bird', 'star'].findIndex((id) => id === saved.order[0])
        if (index >= 0) memoria.stamp = index
      }
      return
    }
    if (item.title !== avancado[3]) return
    function selecionado(index: number) {
      const stepId = view.content.steps[index]?.id
      const state = view.interactions?.find(
        (i) => i.stepId === stepId && i.result === 'passed',
      )?.state
      return state?.kind === 'ordering' ? state.order[0] : undefined
    }
    const gesture = selecionado(0),
      drawing = selecionado(1)
    if (gesture === 'clap' || gesture === 'hand') signs.gesture = gesture
    if (drawing === 'leaf' || drawing === 'star') signs.drawing = drawing
  }
  // O convite fica na variante da tentativa. Outra sessão recupera a mesma mensagem.
  let invite: Convite = 'ball'
  const stars = await Promise.all(
    items.map(async (item, game) => {
      const mine = cards.filter((c) => c.activityId === item.activityId)
      const completed = mine.find((c) => c.state === 'completed')
      if (completed) {
        // Depois da conclusão, a área do adulto ainda oferece os arquivos criados.
        if (item.title === parque[2] || item.title === estudio[9]) {
          const view = await api.get(completed.attemptId)
          if (view.attempt.revisionId === item.revisionId && !view.revisionWithdrawn) {
            validate(view, item)
            recuperarEscolhas(view, item)
          }
        }
        return 3
      }
      for (const card of mine) {
        if (!active.has(card.state)) continue
        const view = await api.get(card.attemptId)
        if (view.attempt.revisionId !== item.revisionId) {
          // A atividade ganhou uma edição nova com esta partida aberta: a próxima jogada recomeça.
          if (!view.attempt.sharedSessionId && !antigas.has(game))
            antigas.set(game, { id: card.attemptId, version: view.attempt.version })
          continue
        }
        validate(view, item)
        if (item.title === intermediario[5]) {
          const chosen = item.variants.find((v) => v.id === view.attempt.variantId)
          invite = chosen?.title === convites.cake ? 'cake' : 'ball'
        }
        recuperarEscolhas(view, item)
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
      !item.variants.some((v) => v.id === a.variantId) ||
      view.content.variantId !== a.variantId ||
      a.revisionId !== item.revisionId ||
      view.revisionWithdrawn ||
      view.content.steps.length !== 3
    )
      throw Error()
  }
  const changes = new Map<string, string>()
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
    const recado = item.title === intermediario[5]
    const festa = item.title === estacao[4]
    if (festa && round === 0) {
      if (answer !== 'ride' && answer !== 'dance') throw Error()
      cartao.event = answer
    }
    if (recado && round === 0) {
      if (answer !== 'ball' && answer !== 'cake') throw Error()
      invite = answer
    }
    const variant = festa
      ? item.variants.find((v) => v.title === festas[cartao.event])
      : recado
        ? item.variants.find((v) => v.title === convites[invite])
        : item.variants[0]
    if (!variant) throw Error()
    let id = opened.get(game)
    const antiga = antigas.get(game)
    if (!id && antiga) {
      // Só o "Recomeçar" abre a edição nova quando há uma partida aberta na anterior.
      const restartId = starts.get(game) ?? crypto.randomUUID()
      starts.set(game, restartId)
      id = (await api.restart(antiga.id, antiga.version, restartId)).attempt.id
      starts.delete(game)
      antigas.delete(game)
      opened.set(game, id)
    }
    if (!id) {
      // O servidor associa o operationId ao corpo completo. Se a resposta se
      // perder, recupere a abertura original antes de trocar a variante vazia.
      const body =
        starts.get(game) ??
        JSON.stringify({
          operationId: crypto.randomUUID(),
          revisionId: item.revisionId,
          variantId: variant.id,
          origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
        })
      starts.set(game, body)
      const created = await retryActivityWrite(async () => {
        const result = await request(base + '/tentativas', {
          signal,
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
        const data = await result.json()
        if (!result.ok)
          throw new ActivityRequestError(
            result.status,
            data?.error?.code,
            'Não foi possível abrir a partida.',
          )
        return data
      }, signal)
      id = created.attempt?.id
      if (!id) throw Error()
      opened.set(game, id)
    }
    let view = await api.get(id)
    validate(view, item)
    // Uma queda entre abrir e registrar o convite pode deixar uma tentativa vazia.
    // Só nesse caso a criança ainda pode escolher a outra variante ao voltar.
    if (view.attempt.variantId !== variant.id) {
      if (
        (!recado && !festa) ||
        round !== 0 ||
        feitas(view) !== 0 ||
        !active.has(view.attempt.state)
      )
        return false
      const changeKey = [id, view.attempt.version, variant.id].join(':')
      const operationId = changes.get(changeKey) ?? crypto.randomUUID()
      changes.set(changeKey, operationId)
      const changed = await request(base + '/tentativas/' + id + '/variant-successors', {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId,
          expectedVersion: view.attempt.version,
          variantId: variant.id,
        }),
      })
      if (!changed.ok) throw Error()
      const { ActivityPlayerViewSchema } = await import('@sistemazero/core/activity-attempts')
      view = ActivityPlayerViewSchema.parse(await changed.json())
      validate(view, item)
      if (view.attempt.variantId !== variant.id) throw Error()
      id = view.attempt.id
      opened.set(game, id)
    }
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
      const command = { ...cmd, operationId: last.id }
      view = await api.interact(id, command, signal)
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
    recuperarEscolhas(view, item)
    stars[game] = feitas(view)
    return true
  }
  return {
    stars,
    vila: memoria,
    estacao: cartao,
    parque: criacao,
    signs,
    cartaz,
    submit,
    get invite() {
      return invite
    },
  }
}
