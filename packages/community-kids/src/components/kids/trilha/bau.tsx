'use client'

import type { LearnerTrackChestView } from '@sistemazero/core/band-tracks'
import { Botao } from '@sistemazero/member-shell/components/kids'
import { useRef, useState } from 'react'
import {
  chestClaimPath,
  chestLabels,
  type FaltaParaOBau,
  type TrackChestTarget,
} from '@/lib/track-chest'
import { useFaixa } from '../moldura/faixa'
import {
  BauAberto,
  BauAbrindo,
  BauFechado,
  BauNaoAbriu,
  BauPronto,
} from '../moldura/janelas-do-bau'
import { ArteDoBau } from './arte-do-bau'
import { useBau } from './use-bau'

/**
 * O baú no fim de uma unidade da trilha. Fechado, conta o que falta; pronto, abre; aberto, só mostra
 * o que tinha. Abrir junta os baús dos módulos dos cursos dela, e quem decide se ele abre é o
 * servidor.
 */
export function BauDaUnidade({
  alvo,
  chest,
  readOnly = false,
  falta = null,
  onde = 'lista',
  nomeAEsquerda = false,
}: {
  alvo: TrackChestTarget
  chest: LearnerTrackChestView
  readOnly?: boolean
  /** O que falta para abrir: com isso, o baú fechado responde ao toque. */
  falta?: FaltaParaOBau | null
  /** No caminho ele é a última parada, com o nome ao lado; na lista, uma linha. */
  onde?: 'caminho' | 'lista'
  nomeAEsquerda?: boolean
}) {
  const faixa = useFaixa()
  const raiz = useRef<HTMLDivElement>(null)
  const [janela, setJanela] = useState<'falta' | 'pronto' | null>(null)
  const bau = useBau(chestClaimPath(alvo))
  const estado = bau.aberto ? 'aberto' : chest.state
  const { title: titulo, line: linha } = chestLabels(
    { ...chest, state: estado },
    faixa === 'realizador',
  )
  const podeAbrir = estado === 'pronto' && !readOnly
  const contaOQueFalta = estado === 'fechado' && falta !== null
  const abrir = () => {
    setJanela(null)
    bau.abrir()
  }
  const tocar = () => (faixa === 'faisca' ? setJanela('pronto') : abrir())
  const rotulo = `Abrir: ${titulo}, ${linha}`

  const arte = (
    <span className="kz-bau-disco" data-estado={estado}>
      <ArteDoBau
        aberto={estado === 'aberto'}
        abrindo={bau.abrindo}
        podeAbrir={podeAbrir}
        onAberto={bau.concluir}
      />
    </span>
  )
  const janelas = bau.premio ? (
    <BauAberto
      premio={bau.premio}
      de={alvo.last ? 'trilha' : 'unidade'}
      nome={alvo.last ? alvo.trackName : alvo.unitTitle}
      terminou={`Você terminou ${alvo.unitTitle}${alvo.last ? ` e a trilha ${alvo.trackName}` : ''}.`}
      onFechar={() => {
        bau.guardarPremio()
        // O botão de abrir sumiu junto com o baú fechado.
        raiz.current?.focus()
      }}
    />
  ) : bau.demorando ? (
    <BauAbrindo />
  ) : bau.falhou ? (
    <BauNaoAbriu onTentar={abrir} onFechar={bau.esquecerFalha} />
  ) : janela === 'pronto' ? (
    <BauPronto onAbrir={abrir} onFechar={() => setJanela(null)} />
  ) : janela === 'falta' && falta ? (
    <BauFechado falta={falta} onFechar={() => setJanela(null)} />
  ) : null

  if (onde === 'caminho') {
    const miolo = (
      <>
        {arte}
        <span
          data-trail-obstacle
          className="kz-parada-nome"
          data-lado={nomeAEsquerda ? 'esquerda' : 'direita'}
        >
          {titulo}
          <span className="kz-parada-nome__linha">{linha}</span>
          {podeAbrir ? (
            <span className="kz-botao kz-botao--seguir kz-bau-abrir">
              {bau.ocupado ? 'Abrindo' : 'Abrir'}
            </span>
          ) : null}
        </span>
      </>
    )
    return (
      <>
        <div ref={raiz} tabIndex={-1} data-chest-state={estado} className="kz-parada-toque">
          {podeAbrir ? (
            <button
              type="button"
              onClick={tocar}
              disabled={bau.ocupado}
              aria-label={rotulo}
              className="kz-parada-toque"
            >
              {miolo}
            </button>
          ) : contaOQueFalta ? (
            <button
              type="button"
              onClick={() => setJanela('falta')}
              aria-haspopup="dialog"
              aria-label={`${titulo}: ver o que falta`}
              className="kz-parada-toque"
            >
              {miolo}
            </button>
          ) : (
            miolo
          )}
        </div>
        {janelas}
      </>
    )
  }

  return (
    <>
      <div ref={raiz} tabIndex={-1} data-chest-state={estado} className="kz-bau-linha">
        {arte}
        <span className="kz-bau-linha__texto">
          <span className="kz-nome">{titulo}</span>
          <span className="kz-apoio">{linha}</span>
        </span>
        {contaOQueFalta ? (
          <Botao papel="outro" aria-haspopup="dialog" onClick={() => setJanela('falta')}>
            Ver o que falta
          </Botao>
        ) : podeAbrir ? (
          <Botao
            papel="seguir"
            onClick={tocar}
            ocupado={bau.ocupado && 'Abrindo'}
            aria-label={rotulo}
          >
            Abrir
          </Botao>
        ) : null}
      </div>
      {janelas}
    </>
  )
}
