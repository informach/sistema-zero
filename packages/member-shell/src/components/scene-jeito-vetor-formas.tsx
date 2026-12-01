'use client'

import {
  JEITO_VETOR,
  JEITO_VETOR_CONTORNOS,
  JEITO_VETOR_NOME_DA_COR,
  JEITO_VETOR_NUMEROS,
  JEITO_VETOR_PONTOS,
  JEITO_VETOR_PREENCHIMENTOS,
  JEITO_VETOR_TAMANHOS,
  type JeitoVetorContorno,
  type JeitoVetorPonto,
  type JeitoVetorPreenchimento,
  type JeitoVetorTamanho,
  jeitoVetorCaminho,
  jeitoVetorCurvasNaTela,
  jeitoVetorPonta,
  type SceneAction,
  type SceneCast,
  type SceneState,
  sceneNativeCast,
} from '@sistemazero/core/learning/scene'
import { useId } from 'react'
import { SceneButton } from './exploration-stage'
import { FundoDoCenario } from './scene-arte'
import { Escolha } from './scene-bench'
import { SceneCanvas, Texto, usePalco } from './scene-canvas'
import { useSceneCenario } from './scene-cenario-context'

/**
 * ⭐ O palco da pedra de vetor (`jeito-vetor-formas`, Aula 4 de O Jogo do Meu Jeito, 29/11/2026), no
 * enquadramento comum de 560 × 300.
 *
 * À esquerda, o quadro do Pinta sobre o xadrez do "Sem cor" (o fundo transparente, que não é branco),
 * com a pedra desenhada pelo caminho do core (`jeitoVetorCaminho`) no tamanho escolhido e os 6 pontos
 * numerados por cima (o escolhido em destaque, os pontos em curva com um anel). À direita, as duas
 * amostras do Pinta (Preenchimento e Contorno) e a lupa "de perto" com um pedaço da borda.
 *
 * ⚠️ A pedra é o desenho da criança, e não uma figura do elenco (`papeis: []` no core).
 * ⚠️ Com o caminho aberto, o preenchimento CONTINUA pintado, e só a linha do contorno deixa de fechar
 * (a abertura entre o ponto 6 e o ponto 1): é o que o Pinta faz, porque desenha o caminho aberto como
 * o SVG, que fecha o preenchimento sozinho e deixa o traço aberto. Substituído (30/11/2026): "aberto,
 * sem a cor de dentro", que ensinava o contrário do Pinta da aula.
 */

/** O centro da pedra no quadro de 64 (o meio da caixa dos 6 pontos). */
const MEIO = [33, 33] as const
const QUADRO = { x: 16, y: 14, w: 290, h: 272 } as const
const CENTRO = { x: QUADRO.x + QUADRO.w / 2, y: QUADRO.y + QUADRO.h / 2 + 10 } as const
/** Unidades do palco por pixel da pedra: 192 ainda cabe no quadro. */
const POR_PIXEL = 1.6
const LUPA = { x: 433, y: 238, r: 46 } as const
/**
 * O pedaço da borda que a lupa mostra: o meio do lado entre o ponto 3 e o ponto 4; com o caminho
 * aberto, o lado entre o ponto 6 e o ponto 1, onde a linha do contorno não passa mais (de longe, na
 * pedra de 64, a abertura mal aparece).
 */
const BORDA = [47, 20] as const
const BORDA_ABERTA = [18, 44] as const

const PREENCHE: Record<JeitoVetorPreenchimento, string> = {
  cinza: 'fill-scene-rock',
  marrom: 'fill-scene-stone',
  'sem-cor': 'fill-none',
}
const RISCA: Record<JeitoVetorContorno, string> = {
  escuro: 'stroke-scene-rock-dark',
  laranja: 'stroke-scene-flame',
  'sem-cor': 'stroke-none',
}
const AMOSTRA_DE_DENTRO: Record<JeitoVetorPreenchimento, string> = {
  cinza: 'fill-scene-rock',
  marrom: 'fill-scene-stone',
  'sem-cor': '',
}
const AMOSTRA_DA_BORDA: Record<JeitoVetorContorno, string> = {
  escuro: 'fill-scene-rock-dark',
  laranja: 'fill-scene-flame',
  'sem-cor': '',
}

type Vetor = SceneState['jeitoVetorFormas']

