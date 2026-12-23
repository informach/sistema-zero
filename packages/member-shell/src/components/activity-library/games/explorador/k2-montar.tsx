'use client'

import {
  type MontarPeca,
  montarCabe,
  montarCobertura,
  montarOcupadas,
} from '@sistemazero/core/activity-games/explorador/k2'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  K2_APAGADO,
  K2_CINZA,
  K2_TINTA,
  K2Estilos,
  LacunaK2,
  RotuloK2,
  TextoK2,
  useAviso,
  useRegistroK2,
} from './k2-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 6 · Montar sem perder nada (protótipo `C06-Montar`).
 * Momento 1 (base E03): à esquerda, o painel com o bloco em perspectiva e as vistas (o bloco, de
 * cima, de frente, do lado); à direita, os botões de vista e o registro “uma camada = ☐☐”. Com a
 * camada certa (`etapa-2`), ver de frente (ou do lado, ou o bloco) separa as camadas e abre
 * “2 camadas de 12 = ☐☐”. O erro troca a vista (`vista-cima` com o realce, `vista-frente2`,
 * `vista-camadas`). A vista escolhida é exploração: fica na tela, não na jogada.
 * Momento 2: o tabuleiro e os dominós. Tocar numa casa põe a peça (deitada ou em pé: “girar”);
 * a peça que passa da borda ou fica em cima de outra é recusada aqui, com o porquê. Depois de 4
 * peças, “completar” aparece se o resto ainda pode ser coberto; “desfazer” tira a última.
 * Coberto: “Quantos dominós?” pelo teclado (o erro faz as peças piscarem: `pisca`).
 */

const TOPO = '#ffd666'
const FRENTE = '#7fb0ff'
const LADO = '#f8b4cf'
const CAMADA2 = '#ffc02e'
/** O painel do desenho (coordenadas do quadro: as do protótipo menos 24 e 112). */
const PX = 20
const PY = 72
const PW = 500
const PH = 470
const G = 60
const GX = 142
const GY = 257
const LX = 266
/** Momento 2: a casa do tabuleiro e o canto dele. */
const C = 64
const BX = 60
const BY = 112
const DOM_CORES = ['#ffc02e', '#7fb0ff', '#f8b4cf', '#9fe3c0'] as const

type Vista = 'bloco' | 'camadas' | 'cima' | 'frente' | 'frente2' | 'lado' | 'lado2'
type Cubo = readonly [number, number, number]

const NOME_VISTA: Readonly<Record<Vista, string>> = {
  bloco: 'o bloco',
  camadas: 'as camadas',
  cima: 'de cima',
  frente: 'de frente',
  frente2: 'de frente',
  lado: 'do lado',
  lado2: 'do lado',
}
/** A vista que separa as camadas (o segundo passo). */
const SEPARA: Readonly<Partial<Record<Vista, Vista>>> = {
  frente: 'frente2',
  lado: 'lado2',
  bloco: 'camadas',
}

/** Cubos (x, y, z) em perspectiva isométrica, como no protótipo (o mesmo desenho do E03). */
function iso(
  cubos: readonly Cubo[],
  a: number,
  ox: number,
  oy: number,
  lift?: (z: number) => number,
) {
  const c = a * 0.866
  const sv = a * 0.5
  const ocupado = new Set(cubos.map((cubo) => cubo.join(',')))
  const ordem = [...cubos].sort((p, q) => p[2] - q[2] || p[0] + p[1] - (q[0] + q[1]))
  const faces: { key: string; points: string; fill: string }[] = []
  for (const [x, y, z] of ordem) {
    const dz = lift ? lift(z) : 0
    const P = (px: number, py: number, pz: number) =>
      `${(ox + (px - py) * c).toFixed(1)},${(oy + (px + py) * sv - pz * a - dz).toFixed(1)}`
    const igual = (qx: number, qy: number, qz: number) =>
      ocupado.has(`${qx},${qy},${qz}`) && (!lift || lift(qz) === dz)
    if (!igual(x, y, z + 1))
      faces.push({
        key: `t${x}-${y}-${z}`,
        points: `${P(x, y, z + 1)} ${P(x + 1, y, z + 1)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`,
        fill: TOPO,
      })
    if (!igual(x, y + 1, z))
      faces.push({
        key: `f${x}-${y}-${z}`,
        points: `${P(x, y + 1, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`,
        fill: FRENTE,
      })
    if (!igual(x + 1, y, z))
      faces.push({
        key: `l${x}-${y}-${z}`,
        points: `${P(x + 1, y, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x + 1, y, z + 1)}`,
        fill: LADO,
      })
  }
  return faces.map((f) => (
    <polygon
      key={f.key}
      points={f.points}
      fill={f.fill}
      stroke={K2_TINTA}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  ))
}

