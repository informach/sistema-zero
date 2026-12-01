'use client'

import {
  actorFigure,
  JEITO_APARENCIA_CENARIOS,
  JEITO_APARENCIA_METAS,
  JEITO_APARENCIA_NAVES,
  JEITO_APARENCIA_NOME_DA_NAVE,
  JEITO_APARENCIA_NOME_DO_CENARIO,
  JEITO_APARENCIA_TITULOS,
  JEITO_NOME_DA_TELA,
  JEITO_PARTIDA_NAVE,
  type JeitoAparenciaCenario,
  type JeitoAparenciaMeta,
  type JeitoAparenciaNave,
  type JeitoAparenciaTitulo,
  jeitoPartidaNaveCaixa,
  quantos,
  type SceneAction,
  type SceneCast,
  type SceneState,
  sceneNativeCast,
} from '@sistemazero/core/learning/scene'
import { SceneButton } from './exploration-stage'
import { FundoDoCenario } from './scene-arte'
import { Escolha } from './scene-bench'
import { SceneCanvas, Texto } from './scene-canvas'
import { useSceneCenario } from './scene-cenario-context'
import { ActorFigure } from './scene-figures'
import { COR_DA_NAVE, TelaDaPartida, useQuebra } from './scene-jeito-partida'

/**
 * ⭐ O palco da aparência e da regra (`jeito-aparencia-regra`, Aula 1 de O Jogo do Meu Jeito,
 * 29/11/2026), no enquadramento comum de 560 × 300.
 *
 * À esquerda, o JOGO (`TelaDaPartida`): o cenário escolhido, o placar, a nave na cor da variação,
 * a pedra da partida e o painel da tela de início (com o título) ou do resultado. À direita, a
 * NAVE de perto, na caixa de 56 × 64 de todas as variações, com a caixa de colisão de 42 × 48
 * quando a criança a mostra: é ali que se compara a caixa de duas naves.
 *
 * ⚠️ As quatro naves são a figura do herói do elenco em quatro cores (a mesma caixa); a pedra é a
 * figura do obstáculo. O título e os números do jogo são arte do jogo, não legenda da cena.
 */

const JOGO = { x: 12, y: 36, w: 360 } as const
const PAINEL = { x: 386, y: 14, w: 162, h: 272 } as const
const ZOOM = 1.6
const NAVE_PERTO = {
  w: JEITO_PARTIDA_NAVE.nave.largura * ZOOM,
  h: JEITO_PARTIDA_NAVE.nave.altura * ZOOM,
} as const

/** O que o palco mostra, para quem não vê o desenho. */
function descricaoDoPalco(a: SceneState['jeitoAparenciaRegra']): string {
  const { largura, altura } = jeitoPartidaNaveCaixa()
  const tela =
    a.tela === 'inicio'
      ? `O jogo está na tela de início, com o título ${a.titulo}.`
      : a.tela === 'jogando'
        ? `A partida está em andamento, sem título: ${a.acertos} de ${quantos(a.meta, 'acerto', 'acertos')} e ${quantos(a.vidas, 'vida', 'vidas')}.`
        : a.tela === 'vitoria'
          ? `A tela da vitória apareceu, com ${quantos(a.acertos, 'acerto', 'acertos')}.`
          : 'A tela de fim de jogo apareceu.'
  const caixa = a.caixa ? ` A caixa de colisão aparece: ${largura} por ${altura}.` : ''
  return `${tela} A nave é a ${JEITO_APARENCIA_NOME_DA_NAVE[a.nave]}, de 56 por 64, no cenário ${JEITO_APARENCIA_NOME_DO_CENARIO[a.cenario]}.${caixa}`
}

export function JeitoAparenciaRegraStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const actors = sceneNativeCast('jeito-aparencia-regra', cast)
  const mundo = useSceneCenario(actors, 'jeito-aparencia-regra')
  const quebra = useQuebra()
  const a = state.jeitoAparenciaRegra
  const caixa = jeitoPartidaNaveCaixa()
  const naveX = PAINEL.x + (PAINEL.w - NAVE_PERTO.w) / 2
  const naveY = PAINEL.y + 56
  const nomeDaNave = quebra(JEITO_APARENCIA_NOME_DA_NAVE[a.nave], PAINEL.w - 16, 15)
  const momento = a.last === 'acerto' || a.last === 'batida' ? a.last : null
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="A aparência e a regra"
      descricao={descricaoDoPalco(a)}
    >
      {(palco) => (
        <>
          <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
          <Texto
            x={JOGO.x}
            y={JOGO.y - 12}
            tamanho={palco.estreito ? 16 : 14}
            fontWeight="700"
            className="fill-scene-ink"
          >
            {`jogo · ${JEITO_NOME_DA_TELA[a.tela]}`}
          </Texto>
          <TelaDaPartida
            nome="jogo"
            x={JOGO.x}
            y={JOGO.y}
            w={JOGO.w}
            tela={a.tela}
            acertos={a.acertos}
            vidas={a.vidas}
            meta={a.meta}
            titulo={a.titulo}
            frase="Boa viagem, comandante!"
            cenario={a.cenario}
            nave={a.nave}
            momento={momento}
            caixa={a.caixa}
            actors={actors}
          />
          {/* A nave de perto: o desenho muda, a caixa de 56 × 64 e a de colisão ficam. */}
          <g data-nave-de-perto={a.nave}>
            <rect
              x={PAINEL.x}
              y={PAINEL.y}
              width={PAINEL.w}
              height={PAINEL.h}
              rx={12}
              className="fill-scene-card stroke-scene-line"
            />
            {nomeDaNave.map((linha, i) => (
              <Texto
                key={linha}
                x={PAINEL.x + PAINEL.w / 2}
                y={PAINEL.y + 24 + i * 18}
                textAnchor="middle"
                tamanho={15}
                fontWeight="800"
                className="fill-scene-ink"
              >
                {linha}
              </Texto>
            ))}
            <ActorFigure
              figure={actorFigure(actors, 'hero')}
              x={naveX + NAVE_PERTO.w / 2}
              y={naveY + NAVE_PERTO.h * 0.78}
              escala={NAVE_PERTO.h / 62}
              cor={COR_DA_NAVE[a.nave].cor}
              corSecundaria={COR_DA_NAVE[a.nave].corSecundaria}
            />
            <rect
              data-tamanho-da-nave
              x={naveX}
              y={naveY}
              width={NAVE_PERTO.w}
              height={NAVE_PERTO.h}
              fill="none"
              className="stroke-scene-ink-soft"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
            {a.caixa && (
              <rect
                data-caixa={`${caixa.largura}x${caixa.altura}`}
                x={naveX + ((JEITO_PARTIDA_NAVE.nave.largura - caixa.largura) * ZOOM) / 2}
                y={naveY + ((JEITO_PARTIDA_NAVE.nave.altura - caixa.altura) * ZOOM) / 2}
                width={caixa.largura * ZOOM}
                height={caixa.altura * ZOOM}
                className="fill-scene-alert stroke-scene-alert"
                fillOpacity={0.12}
                strokeWidth={3}
              />
            )}
            <Texto
              x={PAINEL.x + PAINEL.w / 2}
              y={naveY + NAVE_PERTO.h + 22}
              textAnchor="middle"
              tamanho={14}
              className="fill-scene-ink-soft"
            >
              {`nave ${JEITO_PARTIDA_NAVE.nave.largura} por ${JEITO_PARTIDA_NAVE.nave.altura}`}
            </Texto>
            <Texto
              x={PAINEL.x + PAINEL.w / 2}
              y={naveY + NAVE_PERTO.h + 42}
              textAnchor="middle"
              tamanho={14}
              fontWeight={a.caixa ? '800' : '400'}
              className={a.caixa ? 'fill-scene-alert' : 'fill-scene-ink-soft'}
            >
              {a.caixa ? `caixa ${caixa.largura} por ${caixa.altura}` : 'caixa escondida'}
            </Texto>
          </g>
        </>
      )}
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DA_APARENCIA = {
  nave: (n: JeitoAparenciaNave) => JEITO_APARENCIA_NOME_DA_NAVE[n],
  cenario: 'Cenário',
  titulo: 'Título da tela de início',
  meta: 'Meta de acertos',
  enter: 'Enter',
  acertar: 'Acertar uma pedra',
  batida: 'Pedra bate na nave',
  recomecar: 'Recomeçar o jogo',
  caixa: 'Mostrar caixa',
  esconder: 'Esconder caixa',
} as const