/** O que o palco mostra, para quem não vê o desenho. */
function descricaoDoPalco(f: Vetor): string {
  const curvas = jeitoVetorCurvasNaTela(f)
  const pontos = curvas.length
    ? ` ${curvas.length === 1 ? `O ponto ${curvas[0]} é arredondado` : `Os pontos ${curvas.join(', ')} são arredondados`}, e os outros são cantos.`
    : ' Os 6 pontos são cantos.'
  const dentro =
    f.preenchimento === 'sem-cor'
      ? ' Por dentro aparece o xadrez do Sem cor.'
      : ` Por dentro, a pedra é ${JEITO_VETOR_NOME_DA_COR[f.preenchimento]}.`
  const borda =
    f.contorno === 'sem-cor'
      ? ' A borda não tem linha.'
      : f.aberto
        ? ` O Contorno é ${JEITO_VETOR_NOME_DA_COR[f.contorno]}, e a linha da borda não passa entre o ponto 6 e o ponto 1.`
        : ` O Contorno é ${JEITO_VETOR_NOME_DA_COR[f.contorno]}, e a linha da borda dá a volta inteira.`
  const escolhido = f.ponto ? ` O ponto ${f.ponto} está escolhido.` : ''
  return `A pedra de vetor com ${f.tamanho} por ${f.tamanho}.${pontos}${dentro}${borda}${escolhido}`
}

/** O xadrez do "Sem cor": o fundo transparente do Pinta. */
function Xadrez({ id, lado = 14 }: { id: string; lado?: number }) {
  return (
    <pattern id={id} width={lado * 2} height={lado * 2} patternUnits="userSpaceOnUse">
      <rect className="fill-scene-card" width={lado * 2} height={lado * 2} />
      <rect className="fill-scene-grid" width={lado} height={lado} />
      <rect className="fill-scene-grid" x={lado} y={lado} width={lado} height={lado} />
    </pattern>
  )
}

/**
 * A pedra no quadro de 64, com as cores escolhidas. Aberto, o `<path>` sem `Z` pinta por dentro como
 * fechado e deixa o traço aberto, igual ao Pinta.
 */
function Pedra({ f, d }: { f: Vetor; d: string }) {
  return (
    <path
      className={`${PREENCHE[f.preenchimento]} ${RISCA[f.contorno]}`}
      d={d}
      strokeWidth={3}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  )
}

/**
 * O tamanho da pedra no canto do quadro. ⚠️ No estreito, só os números: com a letra do piso, "pedra:"
 * empurrava o rótulo até o número do ponto 3 da pedra de 192.
 */
function TamanhoNoQuadro({ tamanho }: { tamanho: number }) {
  const palco = usePalco()
  return (
    <Texto
      x={QUADRO.x + 12}
      y={QUADRO.y + 24}
      tamanho={16}
      fontWeight="700"
      className="fill-scene-ink"
    >
      {palco.estreito ? `${tamanho} por ${tamanho}` : `pedra: ${tamanho} por ${tamanho}`}
    </Texto>
  )
}

