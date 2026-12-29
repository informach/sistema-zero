'use client'
import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import { useActivityMeasurement } from '@sistemazero/member-shell/components/activity-library/activity-player'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { libraryItemsPageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import {
  type FinancePlay,
  FinanceScreen,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { artesDaTela } from '@/components/kids/bibliotecas/artes-da-tela'
import {
  enderecoDaTentativa,
  trilhaDoMapa,
  voltaDaAtividade,
} from '@/components/kids/explorador/volta-ao-mapa'
import { useFaixa } from '@/components/kids/moldura/faixa'
import { openGame } from './abrir-jogo'
import { chaveDoProjeto, financeNumber, financeProgress, financeTier } from './financeira-progress'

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
  const artes = artesDaTela(useFaixa())
  return (
    <div className="kz-quadro-do-jogo">
      <FinanceScreen
        artes={artes}
        projectKey={chaveDoProjeto(subjectKey, libraryId)}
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
          const next = await api.restart(
            id,
            current.current.attempt.version,
            operationId('restart'),
          )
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
    </div>
  )
}
