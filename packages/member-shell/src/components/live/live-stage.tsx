'use client'

import type { LiveRecordingChapter, LiveRecordingVimeo } from '@sistemazero/core/live'
import { Expand, Minimize2 } from 'lucide-react'
import dynamic from 'next/dynamic'
import { createContext, type ReactNode, useEffect, useRef, useState } from 'react'
import { type LiveMedia, Stream } from './live-media-panel'
import { calledBy } from './sala'

/** Uma parte da aula com trecho na gravação. */
export interface ParteDaGravacao {
  id: string
  title: string
  seconds: number
}

/**
 * O que o palco mostra, em valores ESTÁVEIS: só muda quando muda o que ele desenha (o modo, quem
 * está na tela, as faixas e os fluxos de mídia). A consulta da sala a cada 3 s traz um objeto novo
 * de sala (o relógio do servidor, o "visto há pouco" de cada um), e nada disso pode re-renderizar
 * a transmissão, a aula ou o Estúdio (pedido dela: "criança não tem paciência de esperar e repara
 * tudo").
 */
export interface StageDoor {
  title: string
  text: string
  canJoin: boolean
  busy: boolean
  takeover: boolean
  /** "3 colegas já chegaram" (só o número, do servidor). */
  present: string | null
  /** Encontro presencial: sem o teste do computador. */
  onsite: boolean
}
export interface StageModel {
  recordingVersion: number
  mode: 'call' | 'onsite' | 'recording' | 'placeholder' | 'door'
  door: (StageDoor & { onJoin(): void }) | null
  admitted: boolean
  removed: boolean
  teacherName: string | null
  recordingState: string | undefined
  onsite: boolean
  supervised: boolean
  reconnecting: boolean
  /** A consulta da sala se perdeu: a tela diz que a sala volta sozinha. */
  stale: boolean
  sessionReady: boolean
  remote: LiveMedia['remote']
  localCamera: MediaStream | undefined
  label: LiveMedia['label']
  ended: boolean
  sessionId: string
  occurrenceId: string | undefined
  sectionId: string | null
  chapters: LiveRecordingChapter[] | undefined
  /** As partes que têm trecho na gravação, com o nome delas. */
  partes: ParteDaGravacao[]
  vimeo: LiveRecordingVimeo | null | undefined
}
export const StageContext = createContext<StageModel | null>(null)

/** O escuro atrás da transmissão: o do menu do app ou, onde ele não existe, o da paleta. */
export const FUNDO_DO_PALCO = 'bg-[var(--menu,var(--topo,var(--sz-community-menu)))]'

/**
 * A gravação só é carregada quando há gravação (depois do encontro): o player do Vimeo e o MP4 não
 * pesam na entrada da sala, e o lugar dela já está reservado em 16:9.
 */
const LiveRecordingStage = dynamic(
  () => import('./live-recording-stage').then((module) => module.LiveRecordingStage),
  {
    ssr: false,
    loading: () => (
      <section
        aria-label="Gravação"
        className={`aspect-video w-full rounded-[1.5rem] ${FUNDO_DO_PALCO}`}
      />
    ),
  },
)

/** A gravação no lugar da transmissão. */
export function Gravacao({ model }: { model: StageModel }) {
  return (
    <LiveRecordingStage
      version={model.recordingVersion}
      sessionId={model.sessionId}
      occurrenceId={model.occurrenceId}
      chapters={model.chapters}
      partes={model.partes}
      vimeo={model.vimeo}
      sectionId={model.sectionId}
    />
  )
}

/**
 * O palco: a professora (ou a demonstração dela) grande, numa moldura de tela. Fica no alto da
 * coluna da esquerda da aula; com a atividade ampliada, a aula o leva para o flutuante. "Ampliar a
 * transmissão" usa a tela cheia do navegador (onde ela existe) e, sem ela, cobre a página. As
 * câmeras da turma passam POR CIMA, no pé do vídeo: embaixo dele, a primeira câmera que ligasse
 * empurraria a aula para baixo.
 */
