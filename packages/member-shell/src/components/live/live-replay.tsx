'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { liveRequest } from '../../lib/live/client'
import { readReplayProgress, writeReplayProgress } from '../../lib/live/replay-progress'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
import type { LessonVideoControls } from '../lesson-player-context'
import { DeNovo } from './de-novo'
import { CapaDaGravacao } from './kids/gravacao'

export function LiveReplay({
  sessionId,
  teacherPreview = false,
  occurrenceId,
  bare = false,
  onTempo,
  onControls,
}: {
  sessionId: string
  teacherPreview?: boolean
  occurrenceId?: string
  /** Só o vídeo (no lugar da transmissão, na sala de curso ao vivo): sem título nem explicação. */
  bare?: boolean
  /** A sala do Kids destaca a parte em reprodução e mostra a posição na capa. */
  onTempo?: (seconds: number) => void
  /** Play, pausa e o salto para um capítulo (os capítulos da gravação, 14/10/2026). */
  onControls?: (controls: LessonVideoControls | null) => void
}) {
  const [source, setSource] = useState<{ url: string; version: number; expiresAt: string } | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)
  const [progressError, setProgressError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const player = useRef<HTMLVideoElement>(null)
  const position = useRef(0)
  const currentVersion = useRef<number | null>(null)
  const loadedSession = useRef(sessionId)
  const wasPlaying = useRef(false)
  const saveProgress = useCallback(() => {
    if (teacherPreview || currentVersion.current === null) return
    const positionSeconds = player.current?.currentTime ?? position.current
    void writeReplayProgress(sessionId, currentVersion.current, positionSeconds)
      .then(() => setProgressError(null))
      .catch(() =>
        setProgressError('Não foi possível guardar sua posição. Vamos tentar novamente.'),
      )
  }, [sessionId, teacherPreview])
  useEffect(() => {
    const timer = setInterval(saveProgress, 15_000)
    const hide = () => {
      if (document.visibilityState === 'hidden') saveProgress()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      saveProgress()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [saveProgress])
  const controlsRef = useRef(onControls)
  controlsRef.current = onControls
  useEffect(() => {
    controlsRef.current?.({
      play: () => void player.current?.play().catch(() => undefined),
      pause: () => player.current?.pause(),
      seek: (seconds) => {
        const video = player.current
        if (!video) return
        video.currentTime = Math.max(
          0,
          Math.min(seconds, Math.max(0, video.duration - 0.1) || seconds),
        )
        void video.play().catch(() => undefined)
      },
    })
    return () => controlsRef.current?.(null)
  }, [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry deliberately renews the private replay URL.
  useEffect(() => {
    const controller = new AbortController()
    if (loadedSession.current !== sessionId) {
      loadedSession.current = sessionId
      currentVersion.current = null
      position.current = 0
      wasPlaying.current = false
      setSource(null)
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    async function load() {
      try {
        const next = await liveRequest<{ url: string; version: number; expiresAt: string }>(
          `/api/live/sessions/${sessionId}/recording${occurrenceId ? `?occurrenceId=${encodeURIComponent(occurrenceId)}` : ''}`,
          undefined,
          'GET',
          controller.signal,
        )
        if (controller.signal.aborted) return
        wasPlaying.current = !!player.current && !player.current.paused
        if (currentVersion.current !== next.version) {
          position.current = 0
          wasPlaying.current = false
          if (!teacherPreview) {
            const progress = await readReplayProgress(sessionId, next.version, controller.signal)
            if (controller.signal.aborted) return
            position.current = progress?.positionSeconds ?? 0
          }
        } else position.current = player.current?.currentTime ?? position.current
        currentVersion.current = next.version
        setSource(next)
        setError(null)
        timer = setTimeout(
          () => void load(),
          Math.max(1000, Date.parse(next.expiresAt) - Date.now() - 15_000),
        )
      } catch (cause) {
        if (!controller.signal.aborted) {
          setSource(null)
          setError(cause instanceof Error ? cause.message : 'A gravação não está disponível agora.')
        }
      }
    }
    void load()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [sessionId, occurrenceId, retry, teacherPreview])
  const [iniciou, iniciar] = useState(false)
  const [tempo, setTempo] = useState(0)
  const [duracao, setDuracao] = useState(0)
  const capa = !!onTempo && !iniciou && duracao > 0
  function reproduzir() {
    const el = player.current
    if (!el) return
    iniciar(true)
    void el.play().catch(() => {})
    el.focus()
  }
  const video = source && (
    // biome-ignore lint/a11y/useMediaCaption: Live recordings do not yet have reviewed caption assets; do not create empty or inaccurate captions.
    <video
      ref={player}
      key={source.url}
      src={source.url}
      controls={!capa}
      tabIndex={capa ? -1 : undefined}
      onPlay={() => iniciar(true)}
      playsInline
      preload="metadata"
      className="aspect-video w-full rounded-xl bg-black"
      onLoadedMetadata={({ currentTarget }) => {
        if (player.current && position.current > 0)
          player.current.currentTime = Math.min(
            position.current,
            Math.max(0, player.current.duration - 0.1),
          )
        if (onTempo && Number.isFinite(currentTarget.duration)) {
          setDuracao(currentTarget.duration)
          setTempo(Math.floor(currentTarget.currentTime))
          onTempo(currentTarget.currentTime)
        }
        if (wasPlaying.current) void player.current?.play().catch(() => undefined)
      }}
      onPause={saveProgress}
      onTimeUpdate={() => {
        position.current = player.current?.currentTime ?? position.current
        if (onTempo) {
          setTempo(Math.floor(position.current))
          onTempo(position.current)
        }
      }}
      onEnded={saveProgress}
      onError={() => setError('A gravação foi interrompida. Tente carregar novamente.')}
    />
  )
  return (
    <section className="space-y-3">
      {progressError ? (
        <p role="status" className="text-sm">
          {progressError}
        </p>
      ) : null}
      {bare ? null : (
        <>
          <h2 className="sz-display text-xl font-bold">Rever a explicação</h2>
          <p className="text-sm text-muted-foreground">
            A gravação reúne a professora e a demonstração. Os momentos de ajuda individual ficam de
            fora.
          </p>
        </>
      )}
      {error ? (
        <div
          role="alert"
          className={
            bare
              ? 'grid aspect-video place-items-center rounded-xl bg-black p-6 text-center text-white'
              : undefined
          }
        >
          <p>{error}</p>
          <DeNovo className="mt-2" onClick={() => setRetry((value) => value + 1)} />
        </div>
      ) : source ? (
        onTempo ? (
          <CapaDaGravacao tempo={tempo} duracao={duracao} onPlay={capa ? reproduzir : undefined}>
            {video}
          </CapaDaGravacao>
        ) : (
          video
        )
      ) : (
        // No lugar da transmissão, o 16:9 já está reservado enquanto o endereço chega.
        <div
          className={
            bare
              ? 'grid aspect-video place-items-center rounded-xl border border-border bg-card p-6'
              : undefined
          }
        >
          <EsperaDaFaixa ferramenta="oficina" lugar="linha" frase="Preparando a gravação" />
        </div>
      )}
    </section>
  )
}
