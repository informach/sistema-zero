'use client'

import {
  actorFigure,
  JEITO_PARTIDA_NAVE,
  type JeitoAparenciaCenario,
  type JeitoAparenciaNave,
  type JeitoTelaDaPartida,
  jeitoPartidaNaveCaixa,
  type SceneCast,
} from '@sistemazero/core/learning/scene'
import { Texto, usePalco } from './scene-canvas'
import { ActorFigure } from './scene-figures'

/**
 * ⭐ A tela da Nave Contra Asteroides que os palcos das Aulas 1 e 8 de O Jogo do Meu Jeito desenham
 * (`jeito-aparencia-regra` e `jeito-versao-publicada`, 29/11/2026): o jogo de 800 × 480 numa caixa
 * de `w` unidades, com o fundo do cenário, o placar (acertos, meta e vidas), a nave, a pedra da
 * partida e o painel das telas de início e de resultado, como o jogo base os escreve.
 *
 * ⚠️ Sem `transform` com escala em volta de texto (`scene-letra-celular.test.tsx` mede a letra pelo
 * `font-size` e pelas escalas em volta): as posições são calculadas aqui, e os textos do painel
 * quebram em linhas pela largura que a letra terá (no celular a letra cresce até o piso).
 * ⚠️ O fundo do cenário do JOGO (`data-cenario-do-jogo`) é desenho daqui, não o `FundoDoCenario` da
 * cena: o `data-fundo` é o contrato do mundo (`scene-figures.test.tsx`), e o palco o pinta atrás.
 */

/** As cores das quatro naves da biblioteca do jogo (o corpo e as asas). */
export const COR_DA_NAVE: Record<JeitoAparenciaNave, { cor: string; corSecundaria: string }> = {
  falcao: { cor: '#4c8dff', corSecundaria: '#2f5fd0' },
  exploradora: { cor: '#ff7a5c', corSecundaria: '#d9532f' },
  arraia: { cor: '#b18cff', corSecundaria: '#7e57d9' },
  cometa: { cor: '#4fd18b', corSecundaria: '#279a5c' },
}

/** O jogo base: a tela de 800 × 480 e a nave em (372, 396). */
const JOGO = { w: 800, h: 480 } as const
const NAVE = { x: 372, y: 396 } as const
const LINHA = 1.3

/** Quebra o texto em linhas que cabem em `max` unidades, na letra que ele terá. */
export function useQuebra() {
  const palco = usePalco()
  return (texto: string, max: number, tamanho: number): string[] => {
    const linhas: string[] = []
    for (const palavra of texto.split(' ')) {
      const ultima = linhas.at(-1)
      if (ultima !== undefined && palco.larguraDoTexto(`${ultima} ${palavra}`, tamanho) <= max)
        linhas[linhas.length - 1] = `${ultima} ${palavra}`
      else linhas.push(palavra)
    }
    return linhas
  }
}

