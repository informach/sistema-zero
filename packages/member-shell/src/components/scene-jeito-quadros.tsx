'use client'

import {
  JEITO_QUADROS_DESLIZE,
  JEITO_QUADROS_FPS,
  type JeitoQuadro2,
  type JeitoQuadrosFps,
  jeitoQuadrosDuracao,
  jeitoQuadrosMexe,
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
import { FolhaDaNave } from './scene-folha-da-nave'

/**
 * ⭐ O palco dos quadros da animação (`jeito-quadros`, Aula 3 de O Jogo do Meu Jeito, 29/11/2026),
 * no enquadramento comum de 560 × 300, como o Pinta: à esquerda a faixa Spritesheet com o quadro 1 e
 * o quadro 2 (cada um no papel de 32 × 32), à direita a Prévia grande com o quadro que está na tela.
 *
 * O desenho é a nave do Pinta (`FolhaDaNave`, a mesma da folha de quadros da Aula 6): o quadro 1 é a
 * nave com o fogo curto; o quadro 2 é o quadro 1 de novo (`igual`), a nave com o fogo comprido
 * (`fogo`) ou a nave com o fogo comprido dois quadradinhos para o lado (`corpo`).
 *
 * ⚠️ A Prévia troca os quadros no palco (um intervalo no navegador): o motor só guarda a chave e a
 * velocidade, e no servidor (e no `renderToStaticMarkup`) o quadro na tela é o primeiro. Com "menos
 * movimento", a troca continua mais devagar (um quarto da velocidade), mantendo a diferença entre
 * as velocidades, que é o que a aula compara.
 * ⚠️ Nenhuma figura do elenco (`papeis: []` no core): o desenho é o que a criança faz no Pinta.
 */

const ESCALA_FAIXA = 3
const FAIXA = { x: 20, y: 70, vao: 18 } as const
const LADO = 32
const PREVIA = { x: 252, y: 10, w: 296, h: 280, escala: 6.4 } as const
const NAVE_NA_PREVIA = {
  x: PREVIA.x + (PREVIA.w - LADO * PREVIA.escala) / 2,
  y: PREVIA.y + 44,
} as const

/** O quadro que a Prévia mostra agora (0 ou 1), trocando `fps` vezes por segundo enquanto toca. */
function useQuadroNaPrevia(tocando: boolean, fps: JeitoQuadrosFps): number {
  const [quadro, setQuadro] = useState(0)
  useEffect(() => {
    setQuadro(0)
    if (!tocando) return
    const menos = menosMovimentoAgora()
    const intervalo = jeitoQuadrosDuracao(fps) * (menos ? 4 : 1)
    const id = window.setInterval(() => setQuadro((q) => (q + 1) % 2), intervalo)
    return () => window.clearInterval(id)
  }, [tocando, fps])
  return tocando ? quadro : 0
}

/**
 * A nave de um quadro, no retângulo dado: o recorte da `FolhaDaNave` (o quadro 1 da folha, ou o 2 do
 * fogo comprido) e, no caso `corpo`, a nave inteira deslocada para o lado.
 */
function NaveDoQuadro({
  qual,
  quadro2,
  x,
  y,
  lado,
}: {
  qual: 1 | 2
  quadro2: JeitoQuadro2
  x: number
  y: number
  lado: number
}) {
  const fogoComprido = qual === 2 && quadro2 !== 'igual'
  const deslize = qual === 2 && quadro2 === 'corpo' ? JEITO_QUADROS_DESLIZE : 0
  return (
    <svg
      data-nave-do-quadro={qual}
      data-deslize={deslize}
      x={x}
      y={y}
      width={lado}
      height={lado}
      viewBox={`${fogoComprido ? LADO : 0} 0 ${LADO} ${LADO}`}
      shapeRendering="crispEdges"
      overflow="hidden"
    >
      <g transform={deslize ? `translate(${deslize} 0)` : undefined}>
        <FolhaDaNave fundo={false} />
      </g>
    </svg>
  )
}

/** O papel de um quadro: o fundo e a grade fina dos quadradinhos. */
function Papel({ x, y, lado }: { x: number; y: number; lado: number }) {
  const passo = lado / LADO
  const linhas = Array.from({ length: LADO - 1 }, (_, i) => (i + 1) * passo)
  return (
    <>
      <rect x={x} y={y} width={lado} height={lado} className="fill-scene-card" />
      <path
        className="stroke-scene-card-line"
        strokeWidth={0.6}
        fill="none"
        d={linhas.map((d) => `M${x + d} ${y}V${y + lado}M${x} ${y + d}H${x + lado}`).join('')}
      />
    </>
  )
}

/**
 * O que o palco mostra, para quem não vê o desenho. ⚠️ Sem o número do quadro que está na Prévia: a
 * descrição mora dentro do `aria-live` do quiz, e o leitor de tela anunciaria cada troca de quadro.
 */
function descricaoDoPalco(q: SceneState['jeitoQuadros']): string {
  const quadro2 =
    q.quadro2 === 'igual'
      ? 'O quadro 2 é uma cópia do quadro 1.'
      : q.quadro2 === 'fogo'
        ? 'O quadro 2 tem o mesmo corpo da nave e o fogo mais comprido.'
        : `O quadro 2 tem o fogo mais comprido e a nave inteira ${JEITO_QUADROS_DESLIZE} quadradinhos mais para o lado.`
  const previa = q.tocando
    ? ` A Prévia toca ${q.fps} quadros por segundo, trocando o quadro 1 e o quadro 2.`
    : ' A Prévia está parada no quadro 1.'
  return `${quadro2}${previa}`
}

export function JeitoQuadrosStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const actors = sceneNativeCast('jeito-quadros', cast)
  const mundo = useSceneCenario(actors, 'jeito-quadros')
  const q = state.jeitoQuadros
  const quadro = useQuadroNaPrevia(q.tocando, q.fps)
  const ladoFaixa = LADO * ESCALA_FAIXA
  const ladoPrevia = LADO * PREVIA.escala
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="Os quadros da animação"
      descricao={descricaoDoPalco(q)}
    >
      {(palco) => (
        <>
          <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
          {/* A faixa Spritesheet: o quadro 1 e o quadro 2, com o da Prévia marcado. */}
          <g data-faixa-spritesheet data-quadro2={q.quadro2}>
            <rect
              x={FAIXA.x - 8}
              y={10}
              width={ladoFaixa * 2 + FAIXA.vao + 16}
              height={280}
              rx={10}
              className="fill-scene-card stroke-scene-line"
            />
            <Texto
              x={FAIXA.x}
              y={36}
              tamanho={palco.estreito ? 18 : 15}
              fontWeight="700"
              className="fill-scene-ink"
            >
              Spritesheet: voando
            </Texto>
            {([1, 2] as const).map((qual) => {
              const x = FAIXA.x + (qual - 1) * (ladoFaixa + FAIXA.vao)
              const naPrevia = q.tocando && quadro + 1 === qual
              return (
                <g key={qual} data-quadro-da-faixa={qual}>
                  <Papel x={x} y={FAIXA.y} lado={ladoFaixa} />
                  <NaveDoQuadro
                    qual={qual}
                    quadro2={q.quadro2}
                    x={x}
                    y={FAIXA.y}
                    lado={ladoFaixa}
                  />
                  <rect
                    x={x}
                    y={FAIXA.y}
                    width={ladoFaixa}
                    height={ladoFaixa}
                    fill="none"
                    className={naPrevia ? 'stroke-scene-b' : 'stroke-scene-line'}
                    strokeWidth={naPrevia ? 3.5 : 1.5}
                  />
                  <Texto
                    x={x + ladoFaixa / 2}
                    y={FAIXA.y + ladoFaixa + 24}
                    textAnchor="middle"
                    tamanho={palco.estreito ? 17 : 14}
                    fontWeight="700"
                    className="fill-scene-ink"
                  >
                    {`quadro ${qual}`}
                  </Texto>
                </g>
              )
            })}
          </g>
          {/* A Prévia: o quadro na tela, grande. */}
          <g
            data-previa={q.tocando ? 'tocando' : 'parada'}
            data-quadro-na-previa={quadro + 1}
            data-fps={q.fps}
            data-mexe={jeitoQuadrosMexe(q) ? '' : undefined}
          >
            <rect
              x={PREVIA.x}
              y={PREVIA.y}
              width={PREVIA.w}
              height={PREVIA.h}
              rx={12}
              className="fill-scene-card stroke-scene-line"
            />
            <Texto
              x={PREVIA.x + 12}
              y={PREVIA.y + 26}
              tamanho={palco.estreito ? 18 : 15}
              fontWeight="700"
              className="fill-scene-ink"
            >
              Prévia
            </Texto>
            <Texto
              x={PREVIA.x + PREVIA.w - 12}
              y={PREVIA.y + 26}
              textAnchor="end"
              tamanho={palco.estreito ? 16 : 14}
              className="fill-scene-ink-soft"
            >
              {q.tocando
                ? palco.estreito
                  ? `${q.fps} por segundo`
                  : `tocando: ${q.fps} por segundo`
                : 'parada'}
            </Texto>
            <NaveDoQuadro
              qual={quadro === 1 ? 2 : 1}
              quadro2={q.quadro2}
              x={NAVE_NA_PREVIA.x}
              y={NAVE_NA_PREVIA.y}
              lado={ladoPrevia}
            />
            <rect
              x={NAVE_NA_PREVIA.x}
              y={NAVE_NA_PREVIA.y}
              width={ladoPrevia}
              height={ladoPrevia}
              fill="none"
              className="stroke-scene-ink-soft"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          </g>
        </>
      )}
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DOS_QUADROS = {
  quadro2: { igual: 'Quadros iguais', fogo: 'Mudar só o fogo', corpo: 'Mudar a nave inteira' },
  tocar: 'Tocar a Prévia',
  parar: 'Parar a Prévia',
  fps: 'Velocidade da Prévia (quadros por segundo)',
} as const

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoQuadrosControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const q = state.jeitoQuadros
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {(['igual', 'fogo', 'corpo'] as const).map((quadro2) => (
          <SceneButton
            key={quadro2}
            tom={q.quadro2 === quadro2 ? 'ligado' : 'ferramenta'}
            aria-pressed={q.quadro2 === quadro2}
            onClick={() => dispatch({ type: 'jeito-quadros-quadro2', quadro2 })}
          >
            {BOTOES_DOS_QUADROS.quadro2[quadro2]}
          </SceneButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <SceneButton
          tom={q.tocando ? 'ligado' : 'gesto'}
          aria-pressed={q.tocando}
          onClick={() => dispatch({ type: 'jeito-quadros-tocar', on: !q.tocando })}
        >
          {q.tocando ? BOTOES_DOS_QUADROS.parar : BOTOES_DOS_QUADROS.tocar}
        </SceneButton>
      </div>
      <Escolha<JeitoQuadrosFps>
        label={BOTOES_DOS_QUADROS.fps}
        valor={q.fps}
        opcoes={JEITO_QUADROS_FPS.map((fps) => ({ id: fps, label: String(fps) }))}
        onChange={(fps) => dispatch({ type: 'jeito-quadros-fps', fps })}
      />
    </div>
  )
}
