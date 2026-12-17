'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import type { CertezaCor } from '@sistemazero/core/activity-games/explorador/i4'
import {
  piorcasoEspalha,
  piorcasoGarante,
  piorcasoPrimeiraCerta,
  piorcasoPrimeiraErro,
} from '@sistemazero/core/activity-games/explorador/v4'
import { cn } from '../../../../lib/cn'
import { Bola } from './i4-certeza'
import { BALOO4, Botao4, Cartas4, FiguraI4, I4, PALCO, Palco4, Texto, TextoSvg } from './i4-comum'
import { em, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import { PorqueV4, TituloV4, useMomento } from './v4-comum'

/**
 * V13 · O pior caso das caixas (protótipos `V13-PiorCaso` e `V13-PiorCaso-celular`). R1 a placa
 * do Dedé (“com 10 bolinhas, sempre fica uma caixa com 3”); a criança faz o Azar: tocar numa
 * caixa põe uma bolinha do monte, a 3ª numa caixa volta (“O Azar espalha”); com 10 espalhadas
 * (2 em cada) a 11ª vai onde quiser, faz 3 e sobe o porquê. R2 “Encher o pior caso” (uma caixa
 * por toque, 3 em cada) e as cartas: 19 acende a caixa com 4 e passa às 3 caixas (16). Brinquedo
 * do cartão: as 2 caixas, o Azar até a 9ª fazer 5.
 */

type Config = FaiscaGameConfigOf<'piorcaso'>

const CORES: readonly CertezaCor[] = ['vermelha', 'azul', 'verde', 'amarela']
const EXTENSO = ['Zero', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove']
const CAIXA_ANEL = '0 0 0 3px #b98a4a, 0 6px 0 3px #8f6a35'
const CAIXA_ACESA = '0 0 0 5px #cf3f36, 0 6px 0 5px #9e2a22'

type Geo = Readonly<{
  x: number
  y: number
  w: number
  h: number
  bw: number
  g: number
  cols: number
  ox: number
  oy: number
}>

/** Uma caixa com as bolinhas (o `caixaV` do protótipo): a extra pisca, as fantasmas ficam claras. */
function Caixa({
  index,
  q,
  extra = false,
  fant = 0,
  alvo,
  pisca = false,
  geo,
  fs,
  onTap,
  disabled,
}: Readonly<{
  index: number
  q: number
  extra?: boolean
  fant?: number
  alvo: number
  pisca?: boolean
  geo: Geo
  fs: number
  onTap?: () => void
  disabled?: boolean
}>) {
  const n = q + (extra ? 1 : 0)
  const acesa = n >= alvo
  const nome = `Caixa ${index + 1} com ${n} ${n === 1 ? 'bolinha' : 'bolinhas'}`
  const conteudo = (
    <>
      <span style={{ ...em(6, 6), right: 6, height: 12, borderRadius: 8, background: '#c99a5a' }} />
      {Array.from({ length: n + fant }, (_, j) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas iguais
          key={j}
          className={cn(((extra && j === q) || (pisca && j < n)) && 'fg-wrong')}
          style={{
            ...em(
              geo.ox + (j % geo.cols) * (geo.bw + geo.g),
              geo.oy + Math.floor(j / geo.cols) * (geo.bw + geo.g),
            ),
            opacity: j >= n ? 0.35 : 1,
          }}
        >
          <Bola cor={CORES[(index + j) % 4] ?? 'azul'} size={geo.bw} />
        </span>
      ))}
      <span
        style={{
          ...BALOO4,
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 3,
          textAlign: 'center',
          fontSize: fs,
          color: I4.marrom,
        }}
      >
        {n + fant}
      </span>
    </>
  )
  const style = {
    ...em(geo.x, geo.y, geo.w, geo.h),
    borderRadius: 16,
    background: '#e8c48f',
    boxShadow: acesa ? CAIXA_ACESA : CAIXA_ANEL,
  }
  if (!onTap)
    return (
      <div role="img" aria-label={nome} style={style}>
        {conteudo}
      </div>
    )
  return (
    <button
      type="button"
      aria-label={`${nome}. Toque para pôr uma bolinha.`}
      disabled={disabled}
      onClick={onTap}
      className="transition active:translate-y-1 disabled:opacity-60"
      style={{ ...style, padding: 0 }}
    >
      {conteudo}
    </button>
  )
}

/** O contador do canto (“Usadas: 10”, “Total: 18”). */
function Contador({ retrato, children }: Readonly<{ retrato: boolean; children: string }>) {
  return (
    <span
      aria-live="polite"
      className="grid place-items-center"
      style={{
        ...BALOO4,
        ...(retrato ? em(242, 4, 116, 48) : em(916, 12, 210, 60)),
        borderRadius: retrato ? 16 : 20,
        background: '#fff',
        boxShadow: `0 0 0 3px ${I4.linha}`,
        fontSize: retrato ? 18 : 28,
        color: I4.ilha,
      }}
    >
      {children}
    </span>
  )
}

export function PiorcasoGame(props: ExploradorGameProps<'piorcaso'>) {
  if (props.config.stage === 'objeto') return <AzarR1 {...props} />
  if (props.config.stage === 'desenho') return <EncherR2 {...props} />
  return <AzarBrinquedo {...props} />
}

// ── R1: o contraexemplo (a criança faz o Azar) ───────────────────────────────────────────────

function AzarR1({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'piorcaso'>) {
  const [medida, retrato] = useRetrato()
  const [extra, mostrarExtra] = useMomento<number>()
  const decide = onDecide ?? onPlay
  const quer = config.quer
  const espalha = piorcasoEspalha(config.caixas, quer)
  const caixas = play.caixas
  const total = caixas.reduce((a, b) => a + b, 0)
  const fase =
    play.veredito == null
      ? 'placa'
      : total < espalha
        ? 'espalhar'
        : total === espalha
          ? 'onze'
          : 'porque'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function porBola(k: number) {
    if (disabled) return
    if (fase === 'placa') {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (fase === 'porque') {
      onSay(`A ${espalha + 1}ª fez ${quer} numa caixa. ${config.porque?.pergunta ?? ''}`.trim())
      return
    }
    const next = caixas.map((v, i) => (i === k ? v + 1 : v))
    if (fase === 'onze') {
      decide({ ...play, caixas: next })
      return
    }
    if ((caixas[k] ?? 0) >= quer - 1) {
      mostrarExtra(k)
      onSay(`Assim fica com ${quer}! O Azar espalha: ponha em outra caixa.`)
      return
    }
    onPlay({ ...play, caixas: next })
    if (total + 1 === espalha)
      onSay(`Achou! ${espalha} não garante. Agora chega a ${espalha + 1}ª. Ponha onde quiser.`)
  }
  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    if (veredito === 'certo') {
      decide({ ...play, veredito })
      return
    }
    onPlay({ ...play, veredito })
    onSay(`Então mostre: espalhe as ${espalha} bolinhas sem deixar ${quer} numa caixa.`)
  }

  const geo = (i: number): Geo =>
    retrato
      ? {
          x: i < 3 ? 8 + i * 117 : 66 + (i - 3) * 117,
          y: i < 3 ? 56 : 186,
          w: 104,
          h: 120,
          bw: 32,
          g: 6,
          cols: 2,
          ox: 17,
          oy: 26,
        }
      : { x: 36 + i * 216, y: 84, w: 196, h: 220, bw: 64, g: 14, cols: 2, ox: 27, oy: 40 }
  const resta = fase === 'onze' ? 1 : fase === 'porque' ? 0 : espalha - total
  const monte = retrato
    ? { x: 76, y: 337, passo: 25, bw: 24 }
    : { x: 146, y: 348, passo: 48, bw: 44 }
  const piscaMonte = fase === 'onze' || marks.has('monte')

  return (
    <Palco4 medida={medida} largura={W} altura={PALCO.largo.H}>
      <TituloV4 retrato={retrato} w={retrato ? 226 : 860}>
        {retrato
          ? `Garantir ${quer} numa mesma caixa`
          : `A Debinha quer garantir ${quer} bolinhas numa mesma caixa.`}
      </TituloV4>
      <Contador retrato={retrato}>{`Usadas: ${total}`}</Contador>
      {caixas.map((q, i) => (
        <Caixa
          // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
          key={i}
          index={i}
          q={q}
          extra={extra === i}
          alvo={quer}
          pisca={fase === 'porque' && q >= quer}
          geo={geo(i)}
          fs={retrato ? 15 : 20}
          disabled={disabled}
          onTap={() => porBola(i)}
        />
      ))}
      <div
        role="img"
        aria-label={`Monte com ${resta} ${resta === 1 ? 'bolinha' : 'bolinhas'}`}
        style={{
          ...(retrato ? em(8, 318, 350, 62) : em(36, 324, 640, 92)),
          borderRadius: retrato ? 20 : 26,
          background: '#fff',
          boxShadow: `inset 0 0 0 3px ${I4.linha}`,
        }}
      />
      <Texto x={retrato ? 18 : 56} y={retrato ? 336 : 352} size={retrato ? 16 : 24} cor={I4.marrom}>
        Monte
      </Texto>
      {Array.from({ length: resta }, (_, j) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas iguais
          key={j}
          className={cn(piscaMonte && 'fg-wrong')}
          style={em(monte.x + j * monte.passo, monte.y)}
        >
          <Bola cor={CORES[j % 4] ?? 'azul'} size={monte.bw} />
        </span>
      ))}
      {fase === 'placa' && config.placa ? (
        <div style={{ ...(retrato ? em(8, 390, 350) : em(24, 436, 1104)), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            onResponder={responder}
            className="[&_button]:whitespace-nowrap"
          />
        </div>
      ) : null}
      <PorqueV4
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        retrato={retrato}
        top={{ largo: 306, retrato: 306 }}
        onEscolher={(i) => decide({ ...play, porque: i })}
      />
    </Palco4>
  )
}

// ── R2: vale sempre (encher o pior caso e prever) ────────────────────────────────────────────

function EncherR2({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'piorcaso'>) {
  const [medida, retrato] = useRetrato()
  const [momento, mostrarMomento] = useMomento<boolean>()
  const passando = momento === true
  const primeira = config.primeira ?? { caixas: 6, quer: 4, options: [], erros: [] }
  const certa1 = piorcasoPrimeiraCerta(config)
  const cheias = play.cheias ?? 0
  const etapa2 = play.primeira != null && play.primeira === certa1 && !passando
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function encher() {
    if (disabled) return
    const q = primeira.quer - 1
    if (cheias >= primeira.caixas) {
      onSay(`Já está: ${q} em cada caixa. Quantas bolinhas garantem ${primeira.quer}?`)
      return
    }
    const n = cheias + 1
    onPlay({ ...play, cheias: n, primeira: null })
    onSay(
      n === primeira.caixas
        ? `${EXTENSO[n] ?? n} caixas com ${q}: ${n * q} bolinhas e nenhuma com ${primeira.quer}. Quantas garantem ${primeira.quer}?`
        : `${n * q} bolinhas.`,
    )
  }
  function escolher1(n: number) {
    if (disabled || passando) return
    onPlay({ ...play, primeira: n })
    const erro = piorcasoPrimeiraErro(config, n)
    if (erro) {
      onSay(erro.text)
      return
    }
    const q = primeira.quer - 1
    mostrarMomento(true, 2200)
    onSay(
      `${EXTENSO[primeira.caixas] ?? primeira.caixas} caixas com ${q} são ${primeira.caixas * q}. Mais uma: ${n}. E ${config.quer} numa mesma caixa, com ${config.caixas} caixas?`,
    )
  }

  // 1ª etapa: o porquê da carta errada aparece no material (pública: a tela confere).
  const erro1 = etapa2 ? null : piorcasoPrimeiraErro(config, play.primeira)
  const marcas = new Set(marks)
  if (erro1) {
    if (erro1.marca) marcas.add(erro1.marca)
    marcas.add(`carta-${play.primeira}`)
  }
  const pisca = marcas.has('pisca')
  const fant = marcas.has('fantasma') ? 1 : 0

  if (!etapa2) {
    const q = primeira.quer - 1
    const comExtra = play.primeira != null && play.primeira === certa1
    const geo = (i: number): Geo =>
      retrato
        ? {
            x: 8 + (i % 3) * 117,
            y: i < 3 ? 72 : 196,
            w: 104,
            h: 116,
            bw: 32,
            g: 6,
            cols: 2,
            ox: 17,
            oy: 26,
          }
        : { x: 36 + i * 180, y: 84, w: 160, h: 220, bw: 56, g: 12, cols: 2, ox: 18, oy: 40 }
    return (
      <Palco4 medida={medida} largura={W} altura={retrato ? 476 : PALCO.largo.H}>
        <TituloV4 retrato={retrato} w={retrato ? 226 : 860}>
          {`Para garantir ${primeira.quer} numa mesma caixa, quantas bolinhas?`}
        </TituloV4>
        <Contador retrato={retrato}>{`Total: ${cheias * q + (comExtra ? 1 : 0)}`}</Contador>
        {Array.from({ length: primeira.caixas }, (_, i) => (
          <Caixa
            // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
            key={i}
            index={i}
            q={i < cheias ? q : 0}
            extra={comExtra && i === 0}
            fant={fant}
            pisca={pisca}
            alvo={primeira.quer}
            geo={geo(i)}
            fs={retrato ? 15 : 20}
          />
        ))}
        <Botao4
          label="Encher o pior caso"
          primario
          disabled={disabled}
          onClick={encher}
          x={retrato ? 8 : 36}
          y={retrato ? 324 : 328}
          w={retrato ? 350 : 320}
          h={retrato ? 60 : 68}
          size={retrato ? 20 : 22}
        />
        {cheias >= primeira.caixas ? (
          <Cartas4
            options={primeira.options}
            escolha={play.primeira ?? null}
            marks={marcas}
            disabled={disabled || passando}
            onPick={escolher1}
            x={retrato ? 8 : 416}
            y={retrato ? 396 : 324}
            w={retrato ? 80 : 150}
            h={retrato ? 72 : 100}
            size={retrato ? 40 : 50}
            gap={retrato ? 10 : 16}
            largura={retrato ? 350 : 680}
            legenda="Cartas com números"
          />
        ) : null}
      </Palco4>
    )
  }

  const garante = piorcasoGarante(config.caixas, config.quer)
  const resposta = play.resposta ?? null
  const q = resposta != null ? config.quer - 1 : 0
  const comExtra = resposta === garante
  const geo = (i: number): Geo =>
    retrato
      ? { x: 8 + i * 117, y: 72, w: 104, h: 160, bw: 32, g: 6, cols: 2, ox: 17, oy: 26 }
      : { x: 36 + i * 260, y: 84, w: 230, h: 220, bw: 56, g: 12, cols: 3, ox: 19, oy: 40 }
  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 476 : PALCO.largo.H}>
      <TituloV4 retrato={retrato} w={retrato ? 226 : 860}>
        {`E ${config.quer} numa mesma caixa, com ${config.caixas} caixas?`}
      </TituloV4>
      <Contador retrato={retrato}>{`Total: ${q * config.caixas + (comExtra ? 1 : 0)}`}</Contador>
      {Array.from({ length: config.caixas }, (_, i) => (
        <Caixa
          // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
          key={i}
          index={i}
          q={q}
          extra={comExtra && i === 0}
          fant={fant}
          pisca={pisca}
          alvo={config.quer}
          geo={geo(i)}
          fs={retrato ? 15 : 20}
        />
      ))}
      <Cartas4
        options={config.options ?? []}
        escolha={resposta}
        marks={marks}
        disabled={disabled}
        onPick={(n) => (onDecide ?? onPlay)({ ...play, resposta: n })}
        x={retrato ? 8 : 416}
        y={retrato ? 396 : 324}
        w={retrato ? 80 : 150}
        h={retrato ? 72 : 100}
        size={retrato ? 40 : 50}
        gap={retrato ? 10 : 16}
        largura={retrato ? 350 : 680}
        legenda="Cartas com números"
      />
    </Palco4>
  )
}

// ── O brinquedo do cartão: 2 caixas, a criança faz o Azar ────────────────────────────────────

function AzarBrinquedo({
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'piorcaso'>) {
  const [medida, retrato] = useRetrato()
  const [extra, mostrarExtra] = useMomento<number>()
  const quer = config.quer
  const espalha = piorcasoEspalha(config.caixas, quer)
  const caixas = play.caixas
  const total = caixas.reduce((a, b) => a + b, 0)
  const travado = disabled || mode === 'still'
  const pior = caixas.map(() => quer - 1).join(' e ')
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function porBola(k: number) {
    if (travado) return
    if (caixas.some((v) => v >= quer)) {
      onSay(`Uma caixa já tem ${quer}. Esvazie para testar de novo.`)
      return
    }
    if (total < espalha && (caixas[k] ?? 0) >= quer - 1) {
      mostrarExtra(k)
      onSay(`Assim fica com ${quer}! O Azar espalha: ponha na outra caixa.`)
      return
    }
    const next = caixas.map((v, i) => (i === k ? v + 1 : v))
    onPlay({ ...play, caixas: next })
    if ((next[k] ?? 0) >= quer)
      onSay(`${pior} é o pior caso. A ${total + 1}ª faz ${quer}! Volte ao cartão e escolha.`)
    else if (total + 1 === espalha)
      onSay(`${espalha} bolinhas: ${pior}, nenhuma com ${quer}. E a ${espalha + 1}ª?`)
  }
  function esvaziar() {
    if (travado) return
    onPlay({ ...play, caixas: caixas.map(() => 0) })
    onSay('Caixas vazias. Faça o Azar de novo.')
  }

  const geo = (i: number): Geo =>
    retrato
      ? { x: 8 + i * 179, y: 62, w: 171, h: 240, bw: 52, g: 12, cols: 2, ox: 27, oy: 34 }
      : { x: 176 + i * 420, y: 84, w: 330, h: 290, bw: 80, g: 16, cols: 3, ox: 29, oy: 48 }

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 396 : 486}>
      <TituloV4 retrato={retrato} w={retrato ? 226 : 860}>
        {retrato
          ? `${caixas.length} caixas: quando uma fica com ${quer}?`
          : `${caixas.length} caixas. Faça o Azar: quando alguma caixa fica com ${quer}?`}
      </TituloV4>
      <Contador retrato={retrato}>{`Total: ${total}`}</Contador>
      {caixas.map((q, i) => (
        <Caixa
          // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
          key={i}
          index={i}
          q={q}
          extra={extra === i}
          alvo={quer}
          geo={geo(i)}
          fs={retrato ? 15 : 20}
          disabled={travado}
          onTap={() => porBola(i)}
        />
      ))}
      <Botao4
        label="Esvaziar as caixas"
        disabled={travado}
        onClick={esvaziar}
        x={retrato ? 8 : 392}
        y={retrato ? 320 : 398}
        w={retrato ? 350 : 320}
        h={retrato ? 60 : 68}
        size={retrato ? 20 : 22}
      />
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

const COR_FIG: readonly (readonly [string, string])[] = [
  ['#e8443a', '#9e2a22'],
  ['#1b5cf3', '#0a2a7a'],
  ['#0f9a55', '#0a6e3c'],
  ['#ffc02e', '#b98100'],
]

function bolaFixa(x: number, y: number, r: number, i: number) {
  const [fill, stroke] = COR_FIG[i % 4] ?? ['#1b5cf3', '#0a2a7a']
  return (
    <g key={`b${i}`}>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={fill}
        stroke={stroke}
        strokeWidth={Math.max(2, Math.floor(r / 6))}
      />
      <path
        d={`M${Math.round(x - r * 0.5)} ${Math.round(y - r * 0.2)}q${Math.round(r * 0.2)} ${-Math.round(r * 0.35)} ${Math.round(r * 0.6)} ${-Math.round(r * 0.4)}`}
        stroke="#fff"
        strokeWidth={Math.max(2, Math.floor(r / 5))}
        fill="none"
        strokeLinecap="round"
        opacity=".5"
      />
    </g>
  )
}

function caixaFig(x: number, y: number, w: number, h: number, key: number) {
  return (
    <g key={key}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="12"
        fill="#e8c48f"
        stroke="#b98a4a"
        strokeWidth="4"
      />
      <rect x={x + 6} y={y + 6} width={w - 12} height="12" rx="6" fill="#c99a5a" />
    </g>
  )
}

function PiorcasoFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const n = config.caixas
  const q = `Em ${n} caixas, quantas bolinhas, no mínimo, garantem ${config.quer} numa mesma caixa?`
  const label = `${q} ${EXTENSO[n] ?? n} caixas vazias e um monte de bolinhas.`
  return (
    <div ref={medida}>
      <FiguraI4 retrato={retrato} label={label}>
        {retrato ? (
          <>
            <TextoSvg x={171} y={26} size={17}>
              {`Em ${n} caixas, quantas bolinhas,`}
            </TextoSvg>
            <TextoSvg x={171} y={48} size={17}>
              {`no mínimo, garantem ${config.quer}`}
            </TextoSvg>
            <TextoSvg x={171} y={70} size={17}>
              numa mesma caixa?
            </TextoSvg>
            {Array.from({ length: n }, (_, i) =>
              caixaFig(171 - (n * 106 + (n - 1) * 18) / 2 + i * 124, 88, 106, 84, i),
            )}
            <rect
              x="64"
              y="180"
              width="214"
              height="52"
              rx="26"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="3"
              strokeDasharray="9 7"
            />
            {Array.from({ length: 16 }, (_, i) =>
              bolaFixa(84 + (i % 8) * 25, 196 + Math.floor(i / 8) * 22, 10, i),
            )}
          </>
        ) : (
          <>
            <TextoSvg x={552} y={40} size={26}>
              {`Em ${n} caixas, quantas bolinhas, no mínimo,`}
            </TextoSvg>
            <TextoSvg x={552} y={74} size={26}>
              {`garantem ${config.quer} numa mesma caixa?`}
            </TextoSvg>
            {Array.from({ length: n }, (_, i) =>
              caixaFig(340 - (n * 170 + (n - 1) * 40) / 2 + i * 210, 100, 170, 120, i),
            )}
            <TextoSvg x={340} y={250} size={24} baloo cor={I4.marrom}>
              {`${n} caixas`}
            </TextoSvg>
            <rect
              x="670"
              y="92"
              width="340"
              height="140"
              rx="40"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="4"
              strokeDasharray="12 10"
            />
            {Array.from({ length: 24 }, (_, i) =>
              bolaFixa(700 + (i % 8) * 40, 118 + Math.floor(i / 8) * 38, 16, i),
            )}
            <TextoSvg x={840} y={256} size={22} baloo cor={I4.marrom}>
              quantas bolinhas?
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function piorcasoCartao(config: Config) {
  return config.card ? <PiorcasoFigura config={config} /> : null
}