/** As escolhas da aparência e da regra, iguais na bancada e na tela livre. */
export function EscolhasDaAparencia({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const a = state.jeitoAparenciaRegra
  return (
    <>
      <Escolha<JeitoAparenciaCenario>
        label={BOTOES_DA_APARENCIA.cenario}
        valor={a.cenario}
        opcoes={JEITO_APARENCIA_CENARIOS.map((c) => ({
          id: c,
          label: JEITO_APARENCIA_NOME_DO_CENARIO[c],
        }))}
        onChange={(cenario) => dispatch({ type: 'jeito-aparencia-cenario', cenario })}
      />
      <Escolha<JeitoAparenciaTitulo>
        label={BOTOES_DA_APARENCIA.titulo}
        valor={a.titulo}
        opcoes={JEITO_APARENCIA_TITULOS.map((t) => ({ id: t, label: t }))}
        onChange={(titulo) => dispatch({ type: 'jeito-aparencia-titulo', titulo })}
      />
      <Escolha<JeitoAparenciaMeta>
        label={BOTOES_DA_APARENCIA.meta}
        valor={a.meta}
        opcoes={JEITO_APARENCIA_METAS.map((m) => ({ id: m, label: `Meta ${m}` }))}
        onChange={(meta) => dispatch({ type: 'jeito-aparencia-meta', meta })}
      />
    </>
  )
}

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoAparenciaRegraControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const a = state.jeitoAparenciaRegra
  const jogando = a.tela === 'jogando'
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {JEITO_APARENCIA_NAVES.map((nave) => (
          <SceneButton
            key={nave}
            tom={a.nave === nave ? 'ligado' : 'ferramenta'}
            aria-pressed={a.nave === nave}
            onClick={() => dispatch({ type: 'jeito-aparencia-nave', nave })}
          >
            {BOTOES_DA_APARENCIA.nave(nave)}
          </SceneButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <SceneButton fechado={jogando} onClick={() => dispatch({ type: 'jeito-aparencia-enter' })}>
          {BOTOES_DA_APARENCIA.enter}
        </SceneButton>
        <SceneButton
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-aparencia-acertar' })}
        >
          {BOTOES_DA_APARENCIA.acertar}
        </SceneButton>
        <SceneButton
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-aparencia-batida' })}
        >
          {BOTOES_DA_APARENCIA.batida}
        </SceneButton>
        <SceneButton
          fechado={a.tela === 'inicio'}
          onClick={() => dispatch({ type: 'jeito-aparencia-recomecar' })}
        >
          {BOTOES_DA_APARENCIA.recomecar}
        </SceneButton>
        <SceneButton
          tom={a.caixa ? 'ligado' : 'ferramenta'}
          aria-pressed={a.caixa}
          onClick={() => dispatch({ type: 'jeito-aparencia-caixa', on: !a.caixa })}
        >
          {a.caixa ? BOTOES_DA_APARENCIA.esconder : BOTOES_DA_APARENCIA.caixa}
        </SceneButton>
      </div>
      <EscolhasDaAparencia state={state} dispatch={dispatch} />
    </div>
  )
}
