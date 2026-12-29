'use client'

import {
  actorFigure,
  JEITO_FOLHA,
  JEITO_FOLHA_QPS,
  JEITO_FOLHA_QUADRO_CERTO,
  JEITO_FOLHA_QUADROS,
  type JeitoFolhaQps,
  type JeitoFolhaQuadro,
  jeitoFolhaAnima,
  jeitoFolhaCaixa,
  jeitoFolhaRecortes,
  quantos,
  type SceneAction,
  type SceneCast,
  type SceneState,
  sceneNativeCast,
} from '@sistemazero/core/learning/scene'
import { useEffect, useState } from 'react'
import { menosMovimentoAgora } from '../lib/use-menos-movimento'
import { SceneButton } from './exploration-stage'
import { FundoDoCenario } from './scene-arte'
import { Escolha } from './scene-bench'
import { type Palco, SceneCanvas, Texto } from './scene-canvas'
import { useSceneCenario } from './scene-cenario-context'
import { ActorFigure } from './scene-figures'
import { FolhaDaNave } from './scene-folha-da-nave'

/**
 * ⭐ O palco da folha de quadros da nave (`jeito-folha-quadros`, Aula 6 de O Jogo do Meu Jeito,
 * 29/11/2026), no enquadramento comum de 560 × 300.
 *
 * À esquerda, a imagem `minha-nave` (64 × 32, o desenho do Pinta: a nave do fogo pequeno e a do fogo
 * grande) com os cortes do tamanho de quadro escolhido por cima, e embaixo a fila dos quadros que a
 * folha dá. À direita, o jogo: a nave no tamanho do jogo (56 × 64), com a imagem de antes (a figura
 * do herói), a imagem simples espremida ou o quadro da folha esticado no tamanho da nave, como o
 * Estúdio desenha. A caixa de colisão (75%) aparece por cima quando a criança a mostra.
 *
 * ⚠️ O desenho é o MESMO do ateliê (`FolhaDaNave` do `scene-folha-da-nave.tsx`): é a nave que a
 * criança fez nas Aulas 2 e 3, e não uma figura do elenco. Só a nave de ANTES é o herói do elenco.
 * ⚠️ A animação troca os quadros no palco (um intervalo no navegador): o motor só guarda a chave e a
 * velocidade, e no servidor (e no `renderToStaticMarkup`) o quadro na tela é o primeiro.
 */

/**
 * O enquadramento da imagem e do jogo: um pixel da imagem vale `escala` unidades do palco (a MESMA nos
 * dois lados, para o quadro esticado no jogo comparar com a imagem).
 * ⚠️ 2,5 (e não 3): com 3, o corte do Quadro 64 (64 × 64, maior que a imagem) descia até a legenda da
 * fila e a riscava também no computador. No estreito (a letra do piso, ~21 unidades), o nome da
 * imagem, o estado da animação e o rodapé do jogo vão em duas linhas, e tudo encolhe um pouco para
 * caber entre elas.
 */
function enquadramento(palco: Palco) {
  const escala = palco.estreito ? 2.25 : 2.5
  const imagem = { x: 24, y: palco.estreito ? 74 : 52 }
  const nave = { w: JEITO_FOLHA.nave.largura * escala, h: JEITO_FOLHA.nave.altura * escala }
  const naveXY = { x: JOGO.x + (JOGO.w - nave.w) / 2, y: JOGO.y + (palco.estreito ? 58 : 40) }
  return { escala, imagem, nave, naveXY, entreLinhas: palco.letra(18) * 1.05 }
}
const FILA = { x: 24, y: 256, lado: 28, vao: 6 } as const
const JOGO = { x: 300, y: 14, w: 246, h: 272 } as const

/** O quadro que a animação mostra agora, trocando `qps` vezes por segundo enquanto ela anima. */
function useQuadroNaTela(total: number, qps: number, anima: boolean): number {
  const [quadro, setQuadro] = useState(0)
  useEffect(() => {
    setQuadro(0)
    if (!anima || total < 2) return
    // Menos movimento: a troca continua (é o que a aula mostra), no máximo duas vezes por segundo.
    const menos = menosMovimentoAgora()
    const intervalo = 1000 / (menos ? Math.min(qps, 2) : qps)
    const id = window.setInterval(() => setQuadro((q) => (q + 1) % total), intervalo)
    return () => window.clearInterval(id)
  }, [anima, total, qps])
  return anima ? quadro % Math.max(1, total) : 0
}

