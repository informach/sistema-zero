'use client'

import type { LiveRoomView } from '@sistemazero/core/live'
import { type FormEvent, type RefObject, useEffect, useRef, useState } from 'react'
import { sessionFetch } from '../../lib/session-fetch'
import type { LiveMedia } from './live-media-panel'
import { useLiveRoomOptions } from './live-room-options'

/** O que a sala faz, igual no Kids e na comunidade adulta. O desenho mora em `./kids` e `./adulto`. */

/** Mensagens da turma que chegaram enquanto a conversa estava fechada. */
export function useUnread(room: LiveRoomView, open: boolean): number {
  const seen = useRef<Set<string> | null>(null)
  const messages = (room.occurrence?.messages ?? []).filter(
    (item) => !item.removed && item.authorId !== room.actorId,
  )
  if (seen.current === null) seen.current = new Set(messages.map((item) => item.id))
  if (open) for (const item of messages) seen.current.add(item.id)
  return messages.filter((item) => !seen.current!.has(item.id)).length
}

/**
 * ⚠️ A barra mora ACIMA do rodapé da aula (que publica a altura em `--sz-lesson-nav-height`) e
 * publica a dela em `--sz-live-bar-height`, para a página reservar as duas embaixo do conteúdo.
 */
export function useAlturaDaBarra(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = bar.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    const publish = () =>
      root.style.setProperty(
        '--sz-live-bar-height',
        `${Math.ceil(element.getBoundingClientRect().height)}px`,
      )
    publish()
    const observer = new ResizeObserver(publish)
    // A rotação pode alterar apenas o preenchimento, sem mudar o conteúdo.
    observer.observe(element, { box: 'border-box' })
    return () => {
      observer.disconnect()
      root.style.removeProperty('--sz-live-bar-height')
    }
  }, [bar])
}

/** "Só você está vendo": o fundo é escolhido antes de a turma ver a câmera. */
export function usePreviaDaCamera(open: boolean, media: LiveMedia, onClose: () => void) {
  const [preview, setPreview] = useState<MediaStream | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const previewRef = useRef<MediaStream | null>(null)
  const { capture, stop, cameraEffect } = media
  // A limpeza precisa saber se a câmera já foi para a turma, sem refazer a captura quando muda.
  const cameraLive = useRef(media.local.camera)
  cameraLive.current = media.local.camera
  // biome-ignore lint/correctness/useExhaustiveDependencies: trocar o fundo pede outra captura (ele sai aplicado na prévia).
  useEffect(() => {
    if (!open) return
    let active = true
    setProblem(null)
    capture('camera')
      .then((stream) => {
        if (!active) {
          for (const track of stream.getTracks()) track.stop()
          return
        }
        previewRef.current = stream
        setPreview(stream)
      })
      .catch((cause) => {
        if (active) setProblem(cause instanceof Error ? cause.message : String(cause))
      })
    return () => {
      active = false
      if (previewRef.current && !cameraLive.current) {
        for (const track of previewRef.current.getTracks()) track.stop()
        stop('camera')
      }
      previewRef.current = null
      setPreview(null)
    }
  }, [open, cameraEffect, capture, stop])
  async function send() {
    if (!preview) return
    setSending(true)
    try {
      await media.publish('camera', preview)
      previewRef.current = null
      onClose()
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'Não foi possível ligar a câmera.')
    } finally {
      setSending(false)
    }
  }
  return { preview, problem, sending, send }
}

/** A conversa da turma: as mensagens, a caixa de escrever e por que ela está fechada. */
export function useConversa({
  room,
  canSend,
  perform,
  deviceId,
}: {
  room: LiveRoomView
  canSend: boolean
  perform(path: string, body: unknown): Promise<boolean>
  deviceId: string
}) {
  const [message, setMessage] = useState('')
  // A pergunta que só quem conduz vê (prancha P12): na Família e, no Kids, no Inventor.
  const { perguntaParaQuemConduz } = useLiveRoomOptions()
  const [soParaQuemConduz, setSoParaQuemConduz] = useState(false)
  const end = useRef<HTMLLIElement>(null)
  const messages = (room.occurrence?.messages ?? []).filter((item) => !item.removed)
  // A caixa apagada sempre diz por quê (antes, fora do encontro ela só aparecia desligada).
  const closedReason =
    room.occurrence?.chatEnabled === false
      ? 'A conversa está pausada por enquanto.'
      : canSend
        ? null
        : room.occurrence?.state === 'live'
          ? 'A conversa volta em instantes, assim que a sala reconectar.'
          : 'A conversa abre quando o encontro começar.'
  // biome-ignore lint/correctness/useExhaustiveDependencies: rola até o fim quando chega mensagem nova.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])
  async function enviar(event: FormEvent) {
    event.preventDefault()
    if (
      message.trim() &&
      (await perform('chat', {
        deviceId,
        text: message.trim(),
        ...(perguntaParaQuemConduz && soParaQuemConduz ? { toTeacher: true } : {}),
      }))
    )
      setMessage('')
  }
  return {
    messages,
    pinned: messages.filter((item) => item.pinned),
    message,
    setMessage,
    closedReason,
    end,
    enviar,
    /** `null` quando esta sala não tem a pergunta só para quem conduz. */
    reservada:
      perguntaParaQuemConduz && room.role === 'learner'
        ? { ligada: soParaQuemConduz, mudar: setSoParaQuemConduz }
        : null,
  }
}

/**
 * Os materiais do encontro são os ANEXOS da aula (com a marca d'água de sempre, pela rota de anexo
 * da aula). Baixa pelo `fetch`: um erro vira recado aqui, em vez de trocar a página da sala por um
 * JSON.
 */
export function useBaixarMaterial(lesson: LiveRoomView['lesson']) {
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  async function download(id: string, title: string) {
    if (!lesson) return
    setPending(id)
    setProblem(null)
    try {
      const response = await sessionFetch(
        `/api/cursos/${encodeURIComponent(lesson.courseSlug)}/aulas/${encodeURIComponent(lesson.lessonId)}/anexos/${encodeURIComponent(id)}`,
      )
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error?.message ?? 'Não foi possível baixar agora. Tente de novo.')
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = title
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (cause) {
      setProblem(
        cause instanceof Error && !/fetch/i.test(cause.message)
          ? cause.message
          : 'Não foi possível baixar agora. Tente de novo.',
      )
    } finally {
      setPending(null)
    }
  }
  return { problem, pending, download }
}
