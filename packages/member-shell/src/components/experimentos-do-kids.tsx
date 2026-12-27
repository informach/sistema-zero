'use client'

import { type SceneActivity, type SceneState, sceneTargets } from '@sistemazero/core/learning/scene'
import { Botao, BotaoComFigura } from '@sistemazero/ui/kids'
import { ArrowUp, Check, Play } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { EscolhasDaColisao, NaveDoKids } from './colisao-do-kids'
import { useDiscovery } from './scene-discovery-frame'

/** Só as duas experiências da aula com esta sequência de descobertas. Os blocos
 * com outras metas, outros cenários ou perguntas usam a bancada completa. */
export function temExperimentoDoKids(a: SceneActivity) {
  const metas = sceneTargets(a)
  const previstas =
    a.scene === 'collision-pair' && a.cenario === 'nave'
      ? ['whole-group', 'just-the-pair', 'others-stay']
      : a.scene === 'gravity' && a.cenario === 'corre-dino'
        ? ['floating', 'landed']
        : null
  return (
    !!previstas &&
    metas.length === previstas.length &&
    previstas.every((meta) => metas.includes(meta))
  )
}

const descobertas: Record<string, string> = {
  'whole-group': 'Observar o que sai ao tirar os grupos.',
  'just-the-pair': 'Tirar só o tiro e a pedra que encostaram.',
  'others-stay': 'Seguir o caminho das outras pedras.',
  floating: 'Observar o pulo sem gravidade.',
  landed: 'Comparar com o pulo com gravidade.',
}

function Dino({ salto }: { salto: SceneState['flight'] }) {
  const altura = Math.max(0, salto.y)
  // Manter a régua fixa, mesmo quando o salto sem gravidade sai do enquadramento.
  const y = 376 - altura
  return (
    <svg
      className="kz-experimento__cena"
      viewBox="0 0 800 450"
      role="img"
      aria-label={`O Dino a ${Math.round(altura)} de altura. Gravidade ${salto.gravity ? 'ligada' : 'desligada'}.`}
    >
      <rect width="800" height="450" fill="#cfeeff"></rect>
      <path
        d="M0 250l90-90 80 70 110-120 130 130 90-70 120 90 90-60 90 60v140H0z"
        fill="#9fd3b0"
      ></path>
      <rect y="372" width="800" height="78" fill="#6bbf6a"></rect>
      <rect y="372" width="800" height="12" fill="#3f9a4e"></rect>
      <path d="M70 384V40" stroke="#0f1a33" strokeWidth="6"></path>
      <path d="M70 384h26" stroke="#0f1a33" strokeWidth="6"></path>
      <path d="M70 298h26" stroke="#0f1a33" strokeWidth="6"></path>
      <path d="M70 212h26" stroke="#0f1a33" strokeWidth="6"></path>
      <path d="M70 126h26" stroke="#0f1a33" strokeWidth="6"></path>
      <path d="M70 40h26" stroke="#0f1a33" strokeWidth="6"></path>
      <path transform={`translate(116 ${Math.max(40, y)})`} d="M0 0l22-14v28z" fill="#cf3f36" />
      <g transform="translate(660 376) scale(1)">
        <path
          d="M-14 0v-110q0-14 14-14t14 14V0zM-14-40h-14q-14 0-14-14v-22M14-52h14q14 0 14-14v-20"
          fill="#2e8b57"
          stroke="#2e8b57"
          strokeWidth="18"
          strokeLinecap="round"
          strokeLinejoin="round"
        ></path>
      </g>
      <g transform={`translate(330 ${y - 82}) scale(0.82)`}>
        <path
          d="M-104 10q22 26 52 20 4-46 44-54v-40q0-24 24-24h50q24 0 24 24v18q0 20-20 20h-32v14h20v14h-20q4 50-22 70v28h-24v-22h-18v22h-24v-32q-46-6-54-58z"
          fill="#8b5cf6"
        ></path>
        <path
          d="M-48 34q6-40 40-46"
          stroke="#6d3bf5"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        ></path>
        <circle cx="46" cy="-62" r="7" fill="#0f1a33"></circle>
        <path d="M58-40h30" stroke="#0f1a33" strokeWidth="5" strokeLinecap="round"></path>
      </g>
      {y < 40 && <path d="M330 12l-26 30h18v26h16V42h18z" fill="#6d3bf5" />}
    </svg>
  )
}

