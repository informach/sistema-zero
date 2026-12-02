'use client'

import {
  JEITO_PIXEL,
  type JeitoPixelCasa,
  jeitoPixelBorda,
  jeitoPixelEspelhada,
  jeitoPixelMedida,
  jeitoPixelPintadas,
  jeitoPixelTinta,
  type SceneAction,
  type SceneCast,
  type SceneState,
  sceneNativeCast,
} from '@sistemazero/core/learning/scene'
import { SceneButton } from './exploration-stage'
import { FundoDoCenario } from './scene-arte'
import { SceneCanvas, Texto, usePalco } from './scene-canvas'
import { useSceneCenario } from './scene-cenario-context'
import { FolhaDaNave } from './scene-folha-da-nave'
import { useQuebra } from './scene-jeito-partida'

/**
 * ⭐ O palco da grade de pixels (`jeito-pixel-grade`, Aula 2 de O Jogo do Meu Jeito, 29/11/2026), no
 * enquadramento comum de 560 × 300, com três quadros lado a lado, um por fato da aula:
 * - "Espelho lado a lado": a grade de 16 × 16 do Pinta, com a guia clarinha da nave, a linha do meio
 *   (só com o espelho ligado) e o traço da asa pintado de um lado ou dos dois;
 * - "Balde de tinta": a grade de 10 × 10 com a forma de borda quadrada, o buraco (marcado com um
 *   tracejado quando aberto) e a tinta do balde, só dentro ou escapada para fora;
 * - "Tamanho da nave": a nave do Pinta (o quadro 1 da folha `FolhaDaNave`) no tamanho do desenho
 *   (32 × 32) ou no do jogo (56 × 64), esticada como o Estúdio estica, com a grade dos quadradinhos
 *   por cima: ampliada, cada quadradinho vira um bloquinho maior.
 *
 * ⚠️ Nenhuma figura do elenco (`papeis: []` no core): o desenho é o que a criança faz no Pinta.
 */

/** Os três quadros do palco, em unidades do palco. */
const ESPELHO = { x: 12, y: 10, w: 184, h: 280, grade: { x: 24, y: 76, casa: 10 } } as const
const BALDE = { x: 204, y: 10, w: 160, h: 280, grade: { x: 214, y: 86, casa: 14 } } as const
const NAVE = { x: 372, y: 10, w: 176, h: 280, escala: 2.8, topo: 62 } as const
/**
 * No estreito (a letra do piso, ~21 unidades) os títulos dos quadros vão em duas linhas e o tamanho
 * da nave também ("no jogo:" e "56 por 64"): a nave desce e encolhe um pouco para caber entre eles.
 */
const NAVE_ESTREITA = { escala: 2.3, topo: 74 } as const

/** A guia clarinha da nave na grade do espelho (a metade esquerda; a direita é o espelho dela). */
const GUIA: readonly JeitoPixelCasa[] = [
  [7, 1],
  [6, 2],
  [6, 3],
  [5, 4],
  [5, 5],
  [5, 6],
  [5, 7],
  [5, 8],
  [1, 9],
  [1, 10],
  [1, 11],
  [2, 12],
  [3, 12],
  [4, 12],
  [5, 12],
  [5, 13],
  [6, 13],
  [7, 13],
]

const quadrado = (x: number, y: number, lado: number) => `M${x} ${y}h${lado}v${lado}h${-lado}Z`

/** O que o palco mostra, para quem não vê o desenho. */
function descricaoDoPalco(p: SceneState['jeitoPixelGrade']): string {
  const espelho = p.espelho
    ? 'Na grade do espelho, a linha do meio aparece.'
    : 'Na grade do espelho, o espelho está desligado.'
  const asa = !p.asa.esquerda
    ? ' Nenhum quadradinho pintado.'
    : p.asa.direita
      ? ' Três quadradinhos pintados na asa esquerda e três na direita.'
      : ' Três quadradinhos pintados na asa esquerda.'
  const forma = p.buraco
    ? ' A forma do balde tem um buraco na borda.'
    : ' A forma do balde tem a borda fechada.'
  const tinta =
    p.tinta === 'nenhuma'
      ? ''
      : p.tinta === 'dentro'
        ? ' A tinta pinta o lado de dentro da forma.'
        : ' A tinta pinta o lado de dentro e o lado de fora da forma.'
  const { largura, altura } = jeitoPixelMedida(p.tamanho)
  return `${espelho}${asa}${forma}${tinta} A nave está em ${largura} por ${altura}.`
}