/** Uma grade de quadrados (a vista de cima, de frente ou do lado). */
function Grade({
  cols,
  rows,
  cor,
  corLinha,
  left,
  top,
}: Readonly<{
  cols: number
  rows: number
  cor: string
  corLinha?: (j: number) => string
  left: number
  top: number
}>) {
  return (
    <svg
      aria-hidden="true"
      className="fg-pop"
      width={cols * G + 6}
      height={rows * G + 6}
      style={{ ...em(left - 3, top - 3), zIndex: 4 }}
    >
      {Array.from({ length: rows * cols }, (_, k) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: as casas da grade, fixas
          key={k}
          x={(k % cols) * G + 3}
          y={Math.floor(k / cols) * G + 3}
          width={G}
          height={G}
          fill={corLinha ? corLinha(Math.floor(k / cols)) : cor}
          stroke={K2_TINTA}
          strokeWidth="3"
        />
      ))}
    </svg>
  )
}

function Desenho({
  left,
  top,
  width,
  height,
  children,
}: Readonly<{ left: number; top: number; width: number; height: number; children: ReactNode }>) {
  return (
    <svg
      aria-hidden="true"
      className="fg-pop"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ ...em(left, top), zIndex: 4 }}
    >
      {children}
    </svg>
  )
}

/** As etiquetas “camada 2” (em cima) e “camada 1”, à esquerda de uma grade de 2 linhas. */
function Camadas({ left, top, altura }: Readonly<{ left: number; top: number; altura: number }>) {
  return (
    <>
      {Array.from({ length: altura }, (_, j) => (
        <TextoK2
          // biome-ignore lint/suspicious/noArrayIndexKey: uma etiqueta por camada
          key={j}
          left={left}
          top={top + j * G + G / 2 - 16}
          largura={104}
          alinhar="right"
          tamanho={22}
          altura={32}
          cor={j === 0 ? COR.amareloEscuro : COR.azulEscuro}
        >
          camada {altura - j}
        </TextoK2>
      ))}
    </>
  )
}

export function MontarGame(props: ExploradorGameProps<'aula_con_montar'>) {
  return props.config.momento === 1 ? <Vistas {...props} /> : <Domino {...props} />
}

// ── Momento 1: as vistas do bloco ──────────────────────────────────────────────────────────