/** A conferência lê as evidências do motor. Só o player grava e libera a próxima parte. */
export function ExperimentoDoKids({
  dica,
  pista,
  desfazer,
}: {
  dica: ReactNode
  pista: ReactNode
  desfazer: ReactNode
}) {
  const { state, activity, dispatch, setRunning, instruction, dialogue } = useDiscovery()
  const [conferiu, conferir] = useState(false)
  const nave = activity.scene === 'collision-pair'
  const p = state.collisionPair
  const f = state.flight
  const descobriu = (nome: string) => state.evidence.discoveries.includes(nome)
  const completo = sceneTargets(activity).every(descobriu)
  const emVoo = f.time !== null
  const altura = Math.round(f.y)
  const semVolta = emVoo && !f.gravity && descobriu('floating')
  const testou = nave
    ? p.collided && (!p.pairedAliases || p.frames >= 30)
    : semVolta || (!emVoo && f.peak > 0)
  const correto = nave ? p.pairedAliases : !emVoo && f.atGravity && descobriu('landed')
  const voltar = () => {
    setRunning(false)
    conferir(false)
    dispatch({ type: nave ? 'restart-case' : 'reset' })
  }
  const gravidade = (enabled: boolean) => {
    conferir(false)
    if (f.gravity !== enabled) dispatch({ type: 'connect', port: 'gravity', enabled })
  }
  const mensagem = nave
    ? correto
      ? 'Saíram só o tiro e a pedra da trombada. As outras pedras continuaram o caminho delas.'
      : p.shots.length === 0 && p.rocks.length === 0
        ? 'Saiu todo mundo do jogo. Tire só o tiro e a pedra que encostaram.'
        : 'Saiu um grupo inteiro. Tire só o tiro e a pedra que encostaram.'
    : correto
      ? 'Com gravidade, o pulo voltou ao chão. A gravidade muda a velocidade do Dino a cada quadro.'
      : semVolta
        ? 'O Dino não parou de subir. Ligue a gravidade e observe a volta.'
        : 'Compare com um pulo sem gravidade.'
  return (
    <div className="kz-experimento">
      {nave ? (
        <>
          <svg
            className="kz-experimento__cena"
            viewBox="0 0 800 450"
            role="img"
            aria-label={`Um tiro encontra uma pedra. Tiros no jogo: ${p.shots.length}. Pedras no jogo: ${p.rocks.length}.`}
          >
            <NaveDoKids par={p} />
          </svg>
          <div className="kz-experimento__numeros">
            <span>Tiros no jogo: {p.shots.length}</span>
            <span>Pedras no jogo: {p.rocks.length}</span>
          </div>
          <EscolhasDaColisao
            par={p}
            dispatch={(acao) => {
              conferir(false)
              dispatch(acao)
            }}
            comAcoes={false}
          />
        </>
      ) : (
        <>
          <Dino salto={f} />
          <div className="kz-experimento__numeros">
            <span>
              Altura do Dino: {altura}
              {semVolta ? ' e subindo' : ''}
            </span>
          </div>
          <div className="kz-experimento__linha" role="group" aria-label="Gravidade">
            <strong>Gravidade</strong>
            <Botao papel="outro" aria-pressed={!f.gravity} onClick={() => gravidade(false)}>
              Desligada
            </Botao>
            <Botao papel="outro" aria-pressed={f.gravity} onClick={() => gravidade(true)}>
              Ligada
            </Botao>
          </div>
        </>
      )}
      <div className="kz-experimento__acoes">
        {dica}
        <BotaoComFigura acao="recomecar" onClick={voltar} />
        {nave ? (
          <Botao
            papel="outro"
            icone={Play}
            disabled={p.frames >= 30 || (p.collided && !p.pairedAliases)}
            onClick={() => {
              setRunning(false)
              conferir(false)
              dispatch({ type: 'advance', seconds: 1 })
            }}
          >
            Passar 1 segundo
          </Botao>
        ) : (
          <Botao
            papel="outro"
            icone={ArrowUp}
            disabled={emVoo}
            onClick={() => {
              conferir(false)
              dispatch({ type: 'jump', input: 'tap' })
            }}
          >
            Pular
          </Botao>
        )}
        <Botao papel="terminar" icone={Check} onClick={() => conferir(true)}>
          Conferir
        </Botao>
      </div>
      {conferiu && (
        <div role="status" className="kz-experimento__resposta" data-acerto={testou && correto}>
          {testou ? (
            <>
              <strong>{correto ? 'Isso!' : 'Quase!'}</strong> {mensagem}
            </>
          ) : (
            instruction
          )}
          {testou && !correto && (
            <Botao
              papel="denovo"
              onClick={() => {
                if (nave) voltar()
                else gravidade(semVolta)
              }}
            >
              Tentar de novo
            </Botao>
          )}
        </div>
      )}
      {pista && <p className="kz-apoio">{pista}</p>}
      {!completo && conferiu && testou && correto && <p className="kz-apoio">{instruction}</p>}
      <details>
        <summary className="kz-apoio">Ver orientação e descobertas</summary>
        {dialogue(instruction)}
        <ul>
          {sceneTargets(activity).map((meta) => (
            <li key={meta}>
              {descobriu(meta) ? '✓ ' : ''}
              {activity.setup?.goalCopy?.[meta]?.label ?? descobertas[meta]}
            </li>
          ))}
        </ul>
        {desfazer}
      </details>
    </div>
  )
}