/** Um quadro do palco: o papel do Pinta com o nome em cima. */
function Quadro({
  x,
  y,
  w,
  h,
  titulo,
}: {
  x: number
  y: number
  w: number
  h: number
  titulo: string
}) {
  const palco = usePalco()
  const quebra = useQuebra()
  const tamanho = palco.estreito ? 18 : 15
  const linhas = palco.estreito ? quebra(titulo, w - 16, tamanho) : [titulo]
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        className="fill-scene-card stroke-scene-line"
      />
      {linhas.map((linha, i) => (
        <Texto
          key={linha}
          x={x + 8}
          y={y + 26 + i * palco.letra(tamanho) * 1.05}
          tamanho={tamanho}
          fontWeight="700"
          className="fill-scene-ink"
        >
          {linha}
        </Texto>
      ))}
    </>
  )
}

/** A grade fina de `lado` × `lado` quadradinhos de `casa` unidades. */
function Grade({ x, y, lado, casa }: { x: number; y: number; lado: number; casa: number }) {
  const linhas = Array.from({ length: lado + 1 }, (_, i) => i * casa)
  const total = lado * casa
  return (
    <path
      className="stroke-scene-line"
      strokeWidth={0.75}
      fill="none"
      d={linhas.map((d) => `M${x + d} ${y}V${y + total}M${x} ${y + d}H${x + total}`).join('')}
    />
  )
}

function GradeDoEspelho({ p }: { p: SceneState['jeitoPixelGrade'] }) {
  const { x, y, casa } = ESPELHO.grade
  const lado = JEITO_PIXEL.papel
  const guia = [...GUIA, ...GUIA.map(([gx, gy]) => [jeitoPixelEspelhada(gx), gy] as const)]
  return (
    <g data-grade-do-espelho data-espelho={p.espelho ? 'ligado' : 'desligado'}>
      <rect x={x} y={y} width={lado * casa} height={lado * casa} className="fill-scene-card" />
      <path
        className="fill-scene-line"
        fillOpacity={0.45}
        d={guia.map(([gx, gy]) => quadrado(x + gx * casa, y + gy * casa, casa)).join('')}
      />
      {jeitoPixelPintadas(p.asa).map(({ casa: [cx, cy], lado: qual }) => (
        <rect
          key={`${qual}-${cx}`}
          data-casa-pintada={`${cx},${cy}`}
          data-lado={qual}
          x={x + cx * casa}
          y={y + cy * casa}
          width={casa}
          height={casa}
          className="fill-scene-ink"
        />
      ))}
      <Grade x={x} y={y} lado={lado} casa={casa} />
      {p.espelho && (
        <line
          data-linha-do-meio
          x1={x + (lado / 2) * casa}
          x2={x + (lado / 2) * casa}
          y1={y - 6}
          y2={y + lado * casa + 6}
          className="stroke-scene-a"
          strokeWidth={2.5}
          strokeDasharray="6 4"
        />
      )}
    </g>
  )
}

function FormaDoBalde({ p }: { p: SceneState['jeitoPixelGrade'] }) {
  const { x, y, casa } = BALDE.grade
  const lado = JEITO_PIXEL.balde
  const tinta = p.tinta === 'nenhuma' ? [] : jeitoPixelTinta(p.buraco)
  const [bx, by] = JEITO_PIXEL.buraco
  const [cx, cy] = JEITO_PIXEL.clique
  return (
    <g data-forma-do-balde data-borda={p.buraco ? 'aberta' : 'fechada'} data-tinta={p.tinta}>
      <rect x={x} y={y} width={lado * casa} height={lado * casa} className="fill-scene-card" />
      <path
        data-casas-com-tinta={tinta.length}
        className="fill-scene-b"
        fillOpacity={0.75}
        d={tinta.map(([tx, ty]) => quadrado(x + tx * casa, y + ty * casa, casa)).join('')}
      />
      <path
        className="fill-scene-ink"
        d={jeitoPixelBorda(p.buraco)
          .map(([fx, fy]) => quadrado(x + fx * casa, y + fy * casa, casa))
          .join('')}
      />
      <Grade x={x} y={y} lado={lado} casa={casa} />
      {p.buraco && (
        <rect
          data-buraco
          x={x + bx * casa + 1.5}
          y={y + by * casa + 1.5}
          width={casa - 3}
          height={casa - 3}
          fill="none"
          className="stroke-scene-alert"
          strokeWidth={2.5}
          strokeDasharray="3 2"
        />
      )}
      {/* Onde o balde é usado: um quadradinho de dentro da forma. */}
      <circle
        data-clique-do-balde
        cx={x + (cx + 0.5) * casa}
        cy={y + (cy + 0.5) * casa}
        r={casa * 0.22}
        className="fill-scene-ink-soft"
      />
    </g>
  )
}

