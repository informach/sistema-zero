'use client'

import {
  JEITO_CAMADAS_FORMAS,
  JEITO_CAMADAS_MUDANCAS,
  JEITO_CAMADAS_NOME,
  JEITO_CAMADAS_NOME_DA_MUDANCA,
  type JeitoCamadasForma,
  type JeitoCamadasMudanca,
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
 * ⭐ O palco das camadas e do quadro 2 da pedra (`jeito-camadas`, Aula 5 de O Jogo do Meu Jeito,
 * 29/11/2026), no enquadramento comum de 560 × 300.
 *
 * À esquerda, a Prévia do Pinta: o desenho da pedra (a pedra, as crateras e a chama), empilhado na
 * ordem da lista Camadas (a forma do alto da lista é desenhada por ÚLTIMO, na frente). Com a Prévia
 * tocando, o quadro 1 e o quadro 2 se revezam. À direita, o painel Camadas (a forma escolhida em
 * destaque) e a faixa Spritesheet com os dois quadros.
 *
 * ⚠️ As três formas se encostam (a chama entra um pouco na pedra e a cratera de cima encosta na
 * ponta de baixo da chama): é o que faz toda troca de ordem aparecer no desenho, como o motor conta.
 * ⚠️ A pedra e a chama são o desenho da criança, e não figuras do elenco (`papeis: []` no core).
 * ⚠️ A Prévia troca os quadros no palco (um intervalo no navegador): o motor só guarda a chave, e no
 * servidor (e no `renderToStaticMarkup`) o quadro na tela é o primeiro.
 */

const PREVIA = { x: 16, y: 14, w: 284, h: 272 } as const
const ESCALA = 3.5
const DESENHO = {
  x: PREVIA.x + (PREVIA.w - 64 * ESCALA) / 2,
  y: PREVIA.y + 44,
} as const
const CAMADAS = { x: 316, y: 14, w: 228, linha: 34 } as const
const FITA = { x: 316, y: 176, lado: 76 } as const
/** Trocas por segundo na Prévia (a do Pinta da aula). */
const QPS = 4

const PEDRA = 'M14 42Q13 28 28 26Q44 24 50 36Q56 52 40 57Q24 61 17 52Q12 47 14 42Z'
const chama = (pontas: number) =>
  `M22 32L19 ${14 - pontas}L27 22L32 ${8 - pontas}L37 22L45 ${14 - pontas}L42 32Q32 36 22 32Z`
const CRATERAS = [
  { cx: 30, cy: 31, r: 3.5 },
  { cx: 23, cy: 45, r: 4 },
  { cx: 39, cy: 49, r: 3 },
] as const

type Camadas = SceneState['jeitoCamadas']

/** Uma forma do desenho num quadro (o quadro 2 aplica a mudança escolhida). */
function Forma({ forma, quadro2 }: { forma: JeitoCamadasForma; quadro2: boolean }) {
  if (forma === 'pedra')
    return (
      <path
        data-forma="pedra"
        className="fill-scene-rock stroke-scene-rock-dark"
        d={PEDRA}
        strokeWidth={1.2}
      />
    )
  if (forma === 'chama')
    return <path data-forma="chama" className="fill-scene-flame" d={chama(quadro2 ? 4 : 0)} />
  return (
    <g data-forma="crateras" className="fill-scene-rock-dark">
      {CRATERAS.map((c) => (
        <circle key={`${c.cx}-${c.cy}`} cx={c.cx + (quadro2 ? 2 : 0)} cy={c.cy} r={c.r} />
      ))}
    </g>
  )
}

/** O desenho inteiro num quadro, da forma do FIM da lista (desenhada primeiro) à do alto. */
export function DesenhoDaPedra({
  f,
  quadro,
}: {
  f: Pick<Camadas, 'ordem' | 'quadro2'>
  quadro: 0 | 1
}) {
  const no2 = quadro === 1 && f.quadro2 !== 'nada'
  const detalhes = no2 && f.quadro2 === 'detalhes'
  const desce = no2 && f.quadro2 === 'inteira' ? 5 : 0
  return (
    <g transform={desce ? `translate(0 ${desce})` : undefined} data-quadro={quadro + 1}>
      {[...f.ordem].reverse().map((forma) => (
        <Forma key={forma} forma={forma} quadro2={detalhes} />
      ))}
    </g>
  )
}

/** O quadro que a Prévia mostra agora, trocando enquanto ela toca. */
function useQuadroDaPrevia(tocando: boolean): 0 | 1 {
  const [quadro, setQuadro] = useState<0 | 1>(0)
  useEffect(() => {
    setQuadro(0)
    if (!tocando) return
    // Menos movimento: a troca continua (é o que a aula mostra), no máximo duas vezes por segundo.
    const menos = menosMovimentoAgora()
    const id = window.setInterval(
      () => setQuadro((q) => (q === 0 ? 1 : 0)),
      1000 / (menos ? Math.min(QPS, 2) : QPS),
    )
    return () => window.clearInterval(id)
  }, [tocando])
  return tocando ? quadro : 0
}

/** O que o palco mostra, para quem não vê o desenho. */
/**
 * ⚠️ Sem o número do quadro que está na Prévia: a descrição mora dentro do `aria-live` do quiz, e o
 * leitor de tela anunciaria cada troca de quadro.
 */
function descricaoDoPalco(f: Camadas): string {
  const lista = `Na lista Camadas, de cima para baixo: ${f.ordem.map((x) => JEITO_CAMADAS_NOME[x]).join(', ')}.`
  const chamaNaFrente =
    f.ordem.indexOf('chama') < f.ordem.indexOf('pedra')
      ? ' A chama aparece na frente da pedra, cobrindo um pedaço da pedra.'
      : ' A pedra cobre a ponta de baixo da chama.'
  const previa = !f.previa
    ? ' A Prévia está parada no quadro 1.'
    : f.quadro2 === 'nada'
      ? ' A Prévia está tocando, mas os dois quadros são iguais.'
      : f.quadro2 === 'detalhes'
        ? ' A Prévia está tocando: a pedra fica no lugar, e as crateras e as pontas das chamas mexem.'
        : ' A Prévia está tocando: a pedra inteira pula para cima e para baixo.'
  return `${lista}${chamaNaFrente}${previa}`
}

export function JeitoCamadasStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const actors = sceneNativeCast('jeito-camadas', cast)
  const mundo = useSceneCenario(actors, 'jeito-camadas')
  const f = state.jeitoCamadas
  const quadro = useQuadroDaPrevia(f.previa)
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="A pedra com chamas e crateras"
      descricao={descricaoDoPalco(f)}
    >
      {(palco) => (
        <>
          <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
          {/* A Prévia. */}
          <g
            data-previa={f.previa ? 'tocando' : 'parada'}
            data-quadro-na-previa={quadro + 1}
            data-camadas-ordem={f.ordem.join(',')}
            data-quadro2={f.quadro2}
          >
            <rect
              x={PREVIA.x}
              y={PREVIA.y}
              width={PREVIA.w}
              height={PREVIA.h}
              rx={10}
              className="fill-scene-card stroke-scene-card-line"
              strokeWidth={2}
            />
            <Texto
              x={PREVIA.x + 12}
              y={PREVIA.y + 26}
              tamanho={18}
              fontWeight="700"
              className="fill-scene-ink"
            >
              Prévia
            </Texto>
            <Texto
              x={PREVIA.x + PREVIA.w - 12}
              y={PREVIA.y + 26}
              textAnchor="end"
              tamanho={16}
              className="fill-scene-ink-soft"
            >
              {f.previa
                ? palco.estreito
                  ? 'tocando'
                  : `tocando · quadro ${quadro + 1}`
                : 'parada'}
            </Texto>
            <g transform={`translate(${DESENHO.x} ${DESENHO.y}) scale(${ESCALA})`}>
              <rect
                width={64}
                height={64}
                fill="none"
                className="stroke-scene-ink-soft"
                strokeWidth={0.4}
                strokeDasharray="1.5 1.5"
              />
              <DesenhoDaPedra f={f} quadro={quadro} />
            </g>
          </g>
          {/* O painel Camadas: a lista, de cima para baixo. */}
          <g data-painel-camadas>
            <rect
              x={CAMADAS.x}
              y={CAMADAS.y}
              width={CAMADAS.w}
              height={36 + CAMADAS.linha * f.ordem.length + 8}
              rx={10}
              className="fill-scene-card stroke-scene-card-line"
              strokeWidth={2}
            />
            <Texto
              x={CAMADAS.x + 12}
              y={CAMADAS.y + 26}
              tamanho={18}
              fontWeight="700"
              className="fill-scene-ink"
            >
              Camadas
            </Texto>
            {f.ordem.map((forma, i) => {
              const y = CAMADAS.y + 36 + i * CAMADAS.linha
              const escolhida = f.escolhida === forma
              return (
                <g
                  key={forma}
                  data-camada={forma}
                  data-lugar={i + 1}
                  data-escolhida={escolhida || undefined}
                >
                  <rect
                    x={CAMADAS.x + 8}
                    y={y}
                    width={CAMADAS.w - 16}
                    height={CAMADAS.linha - 4}
                    rx={6}
                    className={
                      escolhida ? 'fill-scene-b-wash stroke-scene-b' : 'fill-none stroke-scene-line'
                    }
                    strokeWidth={escolhida ? 2.5 : 1}
                  />
                  <g transform={`translate(${CAMADAS.x + 14} ${y + 1}) scale(0.44)`}>
                    <Forma forma={forma} quadro2={false} />
                  </g>
                  <Texto
                    x={CAMADAS.x + 50}
                    y={y + 21}
                    tamanho={16}
                    fontWeight={escolhida ? '700' : '400'}
                    className="fill-scene-ink"
                  >
                    {JEITO_CAMADAS_NOME[forma]}
                  </Texto>
                </g>
              )
            })}
          </g>
          {/* A faixa Spritesheet: os dois quadros. */}
          <g data-fita>
            <Texto
              x={FITA.x}
              y={FITA.y - 4}
              tamanho={16}
              fontWeight="700"
              className="fill-scene-ink"
            >
              Spritesheet
            </Texto>
            {([0, 1] as const).map((q) => {
              // No estreito, "quadro 1" e "quadro 2" na letra do piso encostavam: os dois quadros se afastam.
              const x = palco.estreito ? 322 + q * (FITA.lado + 46) : FITA.x + q * (FITA.lado + 22)
              const naTela = quadro === q
              return (
                <g key={q} data-quadro-da-fita={q + 1} data-na-tela={naTela || undefined}>
                  <rect
                    x={x}
                    y={FITA.y + 6}
                    width={FITA.lado}
                    height={FITA.lado}
                    rx={6}
                    className={
                      naTela
                        ? 'fill-scene-card stroke-scene-b'
                        : 'fill-scene-card stroke-scene-line'
                    }
                    strokeWidth={naTela ? 3 : 1.5}
                  />
                  <g transform={`translate(${x} ${FITA.y + 6}) scale(${FITA.lado / 64})`}>
                    <DesenhoDaPedra f={f} quadro={q} />
                  </g>
                  <Texto
                    x={x + FITA.lado / 2}
                    y={FITA.y + FITA.lado + 26}
                    textAnchor="middle"
                    tamanho={16}
                    className="fill-scene-ink"
                  >
                    {`quadro ${q + 1}`}
                  </Texto>
                </g>
              )
            })}
          </g>
        </>
      )}
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DAS_CAMADAS = {
  forma: 'Forma escolhida',
  frente: 'Trazer bem para a frente',
  fundo: 'Levar bem para o fundo',
  quadro2: 'No quadro 2',
  reproduzir: 'Reproduzir',
  parar: 'Parar a Prévia',
} as const

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoCamadasControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const f = state.jeitoCamadas
  return (
    <div className="flex flex-col gap-2">
      <Escolha<JeitoCamadasForma>
        label={BOTOES_DAS_CAMADAS.forma}
        valor={f.escolhida}
        opcoes={JEITO_CAMADAS_FORMAS.map((forma) => ({
          id: forma,
          label: JEITO_CAMADAS_NOME[forma],
        }))}
        onChange={(forma) => dispatch({ type: 'jeito-camadas-escolher', forma })}
      />
      <div className="flex flex-wrap gap-2">
        <SceneButton
          fechado={f.ordem[0] === f.escolhida}
          onClick={() => dispatch({ type: 'jeito-camadas-frente' })}
        >
          {BOTOES_DAS_CAMADAS.frente}
        </SceneButton>
        <SceneButton
          fechado={f.ordem[f.ordem.length - 1] === f.escolhida}
          onClick={() => dispatch({ type: 'jeito-camadas-fundo' })}
        >
          {BOTOES_DAS_CAMADAS.fundo}
        </SceneButton>
      </div>
      <Escolha<JeitoCamadasMudanca>
        label={BOTOES_DAS_CAMADAS.quadro2}
        valor={f.quadro2}
        opcoes={JEITO_CAMADAS_MUDANCAS.map((mudanca) => ({
          id: mudanca,
          label: JEITO_CAMADAS_NOME_DA_MUDANCA[mudanca],
        }))}
        onChange={(mudanca) => dispatch({ type: 'jeito-camadas-quadro2', mudanca })}
      />
      <SceneButton
        tom={f.previa ? 'ligado' : 'gesto'}
        aria-pressed={f.previa}
        onClick={() => dispatch({ type: 'jeito-camadas-previa', on: !f.previa })}
      >
        {f.previa ? BOTOES_DAS_CAMADAS.parar : BOTOES_DAS_CAMADAS.reproduzir}
      </SceneButton>
    </div>
  )
}