export function LiveStage({
  model,
  moldura,
  vazio,
  porCima = null,
}: {
  model: StageModel
  /** O fundo e os cantos do lugar da transmissão. */
  moldura: string
  /** Sem imagem de quem conduz: o rosto e a frase. */
  vazio: (frase: string | null) => ReactNode
  /** O recado que cobre a imagem parada, enquanto a sala volta. */
  porCima?: ReactNode
}) {
  const { teacherName, admitted } = model
  const remote = Object.values(model.remote)
  const teacherCam = remote.find(
    ({ publication }) => publication.role === 'teacher' && publication.kind === 'camera',
  )
  const demo = remote.find(
    ({ publication }) => publication.role === 'teacher' && publication.kind === 'demo',
  )
  const voices = remote.filter(({ publication }) => publication.kind === 'microphone')
  const classmates = remote.filter(
    ({ publication }) => publication.role === 'learner' && publication.kind === 'camera',
  )
  const main = demo ?? teacherCam
  const pip = demo && teacherCam ? teacherCam : null
  const recording = model.recordingState === 'recording'
  const name = teacherName ?? 'Transmissão'
  const frame = useRef<HTMLElement>(null)
  // `native`: a tela cheia do navegador; `overlay`: sem ela (iPhone), a transmissão cobre a página.
  const [enlarged, setEnlarged] = useState<'native' | 'overlay' | null>(null)
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setEnlarged((value) => (value === 'native' ? null : value))
    }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  useEffect(() => {
    if (enlarged !== 'overlay') return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEnlarged(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [enlarged])
  async function toggleEnlarged() {
    if (enlarged === 'native') {
      await document.exitFullscreen().catch(() => {})
      return
    }
    if (enlarged === 'overlay') {
      setEnlarged(null)
      return
    }
    if (frame.current?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await frame.current.requestFullscreen()
        setEnlarged('native')
        return
      } catch {
        // Recusado (sem gesto, política): cai na sobreposição.
      }
    }
    setEnlarged('overlay')
  }
  const message = !admitted
    ? model.removed
      ? 'Sua participação neste encontro foi encerrada. Seu projeto continua aqui.'
      : `Você está na recepção. ${calledBy(teacherName)}`
    : !model.supervised
      ? `${teacherName ?? 'Quem conduz a turma'} está reconectando. Você pode continuar criando.`
      : model.reconnecting
        ? 'A internet oscilou. Reconectando o som da aula…'
        : !model.sessionReady
          ? 'Conectando o som e a imagem…'
          : !main
            ? `${teacherName ?? 'Quem conduz a turma'} está com a câmera desligada. Dá para ouvir normalmente.`
            : null
  return (
    <section
      ref={frame}
      aria-label={`${name} ao vivo`}
      className={`sz-live-stage overflow-hidden ${moldura} ${enlarged === 'overlay' ? 'fixed inset-0 z-[95] flex flex-col justify-center rounded-none!' : enlarged === 'native' ? 'flex flex-col justify-center rounded-none!' : ''}`}
    >
      <div className={`relative w-full ${enlarged ? 'max-h-dvh flex-1' : 'aspect-video'}`}>
        {main ? (
          <Stream
            bare
            stream={main.stream}
            title={
              demo
                ? teacherName
                  ? `Demonstração de ${teacherName}`
                  : 'Demonstração ao vivo'
                : name
            }
            className="size-full bg-black object-contain"
          />
        ) : (
          <div className="grid size-full place-items-center p-6 text-center text-white">
            {vazio(message)}
          </div>
        )}
        {pip ? (
          <div className="sz-live-stage-camera absolute right-3 bottom-3 w-1/4 min-w-24 overflow-hidden rounded-xl border-2 border-white/70 shadow-lg">
            <Stream
              bare
              stream={pip.stream}
              title={name}
              className="aspect-video w-full bg-black object-cover"
            />
            <span className="sz-live-stage-teacher hidden" title={name}>
              {name}
            </span>
          </div>
        ) : null}
        <div className="sz-live-stage-labels pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-black/55 px-3 py-1 font-bold text-white text-xs">
            {name}
          </span>
          {recording ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 font-bold text-white text-xs">
              <span className="size-2 rounded-full bg-red-500" aria-hidden />
              Gravando a explicação
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => void toggleEnlarged()}
          aria-pressed={enlarged !== null}
          className="sz-live-stage-enlarge absolute top-3 right-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-black/60 px-3 font-bold text-sm text-white hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white [.sz-lesson-video-float_&]:hidden"
        >
          {enlarged ? (
            <Minimize2 className="size-4" aria-hidden />
          ) : (
            <Expand className="size-4" aria-hidden />
          )}
          <span className="max-sm:sr-only">
            {enlarged ? 'Reduzir a transmissão' : 'Ampliar a transmissão'}
          </span>
        </button>
        {main && message && !porCima ? (
          <p
            role="status"
            className="absolute inset-x-3 bottom-3 rounded-xl bg-black/65 px-3 py-2 text-center font-semibold text-sm text-white"
          >
            {message}
          </p>
        ) : null}
        {porCima ? (
          <div className="absolute inset-0 grid place-items-center bg-black/45 p-4">{porCima}</div>
        ) : null}
        {!enlarged && (classmates.length > 0 || model.localCamera) ? (
          <ul
            className={`sz-live-stage-peers absolute bottom-2 left-2 flex max-w-[70%] gap-1.5 overflow-x-auto rounded-xl bg-black/35 p-1.5 [.sz-lesson-video-float_&]:hidden ${(main && message) || porCima ? 'hidden' : ''}`}
            aria-label="Câmeras da turma"
          >
            {model.localCamera ? (
              <li className="relative w-24 shrink-0 overflow-hidden rounded-lg">
                <Stream
                  bare
                  muted
                  stream={model.localCamera}
                  title="Você"
                  className="aspect-video w-full bg-black object-cover"
                />
                <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 font-bold text-[0.7rem] text-white">
                  Você
                </span>
              </li>
            ) : null}
            {classmates.map(({ publication, stream }) => (
              <li
                key={publication.id}
                className="relative w-24 shrink-0 overflow-hidden rounded-lg"
              >
                <Stream
                  bare
                  stream={stream}
                  title={model.label(publication)}
                  className="aspect-video w-full bg-black object-cover"
                />
                <span className="absolute bottom-1 left-1 max-w-[90%] truncate rounded bg-black/60 px-1.5 font-bold text-[0.7rem] text-white">
                  {model.label(publication)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {voices.map(({ publication, stream }) => (
        <Stream key={publication.id} stream={stream} title={model.label(publication)} audioOnly />
      ))}
    </section>
  )
}
