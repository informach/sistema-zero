'use client'

import {
  JEITO_PEDRAS,
  JEITO_PEDRAS_NASCER,
  JEITO_PEDRAS_QPS,
  JEITO_PEDRAS_TIRO_NA_BORDA,
  type JeitoPedra,
  type JeitoPedrasCaixa,
  type JeitoPedrasNascer,
  type JeitoPedrasQps,
  jeitoPedrasCaixa,
  jeitoPedrasQuadro,
  jeitoPedrasSegundos,
  jeitoPedrasTiroAcerta,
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
import { SceneCanvas, Texto } from './scene-canvas'
import { useSceneCenario } from './scene-cenario-context'

/**
 * ⭐ O palco das pedras que nascem animadas (`jeito-pedras-animadas`, Aula 7 de O Jogo do Meu Jeito,
 * 29/11/2026), no enquadramento comum de 560 × 300.
 *
 * À esquerda, a imagem `minha-pedra` (128 × 64, o desenho do Pinta: a pedra com as crateras em dois
 * lugares) e, embaixo, uma pedra de perto, no tamanho do jogo, com a caixa de colisão escolhida e o
 * tiro que passa perto da borda do quadrado. À direita, o jogo: as pedras do último trecho de 6
 * segundos, a mais velha mais embaixo. A pedra que ganhou a animação mostra um quadro de 64 × 64
 * esticado em 48 × 48, trocando na velocidade escolhida; a que não ganhou mostra a folha inteira,
 * espremida, como o Estúdio desenha uma imagem de dois quadros sem animação.
 *
 * ⚠️ O desenho é o da pedra de exemplo do curso (a arte de referência das Aulas 5 a 8), e não uma
 * figura do elenco: o palco não desenha papel nenhum (`SCENE_ROLES` vazio).
 * ⚠️ A troca de quadros é do palco (um intervalo no navegador): o motor só guarda a velocidade e se
 * cada pedra ganhou a animação. No servidor (e no `renderToStaticMarkup`) o quadro de cada pedra é o
 * do instante em que o trecho acabou (`jeitoPedrasQuadro`).
 */

const FOLHA = { x: 24, y: 44, escala: 1.5 } as const
/**
 * No estreito o nome da imagem vai em duas linhas ("minha-pedra" e "128 por 64": numa só, a letra do
 * piso o levava para dentro do jogo), e a folha encolhe para caber embaixo delas.
 */
const FOLHA_ESTREITA = { x: 24, y: 66, escala: 1.25 } as const
const PERTO = { x: 40, y: 178, lado: 96 } as const
const JOGO = { x: 252, y: 14, w: 294, h: 272 } as const
/** O lado de uma pedra no palco (48 px do jogo). */
const LADO = 60
const ESCALA_DO_JOGO = LADO / JEITO_PEDRAS.pedra

/** A pedra vetorial de um quadro (64 × 64): chamas atrás e crateras que mudam de lugar no quadro 1. */
function PedraDoQuadro({ quadro }: { quadro: 0 | 1 }) {
  return (
    <g data-quadro-da-pedra={quadro}>
      <path
        d={`M15 39 Q10 18 20 ${quadro ? 3 : 7} L30 16 L36 2 L43 17 L50 7 Q58 25 50 43Z`}
        fill="#f47b36"
      />
      <path d="M22 36 Q19 25 24 15 L32 24 L37 11 L42 25 L47 19 L44 40Z" fill="#ffd262" />
      <path
        d="M9 39 Q6 28 20 27 Q30 20 42 28 Q57 30 56 44 Q54 59 39 61 Q25 66 14 57 Q6 52 9 39Z"
        fill="#7f7198"
        stroke="#403951"
        strokeWidth={2}
      />
      <path d="M11 38 Q11 29 23 30 L32 27 Q22 31 21 40 Q16 49 15 52 Q10 48 11 38Z" fill="#b2a3bf" />
      <ellipse cx={quadro ? 31 : 28} cy={39} rx={7} ry={5} fill="#574967" />
      <ellipse cx={quadro ? 42 : 40} cy={52} rx={5} ry={4} fill="#574967" />
      <ellipse cx={21} cy={53} rx={3} ry={2} fill="#574967" />
    </g>
  )
}

/** A folha `minha-pedra`: os dois quadros lado a lado, como o Pinta monta a animação. */
export function FolhaDaPedra() {
  return (
    <g data-folha-da-pedra>
      <PedraDoQuadro quadro={0} />
      <g transform={`translate(${JEITO_PEDRAS.quadro})`}>
        <PedraDoQuadro quadro={1} />
      </g>
    </g>
  )
}

/** A folha dentro do retângulo de um quadro (`viewBox`), esticada como no Estúdio. */
function Recorte({
  viewBox,
  x,
  y,
  lado,
  ...dados
}: { viewBox: string; x: number; y: number; lado: number } & Record<
  `data-${string}`,
  string | number | boolean | undefined
>) {
  return (
    <svg
      {...dados}
      x={x}
      y={y}
      width={lado}
      height={lado}
      viewBox={viewBox}
      preserveAspectRatio="none"
      overflow="hidden"
    >
      <FolhaDaPedra />
    </svg>
  )
}

/** Quantas vezes a animação trocou de quadro desde o último trecho (só no navegador). */
function useTrocas(anima: boolean, qps: number, trecho: number): number {
  const [trocas, setTrocas] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: um trecho novo recomeça a contagem das trocas (o quadro de partida de cada pedra vem do motor).
  useEffect(() => {
    setTrocas(0)
    if (!anima) return
    // Menos movimento: a troca continua (é o que a aula mostra), no máximo duas vezes por segundo.
    const menos = menosMovimentoAgora()
    const intervalo = 1000 / (menos ? Math.min(qps, 2) : qps)
    const id = window.setInterval(() => setTrocas((g) => g + 1), intervalo)
    return () => window.clearInterval(id)
  }, [anima, qps, trecho])
  return anima ? trocas : 0
}

const quantas = (n: number) => `${n} ${n === 1 ? 'pedra' : 'pedras'}`

/** O que o palco mostra, para quem não vê o desenho. */
function descricaoDoPalco(p: SceneState['jeitoPedrasAnimadas']): string {
  const animadas = p.pedras.filter((r) => r.animada).length
  const tela =
    p.pedras.length === 0
      ? 'Ainda não nasceu nenhuma pedra no jogo.'
      : `No jogo há ${quantas(p.pedras.length)} dos últimos 6 segundos${
          animadas === p.pedras.length
            ? `, todas animadas com ${p.qps} quadros por segundo, com as crateras e as chamas mexendo.`
            : animadas === 0
              ? ', todas espremidas e paradas, com os dois quadros juntos.'
              : `: ${animadas === 1 ? '1 animada' : `${animadas} animadas`} e ${
                  p.pedras.length - animadas === 1
                    ? '1 espremida'
                    : `${p.pedras.length - animadas} espremidas`
                }.`
        }`
  const { largura, altura } = jeitoPedrasCaixa(p.caixa)
  const caixa = p.mostrarCaixa
    ? ` A caixa de colisão de cada pedra tem ${largura} por ${altura}, e o tiro na borda ${
        jeitoPedrasTiroAcerta(p.caixa) ? 'acerta' : 'passa'
      }.`
    : ''
  return `As pedras nascem a cada ${jeitoPedrasSegundos(p.nascer)}. ${tela}${caixa}`
}

/** Onde a pedra está no jogo: a mais nova no alto, a mais velha mais embaixo. */
function lugarDaPedra(pedra: JeitoPedra, tempo: number) {
  const idade = (tempo - pedra.nasceuEm) / JEITO_PEDRAS.trecho
  const queda = JOGO.h - 64 - LADO - 30
  return {
    x: JOGO.x + 16 + ((pedra.id * 71) % (JOGO.w - LADO - 32)),
    y: JOGO.y + 40 + idade * queda,
  }
}

/** A caixa de colisão por cima de uma pedra (de `lado` unidades no palco). */
function CaixaDaPedra({
  caixa,
  x,
  y,
  lado,
}: {
  caixa: JeitoPedrasCaixa
  x: number
  y: number
  lado: number
}) {
  const c = jeitoPedrasCaixa(caixa)
  const e = lado / JEITO_PEDRAS.pedra
  return (
    <rect
      data-caixa={`${c.largura}x${c.altura}`}
      x={x + c.x * e}
      y={y + c.y * e}
      width={c.largura * e}
      height={c.altura * e}
      className="fill-scene-alert stroke-scene-alert"
      fillOpacity={0.12}
      strokeWidth={2.5}
    />
  )
}

export function JeitoPedrasAnimadasStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const actors = sceneNativeCast('jeito-pedras-animadas', cast)
  const mundo = useSceneCenario(actors, 'jeito-pedras-animadas')
  const p = state.jeitoPedrasAnimadas
  const mexendo = p.pedras.some((r) => r.animada)
  const trocas = useTrocas(mexendo, p.qps, p.tempo)
  const acerta = jeitoPedrasTiroAcerta(p.caixa)
  const tiroX = PERTO.x + (JEITO_PEDRAS_TIRO_NA_BORDA * PERTO.lado) / JEITO_PEDRAS.pedra
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="As pedras que nascem animadas"
      descricao={descricaoDoPalco(p)}
    >
      {(palco) => {
        const folha = palco.estreito ? FOLHA_ESTREITA : FOLHA
        const imagemW = JEITO_PEDRAS.imagem.largura * folha.escala
        const imagemH = JEITO_PEDRAS.imagem.altura * folha.escala
        const nome = palco.estreito ? ['minha-pedra', '128 por 64'] : ['minha-pedra · 128 por 64']
        const entreLinhas = palco.letra(18) * 1.1
        const topo = 14
        return (
          <>
            <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
            {/* A imagem minha-pedra, com o papel por trás (é o desenho do Pinta). */}
            <g data-imagem-minha-pedra>
              <rect
                x={folha.x - 8}
                y={topo}
                width={imagemW + 16}
                height={folha.y - topo + imagemH + 8}
                rx={10}
                className="fill-scene-card stroke-scene-line"
              />
              {nome.map((linha, i) => (
                <Texto
                  key={linha}
                  x={folha.x}
                  y={palco.estreito ? topo + 22 + i * entreLinhas : folha.y - 10}
                  tamanho={palco.estreito ? 18 : 16}
                  fontWeight="700"
                  className="fill-scene-ink"
                >
                  {linha}
                </Texto>
              ))}
              <g transform={`translate(${folha.x} ${folha.y}) scale(${folha.escala})`}>
                <FolhaDaPedra />
              </g>
            </g>
            {/* Uma pedra de perto, com a caixa e o tiro na borda do quadrado. */}
            <g data-pedra-de-perto data-tiro-na-borda={acerta ? 'acertou' : 'passou'}>
              <rect
                x={PERTO.x}
                y={PERTO.y}
                width={PERTO.lado}
                height={PERTO.lado}
                className="fill-scene-card"
                fillOpacity={0.5}
              />
              <Recorte viewBox="0 0 64 64" x={PERTO.x} y={PERTO.y} lado={PERTO.lado} />
              {/* O quadrado da pedra no jogo, tracejado: 48 por 48. */}
              <rect
                data-quadrado-da-pedra
                x={PERTO.x}
                y={PERTO.y}
                width={PERTO.lado}
                height={PERTO.lado}
                fill="none"
                className="stroke-scene-ink-soft"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              {p.mostrarCaixa && (
                <CaixaDaPedra caixa={p.caixa} x={PERTO.x} y={PERTO.y} lado={PERTO.lado} />
              )}
              <line
                x1={tiroX}
                x2={tiroX}
                y1={PERTO.y + PERTO.lado + 8}
                y2={PERTO.y - 10}
                className="stroke-scene-b"
                strokeWidth={4}
                strokeLinecap="round"
              />
              {(palco.estreito ? ['tiro na', 'borda'] : ['tiro na borda']).map((linha, i) => (
                <Texto
                  key={linha}
                  x={PERTO.x + PERTO.lado + 12}
                  y={PERTO.y + 30 + i * entreLinhas}
                  tamanho={palco.estreito ? 16 : 14}
                  fontWeight="700"
                  className="fill-scene-ink"
                >
                  {linha}
                </Texto>
              ))}
              <Texto
                x={PERTO.x + PERTO.lado + 12}
                y={PERTO.y + (palco.estreito ? 34 + 2 * entreLinhas : 52)}
                tamanho={palco.estreito ? 16 : 14}
                fontWeight="800"
                className={acerta ? 'fill-scene-alert' : 'fill-scene-ink-soft'}
              >
                {acerta ? 'acertou' : 'passou'}
              </Texto>
            </g>
            {/* O jogo: as pedras do último trecho de 6 segundos. */}
            <g data-jogo data-pedras={p.pedras.length} data-troca={mexendo ? 'trocando' : 'parado'}>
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
                {`jogo · ${p.tempo} s`}
              </Texto>
              <Texto
                x={JOGO.x + JOGO.w - 12}
                y={JOGO.y + 24}
                textAnchor="end"
                tamanho={palco.estreito ? 18 : 16}
                fontWeight="700"
                className="fill-scene-ink"
                data-contagem
              >
                {`pedras: ${p.pedras.length}`}
              </Texto>
              {p.pedras.length === 0 && (
                <Texto
                  x={JOGO.x + JOGO.w / 2}
                  y={JOGO.y + JOGO.h / 2}
                  textAnchor="middle"
                  tamanho={palco.estreito ? 16 : 14}
                  className="fill-scene-ink-soft"
                >
                  nenhuma pedra ainda
                </Texto>
              )}
              {p.pedras.map((pedra) => {
                const { x, y } = lugarDaPedra(pedra, p.tempo)
                const quadro = ((jeitoPedrasQuadro(pedra, p.tempo, p.qps) + trocas) % 2) as 0 | 1
                return (
                  <g key={pedra.id} data-pedra={pedra.id}>
                    {pedra.animada ? (
                      <Recorte
                        data-pedra-animada={quadro + 1}
                        viewBox={`${quadro * JEITO_PEDRAS.quadro} 0 ${JEITO_PEDRAS.quadro} ${JEITO_PEDRAS.quadro}`}
                        x={x}
                        y={y}
                        lado={LADO}
                      />
                    ) : (
                      <Recorte
                        data-pedra-espremida
                        viewBox={`0 0 ${JEITO_PEDRAS.imagem.largura} ${JEITO_PEDRAS.imagem.altura}`}
                        x={x}
                        y={y}
                        lado={LADO}
                      />
                    )}
                    {p.mostrarCaixa && <CaixaDaPedra caixa={p.caixa} x={x} y={y} lado={LADO} />}
                  </g>
                )
              })}
              <Texto
                x={JOGO.x + JOGO.w / 2}
                y={JOGO.y + JOGO.h - 14}
                textAnchor="middle"
                tamanho={palco.estreito ? 16 : 14}
                className="fill-scene-ink-soft"
              >
                {`cada pedra: ${Math.round(LADO / ESCALA_DO_JOGO)} por ${Math.round(LADO / ESCALA_DO_JOGO)}`}
              </Texto>
            </g>
          </>
        )
      }}
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DAS_PEDRAS = {
  nascer: (s: JeitoPedrasNascer) => `Nascer a cada ${jeitoPedrasSegundos(s)}`,
  tempo: 'Deixar passar 6 segundos',
  animar: 'Animar logo depois de criar',
  tirar: 'Tirar a animação',
  medida: 'Caixa medida no desenho',
  cheia: 'Caixa de 100%',
  caixa: 'Mostrar caixa',
  esconder: 'Esconder caixa',
  qps: 'Velocidade da animação (quadros por segundo)',
} as const

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoPedrasAnimadasControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const p = state.jeitoPedrasAnimadas
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {JEITO_PEDRAS_NASCER.map((segundos) => (
          <SceneButton
            key={segundos}
            tom={p.nascer === segundos ? 'ligado' : 'ferramenta'}
            aria-pressed={p.nascer === segundos}
            onClick={() => dispatch({ type: 'jeito-pedras-nascer', segundos })}
          >
            {BOTOES_DAS_PEDRAS.nascer(segundos)}
          </SceneButton>
        ))}
        <SceneButton tom="gesto" onClick={() => dispatch({ type: 'jeito-pedras-tempo' })}>
          {BOTOES_DAS_PEDRAS.tempo}
        </SceneButton>
      </div>
      <div className="flex flex-wrap gap-2">
        <SceneButton
          tom={p.animar ? 'ligado' : 'ferramenta'}
          aria-pressed={p.animar}
          onClick={() => dispatch({ type: 'jeito-pedras-animar', on: !p.animar })}
        >
          {p.animar ? BOTOES_DAS_PEDRAS.tirar : BOTOES_DAS_PEDRAS.animar}
        </SceneButton>
        <SceneButton
          tom={p.mostrarCaixa ? 'ligado' : 'ferramenta'}
          aria-pressed={p.mostrarCaixa}
          onClick={() => dispatch({ type: 'jeito-pedras-mostrar-caixa', on: !p.mostrarCaixa })}
        >
          {p.mostrarCaixa ? BOTOES_DAS_PEDRAS.esconder : BOTOES_DAS_PEDRAS.caixa}
        </SceneButton>
        {(['medida', 'cheia'] as const).map((caixa) => (
          <SceneButton
            key={caixa}
            tom={p.caixa === caixa ? 'ligado' : 'ferramenta'}
            aria-pressed={p.caixa === caixa}
            onClick={() => dispatch({ type: 'jeito-pedras-caixa', caixa })}
          >
            {BOTOES_DAS_PEDRAS[caixa]}
          </SceneButton>
        ))}
      </div>
      <Escolha<JeitoPedrasQps>
        label={BOTOES_DAS_PEDRAS.qps}
        valor={p.qps}
        opcoes={JEITO_PEDRAS_QPS.map((qps) => ({ id: qps, label: String(qps) }))}
        onChange={(qps) => dispatch({ type: 'jeito-pedras-qps', qps })}
      />
    </div>
  )
}