/** O fundo do cenário do jogo (as quatro imagens da biblioteca, em versão simples). */
function FundoDoJogo({
  cenario,
  x,
  y,
  w,
  h,
}: {
  cenario: JeitoAparenciaCenario
  x: number
  y: number
  w: number
  h: number
}) {
  const px = (v: number) => x + (v / JOGO.w) * w
  const py = (v: number) => y + (v / JOGO.h) * h
  const s = w / JOGO.w
  const estrelas = [
    [80, 60],
    [210, 130],
    [330, 40],
    [470, 110],
    [610, 70],
    [720, 150],
    [150, 250],
    [680, 300],
  ] as const
  return (
    <g data-cenario-do-jogo={cenario}>
      <defs>
        <clipPath id={`jogo-${cenario}-${Math.round(x)}`}>
          <rect x={x} y={y} width={w} height={h} rx={8} />
        </clipPath>
      </defs>
      <g clipPath={`url(#jogo-${cenario}-${Math.round(x)})`}>
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill={
            cenario === 'aurora'
              ? '#07152b'
              : cenario === 'orbita'
                ? '#0a1030'
                : cenario === 'nebulosa'
                  ? '#1a0b2e'
                  : '#0b1320'
          }
        />
        {cenario === 'aurora' && (
          <>
            <path
              d={`M${px(0)} ${py(150)} Q${px(200)} ${py(60)} ${px(400)} ${py(140)} T${px(800)} ${py(110)} V${py(220)} Q${px(600)} ${py(160)} ${px(400)} ${py(230)} T${px(0)} ${py(240)} Z`}
              fill="#3ddc97"
              opacity={0.35}
            />
            <path
              d={`M${px(0)} ${py(230)} Q${px(250)} ${py(170)} ${px(500)} ${py(230)} T${px(800)} ${py(220)} V${py(280)} Q${px(500)} ${py(250)} ${px(0)} ${py(300)} Z`}
              fill="#36c5f0"
              opacity={0.25}
            />
          </>
        )}
        {cenario === 'orbita' && (
          <>
            <circle cx={px(110)} cy={py(520)} r={220 * s} fill="#3b5bdb" />
            <ellipse
              cx={px(110)}
              cy={py(520)}
              rx={330 * s}
              ry={70 * s}
              fill="none"
              stroke="#a5d8ff"
              strokeWidth={10 * s}
              opacity={0.7}
            />
            <circle cx={px(660)} cy={py(90)} r={36 * s} fill="#ffd43b" opacity={0.85} />
          </>
        )}
        {cenario === 'nebulosa' && (
          <>
            <ellipse
              cx={px(250)}
              cy={py(170)}
              rx={260 * s}
              ry={110 * s}
              fill="#b04fd6"
              opacity={0.35}
            />
            <ellipse
              cx={px(560)}
              cy={py(260)}
              rx={240 * s}
              ry={120 * s}
              fill="#ff6fb5"
              opacity={0.28}
            />
            <ellipse
              cx={px(420)}
              cy={py(120)}
              rx={160 * s}
              ry={70 * s}
              fill="#7c4dff"
              opacity={0.3}
            />
          </>
        )}
        {cenario === 'estacao' && (
          <>
            <rect x={px(560)} y={py(60)} width={200 * s} height={36 * s} fill="#5c6b7a" />
            <rect x={px(640)} y={py(20)} width={36 * s} height={300 * s} fill="#46525e" />
            <rect
              x={px(520)}
              y={py(140)}
              width={120 * s}
              height={50 * s}
              fill="#3a86ff"
              opacity={0.8}
            />
            <rect
              x={px(690)}
              y={py(140)}
              width={100 * s}
              height={50 * s}
              fill="#3a86ff"
              opacity={0.8}
            />
          </>
        )}
        {estrelas.map(([ex, ey]) => (
          <circle
            key={`${ex}-${ey}`}
            cx={px(ex)}
            cy={py(ey)}
            r={Math.max(1, 3 * s)}
            fill="#e3edff"
          />
        ))}
      </g>
    </g>
  )
}

/** Um coração do placar de vidas, centrado em (x, y), com `r` de raio. */
const coracao = (x: number, y: number, r: number) =>
  `M${x} ${y + r} L${x - r} ${y} A${r / 2} ${r / 2} 0 0 1 ${x} ${y - r / 2} A${r / 2} ${r / 2} 0 0 1 ${x + r} ${y} Z`

export interface TelaDaPartidaProps {
  x: number
  y: number
  w: number
  tela: JeitoTelaDaPartida
  acertos: number
  vidas: number
  meta: number
  titulo: string
  frase: string
  cenario: JeitoAparenciaCenario
  nave: JeitoAparenciaNave
  /** O último gesto da partida: o tiro que acertou ou a pedra que bateu ficam à vista. */
  momento?: 'acerto' | 'batida' | null
  caixa?: boolean
  actors: SceneCast | undefined
  /** Um nome para o grupo (`data-tela-do-jogo`): `projeto`, `mural` ou `jogo`. */
  nome: string
}

