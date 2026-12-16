'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  type FaiscaGameConfig,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
} from '@sistemazero/core/activity-games'
import { ArrowLeft, Check, Lightbulb, RotateCcw, Star, ToyBrick } from 'lucide-react'
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { FaiscaCardOptions } from './faisca-card'
import { faiscaCardFigure } from './faisca-card-figure'
import { FaiscaGameFields } from './faisca-game-fields'
import { FaiscaEscala, GameButton } from './faisca-game-kit'

/** Dica e Recomeçar: os quadrados grandes do canvas (72 × 80 no celular, 84 no computador). */
const CONTROLE =
  'h-20 w-[4.5rem] shrink-0 rounded-[1.5rem] px-0 sm:size-[5.25rem] sm:rounded-[1.75rem]'

/** Até quanto o desenho do jogo cresce, e a largura em que ele é montado antes de crescer. */
const ESCALA_MAX = 1.8
const LARGURA_BASE = 600
/** O respiro embaixo da tela, depois dos botões. */
const FOLGA = 24

/**
 * A área do jogo vai até o fim da tela (a tela de jogo do Kids): o painel cresce e o desenho
 * aumenta junto, até ESCALA_MAX, sem passar da largura nem da altura que sobram. O desenho é
 * montado mais estreito (largura ÷ escala) e ampliado, para caber de lado. Nunca diminui: no
 * celular, se não sobra lugar, fica como é e a página rola.
 */
function usePreencher(
  ligado: boolean,
  congelado: boolean,
  palco: RefObject<HTMLElement | null>,
  painel: RefObject<HTMLDivElement | null>,
  dentro: RefObject<HTMLDivElement | null>,
) {
  const [medida, setMedida] = useState({ escala: 1, largura: 0, altura: 0, painel: 0 })
  useLayoutEffect(() => {
    if (!ligado) return
    const medir = () => {
      // Na festa os botões somem: a área fica como estava, sem pular.
      if (congelado) return
      const section = palco.current
      const box = painel.current
      const inner = dentro.current
      if (!section || !box || !inner) return
      const estilo = getComputedStyle(box)
      const padX = Number.parseFloat(estilo.paddingLeft) + Number.parseFloat(estilo.paddingRight)
      const padY = Number.parseFloat(estilo.paddingTop) + Number.parseFloat(estilo.paddingBottom)
      const largura = box.clientWidth - padX
      const alto = inner.offsetHeight
      if (largura <= 0 || !alto) return
      const caixa = box.getBoundingClientRect()
      const abaixo = section.getBoundingClientRect().bottom - caixa.bottom
      const topo = caixa.top + window.scrollY
      const sobra = window.innerHeight - topo - abaixo - FOLGA - padY
      const escala = Math.max(1, Math.min(ESCALA_MAX, largura / LARGURA_BASE, sobra / alto))
      const altura = alto * escala
      setMedida((antes) =>
        Math.abs(antes.escala - escala) < 0.01 &&
        Math.abs(antes.largura - largura) < 1 &&
        Math.abs(antes.altura - altura) < 1 &&
        Math.abs(antes.painel - sobra) < 1
          ? antes
          : { escala, largura, altura, painel: Math.max(sobra, altura) },
      )
    }
    medir()
    window.addEventListener('resize', medir)
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    if (painel.current) observador?.observe(painel.current)
    if (dentro.current) observador?.observe(dentro.current)
    return () => {
      window.removeEventListener('resize', medir)
      observador?.disconnect()
    }
  }, [ligado, congelado, palco, painel, dentro])
  return ligado && medida.largura ? medida : null
}

/**
 * Palco dos jogos da Faísca: o Zappy fala (balão + voz) e o jogo responde na hora, no movimento
 * que decide (a carta, a peça no buraco, o "Voar!"), como nos canvas; os jogos de montar e
 * arrumar mantêm o Conferir. Sem caixas de texto nem listas escritas: a dica sai no balão e conta
 * como apoio. Com a devolutiva só no fim (`delayed`), todo jogo tem o Conferir: lá ele só guarda.
 */
