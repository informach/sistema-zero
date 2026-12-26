'use client'
import {
  ActivityAttemptCardSchema,
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { useActivityMeasurement } from '@sistemazero/member-shell/components/activity-library/activity-player'
import {
  type ActivityPlayerApi,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { libraryItemsPageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import {
  type FinancePlay,
  type FinanceProgress,
  FinanceScreen,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  enderecoDaTentativa,
  trilhaDoMapa,
  voltaDaAtividade,
} from '@/components/kids/explorador/volta-ao-mapa'
import {
  empty,
  financeGame,
  financeNumber,
  financeProgress,
  financeTier,
} from './financeira-progress'

const api = createActivityPlayerApi('/api/bibliotecas')
type Item = ActivityCataloguePage['items'][number]
const href = (library: string, item: Item, origin?: string) =>
  `/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${library}${origin ? `&de=${origin}` : ''}`

const loading = <EsperaDaFaixa ferramenta="mapa" />

// O gesto de escolher uma missão inicia ou retoma a tentativa. Se a edição ou o acesso
// mudar, a ficha normal explica a situação antes de qualquer nova ação.
async function openGame(library: string, item: Item, origin?: string) {
  const fallback = href(library, item, origin)
  const [res, history] = await Promise.all([
    fetch(`/api/bibliotecas/fichas/${item.activityId}/${item.revisionId}`, { cache: 'no-store' }),
    fetch(`/api/bibliotecas/tentativas?activityId=${item.activityId}`, { cache: 'no-store' }),
  ])
  if (!res.ok || !history.ok) return fallback
  const sheet = (await res.json()) as {
    content: LearnerActivityContent
    libraryId: string
    activityId: string
    revisionId: string
    withdrawn: boolean
    variants: unknown[]
    libraryAccess?: { libraryLicenseId: string } | null
  }
  if (
    sheet.libraryId !== library ||
    sheet.activityId !== item.activityId ||
    sheet.revisionId !== item.revisionId ||
    sheet.withdrawn ||
    sheet.content.title !== item.title ||
    sheet.variants.length !== 1 ||
    financeGame(sheet.content) !== financeNumber(item.title)
  )
    return fallback
  const attempts = ActivityAttemptCardSchema.array().parse(await history.json())
  const open = attempts.find(
    (a) =>
      a.libraryId === library &&
      a.activityId === item.activityId &&
      a.activityTitle === item.title &&
      !a.sharedSessionId &&
      ['created', 'in_progress', 'ready_for_review', 'paused'].includes(a.state),
  )
  if (open) return enderecoDaTentativa(open.attemptId, origin)
  const edition = financeTier(item.title)
  if (
    edition?.startsWith('arquiteto') ||
    edition?.startsWith('realizador') ||
    edition === 'visionario-avancado'
  ) {
    const completed = attempts.find(
      (a) =>
        a.libraryId === library &&
        a.activityId === item.activityId &&
        a.activityTitle === item.title &&
        !a.sharedSessionId &&
        a.state === 'completed',
    )
    if (completed) return enderecoDaTentativa(completed.attemptId, origin)
  }
  if (!sheet.libraryAccess) return fallback
  const response = await fetch('/api/bibliotecas/tentativas', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      operationId: crypto.randomUUID(),
      revisionId: item.revisionId,
      variantId: sheet.content.variantId,
      origin: { kind: 'family_library', libraryLicenseId: sheet.libraryAccess.libraryLicenseId },
    }),
  })
  if (!response.ok) return fallback
  const body = await response.json()
  return body?.attempt?.id ? enderecoDaTentativa(body.attempt.id, origin) : fallback
}
async function readMap(library: string, items: readonly Item[], signal: AbortSignal) {
  const response = await fetch('/api/bibliotecas', { cache: 'no-store', signal })
  if (!response.ok) throw Error()
  const attempts = ActivityAttemptCardSchema.array().parse((await response.json()).attempts)
  const progress = empty()
  let warning = false
  const byId = new Map(items.map((i) => [i.activityId, financeNumber(i.title)]))
  let last = 0
  // As revisões anteriores continuam no histórico, sem conceder estrelas da edição nova.
  for (const attempt of attempts) {
    const game = byId.get(attempt.activityId)
    if (
      attempt.libraryId !== library ||
      attempt.sharedSessionId ||
      !game ||
      financeNumber(attempt.activityTitle) !== game ||
      financeTier(attempt.activityTitle) !== financeTier(items[0]?.title ?? '')
    )
      continue
    const time = Date.parse(attempt.updatedAt)
    if (time > last) {
      last = time
      progress.last = game
    }
    if (['completed', 'closed_pending_validation'].includes(attempt.state)) {
      for (const level of [0, 1, 2]) progress.done[game + '-' + level] = 1
    } else if (['in_progress', 'created', 'ready_for_review', 'paused'].includes(attempt.state)) {
      if (signal.aborted) break
      const view = await api.get(attempt.attemptId).catch(() => null)
      if (!view) {
        warning = true
        continue
      }
      const partial = financeProgress(view)

      Object.assign(progress.done, partial.done)
      Object.assign(progress.draft, partial.draft)
      Object.assign(progress.rounds, partial.rounds)
    }
  }
  return { progress, warning }
}
export function FinanceMap({
  subjectKey,
  library,
  items,
  extra,
  voltar = '/bibliotecas',
  origin,
  jogo = null,
}: {
  subjectKey?: string
  library: string
  items: readonly Item[]
  extra?: ReactNode
  /** A saída do mapa: a página Bibliotecas ou, por dentro de uma trilha, a trilha. */
  voltar?: string
  /** De onde o mapa abriu (`mapa-<trilha>`): cada missão volta para ele. */
  origin?: string
  /** Abrir direto nesta missão, vindo do "Treinar" do simulado. */
  jogo?: number | null
}) {
  const router = useRouter()
  const [state, set] = useState<FinanceProgress | null>(null)
  const [warning, warn] = useState(false)
  useEffect(() => {
    const request = new AbortController()
    void readMap(library, items, request.signal)
      .then(({ progress, warning }) => {
        if (!request.signal.aborted) warn(warning)
        if (!request.signal.aborted) set(progress)
      })
      .catch(() => {
        if (!request.signal.aborted) {
          warn(true)
          set(empty())
        }
      })
    return () => request.abort()
  }, [library, items])
  // A missão pedida no endereço troca de lugar com o mapa: o "Voltar ao mapa" dela não a reabre.
  const pedida = items.find((i) => financeNumber(i.title) === jogo)
  const [direto, setDireto] = useState(!!pedida)
  const abrindo = useRef(false)
  useEffect(() => {
    if (!pedida || abrindo.current) return
    abrindo.current = true
    void openGame(library, pedida, origin)
      .then((endereco) => router.replace(endereco))
      .catch(() => setDireto(false))
  }, [pedida, library, origin, router])
  if (!state || direto) return loading
  return (
    <FinanceScreen
      projectKey={subjectKey ? subjectKey + '.' + library : undefined}
      screen="map"
      tier={financeTier(items[0]?.title ?? '')}
      progress={state}
      extra={extra}
      warning={warning}
      exit={() => router.push(voltar)}
      exitLabel={origin ? 'Voltar à trilha' : undefined}
      open={async (game) => {
        const item = items.find((i) => financeNumber(i.title) === game)
        if (item) router.push(await openGame(library, item, origin))
      }}
    />
  )
}
async function nextMission(library: string, game: number, sourceTitle: string, origin?: string) {
  let cursor: ActivityCatalogueCursor | null = null
  do {
    const response = await fetch(
      `/api/bibliotecas/acervo/${library}?${libraryItemsPageQuery(cursor)}`,
      { cache: 'no-store' },
    )
    if (!response.ok) throw Error('Não deu para abrir a próxima missão. Tente de novo.')
    const page: ActivityCataloguePage = ActivityCataloguePageSchema.parse(await response.json())
    const found = page.items.find(
      (i) => financeNumber(i.title) === game && financeTier(i.title) === financeTier(sourceTitle),
    )
    if (found) return openGame(library, found, origin)
    cursor = page.nextCursor
  } while (cursor)
  return voltaDaAtividade(library, origin).href
}

