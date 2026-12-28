'use client'
import { carregarMissoesDaVila } from '@sistemazero/core/activity-games/edicoes-vila'
import type { VilaTier } from '@sistemazero/core/activity-games/vila-regras'
import { Info } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { EsperaDaFaixa } from '../../../estados/estados-da-faixa'
import { AvisoCurto } from '../../../kids'
import { useNarracaoZappy } from '../../../use-narracao-zappy'
import type { VilaOptions } from './contract'

export type { VilaProgress } from './contract'

type Options = Omit<VilaOptions, 'speak' | 'stop' | 'speaking' | 'missoes'> & {
  message?: string | null
  pending?: boolean
}
function telaDaVila(nivel: VilaTier) {
  return lazy(async () => {
    const [{ mountVila }, missoes] = await Promise.all([
      import('./board.js'),
      carregarMissoesDaVila(nivel),
    ])
    function Screen(options: Options) {
      const element = useRef<HTMLDivElement>(null)
      const voice = useNarracaoZappy()
      const latest = useRef({ voice, options })
      latest.current = { voice, options }
      const aVoz = useRef<((falando: boolean) => void) | null>(null)
      const { screen, game, level, locked, tier } = options
      useEffect(() => {
        const host = element.current
        if (!host) return
        const owner = Symbol('vila')
        const stop = () => latest.current.voice.parar()
        const release = registerLessonMedia(owner, stop, { tipo: 'fala' })
        function speak(texts: string[]) {
          void requestLessonMediaFocus(owner)
          latest.current.voice.falar(texts)
        }
        const destroy = mountVila(host, {
          ...latest.current.options,
          missoes,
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
        aVoz.current = destroy.voz
        return () => {
          aVoz.current = null
          destroy()
          release()
        }
      }, [screen, game, level, locked, tier])
      const falando = voice.carregando || voice.falando
      useEffect(() => aVoz.current?.(falando), [falando])
      const content = (
        <div
          ref={element}
          inert={options.pending}
          aria-busy={options.pending}
          style={screen === 'field' ? undefined : { height: '100%' }}
        />
      )
      if (screen === 'field') return content
      return (
        <>
          {content}
          {options.message ? (
            <div className="fixed inset-x-0 bottom-28 z-50 flex justify-center px-4" role="alert">
              <AvisoCurto icone={Info}>{options.message}</AvisoCurto>
            </div>
          ) : null}
        </>
      )
    }
    return { default: Screen }
  })
}
const telas = {
  basico: telaDaVila('basico'),
  intermediario: telaDaVila('intermediario'),
  avancado: telaDaVila('avancado'),
}
/** A Vila das Moedas. Na biblioteca, a tela enche o quadro de quem a chamou. */
export function VilaScreen(options: Options) {
  const Game = telas[options.tier ?? 'basico']
  return (
    <Suspense fallback={<EsperaDaFaixa ferramenta="jogo" />}>
      <Game {...options} />
    </Suspense>
  )
}
