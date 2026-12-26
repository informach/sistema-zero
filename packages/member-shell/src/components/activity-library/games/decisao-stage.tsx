'use client'
import {
  type CenaDecisao,
  cenaDecisao,
  DEMOS_DECISOES,
  type FaiscaGameConfigOf,
  type FaiscaGamePlayOf,
  faltaNaDecisao,
  JOGOS_AVANCADOS,
  limitePacotes,
  mesaDecisao,
  prontaDecisao,
} from '@sistemazero/core/activity-games'
import { Palco, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  Pause,
  Play,
  Pointer,
  RotateCcw,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { face, MesaDecisao, Progresso, sign } from './decisao-mesa'
import { EstrelasQueSobem } from './faisca-game-kit'
import type { GameStageProps } from './faisca-game-stage'
import { useRecadoDoErro } from './recado-do-erro'
import {
  AcaoDaRodada,
  BalaoDaRodada,
  PeDaRodada,
  TelaDoExemplo,
  useLargar,
  VerComo,
} from './tela-do-jogo'

type Config = FaiscaGameConfigOf<'decisoes'>
type PlayState = FaiscaGamePlayOf<'decisoes'>
const optionArt: Record<string, string> = {
  Bola: 'ball',
  Pipa: 'kite',
  'Guarda-chuva': 'umbrella',
  Bolo: 'cake',
  Carrinho: 'car',
  Governo: 'bank',
  Banco: 'branch',
  Debinha: 'lia',
  Loja: 'store',
  'A ação': 'share',
  'A bolsa': 'shop',
  'A data': 'calendar',
  'Abre tarde': 'clock',
  'Tem poucas fichas': 'coin',
}
function demoState(s: CenaDecisao, frame: number) {
  const select = s.mode === 'pay' || s.mode === 'route'
  const both = s.mode === 'hold' || s.mode === 'pair' || (s.mode === 'time' && s.trip)
  const first = s.mode === 'route' && s.recipient === 'branch' ? 1 : 0
  const moves =
    frame === 0
      ? []
      : select
        ? frame === 1
          ? []
          : [first]
        : frame === 1
          ? [0]
          : both
            ? [0, 1]
            : []
  const highlight =
    frame === 0
      ? select
        ? '-1'
        : '0'
      : frame === 1
        ? select
          ? String(first)
          : both
            ? '1'
            : s.mode === 'pack' || s.mode === 'split'
              ? 'take'
              : 'undo'
        : undefined
  return { moves, highlight, selected: select && frame === 1 }
}
function MesaDoExemplo({ config, passo }: { config: Config; passo: number }) {
  const scene = cenaDecisao(config)
  return (
    <MesaDecisao
      scene={scene}
      title={JOGOS_AVANCADOS[config.game - 1]?.scene ?? ''}
      {...config}
      {...demoState(scene, passo)}
      disabled
    />
  )
}
export function DemoDecisao({ config }: { config: Config }) {
  const scene = cenaDecisao(config)
  const [frame, setFrame] = useState(0)
  const [running, run] = useState(
    () =>
      typeof window === 'undefined' ||
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    if (!running || frame === 2) return
    const id = setTimeout(() => setFrame(frame + 1), 3200)
    return () => clearTimeout(id)
  }, [frame, running])
  const text = DEMOS_DECISOES[scene.demo][frame] ?? ''
  function go(n: number, auto = false) {
    setFrame(n)
    run(auto)
  }
  return (
    <div className="fp-demo dec-demo" data-demo={frame}>
      <div className="fp-demo-top">
        <strong>Veja como</strong>
        <button type="button" onClick={() => go(frame === 2 ? 0 : frame, !running || frame === 2)}>
          {running && frame < 2 ? (
            <>
              <Pause />
              Pausar
            </>
          ) : (
            <>
              <Play />
              Assistir
            </>
          )}
        </button>
        <button type="button" onClick={() => go(0, true)}>
          <RotateCcw />
          Ver de novo
        </button>
      </div>
      <div className="fp-demo-window" inert>
        <MesaDoExemplo config={config} passo={frame} />
      </div>
      <div className="fp-demo-caption">
        <button
          type="button"
          disabled={frame === 0}
          aria-label="Passo anterior"
          onClick={() => go(frame - 1)}
        >
          <ArrowLeft />
        </button>
        <span className="flex-1" aria-live="polite">
          {text}
          <span className="dec-dots">
            {[0, 1, 2].map((i) => (
              <i key={i} data-current={i === frame} />
            ))}
          </span>
        </span>
        <ZappyOuvirButton key={text} textos={[text]} rotulo="Ouvir demonstração" />
        <button
          type="button"
          disabled={frame === 2}
          aria-label="Passo seguinte"
          onClick={() => go(frame + 1)}
        >
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
type Mode = 'play' | 'predict' | 'practice' | 'demo'
function Board({
  config,
  play,
  disabled,
  onPlay,
  say,
  mode,
  setMode,
  wrong,
  help,
  resolvida,
}: {
  config: Config
  play: PlayState
  disabled: boolean
  onPlay: (p: PlayState) => void
  say: (s: string | null) => void
  mode: Mode
  setMode: (m: Mode) => void
  wrong?: boolean
  help?: boolean
  resolvida?: boolean
}) {
  const s = cenaDecisao(config)
  const [selected, select] = useState(false)
  const [trial, setTrial] = useState<readonly number[]>([])
  const practice = mode === 'practice',
    predict = mode === 'predict',
    third = config.round === 3
  const moves = practice ? trial : play.moves
  const { counts } = mesaDecisao(s, moves)
  const ready = prontaDecisao(s, counts)
  const idea =
    play.prediction !== null ? `Minha ideia · ${s.options[play.prediction]}` : 'Quero prever'
  function update(next: readonly number[]) {
    select(false)
    const result = mesaDecisao(s, next)
    if (result.error) {
      say(result.error)
      return
    }
    say(null)
    if (practice) {
      setTrial(next)
      return
    }
    onPlay({ ...play, moves: next, answer: null })
  }
  const [a, b] = counts
  const target =
    ready || predict
      ? 'answers'
      : s.mode === 'split'
        ? a > s.goals[0] || b > s.goals[1]
          ? 'take'
          : a < s.goals[0]
            ? '0'
            : '1'
        : s.mode === 'route'
          ? s.recipient === 'bank'
            ? '0'
            : '1'
          : s.mode === 'time' && s.trip && a && b
            ? '2'
            : s.mode === 'bag' && counts[2]
              ? '2'
              : s.mode === 'pack' && a < limitePacotes(s.order, s.offers[0].quantity)
                ? '0'
                : s.mode === 'goal' || !a
                  ? '0'
                  : '1'
  return (
    <MesaDecisao
      scene={s}
      title={JOGOS_AVANCADOS[config.game - 1]?.scene ?? ''}
      {...config}
      moves={moves}
      selected={selected}
      disabled={disabled || predict}
      highlight={help && !practice ? target : undefined}
      resolvida={resolvida}
      onSelect={() => {
        select(!selected)
        say(!selected ? (PARA_ONDE[s.mode] ?? 'Agora toque onde vai guardar.') : null)
      }}
      onMove={update}
    >
      <div className={`response ${predict ? 'prediction' : ''}`}>
        {practice ? (
          <>
            {play.answer !== null && sign(`Sua escolha · ${s.options[play.answer]}`, 'soft')}
            <button
              type="button"
              className="flat"
              onClick={() => {
                select(false)
                setMode('play')
              }}
            >
              <ArrowLeft />
              Voltar à pergunta
            </button>
          </>
        ) : predict || ready ? (
          <>
            <div className="ansrow">
              {s.options.map((opt, i) => {
                const chosen = (predict ? play.prediction : play.answer) === i
                const icon = optionArt[opt]
                return (
                  <button
                    type="button"
                    key={opt}
                    aria-pressed={chosen}
                    className={`ans ${chosen ? (wrong ? 'wrong' : 'lit') : ''}`}
                    disabled={disabled}
                    onClick={() => {
                      onPlay(predict ? { ...play, prediction: i } : { ...play, answer: i })
                      say(null)
                    }}
                  >
                    {third && opt !== 'A' && opt !== 'B' && <i>{'ABCDE'[i]}</i>}
                    {icon ? (
                      face(icon, 2.4)
                    ) : opt === 'Sim' ? (
                      <Check />
                    ) : opt === 'Não' ? (
                      <X />
                    ) : null}
                    {opt}
                  </button>
                )
              })}
            </div>
            {predict ? (
              <button className="flat" type="button" onClick={() => setMode('play')}>
                Experimentar
                <ArrowRight />
              </button>
            ) : (
              third &&
              !disabled && (
                <button
                  className="flat"
                  type="button"
                  onClick={() => {
                    setTrial([])
                    setMode('practice')
                  }}
                >
                  Testar no brinquedo
                </button>
              )
            )}
          </>
        ) : (
          <>
            <Progresso scene={s} counts={counts} />
            {third && !moves.length && !disabled ? (
              <button type="button" className="earlyIdea" onClick={() => setMode('predict')}>
                <Lightbulb />
                {idea}
              </button>
            ) : third && play.prediction !== null ? (
              sign(idea, 'soft')
            ) : null}
          </>
        )}
      </div>
    </MesaDecisao>
  )
}
export function DecisaoFields({
  config,
  play,
  disabled,
  onPlay,
}: {
  config: Config
  play: PlayState
  disabled: boolean
  onPlay: (p: PlayState) => void
}) {
  const [mode, setMode] = useState<Mode>('play')
  const [message, say] = useState<string | null>(null)
  const scene = cenaDecisao(config)
  return (
    <div className="dec-shell">
      <p role="status">
        {message ??
          (mode === 'predict' || prontaDecisao(scene, mesaDecisao(scene, play.moves).counts)
            ? scene.question
            : scene.ask)}
      </p>
      <Board {...{ config, play, disabled, onPlay, say, mode, setMode }} />
    </div>
  )
}
/** Depois de tocar em quem paga ou guarda: para onde vai, com o nome da coisa. */
const PARA_ONDE: Partial<Record<string, string>> = {
  pay: 'Agora toque no que vai pagar.',
  goal: 'Agora toque no cofrinho.',
  route: 'Agora toque em quem vai receber a ficha.',
}

export function DecisaoStage({
  config,
  state,
  result,
  disabled,
  readOnly,
  canCheck,
  delayed,
  hintCount,
  hints,
  onHint,
  onChange,
  onReset,
  onCheck,
  tela,
}: GameStageProps & { config: Config }) {
  const [mode, show] = useState<Mode>('play')
  const [largou, largar] = useLargar(result)
  const [dito, falar] = useState<{ texto: string; tipo?: 'dica' | 'quase' } | null>(null)
  const say = (texto: string | null, tipo?: 'dica' | 'quase') =>
    falar(texto === null ? null : { texto, tipo })
  const [key, reset] = useState(0)
  const [help, mark] = useState(false)
  useEffect(() => {
    if (result) falar(null)
  }, [result])
  const retorno = useRecadoDoErro(delayed ? undefined : result, hints)
  const play = state.play
  if (play.mechanic !== 'decisoes') return null
  const scene = cenaDecisao(config)
  const { counts } = mesaDecisao(scene, play.moves)
  const ready = prontaDecisao(scene, counts)
  const checked = delayed || mode !== 'play' ? undefined : result
  const passed = checked?.result === 'passed'
  const wrong = checked?.result === 'not_yet'
  const locked = disabled || passed || readOnly
  /** A mesa ficou pronta: a tarefa dela sobe com ✓ e a pergunta entra embaixo. */
  const segunda = mode === 'predict' || (mode === 'play' && ready)
  const antes = ready ? `✓ ${scene.ask}` : scene.intro
  const pergunta = segunda || mode === 'practice' ? scene.question : scene.ask
  /** A volta da festa tem um passo a mais: ele aparece quando as duas caixas já foram testadas. */
  const passo =
    mode === 'play' && !ready && scene.mode === 'time' && scene.trip && counts[0] && counts[1]
      ? 'Agora toque no ônibus. Separe duas fichas para a volta.'
      : null
  const recado = dito?.texto ?? (checked ? retorno : null) ?? passo
  const resposta = dito ? dito.tipo : passed ? 'certa' : wrong ? 'quase' : undefined
  /** O que falta para conferir: o botão não fica desligado, ele responde. */
  const falta =
    faltaNaDecisao(scene, counts) ??
    (play.answer === null ? 'Falta escolher a resposta. Toque em uma delas.' : null)
  const guide =
    mode === 'predict'
      ? 'Escolha antes de testar.'
      : mode === 'practice'
        ? 'Teste e volte ao cartão.'
        : ready
          ? play.prediction !== null
            ? `Sua ideia era ${scene.options[play.prediction]}. E agora?`
            : 'Escolha a sua resposta.'
          : 'Toque nas figuras para testar.'
  function setMode(m: Mode) {
    show(m)
    say(null)
    mark(false)
  }
  function pedirDica() {
    if (hintCount < hints.length) onHint()
    // Antes de a mesa ficar pronta, o próximo passo é dela, e não da pergunta.
    say(
      faltaNaDecisao(scene, counts) ?? hints[Math.min(hintCount, hints.length - 1)] ?? null,
      'dica',
    )
    mark(true)
  }
  function recomecar() {
    reset(key + 1)
    setMode(mode === 'practice' ? 'practice' : 'play')
    if (mode !== 'practice') onReset()
  }
  function conferir() {
    say(falta, 'quase')
    if (!falta) onCheck()
  }
  const mesa = (
    <Board
      key={key}
      {...{ config, play, mode, setMode, wrong, help }}
      disabled={locked}
      resolvida={passed}
      say={(s) => {
        say(s)
        mark(false)
      }}
      onPlay={(next) => onChange({ ...state, play: next })}
    />
  )
  if (tela && mode === 'demo')
    return (
      <TelaDoExemplo
        tela={tela}
        exemplo={{
          falas: DEMOS_DECISOES[scene.demo],
          tempo: 3200,
          cena: ({ passo }) => (
            <div className="fp-stage-main dec-shell">
              <MesaDoExemplo config={config} passo={passo} />
            </div>
          ),
        }}
        onMinhaVez={() => setMode('play')}
      />
    )
  if (tela) {
    const quase = wrong && !largou && !dito
    const texto = tela.falha?.texto ?? (dito || !wrong || quase ? recado : passo)
    const dicaAberta = dito?.tipo === 'dica'
    return (
      <TelaDoJogo
        aria-label="Jogo"
        barra={tela.barra()}
        fala={
          <BalaoDaRodada
            tela={tela}
            largo
            pose={passed ? 'celebrating' : dito ? 'speaking' : 'thinking'}
            antes={antes}
            ouvir={[
              ...(texto ? [texto] : []),
              ...(passed || tela.falha
                ? []
                : segunda
                  ? [pergunta, ...scene.options]
                  : [scene.intro, pergunta]),
            ]}
            resposta={
              texto
                ? { tipo: tela.falha || quase ? 'quase' : largou ? dito?.tipo : resposta, texto }
                : null
            }
          >
            {pergunta}
          </BalaoDaRodada>
        }
        pe={
          <PeDaRodada
            dica={
              delayed || !hints.length
                ? null
                : { aberta: dicaAberta, onClick: () => (dicaAberta ? say(null) : pedirDica()) }
            }
            recomecar={recomecar}
            desligado={locked}
            acao={
              <AcaoDaRodada
                tela={tela}
                passou={passed || readOnly}
                quase={quase}
                onTentar={largar}
                desligado={disabled || (!falta && !canCheck)}
                onConferir={mode === 'play' ? conferir : undefined}
              />
            }
          >
            {mode === 'practice' ? null : (
              <VerComo comFigura disabled={locked} onClick={() => setMode('demo')} />
            )}
          </PeDaRodada>
        }
      >
        <Palco lugar={tela.lugar} aviso={tela.aviso}>
          <div className="fp-stage-main dec-shell">{mesa}</div>
          {passed ? <EstrelasQueSobem /> : null}
        </Palco>
      </TelaDoJogo>
    )
  }
  return (
    <section className="fp-stage dec-stage" style={{ minHeight: 0 }} aria-label="Jogo">
      <div className="fp-ask">
        <button type="button" aria-label="Mostrar a pergunta de novo" onClick={() => say(null)}>
          <ZappyStill
            expression={passed ? 'celebrating' : dito ? 'speaking' : 'thinking'}
            className="size-full"
          />
        </button>
        <div data-status={checked?.result}>
          <div className="min-w-0 flex-1">
            <small className="block">{antes}</small>
            <p>{pergunta}</p>
            <div role="status" data-resposta={resposta}>
              {recado && <p>{recado}</p>}
            </div>
          </div>
          <ZappyOuvirButton
            key={`${antes} ${pergunta} ${recado}`}
            textos={[
              ...(recado ? [recado] : []),
              ...(passed ? [] : segunda ? [pergunta, ...scene.options] : [scene.intro, pergunta]),
            ]}
            rotulo="Ouvir o Zappy"
          />
        </div>
      </div>
      <div className="fp-stage-main dec-shell">
        {mode === 'demo' ? <DemoDecisao config={config} /> : mesa}
        {passed && <EstrelasQueSobem />}
      </div>
      {!passed && !readOnly && (
        <div className="fp-footer">
          {mode === 'demo' ? (
            <button type="button" className="fp-next" onClick={() => setMode('play')}>
              <ArrowLeft />
              Voltar ao jogo
            </button>
          ) : (
            <>
              <span>
                <Pointer />
                {guide}
              </span>
              {!delayed && hints.length > 0 && (
                <button type="button" aria-label="Dica" disabled={disabled} onClick={pedirDica}>
                  <Lightbulb color="#b45309" />
                  Pista
                </button>
              )}
              <button type="button" aria-label="Recomeçar" disabled={disabled} onClick={recomecar}>
                <RotateCcw />
                Reiniciar
              </button>
              {mode !== 'practice' && (
                <button type="button" disabled={disabled} onClick={() => setMode('demo')}>
                  <Play fill="currentColor" />
                  Ver como
                </button>
              )}
              {mode === 'play' && (
                <button
                  className="fp-next"
                  type="button"
                  aria-label="Conferir"
                  disabled={disabled || (!falta && !canCheck)}
                  onClick={conferir}
                >
                  <Check />
                  Conferir
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  )
}
