'use client'

import {
  JEITO_PARTIDA_NAVE,
  JEITO_PUBLICADA_FRASES,
  type JeitoPublicadaFrase,
  quantos,
  type SceneAction,
  type SceneCast,
  type SceneState,
  sceneNativeCast,
} from '@sistemazero/core/learning/scene'
import { SceneButton } from './exploration-stage'
import { FundoDoCenario } from './scene-arte'
import { Escolha } from './scene-bench'
import { SceneCanvas, Texto, usePalco } from './scene-canvas'
import { useSceneCenario } from './scene-cenario-context'
import { TelaDaPartida, useQuebra } from './scene-jeito-partida'

/**
 * ⭐ O palco da versão publicada (`jeito-versao-publicada`, Aula 8 de O Jogo do Meu Jeito,
 * 29/11/2026), no enquadramento comum de 560 × 300.
 *
 * Dois jogos lado a lado. À esquerda, o PROJETO: o jogo que a criança edita e testa, na tela de
 * agora (abertura, partida ou resultado), com a frase da vitória do projeto embaixo. À direita, o
 * MURAL: a cópia guardada na última publicação, na tela da vitória (é onde a frase aparece), com o
 * número da versão e o selo "Atualizado" a partir da segunda, como o card do Mural. Sem publicação,
 * o Mural está vazio.
 *
 * ⚠️ O jogo do Mural é uma cópia: ele não lê o estado do projeto, só a frase guardada (`mural`).
 * ⚠️ No estreito (a letra do piso, ~21 unidades), cada metade tem 262 unidades: "Mural · versão 2"
 * e "Atualizado" não cabem na mesma linha, então o selo desce para a linha de baixo (as duas telas
 * descem juntas, já reservando o lugar, para nada pular quando o selo aparece), e o rótulo de baixo
 * fica curto ("no projeto", "no Mural"). Conferido a 390px no navegador.
 */

const PROJETO = { x: 12, w: 262 } as const
const MURAL = { x: 286, w: 262 } as const
const ALTURA = (PROJETO.w * 480) / 800
/** O alto das duas telas: no estreito, abaixo das duas linhas do cabeçalho do Mural. */
const TOPO = { largo: 40, estreito: 62 } as const

/** O que o palco mostra, para quem não vê o desenho. */
function descricaoDoPalco(v: SceneState['jeitoVersaoPublicada']): string {
  const projeto =
    v.tela === 'inicio'
      ? 'O projeto está na tela de início.'
      : v.tela === 'jogando'
        ? `O projeto está na partida: ${quantos(v.acertos, 'acerto', 'acertos')} e ${quantos(v.vidas, 'vida', 'vidas')}.`
        : v.tela === 'vitoria'
          ? `O projeto mostra a vitória, com a frase "${v.frase}".`
          : 'O projeto mostra o fim de jogo.'
  const mural =
    v.mural === null
      ? 'O Mural ainda não tem o jogo.'
      : `O Mural mostra a versão ${v.versao}, com a frase da vitória "${v.mural}".`
  return `${projeto} A frase da vitória no projeto é "${v.frase}". ${mural}`
}

/** A frase da vitória embaixo de um dos jogos, quebrada para caber. */
function FraseEmbaixo({
  x,
  w,
  topo,
  rotulo,
  frase,
  dado,
}: {
  x: number
  w: number
  topo: number
  rotulo: string
  frase: string | null
  dado: string
}) {
  const quebra = useQuebra()
  const palco = usePalco()
  const linhas = frase === null ? [] : quebra(`"${frase}"`, w - 8, 14)
  const entreLinhas = Math.max(18, palco.letra(14) * 1.05)
  const y = topo + ALTURA + Math.max(22, palco.letra(13) * 1.05)
  return (
    <g data-frase-embaixo={dado}>
      <Texto x={x + w / 2} y={y} textAnchor="middle" tamanho={13} className="fill-scene-ink-soft">
        {rotulo}
      </Texto>
      {linhas.map((linha, i) => (
        <Texto
          key={linha}
          x={x + w / 2}
          y={y + entreLinhas + 2 + i * entreLinhas}
          textAnchor="middle"
          tamanho={14}
          fontWeight="800"
          className="fill-scene-ink"
        >
          {linha}
        </Texto>
      ))}
    </g>
  )
}