function Vistas({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_montar'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const [c, l, a] = config.bloco ?? [6, 2, 2]
  const camada = c * l
  const [vista, setVista] = useState<Vista>('bloco')
  const [viu, setViu] = useState(false)
  const [realce, setRealce] = useAviso<true>(3000)
  const registro = play.registro

  const reg = useRegistroK2({
    marks,
    registro,
    algarismos: config.registro,
    disabled: parado,
    onSay,
    onDigitou: (i, valor) =>
      decide({ ...play, registro: registroCom(registro, i, valor, config.registro.length) }),
    aberta: (feita) => {
      if (!feita(0)) return 0
      if ((viu || registro[1] != null) && !feita(1)) return 1
      return null
    },
  })
  const passo = !reg.feita(0) ? 0 : !viu && registro[1] == null ? 1 : 2

  // Cada conferência que pede uma vista a mostra (o porquê no material).
  const chave = [...marks].join(' ')
  useEffect(() => {
    const m = new Set(chave.split(' '))
    if (m.has('vista-cima')) {
      setVista('cima')
      if (m.has('realce')) setRealce(true)
    } else if (m.has('vista-frente2')) setVista('frente2')
    else if (m.has('vista-camadas')) setVista('camadas')
  }, [chave, setRealce])
  useEffect(() => {
    if (disabled && mode === 'play') setVista('camadas')
  }, [disabled, mode])

  const FALA: Readonly<Record<'bloco' | 'cima' | 'frente' | 'lado', string>> = {
    bloco: 'O bloco inteiro.',
    // As vistas dizem o que olhar, não a conta (antes, "De cima: 6 por 2." dava a camada pronta).
    cima: 'De cima: uma camada. Conte os quadradinhos dela.',
    frente: 'De frente: conte as camadas.',
    lado: 'Do lado: conte as camadas.',
  }
  function ver(v: 'bloco' | 'cima' | 'frente' | 'lado') {
    if (parado) return
    setRealce(null)
    if (passo === 1 && v !== 'cima') {
      setVista(SEPARA[v] ?? v)
      setViu(true)
      onSay(`São ${a} camadas iguais. Complete: ${a} camadas de ${camada} é quanto?`)
      return
    }
    setVista(passo >= 2 && v !== 'cima' ? (SEPARA[v] ?? v) : v)
    if (passo === 1 && v === 'cima') {
      onSay('De cima você vê uma camada só. Olhe de frente para contar as camadas.')
      return
    }
    onSay(FALA[v])
  }

  const bloco: Cubo[] = []
  for (let z = 0; z < a; z++)
    for (let y = 0; y < l; y++) for (let x = 0; x < c; x++) bloco.push([x, y, z])
  const corCamada = (j: number) => (j === 0 ? CAMADA2 : FRENTE)
  let desenho: ReactNode = null
  if (vista === 'bloco')
    desenho = (
      <Desenho left={PX + 20} top={PY + 50} width={460} height={400}>
        {iso(bloco, 54, 137, 146)}
      </Desenho>
    )
  else if (vista === 'camadas')
    desenho = (
      <>
        <Desenho left={PX + 20} top={PY + 40} width={460} height={420}>
          {iso(bloco, 40, 160, 258, (z) => 176 * z)}
        </Desenho>
        <TextoK2 left={PX + 400} top={PY + 158} tamanho={22} cor={COR.amareloEscuro}>
          camada 2
        </TextoK2>
        <TextoK2 left={PX + 400} top={PY + 334} tamanho={22} cor={COR.azulEscuro}>
          camada 1
        </TextoK2>
      </>
    )
  else if (vista === 'cima') desenho = <Grade cols={c} rows={l} cor={TOPO} left={GX} top={GY} />
  else if (vista === 'frente' || vista === 'frente2')
    desenho = (
      <>
        <Grade
          cols={c}
          rows={a}
          cor={FRENTE}
          corLinha={vista === 'frente2' ? corCamada : undefined}
          left={GX}
          top={GY}
        />
        {vista === 'frente2' ? <Camadas left={GX - 114} top={GY} altura={a} /> : null}
      </>
    )
  else
    desenho = (
      <>
        <Grade
          cols={l}
          rows={a}
          cor={LADO}
          corLinha={vista === 'lado2' ? (j) => (j === 0 ? CAMADA2 : LADO) : undefined}
          left={LX}
          top={GY}
        />
        {vista === 'lado2' ? <Camadas left={LX - 114} top={GY} altura={a} /> : null}
      </>
    )

  const botoes = [
    ['bloco', 'o bloco', '#ffffff'],
    ['cima', 'de cima', TOPO],
    ['frente', 'de frente', FRENTE],
    ['lado', 'do lado', LADO],
  ] as const
  const segunda = reg.feita(0)
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K2Estilos />
      <div
        aria-hidden="true"
        style={{
          ...em(PX, PY, PW, PH),
          borderRadius: 28,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
        }}
      />
      <TextoK2 left={PX + 22} top={PY + 12} tamanho={26} cor={tema.deep}>
        {NOME_VISTA[vista]}
      </TextoK2>
      {desenho}
      {realce && vista === 'cima' ? (
        <span
          aria-hidden="true"
          style={{
            ...em(GX - 10, GY - 10, c * G + 20, l * G + 20),
            borderRadius: 14,
            boxShadow: `0 0 0 6px ${CAMADA2}`,
            zIndex: 7,
            animation: 'k2-brilha 1s ease-in-out 3',
          }}
        />
      ) : null}
      {botoes.map(([v, texto, tinta], i) => {
        const ligado =
          vista === v ||
          (v === 'frente' && vista === 'frente2') ||
          (v === 'lado' && vista === 'lado2') ||
          (v === 'bloco' && vista === 'camadas')
        return (
          <button
            key={v}
            type="button"
            aria-label={texto}
            aria-pressed={ligado}
            disabled={parado}
            onClick={() => ver(v)}
            className="flex items-center justify-center border-0 active:translate-y-1"
            style={{
              ...em(542 + (i % 2) * 302, 76 + Math.floor(i / 2) * 76, 286, 64),
              ...BALOO,
              gap: 10,
              borderRadius: 22,
              fontSize: 26,
              cursor: parado ? 'default' : 'pointer',
              background: ligado ? tema.main : '#ffffff',
              color: ligado ? '#ffffff' : tema.deep,
              boxShadow: ligado
                ? `0 6px 0 ${tema.step}`
                : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
              zIndex: 8,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 24,
                height: 24,
                borderRadius: 7,
                background: tinta,
                boxShadow: `inset 0 0 0 3px ${K2_TINTA}`,
              }}
            />
            {texto}
          </button>
        )
      })}
      <RotuloK2 left={542} top={232} cor={tema.deep}>
        Registro
      </RotuloK2>
      <TextoK2 left={542} top={260} altura={70} tamanho={27}>
        uma camada =
      </TextoK2>
      <LacunaK2
        i={0}
        teclado={reg.teclado}
        registro={registro}
        algarismos={config.registro}
        errada={reg.errada}
        marks={marks}
        tema={tema}
        left={728}
        top={260}
        largura={50}
        disabled={parado}
        rotulo={`Uma camada: ${registro[0] ?? 'vazia'}`}
      />
      <TextoK2 left={542} top={344} altura={40} tamanho={27} cor={segunda ? K2_TINTA : K2_APAGADO}>
        {/* O número de camadas só depois de olhar de frente ou do lado; a camada, depois do registro. */}
        {passo >= 2 ? a : '__'} camadas de {segunda ? camada : '__'}
      </TextoK2>
      <TextoK2 left={542} top={388} altura={70} tamanho={30} cor={segunda ? K2_TINTA : K2_APAGADO}>
        =
      </TextoK2>
      <LacunaK2
        i={1}
        teclado={reg.teclado}
        registro={registro}
        algarismos={config.registro}
        errada={reg.errada}
        marks={marks}
        tema={tema}
        left={576}
        top={388}
        largura={50}
        disabled={parado || !segunda || reg.aberta !== 1}
        rotulo={`O bloco todo: ${registro[1] ?? 'vazio'}`}
      />
      <TecladoAula teclado={reg.teclado} tema={tema} disabled={parado} left={844} top={232} />
    </QuadroAula>
  )
}