/** A tela do jogo: o fundo, o placar, a nave, a pedra e o painel da tela de agora. */
export function TelaDaPartida({
  x,
  y,
  w,
  tela,
  acertos,
  vidas,
  meta,
  titulo,
  frase,
  cenario,
  nave,
  momento = null,
  caixa = false,
  actors,
  nome,
}: TelaDaPartidaProps) {
  const quebra = useQuebra()
  const palco = usePalco()
  // O passo entre as linhas do painel vem da letra NA TELA (no celular ela cresce até o piso, e o
  // passo de fábrica encavalava as linhas).
  const passoCom = (fator: number) => (tamanho: number) => palco.letra(tamanho) * fator
  const s = w / JOGO.w
  const h = JOGO.h * s
  const px = (v: number) => x + v * s
  const py = (v: number) => y + v * s
  const { largura: naveW, altura: naveH } = JEITO_PARTIDA_NAVE.nave
  const cx = px(NAVE.x + naveW / 2)
  const escalaDaNave = (naveH * s) / 62
  const caixaDaNave = jeitoPartidaNaveCaixa()
  const letra = 13
  const linhasDoPainel: { texto: string; tamanho: number; dado?: 'titulo' | 'frase' }[] =
    tela === 'inicio'
      ? [
          ...quebra(titulo, w - 24, 15).map((t) => ({
            texto: t,
            tamanho: 15,
            dado: 'titulo' as const,
          })),
          { texto: `Acerte ${meta} pedras`, tamanho: letra },
          { texto: 'ENTER para começar', tamanho: letra },
        ]
      : tela === 'vitoria'
        ? [
            { texto: 'ROTA LIBERADA!', tamanho: 15 },
            ...quebra(frase, w - 24, letra).map((t) => ({
              texto: t,
              tamanho: letra,
              dado: 'frase' as const,
            })),
            { texto: 'ENTER: início', tamanho: letra },
          ]
        : tela === 'derrota'
          ? [
              ...quebra('VAMOS TENTAR OUTRA VEZ?', w - 24, 15).map((t) => ({
                texto: t,
                tamanho: 15,
              })),
              { texto: 'ENTER: início', tamanho: letra },
            ]
          : []
  // O painel fica no meio do jogo, mas NUNCA por cima dos corações do placar: no celular a letra
  // cresce até o piso e o painel centrado subia sobre eles. O retângulo começa abaixo do pé dos
  // corações (`coracao` vai de y - r/2 a y + r) e termina dentro do jogo; sem espaço, as linhas
  // ficam mais juntas e, no último caso, o retângulo é cortado no pé do jogo.
  const raioDoCoracao = 14 * s + 3
  const peDosCoracoes = py(84) + raioDoCoracao
  const topoMinimo = peDosCoracoes + 4 + 8
  const peDoJogo = y + h - 4
  const alturaCom = (p: (tamanho: number) => number) =>
    linhasDoPainel.reduce((soma, l) => soma + p(l.tamanho), 0)
  let passo = passoCom(palco.estreito ? 1.15 : LINHA)
  let altura = alturaCom(passo)
  if (palco.estreito && topoMinimo + altura + 4 > peDoJogo) {
    passo = passoCom(1)
    altura = alturaCom(passo)
  }
  let topo = Math.max(topoMinimo, Math.min(y + h / 2 - altura / 2, peDoJogo - 4 - altura))
  const alturaDoRetangulo = Math.min(altura + 12, peDoJogo - (topo - 8))
  const pedra =
    tela !== 'jogando'
      ? null
      : momento === 'batida'
        ? { x: 400, y: 448 }
        : momento === 'acerto'
          ? { x: 250, y: 170 }
          : { x: 400, y: 250 }
  return (
    <g
      data-tela-do-jogo={nome}
      data-tela={tela}
      data-acertos={acertos}
      data-vidas={vidas}
      data-meta={meta}
      data-nave={nave}
    >
      <FundoDoJogo cenario={cenario} x={x} y={y} w={w} h={h} />
      {/* O placar, como o jogo base: acertos e corações à esquerda, a meta à direita. */}
      <Texto x={px(22)} y={py(40)} tamanho={letra} fontWeight="700" fill="#f3f8ff">
        {`Acertos: ${acertos}`}
      </Texto>
      <Texto
        x={px(778)}
        y={py(40)}
        tamanho={letra}
        fontWeight="700"
        fill="#c9eaff"
        textAnchor="end"
      >
        {`Meta: ${meta}`}
      </Texto>
      <g data-coracoes={vidas} data-pe-dos-coracoes={peDosCoracoes}>
        {Array.from({ length: JEITO_PARTIDA_NAVE.vidas }, (_, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: os três corações são fixos.
            key={i}
            d={coracao(px(36 + i * 44), py(84), 14 * s + 3)}
            fill={i < vidas ? '#ff9bae' : 'none'}
            stroke="#ff9bae"
            strokeWidth={1.5}
          />
        ))}
      </g>
      {/* A nave (a figura do herói, na cor da variação escolhida), na caixa de 56 × 64. */}
      <ActorFigure
        figure={actorFigure(actors, 'hero')}
        x={cx}
        y={py(NAVE.y) + naveH * s * 0.78}
        escala={escalaDaNave}
        cor={COR_DA_NAVE[nave].cor}
        corSecundaria={COR_DA_NAVE[nave].corSecundaria}
      />
      {caixa && (
        <rect
          data-caixa-no-jogo={`${caixaDaNave.largura}x${caixaDaNave.altura}`}
          x={cx - (caixaDaNave.largura * s) / 2}
          y={py(NAVE.y) + ((naveH - caixaDaNave.altura) * s) / 2}
          width={caixaDaNave.largura * s}
          height={caixaDaNave.altura * s}
          className="fill-scene-alert stroke-scene-alert"
          fillOpacity={0.15}
          strokeWidth={2}
        />
      )}
      {/* A partida: o tiro que acertou, a pedra que vem ou a que bateu. */}
      {tela === 'jogando' && momento === 'acerto' && (
        <g data-acerto>
          <rect x={cx - 2} y={py(260)} width={4} height={py(NAVE.y) - py(260)} fill="#7ce9da" />
          <circle cx={px(400)} cy={py(240)} r={30 * s + 4} fill="#ffce69" opacity={0.85} />
        </g>
      )}
      {pedra && (
        <ActorFigure
          figure={actorFigure(actors, 'obstacle')}
          x={px(pedra.x)}
          y={py(pedra.y)}
          escala={(48 * s) / 36}
        />
      )}
      {tela === 'jogando' && momento === 'batida' && (
        <circle
          data-batida
          cx={cx}
          cy={py(NAVE.y + naveH / 2)}
          r={naveH * s * 0.75}
          fill="none"
          className="stroke-scene-alert"
          strokeWidth={3}
        />
      )}
      {/* O painel da tela de início e do resultado (na partida, nenhum: o título não é escrito). */}
      {linhasDoPainel.length > 0 && (
        <g data-painel={tela} data-pe-do-jogo={peDoJogo}>
          <rect
            data-painel-fundo
            x={x + 10}
            y={topo - 8}
            width={w - 20}
            height={alturaDoRetangulo}
            rx={6}
            fill="#0c1a34"
            opacity={0.94}
          />
          {linhasDoPainel.map((l, i) => {
            topo += passo(l.tamanho)
            return (
              <Texto
                // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do painel mudam juntas.
                key={i}
                x={x + w / 2}
                y={topo - palco.letra(l.tamanho) * 0.3}
                tamanho={l.tamanho}
                fontWeight={l.tamanho > letra ? '800' : '600'}
                fill={l.dado === 'titulo' ? '#e0f5ff' : i === 0 ? '#8cf1cb' : '#f2f9ff'}
                textAnchor="middle"
                data-titulo={l.dado === 'titulo' ? titulo : undefined}
                data-frase={l.dado === 'frase' ? frase : undefined}
              >
                {l.texto}
              </Texto>
            )
          })}
        </g>
      )}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill="none"
        className="stroke-scene-line"
        strokeWidth={2}
      />
    </g>
  )
}