export function JeitoVersaoPublicadaStage({
  state,
  cast,
}: {
  state: SceneState
  cast?: SceneCast
}) {
  const actors = sceneNativeCast('jeito-versao-publicada', cast)
  const mundo = useSceneCenario(actors, 'jeito-versao-publicada')
  const v = state.jeitoVersaoPublicada
  const momento = v.last === 'acerto' || v.last === 'batida' ? v.last : null
  const diferente = v.mural !== null && v.mural !== v.frase
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="O projeto e o Mural"
      descricao={descricaoDoPalco(v)}
    >
      {(palco) => {
        const topo = palco.estreito ? TOPO.estreito : TOPO.largo
        return (
          <>
            <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
            <Texto
              x={PROJETO.x}
              y={TOPO.largo - 12}
              tamanho={palco.estreito ? 16 : 14}
              fontWeight="700"
              className="fill-scene-ink"
            >
              projeto
            </Texto>
            <TelaDaPartida
              nome="projeto"
              x={PROJETO.x}
              y={topo}
              w={PROJETO.w}
              tela={v.tela}
              acertos={v.acertos}
              vidas={v.vidas}
              meta={JEITO_PARTIDA_NAVE.meta}
              titulo="ROTA DO MEU JEITO"
              frase={v.frase}
              cenario="nebulosa"
              nave="falcao"
              momento={momento}
              actors={actors}
            />
            <FraseEmbaixo
              x={PROJETO.x}
              w={PROJETO.w}
              topo={topo}
              rotulo={palco.estreito ? 'frase no projeto' : 'frase da vitória no projeto'}
              frase={v.frase}
              dado="projeto"
            />
            <g data-mural={v.mural === null ? 'vazio' : v.versao} data-mural-diferente={diferente}>
              <Texto
                x={MURAL.x}
                y={TOPO.largo - 12}
                tamanho={palco.estreito ? 16 : 14}
                fontWeight="700"
                className="fill-scene-ink"
              >
                {v.mural === null ? 'Mural' : `Mural · versão ${v.versao}`}
              </Texto>
              {v.versao >= 2 && (
                <Texto
                  data-atualizado
                  x={palco.estreito ? MURAL.x : MURAL.x + MURAL.w}
                  y={palco.estreito ? TOPO.largo - 12 + palco.letra(16) * 1.05 : TOPO.largo - 12}
                  textAnchor={palco.estreito ? 'start' : 'end'}
                  tamanho={13}
                  fontWeight="800"
                  className="fill-scene-b-ink"
                >
                  Atualizado
                </Texto>
              )}
              {v.mural === null ? (
                <g data-mural-vazio>
                  <rect
                    x={MURAL.x}
                    y={topo}
                    width={MURAL.w}
                    height={ALTURA}
                    rx={8}
                    className="fill-scene-card stroke-scene-line"
                    strokeDasharray="6 5"
                    strokeWidth={2}
                  />
                  <Texto
                    x={MURAL.x + MURAL.w / 2}
                    y={topo + ALTURA / 2 + 5}
                    textAnchor="middle"
                    tamanho={14}
                    className="fill-scene-ink-soft"
                  >
                    ainda sem jogo
                  </Texto>
                </g>
              ) : (
                <TelaDaPartida
                  nome="mural"
                  x={MURAL.x}
                  y={topo}
                  w={MURAL.w}
                  tela="vitoria"
                  acertos={JEITO_PARTIDA_NAVE.meta}
                  vidas={JEITO_PARTIDA_NAVE.vidas}
                  meta={JEITO_PARTIDA_NAVE.meta}
                  titulo="ROTA DO MEU JEITO"
                  frase={v.mural}
                  cenario="nebulosa"
                  nave="falcao"
                  actors={actors}
                />
              )}
              <FraseEmbaixo
                x={MURAL.x}
                w={MURAL.w}
                topo={topo}
                rotulo={palco.estreito ? 'frase no Mural' : 'frase da vitória no Mural'}
                frase={v.mural}
                dado="mural"
              />
            </g>
          </>
        )
      }}
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DA_PUBLICADA = {
  frase: 'Frase da vitória no projeto',
  /** A ação `jeito-publicada-publicar`: na aula, enviar a versão à equipe e compartilhar no Mural. */
  publicar: 'Enviar e compartilhar',
  enter: 'Enter',
  acertar: 'Acertar uma pedra',
  batida: 'Pedra bate na nave',
} as const

/** A escolha da frase da vitória, igual na bancada e na tela livre. */
export function EscolhaDaFrase({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  return (
    <Escolha<JeitoPublicadaFrase>
      label={BOTOES_DA_PUBLICADA.frase}
      valor={state.jeitoVersaoPublicada.frase}
      opcoes={JEITO_PUBLICADA_FRASES.map((f) => ({ id: f, label: f }))}
      onChange={(frase) => dispatch({ type: 'jeito-publicada-frase', frase })}
    />
  )
}

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoVersaoPublicadaControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const v = state.jeitoVersaoPublicada
  const jogando = v.tela === 'jogando'
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <SceneButton tom="gesto" onClick={() => dispatch({ type: 'jeito-publicada-publicar' })}>
          {BOTOES_DA_PUBLICADA.publicar}
        </SceneButton>
        <SceneButton fechado={jogando} onClick={() => dispatch({ type: 'jeito-publicada-enter' })}>
          {BOTOES_DA_PUBLICADA.enter}
        </SceneButton>
        <SceneButton
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-publicada-acertar' })}
        >
          {BOTOES_DA_PUBLICADA.acertar}
        </SceneButton>
        <SceneButton
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-publicada-batida' })}
        >
          {BOTOES_DA_PUBLICADA.batida}
        </SceneButton>
      </div>
      <EscolhaDaFrase state={state} dispatch={dispatch} />
    </div>
  )
}