// ── Momento 2: o tabuleiro de dominós ──────────────────────────────────────────────────────

/** A peça de exemplo: o tamanho e o risco do meio. */
const AMOSTRA = {
  h: { w: 128, h: 64, lx: 62, ly: 8, lw: 3, lh: 42 },
  v: { w: 64, h: 128, lx: 8, ly: 59, lw: 42, lh: 3 },
} as const

function Domino({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_montar'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const tabuleiro = config.tabuleiro ?? [4, 6]
  const [linhas, colunas] = tabuleiro
  const [o, setO] = useState<'h' | 'v'>('h')
  const [ruim, setRuim] = useAviso<number>(600)
  const pecas = play.pecas
  const registro = play.registro
  const ocupadas = montarOcupadas(pecas, colunas)
  const coberto = ocupadas.size === linhas * colunas

  const reg = useRegistroK2({
    marks,
    registro,
    algarismos: config.registro,
    disabled: parado,
    onSay,
    onDigitou: (i, valor) =>
      decide({ ...play, registro: registroCom(registro, i, valor, config.registro.length) }),
    aberta: (feita) => (coberto && !feita(0) ? 0 : null),
  })
  const passo = coberto ? 1 : 0
  const resto = coberto ? null : montarCobertura(tabuleiro, pecas)
  const podeCompletar = !parado && !coberto && pecas.length >= 4 && resto !== null
  const pisca = marks.has('pisca')

  function coloca(novas: readonly MontarPeca[]) {
    onPlay({ ...play, pecas: novas, registro: [] })
    if (montarOcupadas(novas, colunas).size === linhas * colunas) {
      onSay('Tudo coberto, sem buraco! Quantos dominós você usou?')
      return
    }
    if (!montarCobertura(tabuleiro, novas))
      onSay('Cuidado: assim sobra um buraco que nenhum dominó cobre. Use desfazer.')
    else if (novas.length === 4) onSay('Muito bem. Continue, ou toque em completar.')
    else onSay('Mais uma peça.')
  }
  function poe(r: number, c: number) {
    if (parado || coberto) return
    const peca: MontarPeca = { r, c, o }
    const cabe = montarCabe(tabuleiro, pecas, peca)
    if (cabe !== 'cabe') {
      setRuim(r * colunas + c)
      onSay(
        cabe === 'em-cima'
          ? 'Ficaria em cima de outra peça.'
          : `Não cabe aqui: passou da borda.${o === 'h' ? ' Tente girar.' : ''}`,
      )
      return
    }
    coloca([...pecas, peca])
  }
  function girar() {
    if (parado) return
    const novo = o === 'h' ? 'v' : 'h'
    setO(novo)
    onSay(
      novo === 'v'
        ? 'Agora a peça está em pé. Continua cobrindo 2 quadradinhos.'
        : 'Agora a peça está deitada.',
    )
  }
  function desfazer() {
    if (parado || !pecas.length) return
    onPlay({ ...play, pecas: pecas.slice(0, -1), registro: [] })
    onSay('Tirei a última peça.')
  }
  function completar() {
    if (!podeCompletar || !resto) return
    coloca([...pecas, ...resto])
  }

  const amostra = AMOSTRA[o]
  const botao = {
    ...BALOO,
    border: 0,
    borderRadius: 22,
    fontSize: 26,
    cursor: parado ? 'default' : 'pointer',
  } as const
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K2Estilos />
      <TextoK2 left={BX} top={72} tamanho={22} cor={tema.deep}>
        tabuleiro {linhas} por {colunas}
      </TextoK2>
      <div
        aria-hidden="true"
        style={{
          ...em(BX - 6, BY - 6, colunas * C + 12, linhas * C + 12),
          borderRadius: 14,
          background: tema.deep,
          zIndex: 3,
        }}
      />
      {Array.from({ length: linhas * colunas }, (_, k) => {
        const r = Math.floor(k / colunas)
        const c = k % colunas
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as casas do tabuleiro, fixas
            key={k}
            type="button"
            aria-label={`Casa ${r + 1}, ${c + 1}${ocupadas.has(k) ? ', coberta' : ', livre'}`}
            disabled={parado}
            onClick={() => poe(r, c)}
            className={cn('border-0 p-0', ruim === k && 'fg-wrong')}
            style={{
              ...em(BX + c * C, BY + r * C, C, C),
              background: ruim === k ? COR.vermelhoClaro : '#ffffff',
              boxShadow: `inset 0 0 0 1px ${tema.edge}`,
              cursor: parado || coberto ? 'default' : 'pointer',
              zIndex: 4,
            }}
          />
        )
      })}
      {pecas.map((d, i) => {
        const deitada = d.o === 'h'
        const x = BX + d.c * C + 4
        const y = BY + d.r * C + 4
        const w = deitada ? 2 * C - 8 : C - 8
        const h = deitada ? C - 8 : 2 * C - 8
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças entram em ordem
            key={i}
            aria-hidden="true"
            className={cn(pisca ? 'fg-wrong' : i === pecas.length - 1 && 'fg-pop')}
            style={{
              ...em(x, y, w, h),
              boxSizing: 'border-box',
              borderRadius: 12,
              background: DOM_CORES[i % 4],
              border: `3px solid ${K2_TINTA}`,
              boxShadow: pisca ? `0 0 0 4px ${COR.vermelho}` : undefined,
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: deitada ? w / 2 - 4.5 : 7,
                top: deitada ? 7 : h / 2 - 4.5,
                width: deitada ? 3 : w - 20,
                height: deitada ? h - 20 : 3,
                background: K2_TINTA,
                opacity: 0.35,
              }}
            />
          </span>
        )
      })}
      <RotuloK2 left={496} top={84} cor={tema.deep}>
        a peça agora:
      </RotuloK2>
      <div
        aria-hidden="true"
        className="grid place-items-center"
        style={{
          ...em(496, 110, 180, 150),
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
        }}
      >
        <span
          style={{
            position: 'relative',
            width: amostra.w,
            height: amostra.h,
            boxSizing: 'border-box',
            borderRadius: 12,
            background: '#ffc02e',
            border: `3px solid ${K2_TINTA}`,
            transition: 'width .25s ease, height .25s ease',
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: amostra.lx,
              top: amostra.ly,
              width: amostra.lw,
              height: amostra.lh,
              background: K2_TINTA,
              opacity: 0.35,
            }}
          />
        </span>
      </div>
      <button
        type="button"
        aria-label="Girar a peça"
        disabled={parado}
        onClick={girar}
        className="flex items-center justify-center active:translate-y-1"
        style={{
          ...em(694, 110, 150, 72),
          ...botao,
          gap: 6,
          fontSize: 28,
          background: tema.main,
          color: '#ffffff',
          boxShadow: `0 7px 0 ${tema.step}`,
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M19 12a7 7 0 1 1-2.05-4.95"
            stroke="#ffffff"
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M20 4v5h-5"
            stroke="#ffffff"
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        girar
      </button>
      <RotuloK2 left={694} top={194} largura={150} alinhar="center" cor={K2_CINZA}>
        {o === 'h' ? 'deitada' : 'em pé'}
      </RotuloK2>
      <button
        type="button"
        aria-label="Desfazer a última peça"
        disabled={parado || !pecas.length}
        onClick={desfazer}
        className="active:translate-y-1"
        style={{
          ...em(496, 280, 170, 64),
          ...botao,
          background: '#ffffff',
          color: tema.deep,
          boxShadow: `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
        }}
      >
        desfazer
      </button>
      {podeCompletar ? (
        <button
          type="button"
          aria-label="Completar o resto"
          onClick={completar}
          className="fg-pop active:translate-y-1"
          style={{
            ...em(680, 280, 160, 64),
            ...botao,
            background: '#ffc02e',
            color: K2_TINTA,
            boxShadow: `0 6px 0 ${COR.amareloEscuro}`,
          }}
        >
          completar
        </button>
      ) : null}
      <RotuloK2 left={BX} top={BY + linhas * C + 18} largura={400} cor={K2_CINZA} tamanho={19}>
        Cubra tudo: sem buraco e sem peça em cima de outra.
      </RotuloK2>
      {coberto ? (
        <>
          <TextoK2 left={496} top={368} tamanho={30} altura={40}>
            Quantos dominós?
          </TextoK2>
          <LacunaK2
            i={0}
            teclado={reg.teclado}
            registro={registro}
            algarismos={config.registro}
            errada={reg.errada}
            marks={marks}
            tema={tema}
            left={496}
            top={416}
            disabled={parado}
            rotulo={`Quantos dominós: ${registro[0] ?? 'vazio'}`}
          />
        </>
      ) : null}
      <TecladoAula teclado={reg.teclado} tema={tema} disabled={parado} left={844} top={232} />
    </QuadroAula>
  )
}