function NaveNoTamanho({ p }: { p: SceneState['jeitoPixelGrade'] }) {
  const palco = usePalco()
  const { escala, topo } = palco.estreito ? NAVE_ESTREITA : NAVE
  const { largura, altura } = jeitoPixelMedida(p.tamanho)
  const w = largura * escala
  const h = altura * escala
  const x = NAVE.x + (NAVE.w - w) / 2
  const y = topo
  const onde = p.tamanho === 'jogo' ? 'no jogo' : 'no desenho'
  const medida = palco.estreito
    ? [`${onde}:`, `${largura} por ${altura}`]
    : [`${onde}: ${largura} por ${altura}`]
  const entreLinhas = palco.letra(17) * 1.05
  const colunas = JEITO_PIXEL.desenho.largura
  const linhas = JEITO_PIXEL.desenho.altura
  // A grade dos quadradinhos do desenho, esticada junto com a nave: cada um vira um bloquinho.
  const grade = [
    ...Array.from({ length: colunas + 1 }, (_, i) => `M${x + (i * w) / colunas} ${y}v${h}`),
    ...Array.from({ length: linhas + 1 }, (_, i) => `M${x} ${y + (i * h) / linhas}h${w}`),
  ].join('')
  return (
    <g data-nave-no-tamanho={`${largura}x${altura}`} data-tamanho={p.tamanho}>
      <svg
        x={x}
        y={y}
        width={w}
        height={h}
        viewBox={`0 0 ${JEITO_PIXEL.desenho.largura} ${JEITO_PIXEL.desenho.altura}`}
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        overflow="hidden"
      >
        <FolhaDaNave fundo={false} />
      </svg>
      <path d={grade} className="stroke-scene-line" strokeWidth={0.5} fill="none" opacity={0.6} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="none"
        className="stroke-scene-ink-soft"
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      {medida.map((linha, i) => (
        <Texto
          key={linha}
          x={NAVE.x + NAVE.w / 2}
          y={NAVE.y + NAVE.h - 14 - (medida.length - 1 - i) * entreLinhas}
          textAnchor="middle"
          tamanho={palco.estreito ? 17 : 14}
          className="fill-scene-ink-soft"
        >
          {linha}
        </Texto>
      ))}
    </g>
  )
}

export function JeitoPixelGradeStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const actors = sceneNativeCast('jeito-pixel-grade', cast)
  const mundo = useSceneCenario(actors, 'jeito-pixel-grade')
  const p = state.jeitoPixelGrade
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="A grade de pixels"
      descricao={descricaoDoPalco(p)}
    >
      <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
      <Quadro {...ESPELHO} titulo="Espelho lado a lado" />
      <GradeDoEspelho p={p} />
      <Quadro {...BALDE} titulo="Balde de tinta" />
      <FormaDoBalde p={p} />
      <Quadro {...NAVE} titulo="Tamanho da nave" />
      <NaveNoTamanho p={p} />
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DA_GRADE = {
  espelho: 'Espelho lado a lado',
  pintar: 'Pintar a asa',
  limpar: 'Limpar a grade',
  abrir: 'Abrir um buraco na borda',
  fechar: 'Fechar o buraco',
  balde: 'Balde de tinta',
  desenho: 'Tamanho do desenho',
  jogo: 'Tamanho do jogo',
} as const

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoPixelGradeControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const p = state.jeitoPixelGrade
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <SceneButton
          tom={p.espelho ? 'ligado' : 'ferramenta'}
          aria-pressed={p.espelho}
          onClick={() => dispatch({ type: 'jeito-pixel-espelho', on: !p.espelho })}
        >
          {BOTOES_DA_GRADE.espelho}
        </SceneButton>
        <SceneButton tom="gesto" onClick={() => dispatch({ type: 'jeito-pixel-pintar' })}>
          {BOTOES_DA_GRADE.pintar}
        </SceneButton>
        <SceneButton
          fechado={!p.asa.esquerda}
          onClick={() => dispatch({ type: 'jeito-pixel-limpar' })}
        >
          {BOTOES_DA_GRADE.limpar}
        </SceneButton>
      </div>
      <div className="flex flex-wrap gap-2">
        <SceneButton
          tom={p.buraco ? 'ligado' : 'ferramenta'}
          aria-pressed={p.buraco}
          onClick={() => dispatch({ type: 'jeito-pixel-borda', buraco: !p.buraco })}
        >
          {p.buraco ? BOTOES_DA_GRADE.fechar : BOTOES_DA_GRADE.abrir}
        </SceneButton>
        <SceneButton
          tom="gesto"
          fechado={p.tinta !== 'nenhuma'}
          onClick={() => dispatch({ type: 'jeito-pixel-balde' })}
        >
          {BOTOES_DA_GRADE.balde}
        </SceneButton>
      </div>
      <div className="flex flex-wrap gap-2">
        {(['desenho', 'jogo'] as const).map((tamanho) => (
          <SceneButton
            key={tamanho}
            tom={p.tamanho === tamanho ? 'ligado' : 'ferramenta'}
            aria-pressed={p.tamanho === tamanho}
            onClick={() => dispatch({ type: 'jeito-pixel-tamanho', tamanho })}
          >
            {BOTOES_DA_GRADE[tamanho]}
          </SceneButton>
        ))}
      </div>
    </div>
  )
}
