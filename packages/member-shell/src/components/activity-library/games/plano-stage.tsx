'use client'
import {
  type EtapaDoPlano,
  type FaiscaGameConfigOf,
  faltaNoPlano,
  NOMES_DO_PLANO,
  PARTE_CERTA,
} from '@sistemazero/core/activity-games'
import { Palco, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  Play,
  Pointer,
  RotateCcw,
  ToyBrick,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { BotaoComFigura } from '../../kids'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { FaiscaCardOptions, leituraDoCartao } from './faisca-card'
import { EstrelasQueSobem } from './faisca-game-kit'
import type { GameStageProps } from './faisca-game-stage'
import { exemploDoPlano, PlanoDemo, PlanoGame } from './plano-game'
import { useRecadoDoErro } from './recado-do-erro'
import {
  AcaoDaRodada,
  BalaoDaRodada,
  PeDaRodada,
  TelaDoExemplo,
  useLargar,
  VerComo,
} from './tela-do-jogo'

const guidance = {
  cesta: 'Toque para colocar ou devolver.',
  plano: 'Escolha um brinquedo e um lanche.',
  comparar: 'Toque em duas opções para comparar.',
  escolha: 'Toque em uma figura.',
  prever: 'Mostre o seu palpite.',
  transferir: 'Arraste ou toque no lugar que vai receber.',
  dividir: 'Toque na moeda e no lugar de guardar.',
}

/** As figuras da parte, lidas em voz alta: “A: maçã e sorvete. B: banana e sorvete.” */
function leituraDaParte(part: EtapaDoPlano): string[] {
  if (part.mode === 'cesta' || part.mode === 'plano' || part.mode === 'dividir') return []
  return part.options.map(({ label, pieces }) =>
    /^[A-E]$/.test(label)
      ? `${label}: ${pieces.map(({ icon }) => NOMES_DO_PLANO[icon].toLowerCase()).join(' e ')}.`
      : `${label}.`,
  )
}

/** A primeira parte que ainda não passou, marcada pela conferência (`etapa-<i>`). */
function etapaMarcada(marks: readonly string[] | undefined) {
  const mark = marks?.find((m) => /^etapa-\d$/.test(m))
  return mark ? Number(mark.slice(6)) : null
}

/**
 * O “Continuar” confere a parte aberta no servidor: errada, a criança fica nela, com o recado dela;
 * certa, a conferência aponta a parte seguinte e a tela passa sozinha. Na devolutiva só no fim
 * (`delayed`) nada confere antes, e o botão só passa.
 */
export function PlanoStage({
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
  tela,
}: GameStageProps & { config: FaiscaGameConfigOf<'planejamento'> }) {
  const [said, setSaid] = useState<{ texto: string; tipo?: 'dica' | 'quase' } | null>(null)
  const say = (texto: string | null, tipo?: 'dica' | 'quase') =>
    setSaid(texto === null ? null : { texto, tipo })
  const [toy, showToy] = useState(false)
  const [largou, largar] = useLargar(result)
  const [demo, showDemo] = useState(false)
  useEffect(() => {
    if (result) setSaid(null)
  }, [result])
  const checked = !delayed && !toy ? result : undefined
  const marcadaAgora = checked?.result === 'not_yet' ? etapaMarcada(checked.marks) : null
  const parteDaDica = marcadaAgora ?? (state.play.mechanic === 'planejamento' ? state.play.step : 0)
  /** Na rodada com mais de uma parte, cada parte tem a sua dica. */
  const dicas =
    config.steps.length > 1 && hints.length === config.steps.length
      ? hints.slice(parteDaDica, parteDaDica + 1)
      : hints
  const retorno = useRecadoDoErro(checked, dicas)
  if (state.play.mechanic !== 'planejamento') return null
  const passed = checked?.result === 'passed'
  const play = marcadaAgora === null ? state.play : { ...state.play, step: marcadaAgora }
  const part = config.steps[play.step],
    move = play.moves[play.step]
  if (!part || !move) return null
  /** Passou de parte: a de antes está certa, e a nova ainda está por fazer. É avanço, não engano. */
  const seguiu = checked?.marks?.includes(PARTE_CERTA) ?? false
  const card = config.card
  const pergunta = toy && card ? card.toyPrompt : play.step === 0 ? prompt : part.ask
  /** A pergunta fica no alto do balão o tempo todo. O recado entra embaixo dela. */
  const dito = said?.texto === part.ask || said?.texto === pergunta ? null : said
  const recado = dito?.texto ?? retorno
  const resposta = dito ? dito.tipo : recado ? (passed || seguiu ? 'certa' : 'quase') : undefined
  /** A parte já feita sobe com ✓, e a de agora fica logo embaixo. */
  const antes = play.step > 0 ? config.steps[play.step - 1] : undefined
  const locked = disabled || readOnly || passed
  const still = Boolean(card && !toy)
  const next = config.steps[play.step + 1]
  /** O que falta para conferir: o botão não fica desligado, ele responde. */
  const falta = still
    ? state.choice == null
      ? 'Falta escolher. Toque em uma das figuras.'
      : null
    : faltaNoPlano(part, move)
  const pronto = card
    ? !falta
    : config.steps.every((step, i) => {
        const each = play.moves[i]
        return each && !faltaNoPlano(step, each)
      })
  const help = still
    ? 'Escolha uma figura. Ouça e confirme.'
    : part.mode === 'comparar' && move.trials.length >= 2
      ? 'Escolha uma opção e confirme.'
      : guidance[part.mode]
  const marks = new Set(checked?.result === 'not_yet' && !seguiu ? (checked.marks ?? []) : [])
  function seguir() {
    if (!next) return
    if (falta) {
      say(falta, 'quase')
    } else if (delayed) {
      say(null)
      onChange({ ...state, play: { ...play, step: play.step + 1 } })
    } else {
      say(null)
      onDecide({ ...state, play })
    }
  }
  function pedirDica() {
    if (play !== state.play) onChange({ ...state, play })
    if (hintCount < hints.length) onHint()
    say(dicas[Math.min(hintCount, dicas.length - 1)] ?? pergunta, 'dica')
  }
  function recomecar() {
    say(null)
    showToy(false)
    onReset()
  }
  function testar() {
    say(null)
    showToy(!toy)
    if (!toy && !state.tested) {
      onChange({ ...state, tested: true })
      onHint()
    }
  }
  const conferir = () => (falta ? say(falta, 'quase') : onCheck())
  const leitura = still && card ? [leituraDoCartao(config, card)] : leituraDaParte(part)
  const pecas = (
    <div
      className={still ? 'fp-card' : 'flex flex-1 flex-col'}
      data-fg-view={card ? (toy ? 'brinquedo' : 'cartao') : undefined}
    >
      <PlanoGame
        id={stepId}
        config={config}
        play={play}
        mode={still ? 'still' : toy ? 'toy' : 'play'}
        disabled={locked || still}
        marks={marks}
        onPlay={(next) => onChange({ ...state, play: next })}
        onDecide={(next) => onChange({ ...state, play: next })}
        onSay={(texto) => say(texto)}
        onContinue={seguir}
        footerHelp
      />
      {card && still && (
        <FaiscaCardOptions
          config={config}
          choice={state.choice ?? null}
          disabled={locked}
          marks={marks}
          onChoose={(choice) => {
            say(null)
            onChange({ ...state, choice })
          }}
        />
      )}
    </div>
  )
  if (tela && demo)
    return (
      <TelaDoExemplo
        tela={tela}
        exemplo={exemploDoPlano(config, play.step)}
        onMinhaVez={() => showDemo(false)}
      />
    )
  if (tela) {
    const quase = checked?.result === 'not_yet' && !seguiu && !largou && !dito
    const texto = tela.falha?.texto ?? dito?.texto ?? (passed || seguiu || quase ? retorno : null)
    const dicaAberta = dito?.tipo === 'dica'
    const continuar = Boolean(next && !pronto)
    return (
      <TelaDoJogo
        aria-label="Jogo"
        barra={tela.barra()}
        fala={
          <BalaoDaRodada
            tela={tela}
            largo
            pose={passed ? 'celebrating' : dito || seguiu ? 'speaking' : 'thinking'}
            antes={antes ? `✓ ${antes.ask}` : null}
            ouvir={[
              ...(texto ? [texto] : []),
              ...(passed || tela.falha ? [] : [pergunta, ...leitura]),
            ]}
            resposta={texto ? { tipo: tela.falha ? 'quase' : resposta, texto } : null}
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
                continuar={continuar}
                desligado={disabled || (!continuar && pronto && !canCheck)}
                onConferir={continuar ? seguir : toy ? undefined : conferir}
              />
            }
          >
            {card ? (
              <BotaoComFigura
                icone={toy ? ArrowLeft : ToyBrick}
                cor="azul"
                disabled={locked}
                onClick={testar}
              >
                {toy ? 'Voltar ao cartão' : 'Testar no brinquedo'}
              </BotaoComFigura>
            ) : (
              <VerComo comFigura disabled={locked} onClick={() => showDemo(true)} />
            )}
          </PeDaRodada>
        }
      >
        <Palco lugar={tela.lugar} aviso={tela.aviso}>
          <div className="fp-stage-main">{pecas}</div>
          {passed ? <EstrelasQueSobem /> : null}
        </Palco>
      </TelaDoJogo>
    )
  }
  return (
    <section className="fp-stage" style={{ minHeight: 0 }} aria-label="Jogo">
      <div className="fp-ask">
        <button type="button" aria-label="Mostrar a pergunta de novo" onClick={() => say(null)}>
          <ZappyStill
            expression={passed ? 'celebrating' : dito || seguiu ? 'speaking' : 'thinking'}
            className="size-full"
          />
        </button>
        <div data-status={seguiu ? 'passed' : checked?.result}>
          <div className="min-w-0 flex-1">
            {antes && <small className="block">✓ {antes.ask}</small>}
            <p>{pergunta}</p>
            <div role="status" data-resposta={resposta}>
              {recado && <p>{recado}</p>}
            </div>
          </div>
          <ZappyOuvirButton
            key={`${pergunta} ${recado}`}
            textos={[...(recado ? [recado] : []), ...(passed ? [] : [pergunta, ...leitura])]}
            rotulo="Ouvir o Zappy"
          />
        </div>
      </div>
      <div className="fp-stage-main">
        {demo ? (
          <PlanoDemo config={config} initial={play.step} />
        ) : (
          <>
            {pecas}
            {passed && <EstrelasQueSobem />}
          </>
        )}
      </div>
      {!passed && !readOnly && (
        <div className="fp-footer">
          {demo ? (
            <button className="fp-next" type="button" onClick={() => showDemo(false)}>
              <ArrowLeft />
              Voltar ao jogo
            </button>
          ) : (
            <>
              <span>
                <Pointer />
                {help}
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
              {card ? (
                <button
                  type="button"
                  className="fp-tryout"
                  aria-label={toy ? 'Voltar ao cartão' : 'Testar no brinquedo'}
                  disabled={disabled}
                  onClick={testar}
                >
                  {toy ? <ArrowLeft /> : <Play fill="currentColor" />}
                  {toy ? 'Voltar ao cartão' : 'Testar no brinquedo'}
                </button>
              ) : (
                <button type="button" disabled={disabled} onClick={() => showDemo(true)}>
                  <Play fill="currentColor" />
                  Ver como
                </button>
              )}
              {next && !pronto && (
                <button type="button" className="fp-next" disabled={disabled} onClick={seguir}>
                  Continuar <ArrowRight />
                </button>
              )}
              {!toy && (!next || pronto) && (
                <button
                  type="button"
                  className="fp-next"
                  aria-label="Conferir"
                  disabled={disabled || (pronto && !canCheck)}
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
