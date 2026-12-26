'use client'
import {
  ActivityAttemptCardSchema,
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import type { VilaPlay, VilaTier } from '@sistemazero/core/activity-games/vila'
import { useActivityMeasurement } from '@sistemazero/member-shell/components/activity-library/activity-player'
import {
  type ActivityPlayerApi,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { libraryItemsPageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import {
  type VilaProgress,
  VilaScreen,
} from '@sistemazero/member-shell/components/activity-library/games/vila/screen'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { artesDaTela } from '../bibliotecas/artes-da-tela'
import { vilaNumber, vilaProgress } from './vila-progress'
import {
  enderecoDaAtividade,
  enderecoDaTentativa,
  trilhaDoMapa,
  voltaDaAtividade,
} from './volta-ao-mapa'

const api = createActivityPlayerApi('/api/bibliotecas')
const empty = (): VilaProgress => ({ won: [], drafts: {} })
const loading = <EsperaDaFaixa ferramenta="jogo" />
const artes = artesDaTela('explorador')

export function VilaSheet({
  game,
  tier,
  attempt,
  locked,
  pending,
  back,
  start,
  message,
}: {
  game: number
  tier: VilaTier
  attempt?: string
  locked: boolean
  pending: boolean
  back: string
  start: (level: number) => void
  message: string | null
}) {
  const router = useRouter()
  const [record, set] = useState<{ id: string; progress: VilaProgress } | null>(null)
  useEffect(() => {
    if (!attempt) return
    let active = true
    void api
      .get(attempt)
      .then((view) => {
        if (active) set({ id: attempt, progress: vilaProgress(view) })
      })
      .catch(() => {
        if (active) set({ id: attempt, progress: empty() })
      })
    return () => {
      active = false
    }
  }, [attempt])
  if (attempt && record?.id !== attempt) return loading
  return (
    <div className="kz-quadro-do-jogo">
      <VilaScreen
        screen="sheet"
        artes={artes}
        game={game}
        tier={tier}
        progress={attempt ? record?.progress : undefined}
        exit={() => router.push(back)}
        locked={locked}
        pending={pending}
        message={message}
        start={start}
      />
    </div>
  )
}

async function otherWins(libraryId: string, game: number) {
  const response = await fetch('/api/bibliotecas', { cache: 'no-store' })
  if (!response.ok) return []
  return ActivityAttemptCardSchema.array()
    .parse((await response.json()).attempts)
    .flatMap((card) => {
      const n = vilaNumber(card.activityTitle)
      return n &&
        n !== game &&
        card.libraryId === libraryId &&
        !card.sharedSessionId &&
        card.state === 'completed'
        ? [n]
        : []
    })
}
async function nextMission(library: string, game: number, origin?: string) {
  let cursor: ActivityCatalogueCursor | null = null
  do {
    const response = await fetch(
      `/api/bibliotecas/acervo/${library}?${libraryItemsPageQuery(cursor)}`,
      { cache: 'no-store' },
    )
    if (!response.ok) throw Error('Não deu para abrir a próxima missão. Tente de novo.')
    const page: ActivityCataloguePage = ActivityCataloguePageSchema.parse(await response.json())
    const found = page.items.find((i) => vilaNumber(i.title) === game)
    if (found) return enderecoDaAtividade(library, found, origin)
    cursor = page.nextCursor
  } while (cursor)
  return voltaDaAtividade(library, origin).href
}

export function VilaAttempt({
  initial,
  api,
  game,
  tier,
  origin,
  level,
}: {
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  game: number
  tier: VilaTier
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
  async function record(n: number, play: VilaPlay, action: 'save' | 'submit') {
    const stepId = initial.content.steps[n]?.id
    if (!stepId) throw Error('Rodada indisponível.')
    if (current.current.attempt.state === 'paused')
      current.current = await api.resume(id, current.current.attempt.version)
    const view = current.current
    const previous = view.interactions?.find((i) => i.stepId === stepId)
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
      retryReason: result?.marks?.includes('justificativa'),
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
  const progress = vilaProgress(initial, finished)
  return (
    <div className="kz-quadro-do-jogo">
      <VilaScreen
        screen="attempt"
        artes={artes}
        game={game}
        tier={tier}
        level={level}
        // Quem veio direto da trilha volta para ela; quem veio do mapa segue para a próxima missão.
        noNext={!!origin && !trilhaDoMapa(origin)}
        completed={finished}
        progress={progress}
        onRound={setRound}
        onHint={(n) => hints.current.add(n)}
        save={async (n, play) => {
          await record(n, play, 'save')
        }}
        submit={async (n, play) => {
          const result = await record(n, play, 'submit')
          if (result.passed) await complete()
          if (current.current.attempt.state === 'completed') {
            const completedGames = await otherWins(libraryId, game).catch(() => [])
            return { ...result, completedGames }
          }
          return result
        }}
        restart={async () => {
          await complete()
          const next = await api.restart(
            id,
            current.current.attempt.version,
            operationId('restart'),
          )
          router.push(enderecoDaTentativa(next.attempt.id, origin))
        }}
        open={async (next) => router.push(await nextMission(libraryId, next, origin))}
        exit={async () => {
          await complete()
          const { state, version } = current.current.attempt
          if (['created', 'in_progress', 'ready_for_review'].includes(state))
            current.current = await api.pause(id, version)
          router.push(back)
        }}
      />
    </div>
  )
}