/**
 * O que o palco mostra, para quem não vê o desenho. ⚠️ Sem o número do quadro que está no jogo: a
 * descrição mora dentro do `aria-live` do quiz, e o leitor de tela anunciaria cada troca de quadro.
 */
function descricaoDoPalco(f: SceneState['jeitoFolhaQuadros']): string {
  const { largura, altura } = jeitoFolhaCaixa()
  const nave =
    f.imagem === 'antiga'
      ? 'A nave do jogo usa a imagem de antes.'
      : f.imagem === 'simples'
        ? 'A imagem minha-nave entrou inteira: as duas naves espremidas no tamanho de uma.'
        : f.quadro === JEITO_FOLHA_QUADRO_CERTO
          ? `A folha tem 2 quadros de 32 por 32, uma nave inteira em cada.`
          : f.quadro < JEITO_FOLHA_QUADRO_CERTO
            ? `A folha tem ${jeitoFolhaRecortes(f.quadro).length} quadros de ${f.quadro} por ${f.quadro}, cada um com um pedaço da nave.`
            : `A folha tem 1 quadro de ${f.quadro} por ${f.quadro}, maior que a imagem, com as duas naves dentro.`
  const animacao = jeitoFolhaAnima(f)
    ? ` A animação troca ${f.qps} quadros por segundo.`
    : f.animando
      ? ' A animação está ligada, mas há um quadro só.'
      : ''
  const caixa = f.caixa ? ` A caixa de colisão tem ${largura} por ${altura}.` : ''
  return `${nave}${animacao}${caixa}`
}

/** A imagem `minha-nave` dentro do retângulo de um quadro (`viewBox`), esticada como no Estúdio. */
function Recorte({
  viewBox,
  x,
  y,
  w,
  h,
  ...dados
}: {
  viewBox: string
  x: number
  y: number
  w: number
  h: number
} & Record<`data-${string}`, string | number | boolean | undefined>) {
  return (
    <svg
      {...dados}
      x={x}
      y={y}
      width={w}
      height={h}
      viewBox={viewBox}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      overflow="hidden"
    >
      <FolhaDaNave fundo={false} />
    </svg>
  )
}

export function JeitoFolhaQuadrosStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const actors = sceneNativeCast('jeito-folha-quadros', cast)
  const mundo = useSceneCenario(actors, 'jeito-folha-quadros')
  const f = state.jeitoFolhaQuadros
  const recortes = f.imagem === 'folha' ? jeitoFolhaRecortes(f.quadro) : []
  const anima = jeitoFolhaAnima(f)
  const quadro = useQuadroNaTela(recortes.length, f.qps, anima)
  const atual = recortes[quadro] ?? recortes[0]
  const caixa = jeitoFolhaCaixa()
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="A folha de quadros da nave"
      descricao={descricaoDoPalco(f)}
    >
      {(palco) => {
        const {
          escala: ESCALA,
          imagem: IMAGEM,
          nave: NAVE,
          naveXY: NAVE_XY,
          entreLinhas,
        } = enquadramento(palco)
        const caixaW = (NAVE.w * JEITO_FOLHA.caixa) / 100
        const caixaH = (NAVE.h * JEITO_FOLHA.caixa) / 100
        const topoDaImagem = 22
        const nome = palco.estreito ? ['minha-nave', '64 por 32'] : ['minha-nave · 64 por 32']
        const animacao = anima
          ? palco.estreito
            ? ['animando:', `${f.qps} por segundo`]
            : [`animando: ${f.qps} por segundo`]
          : f.animando
            ? ['animando:', 'um quadro só']
            : ['animação parada']
        const rodape = f.caixa
          ? ['caixa de colisão', `${caixa.largura} por ${caixa.altura}`]
          : ['nave no jogo:', `${JEITO_FOLHA.nave.largura} por ${JEITO_FOLHA.nave.altura}`]
        const rodapeNaTela = palco.estreito ? rodape : [rodape.join(' ')]
        return (
          <>
            <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
            {/* A imagem minha-nave, com o papel por trás (é o desenho do Pinta). */}
            <g data-imagem-minha-nave>
              <rect
                x={IMAGEM.x - 8}
                y={topoDaImagem}
                width={Math.max(JEITO_FOLHA.imagem.largura * ESCALA, palco.estreito ? 0 : 200) + 16}
                height={IMAGEM.y - topoDaImagem + JEITO_FOLHA.imagem.altura * ESCALA + 8}
                rx={10}
                className="fill-scene-card stroke-scene-line"
              />
              {nome.map((linha, i) => (
                <Texto
                  key={linha}
                  x={IMAGEM.x}
                  y={palco.estreito ? topoDaImagem + 22 + i * entreLinhas : IMAGEM.y - 10}
                  tamanho={palco.estreito ? 18 : 16}
                  fontWeight="700"
                  className="fill-scene-ink"
                >
                  {linha}
                </Texto>
              ))}
              <g
                transform={`translate(${IMAGEM.x} ${IMAGEM.y}) scale(${ESCALA})`}
                shapeRendering="crispEdges"
              >
                <FolhaDaNave />
              </g>
            </g>
            {/* Os cortes da folha: um retângulo por quadro; o da tela, cheio. */}
            {recortes.map((r, i) => (
              <rect
                key={`${r.x}-${r.y}`}
                data-corte={i + 1}
                data-corte-na-tela={atual === r ? '' : undefined}
                x={IMAGEM.x + r.x * ESCALA}
                y={IMAGEM.y + r.y * ESCALA}
                width={r.lado * ESCALA}
                height={r.lado * ESCALA}
                fill="none"
                className={atual === r ? 'stroke-scene-b' : 'stroke-scene-a'}
                strokeWidth={atual === r ? 4 : 2.5}
                strokeDasharray={atual === r ? undefined : '7 5'}
              />
            ))}
            {/* A fila dos quadros que a folha dá (sem folha, nenhum). */}
            <g data-fila-de-quadros={recortes.length}>
              <Texto
                x={FILA.x}
                y={FILA.y - 8}
                tamanho={palco.estreito ? 16 : 14}
                fontWeight="700"
                className="fill-scene-ink"
              >
                {f.imagem === 'folha'
                  ? palco.estreito
                    ? `${quantos(recortes.length, 'quadro', 'quadros')} de ${f.quadro}`
                    : `quadros de ${f.quadro} por ${f.quadro}: ${recortes.length}`
                  : f.imagem === 'simples'
                    ? palco.estreito
                      ? 'sem quadros'
                      : 'imagem simples: sem quadros'
                    : palco.estreito
                      ? 'imagem de antes'
                      : 'a nave ainda usa a imagem de antes'}
              </Texto>
              {recortes.map((r, i) => {
                const x = FILA.x + i * (FILA.lado + FILA.vao)
                return (
                  <g key={`${r.x}-${r.y}`} data-quadro-da-folha={i + 1}>
                    <rect
                      x={x}
                      y={FILA.y}
                      width={FILA.lado}
                      height={FILA.lado}
                      rx={3}
                      className="fill-scene-card"
                    />
                    <Recorte
                      viewBox={`${r.x} ${r.y} ${r.lado} ${r.lado}`}
                      x={x}
                      y={FILA.y}
                      w={FILA.lado}
                      h={FILA.lado}
                    />
                    <rect
                      x={x}
                      y={FILA.y}
                      width={FILA.lado}
                      height={FILA.lado}
                      rx={3}
                      fill="none"
                      className={atual === r ? 'stroke-scene-b' : 'stroke-scene-line'}
                      strokeWidth={atual === r ? 3 : 1.5}
                    />
                  </g>
                )
              })}
            </g>
            {/* O jogo: a nave no tamanho do jogo. */}
            <g
              data-jogo
              data-imagem={f.imagem}
              data-quadro-na-tela={atual ? quadro + 1 : undefined}
            >
              <rect
                x={JOGO.x}
                y={JOGO.y}
                width={JOGO.w}
                height={JOGO.h}
                rx={12}
                fill="none"
                className="stroke-scene-line"
                strokeWidth={2}
              />
              <Texto
                x={JOGO.x + 12}
                y={JOGO.y + 24}
                tamanho={palco.estreito ? 18 : 16}
                fontWeight="700"
                className="fill-scene-ink"
              >
                jogo
              </Texto>
              <g data-animacao={anima ? 'trocando' : f.animando ? 'um-quadro' : 'parada'}>
                {(palco.estreito ? animacao : [animacao.join(' ')]).map((linha, i) => (
                  <Texto
                    key={linha}
                    x={JOGO.x + JOGO.w - 12}
                    y={JOGO.y + 24 + (palco.estreito ? (i + 2 - animacao.length) * entreLinhas : 0)}
                    textAnchor="end"
                    tamanho={palco.estreito ? 16 : 14}
                    fontWeight="700"
                    className="fill-scene-ink"
                  >
                    {linha}
                  </Texto>
                ))}
              </g>
              {f.imagem === 'antiga' ? (
                <ActorFigure
                  figure={actorFigure(actors, 'hero')}
                  x={NAVE_XY.x + NAVE.w / 2}
                  y={NAVE_XY.y + NAVE.h * 0.78}
                  escala={0.8 * ESCALA}
                />
              ) : f.imagem === 'simples' ? (
                <Recorte
                  data-nave-espremida
                  viewBox={`0 0 ${JEITO_FOLHA.imagem.largura} ${JEITO_FOLHA.imagem.altura}`}
                  x={NAVE_XY.x}
                  y={NAVE_XY.y}
                  w={NAVE.w}
                  h={NAVE.h}
                />
              ) : (
                atual && (
                  <Recorte
                    data-nave-do-quadro={quadro + 1}
                    viewBox={`${atual.x} ${atual.y} ${atual.lado} ${atual.lado}`}
                    x={NAVE_XY.x}
                    y={NAVE_XY.y}
                    w={NAVE.w}
                    h={NAVE.h}
                  />
                )
              )}
              {/* O tamanho da nave no jogo, tracejado: o desenho estica para caber nele. */}
              <rect
                data-tamanho-da-nave
                x={NAVE_XY.x}
                y={NAVE_XY.y}
                width={NAVE.w}
                height={NAVE.h}
                fill="none"
                className="stroke-scene-ink-soft"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              {f.caixa && (
                <g data-caixa={`${caixa.largura}x${caixa.altura}`}>
                  <rect
                    x={NAVE_XY.x + (NAVE.w - caixaW) / 2}
                    y={NAVE_XY.y + (NAVE.h - caixaH) / 2}
                    width={caixaW}
                    height={caixaH}
                    className="fill-scene-alert stroke-scene-alert"
                    fillOpacity={0.12}
                    strokeWidth={3}
                  />
                </g>
              )}
              {rodapeNaTela.map((linha, i) => (
                <Texto
                  key={linha}
                  x={JOGO.x + JOGO.w / 2}
                  y={JOGO.y + JOGO.h - 12 - (rodapeNaTela.length - 1 - i) * entreLinhas}
                  textAnchor="middle"
                  tamanho={palco.estreito ? 16 : 14}
                  fontWeight={f.caixa ? '800' : undefined}
                  className={f.caixa ? 'fill-scene-alert' : 'fill-scene-ink-soft'}
                  data-rodape-do-jogo={f.caixa ? 'caixa' : 'nave'}
                >
                  {linha}
                </Texto>
              ))}
            </g>
          </>
        )
      }}
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DA_FOLHA = {
  simples: 'Imagem simples',
  quadro: (q: JeitoFolhaQuadro) => `Quadro ${q}`,
  animar: 'Animar',
  parar: 'Parar a animação',
  caixa: 'Mostrar caixa',
  esconder: 'Esconder caixa',
  qps: 'Velocidade da animação (quadros por segundo)',
} as const

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoFolhaQuadrosControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const f = state.jeitoFolhaQuadros
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <SceneButton
          fechado={f.imagem === 'simples'}
          onClick={() => dispatch({ type: 'jeito-folha-simples' })}
        >
          {BOTOES_DA_FOLHA.simples}
        </SceneButton>
        {JEITO_FOLHA_QUADROS.map((quadro) => (
          <SceneButton
            key={quadro}
            tom={f.imagem === 'folha' && f.quadro === quadro ? 'ligado' : 'ferramenta'}
            aria-pressed={f.imagem === 'folha' && f.quadro === quadro}
            onClick={() => dispatch({ type: 'jeito-folha-carregar', quadro })}
          >
            {BOTOES_DA_FOLHA.quadro(quadro)}
          </SceneButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <SceneButton
          tom={f.animando ? 'ligado' : 'gesto'}
          aria-pressed={f.animando}
          onClick={() => dispatch({ type: 'jeito-folha-animar', on: !f.animando })}
        >
          {f.animando ? BOTOES_DA_FOLHA.parar : BOTOES_DA_FOLHA.animar}
        </SceneButton>
        <SceneButton
          tom={f.caixa ? 'ligado' : 'ferramenta'}
          aria-pressed={f.caixa}
          onClick={() => dispatch({ type: 'jeito-folha-caixa', on: !f.caixa })}
        >
          {f.caixa ? BOTOES_DA_FOLHA.esconder : BOTOES_DA_FOLHA.caixa}
        </SceneButton>
      </div>
      <Escolha<JeitoFolhaQps>
        label={BOTOES_DA_FOLHA.qps}
        valor={f.qps}
        opcoes={JEITO_FOLHA_QPS.map((qps) => ({ id: qps, label: String(qps) }))}
        onChange={(qps) => dispatch({ type: 'jeito-folha-qps', qps })}
      />
    </div>
  )
}
