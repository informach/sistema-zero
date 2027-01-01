'use client'
import { gameSchema } from '@sistemazero/core/course-tools'
import { useEffect, useMemo, useRef, useState } from 'react'

export interface BoardDefinition {
  game: string
  title: string
  rounds: number
  preview?: boolean
}
export function TrainingFrame({
  definition,
  paused = false,
  onEvent,
}: {
  definition: BoardDefinition
  paused?: boolean
  onEvent?: (event: string, data?: number | number[]) => void
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [attempt, retry] = useState(0)
  const [source, show] = useState<{ instance: string; html: string }>()
  const [error, fail] = useState(false)
  const suspended = useRef(paused)
  suspended.current = paused
  const callback = useRef(onEvent)
  callback.current = onEvent
  const token = useMemo(() => ({ definition, attempt }), [definition, attempt])
  const channel = useRef('')
  function post(event: string, data?: unknown) {
    frame.current?.contentWindow?.postMessage(
      { protocol: 'sz.training/1', instance: channel.current, event, data },
      '*',
    )
  }
  useEffect(() => {
    const instance = crypto.randomUUID()
    channel.current = instance
    fail(false)
    const timer = setTimeout(() => fail(true), 8000)
    function receive(e: MessageEvent) {
      const m = e.data
      if (
        e.source !== frame.current?.contentWindow ||
        m?.protocol !== 'sz.training/1' ||
        m.instance !== instance
      )
        return
      switch (m.event) {
        case 'carregado':
          post('iniciar', token.definition)
          return
        case 'falha':
          fail(true)
          return
        case 'pronto':
          clearTimeout(timer)
          if (suspended.current) post('pausa')
          break
        case 'rodada':
          if (!Number.isInteger(m.data) || m.data < 1 || m.data > token.definition.rounds) return
          break
        case 'mudou':
          if (!gameSchema.shape.custom.unwrap().safeParse(m.data).success) return
          break
        case 'acabou':
        case 'saiu':
          if (m.data !== undefined) return
          break
        default:
          return
      }
      callback.current?.(m.event, m.data)
    }
    window.addEventListener('message', receive)
    // O formulário não precisa da arte dos dez jogos. O primeiro tabuleiro visível
    // carrega o motor, compartilhado com as outras prévias e partidas.
    let active = true
    show(undefined)
    void import('./board-document')
      .then(({ documentFor }) => {
        if (active) show({ instance, html: documentFor(instance) })
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
      clearTimeout(timer)
      window.removeEventListener('message', receive)
    }
  }, [token])
  useEffect(() => {
    post(paused ? 'pausa' : 'voltar')
  }, [paused])
  if (error)
    return (
      <div role="alert">
        O jogo não abriu.{' '}
        <button className="sz-btn-outline" type="button" onClick={() => retry((x) => x + 1)}>
          Tentar de novo
        </button>
      </div>
    )
  // O primeiro documento já deve ser o jogo. Navegar de um srcDoc vazio cria uma entrada no histórico do aparelho.
  if (!source) return null
  return (
    <iframe
      key={source.instance}
      title={definition.title}
      ref={frame}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      className="block size-full border-none"
      tabIndex={definition.preview ? -1 : 0}
      srcDoc={source.html}
    />
  )
}