export function FinanceAttempt({
  subjectKey,
  initial,
  api,
  game,
  origin,
  level,
}: {
  subjectKey?: string | null
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  game: number
  origin?: string
  level?: number
}) {
  const router = useRouter()
  const current = useRef(initial)
  const hints = useRef(new Set<number>())
  const operation = useRef({ key: '', id: '' })
  const { id, libraryId } = initial.attempt
  const [round, setRound] = useState(level ?? 0)
  const [finished, finish] = useState(initial.attempt.state === 'completed')
  useActivityMeasurement(api, id, initial.content.steps[round]?.id ?? '', finished)
  const back = voltaDaAtividade(libraryId, origin).href
  function operationId(key: string) {
    if (key !== operation.current.key) operation.current = { key, id: crypto.randomUUID() }
    return operation.current.id
  }
  async function record(n: number, play: FinancePlay, action: 'save' | 'submit') {
    const stepId = initial.content.steps[n]?.id
    if (!stepId) throw Error('Rodada indisponível.')
    if (current.current.attempt.state === 'paused')
      current.current = await api.resume(id, current.current.attempt.version)
    const view = current.current
    const previous = view.interactions?.find((i) => i.stepId === stepId)
    if (
      previous?.result === 'passed' &&
      view.steps.some((step) => step.stepId === stepId && step.done)
    )
      return { passed: true, feedback: previous.feedback, marks: previous.marks }
    const solutionHint = !!previous?.support?.solutionHint || hints.current.has(n)
    const command = {
      expectedVersion: view.attempt.version,
      stepId,
      action,
      state: { kind: 'faisca_game' as const, play },
      withSupport: solutionHint || !!previous?.withSupport,
      support: {
        access: previous?.support?.access ?? false,
        solutionHint,
        openedHints: solutionHint ? 1 : 0,
      },
    }
    current.current = await api.interact(id, {
      ...command,
      operationId: operationId(JSON.stringify(command)),
    })
    const result = current.current.interactions?.find((i) => i.stepId === stepId)
    return {
      passed: result?.result === 'passed',
      feedback: result?.feedback,
      marks: result?.marks,
    }
  }
  async function complete() {
    const { attempt, missing } = current.current
    if (
      attempt.state !== 'completed' &&
      !missing.length &&
      current.current.steps.every((s) => s.done)
    ) {
      try {
        current.current = await api.complete(id, attempt.version)
      } catch (error) {
        // O servidor pode ter fechado a tentativa antes da queda da conexão.
        const restored = await api.get(id).catch(() => null)
        if (restored?.attempt.state !== 'completed') throw error
        current.current = restored
      }
      finish(true)
    }
  }
  const progress = financeProgress(initial)
  return (
    <FinanceScreen
      projectKey={subjectKey ? subjectKey + '.' + libraryId : undefined}
      screen="attempt"
      attemptId={id}
      tier={financeTier(initial.content.title)}
      game={game}
      level={level}
      noNext={!!origin && !trilhaDoMapa(origin)}
      progress={progress}
      onRound={setRound}
      onHint={(n) => hints.current.add(n)}
      save={async (n, play) => {
        await record(n, play, 'save')
      }}
      submit={async (n, play) => {
        const result = await record(n, play, 'submit')
        if (result.passed) await complete()
        return result
      }}
      restart={async () => {
        await complete()
        const next = await api.restart(id, current.current.attempt.version, operationId('restart'))
        router.push(enderecoDaTentativa(next.attempt.id, origin))
      }}
      open={async (next) =>
        router.push(await nextMission(libraryId, next, initial.content.title, origin))
      }
      exit={async () => {
        await complete()
        const { state, version } = current.current.attempt
        if (['created', 'in_progress', 'ready_for_review'].includes(state))
          current.current = await api.pause(id, version)
        router.push(back)
      }}
    />
  )
}
