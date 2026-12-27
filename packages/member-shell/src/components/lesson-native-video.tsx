'use client'

import type { VideoWatchCoverage } from '@sistemazero/core/learning'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import { Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../lib/lesson-media-focus'
import type { VideoBlock } from '../lib/types'
import { useLessonPlayer } from './lesson-player-context'

export function LessonNativeVideo({ content }: { content: VideoBlock }) {
  const player = useLessonPlayer()
  const kids = usePecasDoKids()
  // O contexto muda de identidade a cada render do bloco; o registro é uma vez por montagem.
  const context = useRef(player)
  context.current = player
  const element = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState<string | null>(null)
  const showCover = Boolean(kids && content.posterUrl && started !== content.src)
  const audioOwner = useRef(Symbol('lesson-video'))
  useEffect(() => registerLessonMedia(audioOwner.current, () => element.current?.pause()), [])
  useEffect(() => {
    context.current?.registerVideoControls?.({
      play: () => {
        element.current?.play().catch(() => {})
      },
      pause: () => element.current?.pause(),
    })
    return () => {
      context.current?.onVideoPlayingChange?.(false)
      context.current?.registerVideoControls?.(null)
    }
  }, [])
  const coverage = (video: HTMLVideoElement) => {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return
    const ranges: VideoWatchCoverage['ranges'] = []
    for (let i = 0; i < video.played.length; i++)
      ranges.push([video.played.start(i), video.played.end(i)])
    player?.onVideoCoverage?.({ duration: video.duration, ranges })
  }
  const video = (
    // biome-ignore lint/a11y/useMediaCaption: uploaded caption tracks are rendered from the content array below.
    <video
      ref={element}
      onPlay={() => {
        setStarted(content.src)
        void requestLessonMediaFocus(audioOwner.current)
        player?.onVideoPlayingChange?.(true)
      }}
      // O clique transfere o foco antes de o React exibir os controles nativos.
      tabIndex={showCover ? -1 : undefined}
      controls={!showCover}
      // Sem isto o Safari do iPhone ARRANCA o vídeo para a tela cheia nativa no
      // play, tirando a criança da aula (e da lista de seções) sem ela pedir.
      playsInline
      preload="metadata"
      poster={content.posterUrl}
      className="aspect-video w-full rounded-lg bg-black"
      onLoadedMetadata={(e) => {
        const video = e.currentTarget
        const position = player?.initialPositionSeconds
        if (position && position < video.duration) video.currentTime = position
      }}
      onTimeUpdate={(e) => {
        const video = e.currentTarget
        coverage(video)
        player?.onVideoProgress?.(
          video.currentTime,
          video.duration > 0 ? video.currentTime / video.duration : 0,
        )
      }}
      onPause={(e) => {
        player?.onVideoPlayingChange?.(false)
        coverage(e.currentTarget)
        player?.onVideoFlush?.(e.currentTarget.currentTime)
      }}
      onEnded={(e) => {
        player?.onVideoPlayingChange?.(false)
        coverage(e.currentTarget)
        player?.onVideoFlush?.(e.currentTarget.currentTime)
        player?.onVideoEnded?.()
      }}
    >
      <source src={content.src} />
      {content.captions?.map((caption) => (
        <track
          key={caption.lang}
          kind="captions"
          srcLang={caption.lang}
          label={caption.lang}
          src={caption.url}
        />
      ))}
    </video>
  )
  if (!kids || !content.posterUrl) return video
  return (
    <div className="relative">
      {video}
      {showCover ? (
        <button
          type="button"
          aria-label="Reproduzir vídeo"
          className="kz-aula-reproduzir"
          onClick={() => {
            const el = element.current
            if (!el) return
            // Até se o navegador recusar a reprodução, os controles nativos ficam disponíveis.
            setStarted(content.src)
            void el.play().catch(() => {})
            el.focus()
          }}
        >
          <Play className="kz-aula-reproduzir__icone" aria-hidden="true" fill="currentColor" />
        </button>
      ) : null}
    </div>
  )
}