/** Uma amostra do Pinta: a cor, ou o xadrez riscado do "Sem cor". */
function Amostra({
  rotulo,
  cor,
  nome,
  y,
  xadrez,
  dado,
}: {
  rotulo: string
  cor: string
  nome: string
  y: number
  xadrez: string
  dado: string
}) {
  const semCor = !cor
  return (
    <g data-amostra={dado} data-sem-cor={semCor || undefined}>
      <Texto className="fill-scene-ink" x={322} y={y + 16} tamanho={18} fontWeight="700">
        {rotulo}
      </Texto>
      <rect
        x={322}
        y={y + 26}
        width={44}
        height={44}
        rx={8}
        className={semCor ? undefined : cor}
        fill={semCor ? `url(#${xadrez})` : undefined}
      />
      {semCor && (
        <path
          className="stroke-scene-alert"
          d={`M326 ${y + 66}L362 ${y + 30}`}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      <rect
        x={322}
        y={y + 26}
        width={44}
        height={44}
        rx={8}
        fill="none"
        className="stroke-scene-card-line"
        strokeWidth={2}
      />
      <Texto className="fill-scene-ink" x={376} y={y + 54} tamanho={18}>
        {nome}
      </Texto>
    </g>
  )
}

export function JeitoVetorFormasStage({ state, cast }: { state: SceneState; cast?: SceneCast }) {
  const id = useId()
  const actors = sceneNativeCast('jeito-vetor-formas', cast)
  const mundo = useSceneCenario(actors, 'jeito-vetor-formas')
  const f = state.jeitoVetorFormas
  const d = jeitoVetorCaminho(f)
  const k = (f.tamanho * POR_PIXEL) / JEITO_VETOR.quadro
  const curvas = jeitoVetorCurvasNaTela(f)
  const xadrez = `${id}-xadrez`
  const lupa = k * 3
  const borda = f.aberto ? BORDA_ABERTA : BORDA
  return (
    <SceneCanvas
      cast={actors}
      mundo={mundo}
      titulo="A pedra de vetor"
      descricao={descricaoDoPalco(f)}
    >
      <defs>
        <Xadrez id={xadrez} />
        <clipPath id={`${id}-quadro`}>
          <rect x={QUADRO.x} y={QUADRO.y} width={QUADRO.w} height={QUADRO.h} rx={10} />
        </clipPath>
        <clipPath id={`${id}-lupa`}>
          <circle cx={LUPA.x} cy={LUPA.y} r={LUPA.r} />
        </clipPath>
      </defs>
      <FundoDoCenario cenario={mundo} w={560} h={300} detalhe="calmo" />
      {/* O quadro do Pinta, sobre o xadrez do Sem cor. */}
      <rect
        data-quadro-de-vetor
        x={QUADRO.x}
        y={QUADRO.y}
        width={QUADRO.w}
        height={QUADRO.h}
        rx={10}
        fill={`url(#${xadrez})`}
        className="stroke-scene-card-line"
        strokeWidth={2}
      />
      <TamanhoNoQuadro tamanho={f.tamanho} />
      <g clipPath={`url(#${id}-quadro)`}>
        <g
          data-pedra-vetor
          data-caminho={f.aberto ? 'aberto' : 'fechado'}
          data-preenchimento={f.preenchimento}
          data-contorno={f.contorno}
          data-tamanho={f.tamanho}
          data-curvas={curvas.join(',') || undefined}
          transform={`translate(${CENTRO.x} ${CENTRO.y}) scale(${k}) translate(${-MEIO[0]} ${-MEIO[1]})`}
        >
          <Pedra f={f} d={d} />
        </g>
        {/* Os pontos da Caneta, com o número da tela (o tamanho do ponto não cresce com a pedra). */}
        {JEITO_VETOR_PONTOS.map((p, i) => {
          const n = (i + 1) as JeitoVetorPonto
          const x = CENTRO.x + (p[0] - MEIO[0]) * k
          const y = CENTRO.y + (p[1] - MEIO[1]) * k
          const dx = p[0] - MEIO[0]
          const dy = p[1] - MEIO[1]
          const longe = Math.hypot(dx, dy) || 1
          const escolhido = f.ponto === n
          const ponta = jeitoVetorPonta(f, n)
          return (
            <g
              key={n}
              data-ponto={n}
              data-ponto-escolhido={escolhido || undefined}
              data-curva={curvas.includes(n) || undefined}
              data-ponta={ponta || undefined}
            >
              {curvas.includes(n) && (
                <circle
                  cx={x}
                  cy={y}
                  r={11}
                  fill="none"
                  className="stroke-scene-a"
                  strokeWidth={2.5}
                />
              )}
              <rect
                x={x - (escolhido ? 7 : 5)}
                y={y - (escolhido ? 7 : 5)}
                width={escolhido ? 14 : 10}
                height={escolhido ? 14 : 10}
                className={
                  escolhido
                    ? 'fill-scene-b stroke-scene-ink'
                    : 'fill-scene-card stroke-scene-ink-soft'
                }
                strokeWidth={2}
              />
              <Texto
                x={x + (dx / longe) * 20}
                y={y + (dy / longe) * 20 + 6}
                textAnchor="middle"
                tamanho={16}
                fontWeight="700"
                className={escolhido ? 'fill-scene-b-ink' : 'fill-scene-ink'}
              >
                {n}
              </Texto>
            </g>
          )
        })}
      </g>
      {/* As amostras do Pinta. */}
      <Amostra
        dado="preenchimento"
        rotulo="Preenchimento"
        cor={AMOSTRA_DE_DENTRO[f.preenchimento]}
        nome={JEITO_VETOR_NOME_DA_COR[f.preenchimento]}
        y={8}
        xadrez={xadrez}
      />
      <Amostra
        dado="contorno"
        rotulo="Contorno"
        cor={AMOSTRA_DA_BORDA[f.contorno]}
        nome={JEITO_VETOR_NOME_DA_COR[f.contorno]}
        y={88}
        xadrez={xadrez}
      />
      {/* A lupa: um pedaço da borda, aproximado. */}
      <g data-de-perto={f.tamanho} data-lado-de-perto={f.aberto ? '6-1' : '3-4'}>
        <Texto
          x={LUPA.x}
          y={LUPA.y - LUPA.r - 10}
          textAnchor="middle"
          tamanho={16}
          fontWeight="700"
          className="fill-scene-ink"
        >
          a borda de perto
        </Texto>
        <circle cx={LUPA.x} cy={LUPA.y} r={LUPA.r} fill={`url(#${xadrez})`} />
        <g clipPath={`url(#${id}-lupa)`}>
          <g
            transform={`translate(${LUPA.x} ${LUPA.y}) scale(${lupa}) translate(${-borda[0]} ${-borda[1]})`}
          >
            <Pedra f={f} d={d} />
          </g>
        </g>
        <circle
          cx={LUPA.x}
          cy={LUPA.y}
          r={LUPA.r}
          fill="none"
          className="stroke-scene-ink"
          strokeWidth={3}
        />
      </g>
    </SceneCanvas>
  )
}

/** Os rótulos dos controles, os mesmos da tela livre, das falas do Zappy e do editor do admin. */
export const BOTOES_DO_VETOR = {
  ponto: 'Ponto escolhido',
  curva: 'Ponto suave',
  reta: 'Ponto de canto',
  abrir: 'Abrir o caminho',
  fechar: 'Fechar o caminho',
  preenchimento: 'Preenchimento',
  contorno: 'Contorno',
  tamanho: 'Tamanho da pedra',
} as const

/** "Ponto suave" ou "Ponto de canto": o que o ponto escolhido pede agora (os botões do Pinta). */
export function curvaDoPonto(f: Vetor): { on: boolean; rotulo: string } {
  const curva = f.ponto !== null && f.curvas.includes(f.ponto)
  return curva
    ? { on: false, rotulo: BOTOES_DO_VETOR.reta }
    : { on: true, rotulo: BOTOES_DO_VETOR.curva }
}

/** A bancada fora da exploração livre (o bloco montado sem `freeExploration`). */
export function JeitoVetorFormasControls({
  state,
  dispatch,
}: {
  state: SceneState
  dispatch: (action: SceneAction) => void
}) {
  const f = state.jeitoVetorFormas
  const curva = curvaDoPonto(f)
  return (
    <div className="flex flex-col gap-2">
      <Escolha<JeitoVetorPonto | 0>
        label={BOTOES_DO_VETOR.ponto}
        valor={f.ponto ?? 0}
        opcoes={JEITO_VETOR_NUMEROS.map((ponto) => ({ id: ponto, label: String(ponto) }))}
        onChange={(ponto) => {
          if (ponto) dispatch({ type: 'jeito-vetor-ponto', ponto })
        }}
      />
      <div className="flex flex-wrap gap-2">
        <SceneButton
          fechado={f.ponto === null}
          onClick={() => dispatch({ type: 'jeito-vetor-curva', on: curva.on })}
        >
          {curva.rotulo}
        </SceneButton>
        <SceneButton
          tom={f.aberto ? 'ligado' : 'ferramenta'}
          aria-pressed={f.aberto}
          onClick={() => dispatch({ type: 'jeito-vetor-caminho', aberto: !f.aberto })}
        >
          {f.aberto ? BOTOES_DO_VETOR.fechar : BOTOES_DO_VETOR.abrir}
        </SceneButton>
      </div>
      <Escolha<JeitoVetorPreenchimento>
        label={BOTOES_DO_VETOR.preenchimento}
        valor={f.preenchimento}
        opcoes={JEITO_VETOR_PREENCHIMENTOS.map((cor) => ({
          id: cor,
          label: JEITO_VETOR_NOME_DA_COR[cor],
        }))}
        onChange={(cor) => dispatch({ type: 'jeito-vetor-preenchimento', cor })}
      />
      <Escolha<JeitoVetorContorno>
        label={BOTOES_DO_VETOR.contorno}
        valor={f.contorno}
        opcoes={JEITO_VETOR_CONTORNOS.map((cor) => ({
          id: cor,
          label: JEITO_VETOR_NOME_DA_COR[cor],
        }))}
        onChange={(cor) => dispatch({ type: 'jeito-vetor-contorno', cor })}
      />
      <Escolha<JeitoVetorTamanho>
        label={BOTOES_DO_VETOR.tamanho}
        valor={f.tamanho}
        opcoes={JEITO_VETOR_TAMANHOS.map((tamanho) => ({ id: tamanho, label: String(tamanho) }))}
        onChange={(tamanho) => dispatch({ type: 'jeito-vetor-tamanho', tamanho })}
      />
    </div>
  )
}