export function FaiscaGameStage({
  stepId,
  prompt,
  hints,
  config,
  state,
  result,
  disabled,
  readOnly,
  canCheck,
  delayed,
  hintCount,
  onHint,
  onChange,
  onReset,
  onCheck,
  onDecide,
  preencher = false,
}: Readonly<{
  stepId: string
  prompt: string
  hints: readonly string[]
  config: FaiscaGameConfig
  state: ActivityFaiscaGameState
  /** A última conferência, só quando a tela não mudou desde ela. */
  result?: ActivityInteractionView
  disabled: boolean
  readOnly: boolean
  canCheck: boolean
  delayed: boolean
  hintCount: number
  onHint: () => void
  onChange: (state: ActivityFaiscaGameState) => void
  onReset: () => void
  onCheck: () => void
  /** A jogada que decide: guarda e confere já. */
  onDecide: (state: ActivityFaiscaGameState) => void
  /** A tela de jogo do Kids: a área do jogo vai até o fim da tela e o desenho cresce junto. */
  preencher?: boolean
}>) {
  const [said, setSaid] = useState<string | null>(null)
  const card = config.card
  /** No cartão de desafio: a criança está no cartão ou testando no brinquedo. */
  const [view, setView] = useState<'cartao' | 'brinquedo'>('cartao')
  const toy = Boolean(card) && view === 'brinquedo'
  const asked = toy && card ? card.toyPrompt : prompt
  const passed = !delayed && result?.result === 'passed'
  const checked = !delayed && (result?.result === 'passed' || result?.result === 'not_yet')
  useEffect(() => {
    if (result) setSaid(null)
  }, [result])
  const balloon = said ?? (checked && result?.feedback && !toy ? result.feedback : asked)
  const palco = useRef<HTMLElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const dentro = useRef<HTMLDivElement>(null)
  const area = usePreencher(preencher, passed, palco, painel, dentro)
  const marks = new Set(!delayed && result?.result === 'not_yet' ? (result.marks ?? []) : [])
  const locked = disabled || readOnly || passed
  /** Cada mudança do jogo: a que decide já confere (no brinquedo do cartão, nada confere). */
  function play(next: ActivityFaiscaGameState, decided = false) {
    setSaid(null)
    if (!delayed && !toy && (decided || faiscaGameDecides(config, state, next))) onDecide(next)
    else onChange(next)
  }
  return (
    <section ref={palco} className="fg-stage flex flex-col gap-4" aria-label="Jogo">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label="Ouvir a pergunta de novo"
          onClick={() => setSaid(asked)}
          className="shrink-0 rounded-full"
        >
          <ZappyStill
            expression={passed ? 'celebrating' : said ? 'speaking' : 'thinking'}
            className={cn('size-[4.5rem] sm:size-[6.5rem]', passed && 'fg-hop')}
          />
        </button>
        <div
          role="status"
          className={cn(
            'fg-balloon sz-display relative flex min-h-20 min-w-0 flex-1 flex-wrap items-center gap-3 rounded-3xl border-4 bg-white p-3 text-xl leading-[1.15] sm:px-6 sm:py-4 sm:text-[1.75rem]',
            passed ? 'border-emerald-300' : checked ? 'border-amber-300' : 'border-sky-200',
          )}
        >
          <p className="min-w-0 flex-1">{balloon}</p>
          <ZappyOuvirButton key={balloon} textos={[balloon]} rotulo="Ouvir o Zappy" />
        </div>
      </div>
      <div
        ref={painel}
        className={cn(
          'relative flex flex-col justify-center rounded-[1.75rem] bg-white p-3 sm:rounded-[2.25rem] sm:p-6',
          passed && 'pointer-events-none',
        )}
        style={{
          boxShadow: '0 0 0 3px var(--fg-ilha-linha, #e2e8f0), 0 8px 0 3px var(--fg-ilha, #cbd5e1)',
          minHeight: area ? area.painel : undefined,
          boxSizing: 'content-box',
        }}
      >
        <div style={area ? { height: area.altura } : undefined}>
          <div
            ref={dentro}
            data-fg-escala={area ? area.escala.toFixed(2) : undefined}
            style={
              area && area.escala > 1
                ? {
                    width: area.largura / area.escala,
                    transform: `scale(${area.escala})`,
                    transformOrigin: 'top left',
                  }
                : undefined
            }
          >
            <FaiscaEscala.Provider value={area?.escala ?? 1}>
              {card ? (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-violet-100 px-4 py-1 text-base font-black text-violet-700">
                      {toy ? 'Brinquedo do cartão' : 'Cartão de desafio'}
                    </span>
                    {toy ? (
                      <GameButton
                        label="Voltar ao cartão"
                        tone="violet"
                        onClick={() => setView('cartao')}
                      >
                        <ArrowLeft className="size-6" aria-hidden="true" /> Voltar ao cartão
                      </GameButton>
                    ) : (
                      <GameButton
                        label="Testar no brinquedo"
                        tone="violet"
                        disabled={locked}
                        onClick={() => {
                          setSaid(null)
                          setView('brinquedo')
                          if (!state.tested) {
                            onChange({ ...state, tested: true })
                            onHint()
                          }
                        }}
                      >
                        <ToyBrick className="size-6" aria-hidden="true" /> Testar no brinquedo
                      </GameButton>
                    )}
                  </div>
                  <div data-fg-view={toy ? 'brinquedo' : 'cartao'}>
                    {(!toy && faiscaCardFigure(config)) || (
                      <FaiscaGameFields
                        id={stepId}
                        config={config}
                        state={state}
                        disabled={locked}
                        marks={toy ? new Set() : marks}
                        mode={toy ? 'toy' : 'still'}
                        onChange={(next) => {
                          setSaid(null)
                          onChange(next)
                        }}
                        onDecide={(next) => {
                          setSaid(null)
                          onChange(next)
                        }}
                        onSay={setSaid}
                      />
                    )}
                  </div>
                  {toy ? null : (
                    <FaiscaCardOptions
                      config={config}
                      choice={state.choice ?? null}
                      disabled={locked}
                      marks={marks}
                      onChoose={(choice) => play({ ...state, choice })}
                    />
                  )}
                </div>
              ) : (
                <FaiscaGameFields
                  id={stepId}
                  config={config}
                  state={state}
                  disabled={locked}
                  marks={marks}
                  onChange={(next) => play(next)}
                  onDecide={(next) => play(next, true)}
                  onSay={setSaid}
                />
              )}
            </FaiscaEscala.Provider>
          </div>
        </div>
        {passed ? (
          <div
            className="fg-celebrate pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((index) => (
              <Star
                key={index}
                className="fg-star absolute size-14 fill-yellow-300 text-yellow-500"
                style={{ ['--fg-i' as string]: index }}
              />
            ))}
          </div>
        ) : null}
      </div>
      {!readOnly && !passed ? (
        <div className="flex items-center justify-center gap-2.5 sm:gap-4">
          {!delayed && hints.length ? (
            <GameButton
              label="Dica"
              tone="amber"
              className={CONTROLE}
              disabled={disabled}
              onClick={() => {
                const index = Math.min(hintCount, hints.length - 1)
                if (hintCount < hints.length) onHint()
                setSaid(hints[index] ?? null)
              }}
            >
              <Lightbulb className="size-9 sm:size-10" aria-hidden="true" />
            </GameButton>
          ) : null}
          <GameButton
            label="Recomeçar"
            tone="rose"
            className={CONTROLE}
            disabled={disabled}
            onClick={() => {
              setSaid(null)
              setView('cartao')
              onReset()
            }}
          >
            <RotateCcw className="size-9 sm:size-10" aria-hidden="true" />
          </GameButton>
          {delayed || faiscaGameHasCheckButton(config) ? (
            <GameButton
              label="Conferir"
              tone="ilha"
              disabled={!canCheck || toy}
              onClick={onCheck}
              className="sz-display min-h-20 min-w-0 flex-1 rounded-[1.6rem] px-4 text-3xl sm:min-h-24 sm:max-w-[24rem] sm:rounded-[2rem] sm:px-8 sm:text-[2.5rem]"
            >
              <Check className="size-9 shrink-0 sm:size-11" strokeWidth={3} aria-hidden="true" />{' '}
              Conferir
            </GameButton>
          ) : null}
        </div>
      ) : null}
      {delayed && result ? (
        <p role="status" className="text-center font-semibold">
          Guardado! Você vê como foi no final.
        </p>
      ) : null}
    </section>
  )
}
