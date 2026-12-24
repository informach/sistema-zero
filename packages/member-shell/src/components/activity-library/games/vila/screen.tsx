'use client'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { EsperaDaFaixa } from '../../../estados/estados-da-faixa'
import { useNarracaoZappy } from '../../../use-narracao-zappy'
import type { VilaOptions } from './contract'

export type { VilaProgress } from './contract'

type Options = Omit<VilaOptions, 'speak' | 'stop' | 'speaking'> & {
  message?: string | null
  extra?: React.ReactNode
  pending?: boolean
}
const Game = lazy(async () => {
  const { mountVila } = await import('./board.js')
  function Screen(options: Options) {
    const element = useRef<HTMLDivElement>(null)
    const dialog = useRef<HTMLDialogElement>(null)
    const voice = useNarracaoZappy()
    const latest = useRef({ voice, options })
    latest.current = { voice, options }
    const { screen, game, level, locked, tier } = options
    useEffect(() => {
      const host = element.current
      if (!host) return
      const shell = dialog.current
      const overflow = document.body.style.overflow
      if (shell) {
        shell.showModal()
        document.body.style.overflow = 'hidden'
      }
      const owner = Symbol('vila')
      const stop = () => latest.current.voice.parar()
      const release = registerLessonMedia(owner, stop, { tipo: 'fala' })
      function speak(texts: string[]) {
        void requestLessonMediaFocus(owner)
        latest.current.voice.falar(texts)
      }
      const destroy = mountVila(host, {
        ...latest.current.options,
        screen,
        tier,
        game,
        level,
        locked,
        onChange: (l, p) => latest.current.options.onChange?.(l, p),
        speak,
        stop,
        speaking: () => latest.current.voice.carregando || latest.current.voice.falando,
      })
      return () => {
        destroy()
        release()
        if (shell) {
          shell.close()
          document.body.style.overflow = overflow
        }
      }
    }, [screen, game, level, locked, tier])
    const content = (
      <div
        ref={element}
        inert={options.pending}
        aria-busy={options.pending}
        style={screen === 'field' ? undefined : { height: '100%', overflowY: 'auto' }}
      >
        {options.extra}
      </div>
    )
    if (screen === 'field') return content
    return (
      <dialog
        ref={dialog}
        aria-label="Vila das Moedas"
        onCancel={(e) => e.preventDefault()}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          maxWidth: '100%',
          maxHeight: '100%',
          margin: 0,
          padding: 0,
          border: 0,
          background: '#e9eef6',
        }}
      >
        {options.message ? (
          <div
            role="alert"
            className="absolute top-2 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-white p-3 text-slate-900"
          >
            {options.message}
          </div>
        ) : null}
        {content}
      </dialog>
    )
  }
  return { default: Screen }
})
export function VilaScreen(options: Options) {
  return (
    <Suspense fallback={<EsperaDaFaixa ferramenta="mapa" />}>
      <Game {...options} />
    </Suspense>
  )
}
