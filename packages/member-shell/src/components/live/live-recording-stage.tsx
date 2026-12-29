'use client'

import type { LiveRecordingChapter, LiveRecordingVimeo } from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui'
import { PlayCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { chapterSeconds } from '../../lib/live/sections'
import { parseVimeo } from '../../lib/video-ids'
import { usePecasDoKids } from '../kids'
import { type LessonVideoControls, useLessonPlayer } from '../lesson-player-context'
import { GravacaoComPartes } from './kids/gravacao'
import { LiveReplay } from './live-replay'
import type { ParteDaGravacao } from './live-stage'
import { LiveVimeoReplay } from './live-vimeo-replay'

/**
 * A GRAVAÇÃO no lugar da transmissão (fora do encontro, durante o prazo, 14/10/2026). A gravação
 * publicada no Vimeo toca no player das aulas, com a marca d'água de quem assiste (a do player da
 * aula, `viewerWatermark`); até o Vimeo terminar de processar, o MP4 da plataforma.
 *
 * Capítulos por parte: abrir uma parte leva o vídeo ao trecho dela (só na TROCA, nunca na
 * abertura da página: tocar sozinho ao entrar assustaria) e "Ver este trecho" leva quando a
 * criança pedir. A linha do botão fica reservada quando a gravação tem capítulos (trocar para uma
 * parte sem trecho não sobe a aula).
 */
export function LiveRecordingStage({
  sessionId,
  version,
  occurrenceId,
  chapters,
  partes,
  vimeo: published,
  sectionId,
}: {
  sessionId: string
  version: number
  occurrenceId: string | undefined
  chapters: LiveRecordingChapter[] | undefined
  /** As mesmas, com o nome: a lista "As partes" do Kids. */
  partes: readonly ParteDaGravacao[]
  vimeo: LiveRecordingVimeo | null | undefined
  /** A parte aberta agora na aula (relatada pelo player). */
  sectionId: string | null
}) {
  const player = useLessonPlayer()
  const kids = usePecasDoKids()
  const controls = useRef<LessonVideoControls | null>(null)
  const seconds = chapterSeconds(chapters, sectionId)
  const lastSection = useRef(sectionId)
  useEffect(() => {
    if (sectionId === lastSection.current) return
    lastSection.current = sectionId
    if (seconds !== null) controls.current?.seek?.(seconds)
  }, [sectionId, seconds])
  const vimeo = published?.status === 'ready' ? parseVimeo(published.embedUrl ?? '') : null
  // O capítulo que toca pode mudar sem o aluno trocar a seção do projeto.
  const [trecho, destacar] = useState<string | null>(null)
  function acompanhar(tempo: number) {
    let atual: ParteDaGravacao | undefined
    for (const parte of partes) {
      if (parte.seconds <= tempo && (!atual || parte.seconds > atual.seconds)) atual = parte
    }
    destacar(atual?.id ?? null)
  }
  const video = vimeo ? (
    <LiveVimeoReplay
      key={`${sessionId}:${occurrenceId}:${version}`}
      sessionId={sessionId}
      version={version}
      vimeoId={vimeo.id}
      vimeoHash={vimeo.hash}
      watermark={player?.viewerWatermark ?? null}
      onTempo={kids ? acompanhar : undefined}
      onControls={(value) => {
        controls.current = value
      }}
    />
  ) : (
    <LiveReplay
      key={`${sessionId}:${occurrenceId}:${version}`}
      sessionId={sessionId}
      occurrenceId={occurrenceId}
      bare
      onTempo={kids ? acompanhar : undefined}
      onControls={(value) => {
        controls.current = value
      }}
    />
  )
  if (kids)
    return (
      <GravacaoComPartes
        partes={partes}
        atual={trecho ?? sectionId}
        onAbrir={(segundos) => controls.current?.seek?.(segundos)}
      >
        {video}
      </GravacaoComPartes>
    )
  return (
    <div className="space-y-2">
      {video}
      {chapters?.length ? (
        <Button
          variant="outline"
          className={`sz-live-chapter min-h-11 ${seconds === null ? 'invisible' : ''}`}
          aria-hidden={seconds === null || undefined}
          tabIndex={seconds === null ? -1 : undefined}
          onClick={() => {
            if (seconds !== null) controls.current?.seek?.(seconds)
          }}
        >
          <PlayCircle className="size-5" aria-hidden />
          Ver o trecho desta parte
        </Button>
      ) : null}
    </div>
  )
}
