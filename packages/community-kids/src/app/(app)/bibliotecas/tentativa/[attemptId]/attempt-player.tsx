'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import {
  ActivityRequestError,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import {
  ActivityStudioPlayStage,
  ActivityStudioWorkspace,
} from '@sistemazero/member-shell/components/activity-library/activity-studio-workspace'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KidsBackButton } from '@/components/kids/back-button'
import {
  FaiscaAdultoConteudo,
  FaiscaJogoFim,
  faiscaGameMechanic,
  faiscaJogoNaTrilha,
} from '@/components/kids/faisca/faisca-jogos'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsBand } from '@/components/kids/kids-band'
import { usePlatformBand } from '@/components/kids/platform-supports'
import { activityAttemptHref, activityBackTarget, activityOrigin } from '@/lib/activity-return'
import { bandTheme } from '@/lib/band-visual'
import { resolveCourseBack } from '@/lib/course-return'

/** Player da tentativa no Kids, sobre o BFF `/api/bibliotecas`. */
export function AttemptPlayer({
  attemptId,
  from,
  viewerId = null,
}: {
  attemptId: string
  from?: string
  viewerId?: string | null
}) {
  const router = useRouter()
  // O "Como você conferiu?" junto da resposta é da faixa Arquiteto (proposta visual de 11/12/2026).
  const band = usePlatformBand()
  const comoConferiu = bandTheme(band) === 'arquiteto' ? { viewerId } : undefined
  const api = useMemo(() => createActivityPlayerApi('/api/bibliotecas'), [])
  const [view, setView] = useState<ActivityPlayerView | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const load = useCallback(async () => {
    setFailure(null)
    try {
      setView(await api.get(attemptId))
    } catch (error) {
      setFailure(
        error instanceof ActivityRequestError
          ? error.message
          : 'Não deu para abrir a atividade agora.',
      )
    }
  }, [api, attemptId])
  useEffect(() => {
    void load()
  }, [load])
  const origin = activityOrigin(from)
  const courseBack = origin ? resolveCourseBack(origin) : null
  if (failure || !view)
    return (
      <KidsBand tone="creme">
        {courseBack ? (
          <KidsBackButton
            href={courseBack.href}
            label={courseBack.label}
            showLabel
            className="mb-4"
          />
        ) : null}
        {failure ? (
          <KidsAccessUnavailable title={failure} onRetry={load} />
        ) : (
          <p role="status" aria-busy="true">
            Abrindo a atividade...
          </p>
        )}
      </KidsBand>
    )
  const player = (game?: Parameters<typeof ActivityPlayer>[0]['game']) => (
    <ActivityPlayer
      key={view.attempt.id}
      initial={view}
      api={api}
      workspace={ActivityStudioWorkspace}
      playStage={ActivityStudioPlayStage}
      onRestarted={(next) => router.push(activityAttemptHref(next, from))}
      comoConferiu={comoConferiu}
      game={game}
    />
  )
  // Os jogos da Faísca: a tela de jogo na cor da ilha, com a barra, a gaveta do adulto e o fim.
  const mechanic = faiscaGameMechanic(view.content)
  if (mechanic) {
    const naTrilha = faiscaJogoNaTrilha(view.activityTitle, mechanic)
    const libraryBack = activityBackTarget(view.attempt.libraryId, origin)
    const back = origin ? libraryBack : { ...libraryBack, label: 'Voltar ao mapa da trilha' }
    return (
      <KidsBand
        tone="branco"
        className="bg-(--fg-ilha-clara)"
        innerClassName="py-5 md:py-8"
        style={naTrilha.cores}
      >
        {player({
          stop: naTrilha.stop,
          exitLabel: back.label,
          onExit: () => router.push(back.href),
          adult: ({ done, total }) => (
            <FaiscaAdultoConteudo
              content={view.content}
              mechanic={mechanic}
              andamento={`${done} de ${total} rodadas feitas. Se sair no meio, o jogo fica guardado e volta na mesma rodada.`}
            />
          ),
          finish: (finished) => (
            <FaiscaJogoFim
              title={finished.activityTitle}
              mechanic={mechanic}
              libraryId={finished.attempt.libraryId}
              activityId={finished.attempt.activityId}
              revisionId={finished.attempt.revisionId}
              back={back}
              from={origin}
            />
          ),
        })}
      </KidsBand>
    )
  }
  return (
    <KidsBand tone="creme">
      {courseBack ? (
        <KidsBackButton
          href={courseBack.href}
          label={courseBack.label}
          showLabel
          className="mb-4"
        />
      ) : null}
      {player()}
    </KidsBand>
  )
}
