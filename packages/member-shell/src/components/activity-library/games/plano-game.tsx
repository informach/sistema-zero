'use client'

import {
  type EtapaDoPlano,
  type FaiscaGameConfigOf,
  faiscaNumberWord,
  gastoDoPlano,
  type Movimento,
  movimentoVazio,
  NOMES_DO_PLANO,
  prontoNoPlano,
} from '@sistemazero/core/activity-games'
import { ArrowLeft, ArrowRight, Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { type FaiscaGameProps, useFaiscaDrag } from './faisca-game-kit'
import { MaoDaDemonstracao } from './mao-da-demonstracao'
import { FiguraPlano, PecasPlano, Preco } from './plano-pecas'
import type { ExemploDaRodada } from './tela-do-jogo'

type Config = FaiscaGameConfigOf<'planejamento'>
const small =
  'inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-blue-100 px-3 font-black text-blue-900 disabled:opacity-40'
const coins = [1, 2, 3, 4, 5, 6]

/** Mesma transição para o toque, o arraste e os três quadros da demonstração. */
function moveItem(step: EtapaDoPlano, m: Movimento, i: number) {
  const opt = step.options[i]
  if (!opt) return { move: m, text: step.ask }
  if (step.mode === 'cesta' || step.mode === 'plano') {
    const remove = m.picks.includes(i)
    if (!remove && m.picks.some((j) => j < 2 === i < 2))
      return { move: m, text: 'Para trocar, devolva o que já escolheu.' }
    const picks = remove ? m.picks.filter((j) => j !== i) : [...m.picks, i]
    const left = (step.coins ?? 0) - gastoDoPlano(step, picks)
    if (left < 0)
      return {
        move: m,
        text:
          left === -1
            ? 'Falta uma moedinha. Experimente uma troca.'
            : 'Faltam duas moedinhas. Tente outra escolha.',
      }
    return {
      move: { ...m, picks },
      text: remove
        ? 'A compra foi desfeita. O dinheiro voltou.'
        : left === 0
          ? 'Usou todas as moedinhas.'
          : left === 1
            ? 'Sobrou uma moedinha.'
            : `Sobraram ${faiscaNumberWord(left, true)} moedinhas.`,
    }
  }
  const trials = step.mode === 'comparar' && !m.trials.includes(i) ? [...m.trials, i] : m.trials
  return { move: { ...m, picks: [i], trials }, text: opt.speech }
}
function transfer(step: EtapaDoPlano, m: Movimento, i: number, delta: number) {
  const amounts = step.options.map((_, j) => m.amounts[j] ?? 0)
  const count = (amounts[i] ?? 0) + delta
  const limit = step.options[i]?.pieces[0]?.value ?? 0
  if (count < 0 || count > limit) return { move: m, text: 'Olhe os espaços disponíveis.' }
  amounts[i] = count
  return {
    move: { ...m, amounts },
    text:
      delta < 0
        ? 'A moedinha voltou para a carteira.'
        : count === limit
          ? 'Este destino está completo.'
          : 'Conte o que ainda falta.',
  }
}

type Props = {
  step: EtapaDoPlano
  move: Movimento
  id: string
  disabled: boolean
  still?: boolean
  onMove: (next: Movimento, text: string) => void
}
function Board({ step, move, id, disabled, still, onMove }: Props) {
  const [selected, select] = useState(false)
  const basket = step.mode === 'cesta' || step.mode === 'plano'
  const split = step.mode === 'dividir'
  const transferItem = step.mode === 'transferir'
  const spend = basket ? gastoDoPlano(step, move.picks) : move.amounts.reduce((a, b) => a + b, 0)
  const left = (step.coins ?? 0) - spend
  const choose = (index: number, delta = 1) => {
    if (disabled) return
    select(false)
    const { move: next, text } = split
      ? transfer(step, move, index, delta)
      : moveItem(step, move, index)
    onMove(next, text)
  }
  const drag = useFaiscaDrag(
    (source, to) => {
      if (!to.startsWith(`${id}-`)) return
      const dest = to.slice(id.length + 1)
      if (source.startsWith('money') && dest.startsWith('target')) choose(Number(dest.slice(6)))
      if (source.startsWith('undo') && dest === 'wallet')
        choose(Number(source.slice(4).split(':')[0]), -1)
      if (source.startsWith('buy') && dest === 'basket') choose(Number(source.slice(3)))
      if (source.startsWith('back') && dest === 'shelf') choose(Number(source.slice(4)))
    },
    {
      pode: (source, to) => {
        const dest = to.startsWith(`${id}-`) ? to.slice(id.length + 1) : ''
        if (source.startsWith('money')) return dest.startsWith('target')
        if (source.startsWith('undo')) return dest === 'wallet'
        return dest === (source.startsWith('buy') ? 'basket' : 'shelf')
      },
    },
  )
  const container = useRef<HTMLDivElement>(null)
  const prev = useRef<Map<string, DOMRect>>(new Map())
  useLayoutEffect(() => {
    const root = container.current
    if (!root || !basket) return
    const current = new Map<string, DOMRect>()
    for (const el of root.querySelectorAll<HTMLElement>('[data-piece]')) {
      const name = el.dataset.piece ?? ''
      const rect = el.getBoundingClientRect(),
        old = prev.current.get(name)
      current.set(name, rect)
      if (!old || !el.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        continue
      const scale = rect.width / Math.max(el.offsetWidth, 1) || 1
      const x = (old.x - rect.x) / scale,
        y = (old.y - rect.y) / scale
      if (Math.abs(x) + Math.abs(y) > 12)
        el.animate(
          [
            { transform: `translate(${x}px,${y}px)` },
            { transform: `translate(${x / 2}px,${y / 2 - 28}px)` },
            { transform: 'none' },
          ],
          { duration: 550, easing: 'ease-in-out' },
        )
    }
    prev.current = current
  })
  if (basket)
    return (
      <div ref={container} className="fp-market">
        <div className="fp-store">
          <div className="fp-awning" />
          <div data-fg-drop={`${id}-shelf`} className="fp-shelf">
            {step.options.map(({ label, pieces }, i) => {
              const p = pieces[0]
              const picked = move.picks.includes(i)
              if (!p) return null
              return (
                <button
                  type="button"
                  key={label}
                  disabled={disabled}
                  aria-label={`${label}, ${p.value}${p.value === 1 ? ' moedinha' : ' moedinhas'}`}
                  aria-pressed={picked}
                  onClick={drag.tap(() => choose(i))}
                  {...(!picked ? drag.bind(`buy${i}`, disabled) : {})}
                  className="fp-product"
                >
                  {picked ? (
                    <>
                      <FiguraPlano icon="cesta" size={62} />
                      <span>Na cesta</span>
                    </>
                  ) : (
                    <>
                      <span data-piece={`item${i}`}>
                        <FiguraPlano icon={p.icon} size={96} />
                      </span>
                      <span>
                        {label}
                        <Preco value={p.value ?? 0} />
                      </span>
                    </>
                  )}
                </button>
              )
            })}
          </div>
          <div className="fp-list">
            <span>
              <FiguraPlano icon={step.mode === 'plano' ? 'pipa' : 'maca'} size={42} />
              {step.mode === 'plano' ? 'Brinquedo' : 'Fruta'}
            </span>
            <Plus strokeWidth={4} color="#1343b8" />
            <span>
              <FiguraPlano icon={step.mode === 'plano' ? 'suco' : 'bolo'} size={42} />
              {step.mode === 'plano' ? 'Lanche' : 'Doce'}
            </span>
          </div>
        </div>
        <div className="fp-checkout">
          <div className="fp-money" data-saldo={left}>
            <div className="fp-line">
              <FiguraPlano icon="carteira" size={50} /> Suas moedinhas <b>{left}</b>
            </div>
            <div className="fp-coins">
              {coins
                .slice(0, step.coins)
                .map((n) =>
                  n <= left ? (
                    <FiguraPlano key={n} icon="moeda" size={68} />
                  ) : (
                    <span className="fp-hole" key={n} />
                  ),
                )}
            </div>
          </div>
          <div data-fg-drop={`${id}-basket`} className="fp-cart">
            <div className="fp-line">
              <FiguraPlano icon="cesta" size={50} /> Cesta <b>{spend}</b>
            </div>
            <div className="fp-cart-drop">
              {!move.picks.length && 'Toque ou arraste para cá'}
              {move.picks.map((i) => {
                const item = step.options[i],
                  p = item?.pieces[0]
                return (
                  item &&
                  p && (
                    <button
                      key={i}
                      type="button"
                      disabled={disabled}
                      aria-label={`Devolver ${item.label}`}
                      onClick={drag.tap(() => choose(i))}
                      {...drag.bind(`back${i}`, disabled)}
                    >
                      <span data-piece={`item${i}`}>
                        <FiguraPlano icon={p.icon} size={80} />
                      </span>
                      <X size={20} strokeWidth={3} />
                    </button>
                  )
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  return (
    <div ref={container} className={cn('fp-board', still && 'fp-still')}>
      {(split || step.scene.length > 0) && (
        <div className="fp-scene">
          {split && (
            <div data-fg-drop={`${id}-wallet`} className="fp-wallet">
              <FiguraPlano icon="carteira" size={52} />
              <b>{left}</b>
              {coins.slice(0, left).map((n) => (
                <button
                  type="button"
                  key={n}
                  disabled={disabled}
                  aria-pressed={selected}
                  aria-label={`Moeda ${n}`}
                  onClick={drag.tap(() =>
                    step.options.length === 1 ? choose(0) : select(!selected),
                  )}
                  {...drag.bind(`money${n}`, disabled)}
                >
                  <FiguraPlano icon="moeda" size={58} />
                </button>
              ))}
            </div>
          )}
          {step.scene.length > 0 &&
            (transferItem ? (
              <button
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                className="fp-wallet"
                onClick={drag.tap(() => select(!selected))}
                {...drag.bind('money', disabled)}
              >
                <FiguraPlano icon="lia" size={64} />
                {NOMES_DO_PLANO.lia}
                {!move.picks.length && <PecasPlano pieces={step.scene} />}
              </button>
            ) : (
              <div className="fp-wallet">
                <PecasPlano pieces={step.scene} compact={still} horizontal />
              </div>
            ))}
        </div>
      )}
      <div data-fg-drop={`${id}-shelf`} className="fp-options" data-count={step.options.length}>
        {step.options.map((item, i) => {
          const picked = !still && move.picks.includes(i)
          const compare = step.mode === 'comparar'
          const reveal = !still && (compare ? move.trials.includes(i) : picked)
          const count = move.amounts[i] ?? 0
          const target = split || transferItem ? `${id}-target${i}` : undefined
          const details = (
            <PecasPlano pieces={item.pieces} compact={still || item.pieces.length > 2} />
          )
          const key = item.label + String(i)
          const title = /^[ABCDE]$/.test(item.label) ? null : item.label
          if (still)
            return (
              <div className="fp-offer" key={key}>
                {details}
                {title}
              </div>
            )
          if (split)
            return (
              <div className="fp-bin" key={key} data-fg-drop={target} data-selected={selected}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => choose(i)}
                  aria-label={`Colocar moeda em ${item.label}`}
                >
                  <FiguraPlano icon={item.pieces[0]?.icon ?? 'cofrinho'} size={74} />
                  <span>
                    {item.label}
                    <Preco value={item.pieces[0]?.value ?? 0} />
                  </span>
                </button>
                <div className="fp-coins">
                  {coins.slice(0, item.pieces[0]?.value).map((n) =>
                    n <= count ? (
                      <button
                        key={n}
                        type="button"
                        disabled={disabled}
                        aria-label={`Devolver moeda ${n} de ${item.label}`}
                        onClick={drag.tap(() => choose(i, -1))}
                        {...drag.bind(`undo${i}:${n}`, disabled)}
                      >
                        <FiguraPlano icon="moeda" size={56} />
                      </button>
                    ) : (
                      <button
                        key={n}
                        type="button"
                        disabled={disabled}
                        onClick={() => choose(i)}
                        aria-label={`Preencher espaço ${n} de ${item.label}`}
                        className="fp-hole"
                      />
                    ),
                  )}
                </div>
              </div>
            )
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              className="fp-offer"
              data-fg-drop={target}
              data-selected={selected && transferItem}
              aria-pressed={picked}
              onClick={drag.tap(() => choose(i))}
            >
              {details}
              {picked && transferItem && <PecasPlano pieces={step.scene} compact />}
              {title}
              {reveal && item.effect !== title ? (
                <span className="fp-effect">{item.effect}</span>
              ) : compare ? (
                <span className="fp-try">Testar</span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function PlanoGame({
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
  marks,
  id,
  footerHelp,
  onContinue,
}: FaiscaGameProps<'planejamento'> & {
  footerHelp?: boolean
  /** No palco, ir adiante confere a parte aberta (o mesmo “Continuar” do pé). */
  onContinue?: () => void
}) {
  const [example, setExample] = useState(false)
  const i = play.step,
    step = config.steps[i],
    move = play.moves[i]
  if (!step || !move) return null
  const jump = (j: number) => {
    const next = config.steps[j]
    if (!next) return
    onPlay({ ...play, step: j })
    onSay(next.ask)
  }
  const previous = i > 0 ? config.steps[i - 1] : null
  const prediction =
    previous?.mode === 'prever' ? previous.options[play.moves[i - 1]?.picks[0] ?? -1] : null
  const still = mode === 'still'
  if (example && !disabled)
    return (
      <div className="flex flex-col gap-2">
        <PlanoDemo config={config} initial={i} />
        <button type="button" className={small} onClick={() => setExample(false)}>
          Voltar ao jogo
        </button>
      </div>
    )
  return (
    <div className="fp-game" data-plano={step.mode}>
      {!still && (config.steps.length > 1 || (!footerHelp && mode !== 'toy')) && (
        <div className="fp-parts">
          {config.steps.map((_, j) =>
            config.steps.length > 1 ? (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição fixa identifica a etapa no plano
                key={j}
                disabled={
                  disabled ||
                  (j > 0 &&
                    play.moves.slice(0, j).some((m, k) => {
                      const prior = config.steps[k]
                      return !prior || !prontoNoPlano(prior, m)
                    }))
                }
                type="button"
                onClick={() => (onContinue && j > i ? onContinue() : jump(j))}
                className={cn(
                  small,
                  i === j && 'bg-blue-700 text-white',
                  marks.has(`etapa-${j}`) && 'ring-4 ring-amber-500',
                )}
              >
                Parte {j + 1}
              </button>
            ) : null,
          )}
          {!footerHelp && mode !== 'toy' && (
            <button
              type="button"
              disabled={disabled}
              className={small}
              onClick={() => setExample(true)}
            >
              <Play className="size-4" />
              Ver como
            </button>
          )}
        </div>
      )}
      {prediction && (
        <div className="flex items-center justify-center gap-2">
          Seu palpite <PecasPlano pieces={prediction.pieces} compact />
          {prontoNoPlano(step, move) && (
            <>
              Você guardou{' '}
              <PecasPlano pieces={[{ icon: 'moeda', value: move.amounts[0] }]} compact />
            </>
          )}
        </div>
      )}
      <Board
        key={i}
        step={step}
        move={move}
        id={id}
        still={still}
        disabled={disabled}
        onMove={(next, text) => {
          if (next !== move)
            onPlay({ ...play, moves: play.moves.map((v, j) => (i === j ? next : v)) })
          onSay(text)
        }}
      />
      {!still && !footerHelp && config.steps.length > 1 && (
        <div className="flex justify-center gap-3">
          {i > 0 && (
            <button type="button" disabled={disabled} className={small} onClick={() => jump(i - 1)}>
              <ArrowLeft />
              Voltar
            </button>
          )}
          {i + 1 < config.steps.length && (
            <button
              type="button"
              className={small}
              onClick={() => jump(i + 1)}
              disabled={disabled || !prontoNoPlano(step, move)}
            >
              Continuar
              <ArrowRight />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function preview(step: EtapaDoPlano, frame: number) {
  let m = movimentoVazio()
  let text = {
    cesta: 'Toque na maçã.',
    plano: 'Junte um brinquedo e um lanche. Observe a carteira.',
    dividir: 'Arraste uma moedinha até um espaço vazio. Toque nela para devolver.',
    comparar: 'Toque em duas opções e veja o que muda.',
    escolha: 'Toque em uma figura e veja o que acontece.',
    prever: 'Dê um palpite. Depois, vamos contar juntos.',
    transferir: 'Arraste a peça ou toque no lugar que vai recebê-la.',
  }[step.mode]
  for (let n = 1; n <= frame; n++) {
    const i =
      step.mode === 'cesta'
        ? 0
        : step.mode === 'plano' && n === 2
          ? 2
          : Math.min(step.options.length - 1, n - 1)
    const change =
      step.mode === 'dividir' ? transfer(step, m, 0, n === 1 ? 1 : -1) : moveItem(step, m, i)
    m = change.move
    text = change.text
    if (step.mode === 'cesta')
      text =
        n === 1 ? 'A maçã entrou na cesta. Saiu uma moedinha.' : 'A maçã voltou. A moedinha também!'
  }
  return { move: m, text }
}
/** O que está na mesa e o que o Zappy diz em cada um dos três quadros do exemplo. */
function quadroDoExemplo(config: Config, parte: number, frame: number) {
  const start = config.steps[parte]
  if (!start) return null
  const single = start.mode === 'escolha' && start.options.length === 1
  const next = single ? config.steps[parte + 1] : undefined
  const step = frame === 2 && next ? next : start
  return { step, ...preview(step, frame === 2 && single ? (next ? 1 : 0) : frame) }
}

/** O "Ver como" da biblioteca: os mesmos três quadros, no palco. */
export function exemploDoPlano(config: Config, parte: number): ExemploDaRodada {
  const quadros = [0, 1, 2].flatMap((frame) => quadroDoExemplo(config, parte, frame) ?? [])
  return {
    falas: quadros.map(({ text }) => text),
    tempo: 2900,
    cena: ({ passo }) => {
      const quadro = quadros[passo]
      return quadro ? (
        <div className="fp-stage-main">
          <div className="fp-game" data-plano={quadro.step.mode} data-demo={passo}>
            <Board
              id="amostra"
              step={quadro.step}
              move={quadro.move}
              disabled
              onMove={() => undefined}
            />
            {quadro.step.mode === 'cesta' && <MaoDaDemonstracao className="fp-pointer" />}
          </div>
        </div>
      ) : null
    },
  }
}

export function PlanoDemo({ config, initial = 0 }: { config: Config; initial?: number }) {
  const [frame, setFrame] = useState(0)
  const [running, run] = useState(true)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) run(false)
  }, [])
  useEffect(() => {
    if (!running || frame >= 2) return
    const timer = setTimeout(() => setFrame(frame + 1), 2900)
    return () => clearTimeout(timer)
  }, [running, frame])
  const quadro = quadroDoExemplo(config, initial, frame)
  if (!quadro) return null
  const { step, move, text } = quadro
  function go(n: number) {
    run(false)
    setFrame(n)
  }
  return (
    <div className="fp-demo" data-demo={frame}>
      <div className="fp-demo-window" inert>
        <Board id="amostra" step={step} move={move} disabled onMove={() => undefined} />
        {step.mode === 'cesta' && <MaoDaDemonstracao className="fp-pointer" />}
      </div>
      <div className="fp-demo-caption">
        <button
          type="button"
          disabled={frame === 0}
          aria-label="Passo anterior"
          className={small}
          onClick={() => go(frame - 1)}
        >
          <ArrowLeft />
        </button>
        <span className="flex-1" aria-live="polite">
          {text}
        </span>
        <ZappyOuvirButton textos={[text]} rotulo="Ouvir demonstração" />
        <button
          type="button"
          disabled={frame === 2}
          aria-label="Passo seguinte"
          className={small}
          onClick={() => go(frame + 1)}
        >
          <ArrowRight />
        </button>
      </div>
      <div className="fp-demo-top">
        <strong>Veja como</strong>
        {frame < 2 && (
          <button className={small} type="button" onClick={() => run(!running)}>
            {running ? (
              <>
                <Pause />
                Pausar
              </>
            ) : (
              <>
                <Play />
                Continuar
              </>
            )}
          </button>
        )}
        <button
          className={small}
          type="button"
          onClick={() => {
            setFrame(0)
            run(true)
          }}
        >
          <RotateCcw />
          Ver de novo
        </button>
      </div>
    </div>
  )
}
