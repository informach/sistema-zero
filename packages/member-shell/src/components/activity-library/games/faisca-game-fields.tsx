'use client'

import {
  type ActivityFaiscaGameState,
  type FaiscaGameConfig,
  type FaiscaGamePlay,
  isAulaFaiscaMechanic,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { faiscaAvGame } from './av-jogos'
import { CombinacoesGame } from './combinations-game'
import { FinanceScreen } from './construtor-financeira/screen'
import { BalancaGame, BarquinhoGame, ColarGame, NinhosGame } from './counting-games'
import { Cubos3dGame } from './cubes-game'
import { DecisaoFields } from './decisao-stage'
import { DesenhoGame } from './drawing-game'
import { exploradorGame } from './explorador'
import type { FaiscaRound } from './faisca-av-kit'
import { type DizerNoBalao, FaiscaAlgarismos, type FaiscaGameMode } from './faisca-game-kit'
import { CasasGame } from './houses-game'
import { EspelhoGame } from './mirror-game'
import { CofrinhoGame, MercadoGame, MochilaGame, PotesGame } from './money-games'
import { PlanoGame } from './plano-game'
import { CaminhoGame, EncaixeGame, MedirGame, MontagemGame } from './shape-games'
import { PistasGame, SequenciaGame, SorteioGame } from './story-games'
import { VilaScreen } from './vila/screen'
import { RodaGame } from './week-wheel-game'

/** Despacha a mecânica; a configuração e o estado sempre vêm do mesmo jogo. */
export function FaiscaGameFields({
  id,
  config,
  state,
  disabled,
  marks,
  mode = 'play',
  onChange,
  onDecide,
  onSay,
}: Readonly<{
  id: string
  config: FaiscaGameConfig
  state: ActivityFaiscaGameState
  disabled: boolean
  marks: ReadonlySet<string>
  mode?: FaiscaGameMode
  onChange: (state: ActivityFaiscaGameState) => void
  /** O botão que decide (Voar!, Conferir, Medir com dois blocos): guarda e confere já. */
  onDecide?: (state: ActivityFaiscaGameState) => void
  onSay: DizerNoBalao
}>) {
  const play = state.play
  /** Avançado: placa do Zappy, jeitos achados e “Achei todos” (fora da jogada). */
  const round: FaiscaRound = {
    verdict: state.verdict ?? null,
    found: state.found ?? [],
    done: state.done ?? 0,
    onVerdict: (verdict) => onChange({ ...state, verdict }),
    onFound: (found, reset) => onChange({ ...state, found: [...found], play: reset }),
    onDone: (next) => onChange({ ...state, play: next ?? state.play, done: (state.done ?? 0) + 1 }),
  }
  const common = {
    id,
    disabled: disabled || mode === 'still',
    marks,
    mode,
    onSay,
    onPlay: (next: FaiscaGamePlay) => onChange({ ...state, play: next }),
    onDecide: (next: FaiscaGamePlay) => (onDecide ?? onChange)({ ...state, play: next }),
    round,
  }
  if (
    (config.mechanic === 'fin_construtor' && play.mechanic === 'fin_construtor') ||
    (config.mechanic === 'fin_realizador' && play.mechanic === 'fin_realizador') ||
    (config.mechanic === 'fin_visionario' && play.mechanic === 'fin_visionario') ||
    (config.mechanic === 'fin_arquiteto' && play.mechanic === 'fin_arquiteto') ||
    (config.mechanic === 'fin_inventor' && play.mechanic === 'fin_inventor')
  )
    return (
      <FinanceScreen
        key={id}
        tier={
          config.mechanic === 'fin_realizador'
            ? config.tier
              ? `realizador-${config.tier}`
              : 'realizador'
            : config.mechanic === 'fin_visionario'
              ? config.tier
                ? `visionario-${config.tier}`
                : 'visionario'
              : config.mechanic === 'fin_arquiteto'
                ? config.tier
                  ? `arquiteto-${config.tier}`
                  : 'arquiteto'
                : config.mechanic === 'fin_inventor'
                  ? config.tier
                    ? `inventor-${config.tier}`
                    : 'inventor'
                  : config.tier
        }
        screen="field"
        game={config.game}
        level={config.round - 1}
        locked={common.disabled}
        progress={{
          done: {},
          rounds: {},
          last: config.game,
          draft: { [config.game + '-' + (config.round - 1)]: { play } },
        }}
        onChange={common.onPlay}
      />
    )
  if (config.mechanic === 'vila' && play.mechanic === 'vila')
    return (
      <VilaScreen
        key={id}
        screen="field"
        game={config.game}
        tier={config.tier}
        level={config.round - 1}
        locked={common.disabled}
        progress={{
          won: [],
          drafts: { [config.game + '-' + (config.round - 1)]: { play, touched: 0 } },
        }}
        onChange={(_, p) => common.onPlay(p)}
      />
    )
  const explorador = exploradorGame(config, play, common)
  if (explorador !== undefined)
    return (
      <FaiscaAlgarismos.Provider
        value={isExploradorGame(config) && !isAulaFaiscaMechanic(config.mechanic)}
      >
        {explorador}
      </FaiscaAlgarismos.Provider>
    )
  if (config.mechanic === 'decisoes' && play.mechanic === 'decisoes')
    return <DecisaoFields {...common} config={config} play={play} />
  if (config.mechanic === 'planejamento' && play.mechanic === 'planejamento')
    return <PlanoGame {...common} config={config} play={play} />
  const avancado = faiscaAvGame(config, play, common)
  if (avancado !== undefined) return avancado
  if (config.mechanic === 'ninhos' && play.mechanic === 'ninhos')
    return <NinhosGame {...common} config={config} play={play} />
  if (config.mechanic === 'barquinho' && play.mechanic === 'barquinho')
    return <BarquinhoGame {...common} config={config} play={play} />
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca')
    return <BalancaGame {...common} config={config} play={play} />
  if (config.mechanic === 'colar' && play.mechanic === 'colar')
    return <ColarGame {...common} config={config} play={play} />
  if (config.mechanic === 'encaixe' && play.mechanic === 'encaixe')
    return <EncaixeGame {...common} config={config} play={play} />
  if (config.mechanic === 'caminho' && play.mechanic === 'caminho')
    return <CaminhoGame {...common} config={config} play={play} />
  if (config.mechanic === 'montagem' && play.mechanic === 'montagem')
    return <MontagemGame {...common} config={config} play={play} />
  if (config.mechanic === 'medir' && play.mechanic === 'medir')
    return <MedirGame {...common} config={config} play={play} />
  if (config.mechanic === 'sequencia' && play.mechanic === 'sequencia')
    return <SequenciaGame {...common} config={config} play={play} />
  if (config.mechanic === 'pistas' && play.mechanic === 'pistas')
    return <PistasGame {...common} config={config} play={play} />
  if (config.mechanic === 'sorteio' && play.mechanic === 'sorteio')
    return <SorteioGame {...common} config={config} play={play} />
  if (config.mechanic === 'desenho' && play.mechanic === 'desenho')
    return <DesenhoGame {...common} config={config} play={play} />
  if (config.mechanic === 'cubos3d' && play.mechanic === 'cubos3d')
    return <Cubos3dGame {...common} config={config} play={play} />
  if (config.mechanic === 'espelho' && play.mechanic === 'espelho')
    return <EspelhoGame {...common} config={config} play={play} />
  if (config.mechanic === 'roda' && play.mechanic === 'roda')
    return <RodaGame {...common} config={config} play={play} />
  if (config.mechanic === 'casas' && play.mechanic === 'casas')
    return <CasasGame {...common} config={config} play={play} />
  if (config.mechanic === 'combinacoes' && play.mechanic === 'combinacoes')
    return <CombinacoesGame {...common} config={config} play={play} />
  // Educação financeira: os jogos de dinheiro.
  if (config.mechanic === 'mercado' && play.mechanic === 'mercado')
    return <MercadoGame {...common} config={config} play={play} />
  if (config.mechanic === 'mochila' && play.mechanic === 'mochila')
    return <MochilaGame {...common} config={config} play={play} />
  if (config.mechanic === 'cofrinho' && play.mechanic === 'cofrinho')
    return <CofrinhoGame {...common} config={config} play={play} />
  if (config.mechanic === 'potes' && play.mechanic === 'potes')
    return <PotesGame {...common} config={config} play={play} />
  return null
}
