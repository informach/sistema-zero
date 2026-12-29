'use client'

import {
  ARQ_SEMELHANCA_COPIAS,
  ARQ_SEMELHANCA_FIGURAS,
  type ArqSemelhancaFigura,
  arqSemelhancaCorresponde,
  arqSemelhancaFala,
  arqSemelhancaMaximos,
} from '@sistemazero/core/activity-games/explorador/q1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1, corQ1, LinhaQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto, useX2Treme } from './x2-comum'

/**
 * Arquiteto · Aula 15 · Mesma forma (protótipo `A15-Semelhanca`). O menor e o maior (o menor
 * ampliado 2 vezes, desenhado girado). Ligar os lados: toque-toque num lado do menor e no
 * correspondente do maior (o par certo ganha a mesma marca |, ||, |||; o errado a tela recusa).
 * Momento 1: cobrir o maior com 4 cópias do menor (arrastar a cópia até um espaço tracejado, ou
 * tocar a cópia e o espaço, ou só o espaço; a do meio gira) e o registro “área: × ☐” e
 * “maior: 4 × 6 = ☐☐”. Momento 2: “área do maior = ☐☐” direto; os erros mostram as cópias que
 * cobririam (24: 2 cópias, só metade; 36: 3).
 */

type Ponto = readonly [number, number]
type Geo = Readonly<{
  menor: readonly [Ponto, Ponto, Ponto]
  maior: readonly [Ponto, Ponto, Ponto]
  rotMenor: Ponto
  rotMaior: Ponto
  /** A cópia da pilha (largura e altura do canto de ângulo reto do maior); sem ela, 102 × 136. */
  copia?: Ponto
}>
/**
 * Os vértices (coordenadas do quadro): o lado `i` vai do vértice `i` ao `i + 1`, e o lado `i` do
 * maior corresponde ao lado `i` do menor (como `ARQ_SEMELHANCA_FIGURAS`).
 */
const GEO: Readonly<Record<ArqSemelhancaFigura, Geo>> = {
  // 3-4-5 (34 px por unidade); o maior 6-8-10 com o lado 8 em pé.
  retangulo: {
    menor: [
      [86, 256],
      [86, 358],
      [222, 358],
    ],
    maior: [
      [412, 458],
      [616, 458],
      [616, 186],
    ],
    rotMenor: [68, 204],
    rotMaior: [416, 128],
  },
  // 6-5-5 (30 px por unidade), base deitada; o maior 12-10-10 com a base em pé.
  isosceles: {
    menor: [
      [56, 358],
      [236, 358],
      [146, 238],
    ],
    maior: [
      [616, 468],
      [616, 108],
      [376, 288],
    ],
    rotMenor: [48, 188],
    rotMaior: [376, 88],
  },
  // 5-12-13 (11 px por unidade); o maior 10-24-26 com o lado 24 em pé. A cópia é o canto de baixo
  // à direita do maior: 55 × 132 (Visionário 15).
  'retangulo-5-12-13': {
    menor: [
      [86, 303],
      [86, 358],
      [218, 358],
    ],
    maior: [
      [506, 458],
      [616, 458],
      [616, 194],
    ],
    // O título acima da etiqueta do 13 (a hipotenusa, deitada): com 251 a etiqueta cobria o título.
    rotMenor: [68, 223],
    rotMaior: [430, 136],
    copia: [55, 132],
  },
  // 13-14-15 (10 px por unidade), base 14 deitada e altura 12; o maior 26-28-30 com a base em pé
  // (Visionário 15, só o momento 2: sem cópia).
  'escaleno-13-14-15': {
    menor: [
      [110, 238],
      [60, 358],
      [200, 358],
    ],
    maior: [
      [376, 368],
      [616, 468],
      [616, 188],
    ],
    rotMenor: [48, 188],
    rotMaior: [376, 130],
  },
  // 8-15-17 (9 px por unidade); o maior 16-30-34 com o lado 30 em pé. A cópia é o canto de baixo à
  // direita do maior: 72 × 135 (Realizador 36, momento 1).
  'retangulo-8-15-17': {
    menor: [
      [86, 286],
      [86, 358],
      [221, 358],
    ],
    maior: [
      [472, 458],
      [616, 458],
      [616, 188],
    ],
    rotMenor: [68, 234],
    rotMaior: [420, 130],
    copia: [72, 135],
  },
  // 10-10-16 (11 px por unidade), base 16 deitada e altura 6; o maior 20-20-32 com a base em pé
  // (Realizador 36, só o momento 2: sem cópia).
  'isosceles-10-10-16': {
    menor: [
      [60, 358],
      [236, 358],
      [148, 292],
    ],
    maior: [
      [616, 468],
      [616, 116],
      [484, 292],
    ],
    rotMenor: [48, 222],
    rotMaior: [404, 76],
  },
}
const MARCA = ['|', '||', '|||']
// A cópia do menor na pilha (a forma do canto de ângulo reto do maior) e a coluna do registro.
const COPIA: Ponto = [102, 136]
const PILHA: Ponto = [246, 388]
const RX = 700

const caminho = (pts: readonly Ponto[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')} Z`
const meio = (p: Ponto, q: Ponto): Ponto => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
/** O centro da etiqueta do lado pq, para fora do triângulo (`o` = o terceiro vértice). */
function etiqueta(p: Ponto, q: Ponto, o: Ponto, fora = 34): Ponto {
  const [mx, my] = meio(p, q)
  const dx = q[0] - p[0]
  const dy = q[1] - p[1]
  const L = Math.hypot(dx, dy)
  let nx = -dy / L
  let ny = dx / L
  if (nx * (mx - o[0]) + ny * (my - o[1]) < 0) {
    nx = -nx
    ny = -ny
  }
  return [Math.round(mx + nx * fora), Math.round(my + ny * fora)]
}
const etiquetas = (v: readonly [Ponto, Ponto, Ponto]) =>
  [0, 1, 2].map((i) => etiqueta(v[i] as Ponto, v[(i + 1) % 3] as Ponto, v[(i + 2) % 3] as Ponto))
/** Os 4 triângulos dos pontos médios do maior: os 3 dos cantos e o do meio (o último). */
function espacos(v: readonly [Ponto, Ponto, Ponto]) {
  const [a, b, c] = v
  const ab = meio(a, b)
  const bc = meio(b, c)
  const ca = meio(c, a)
  const tris: readonly (readonly Ponto[])[] = [
    [a, ab, ca],
    [b, bc, ab],
    [c, ca, bc],
    [ab, bc, ca],
  ]
  return tris.map((t) => {
    const xs = t.map((p) => p[0])
    const ys = t.map((p) => p[1])
    const x0 = Math.min(...xs)
    const y0 = Math.min(...ys)
    return {
      d: caminho(t),
      cx: Math.round(xs.reduce((s, v) => s + v, 0) / 3),
      cy: Math.round(ys.reduce((s, v) => s + v, 0) / 3),
      left: Math.round(x0),
      top: Math.round(y0),
      w: Math.round(Math.max(...xs) - x0),
      h: Math.round(Math.max(...ys) - y0),
      clip: `polygon(${t.map(([x, y]) => `${x - x0}px ${y - y0}px`).join(', ')})`,
    }
  })
}

export function ArqSemelhancaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_arq_semelhanca'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const figura = ARQ_SEMELHANCA_FIGURAS[config.figura]
  const menor: readonly number[] = figura.menor
  const maior: readonly number[] = figura.maior
  const geo = GEO[config.figura]
  const [PW, PH] = geo.copia ?? COPIA
  const tiles = espacos(geo.maior)
  const etqMenor = etiquetas(geo.menor)
  const etqMaior = etiquetas(geo.maior)
  const maximos = arqSemelhancaMaximos(config)
  const areaMaior = ARQ_SEMELHANCA_COPIAS * figura.area
  const certos = m1 ? [ARQ_SEMELHANCA_COPIAS, areaMaior] : [areaMaior]
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const [sel, setSel] = useState<{ de: 'menor' | 'maior'; i: number } | null>(null)
  const [selCopia, setSelCopia] = useState(false)
  const [treme, tremer] = useX2Treme()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const pares = acertou ? parCompleto(play.pares, config.figura) : play.pares
  const ligou = pares.every((b) => b !== null)
  const cobertos = acertou && m1 ? [true, true, true, true] : play.cobertos
  const cobriu = cobertos.every(Boolean)
  const cobrindo = m1 && ligou && !cobriu && !parado

  const pronto = ligou && (!m1 || cobriu)
  const aberta =
    parado || acertou || !pronto ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  function tocaLado(de: 'menor' | 'maior', i: number) {
    if (parado || acertou || ligou) return
    const usado = de === 'menor' ? play.pares[i] !== null : play.pares.includes(i)
    if (usado) return onSay(arqSemelhancaFala.usado)
    if (!sel || sel.de === de) {
      setSel({ de, i })
      return onSay(arqSemelhancaFala.escolheu(de))
    }
    const a = de === 'menor' ? i : sel.i
    const b = de === 'maior' ? i : sel.i
    setSel(null)
    if (!arqSemelhancaCorresponde(config, a, b)) {
      tremer(`par-${a}-${b}`)
      return onSay(arqSemelhancaFala.errado(menor[a] ?? 0, maior[b] ?? 0))
    }
    const novos = play.pares.map((p, k) => (k === a ? b : p))
    if (novos.every((p) => p !== null)) return decide({ ...play, pares: novos })
    onPlay({ ...play, pares: novos })
    onSay(arqSemelhancaFala.ligou(menor[a] ?? 0, maior[b] ?? 0))
  }
  function coloca(j: number) {
    if (!cobrindo) return
    if (play.cobertos[j]) return onSay(arqSemelhancaFala.coberto)
    const novos = play.cobertos.map((c, k) => c || k === j)
    setSelCopia(false)
    if (novos.every(Boolean)) return decide({ ...play, cobertos: novos })
    onPlay({ ...play, cobertos: novos })
    onSay(arqSemelhancaFala.cobriu(j === 3))
  }
  function tocaCopia() {
    if (!cobrindo) return
    setSelCopia(true)
    onSay(arqSemelhancaFala.copia)
  }
  /** Que espaço do maior a cópia cobre se for solta agora. */
  function alvoDe(_item: string, dx: number, dy: number): number | null {
    const cx = PILHA[0] + dx + PW / 2
    const cy = PILHA[1] + dy + PH / 2
    let melhor = -1
    let dist = Number.POSITIVE_INFINITY
    tiles.forEach((t, j) => {
      if (play.cobertos[j]) return
      const d = Math.hypot(cx - t.cx, cy - t.cy)
      if (d < dist) {
        dist = d
        melhor = j
      }
    })
    return melhor >= 0 && dist < 90 ? melhor : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    if (!cobrindo) return
    const lugar = alvoDe(item, dx, dy)
    if (lugar === null) return onSay(arqSemelhancaFala.longe)
    coloca(lugar)
    return true
  })
  const aceso = arrasto.previa(alvoDe)

  // No momento 2, um número errado mostra as cópias que ele cobriria (24: 2; 36: 3); o certo, 4.
  const mostra = (() => {
    if (m1) return 0
    if (acertou) return ARQ_SEMELHANCA_COPIAS
    const v = play.registro[0]
    if (v == null || !marks.has('lacuna-0') || v % figura.area) return 0
    const k = v / figura.area
    return k < ARQ_SEMELHANCA_COPIAS ? k : 0
  })()
  const cheio = (j: number) => (m1 ? cobertos[j] === true : j < mostra)
  const tilesVisiveis = tiles.filter((_t, j) => cheio(j) || (m1 && ligou))
  const arrastando = arrasto.arrasto !== null
  const bind = arrasto.bind('copia', !cobrindo)
  const passo = acertou ? maximos.length + 1 : !ligou ? 0 : m1 && !cobriu ? 1 : m1 ? 2 : 1
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const areaVista = acertou ? areaMaior : m1 ? (ok(1) ? areaMaior : null) : ok(0) ? areaMaior : null

  const chip = (de: 'menor' | 'maior', i: number) => {
    const [x, y] = (de === 'menor' ? etqMenor : etqMaior)[i] ?? [0, 0]
    const tam = (de === 'menor' ? menor : maior)[i] ?? 0
    const a = de === 'menor' ? i : pares.indexOf(i)
    const par = de === 'menor' ? pares[i] !== null : a >= 0
    const escolhido = sel?.de === de && sel.i === i
    const errado =
      treme?.startsWith('par-') && treme.split('-')[de === 'menor' ? 1 : 2] === String(i)
    return (
      <button
        key={`${de}-${i}`}
        type="button"
        aria-label={`Lado ${tam} do ${de}${par ? ', ligado' : ''}`}
        aria-pressed={escolhido}
        disabled={parado}
        onClick={() => tocaLado(de, i)}
        className={cn(
          'flex flex-col items-center justify-center border-0 p-0 active:translate-y-1',
          errado && 'fg-wrong',
        )}
        style={{
          ...BALOO,
          ...em(x - 32, y - 29, 64, 58),
          borderRadius: 16,
          color: COR.tinta,
          background: errado
            ? COR.vermelhoClaro
            : escolhido
              ? '#fff3c4'
              : par
                ? tema.bg
                : '#ffffff',
          boxShadow: errado
            ? `0 0 0 4px ${COR.vermelho}`
            : escolhido
              ? '0 0 0 4px #e8a317'
              : par
                ? `0 0 0 3px ${tema.main}`
                : `0 0 0 3px ${tema.edge}, 0 5px 0 3px ${tema.edge}`,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 8,
        }}
      >
        <span style={{ fontSize: 28, lineHeight: '28px' }}>{tam}</span>
        <span style={{ fontSize: 16, lineHeight: '14px', letterSpacing: 1, color: tema.main }}>
          {par ? MARCA[a] : ''}
        </span>
      </button>
    )
  }

  const copia = (
    <svg
      width={PW}
      height={PH}
      viewBox={`0 0 ${PW} ${PH}`}
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d={`M2 ${PH - 2} L${PW - 2} ${PH - 2} L${PW - 2} 2 Z`}
        fill={tema.light}
        stroke={tema.main}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    </svg>
  )
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 4 }}
      >
        <path
          d={caminho(geo.menor)}
          fill={tema.light}
          stroke={tema.main}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <path
          d={caminho(geo.maior)}
          fill="#ffffff"
          stroke={tema.main}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        {tilesVisiveis.map((t) => {
          const j = tiles.indexOf(t)
          return (
            <path
              key={t.d}
              data-espaco={j}
              d={t.d}
              fill={cheio(j) ? tema.light : 'none'}
              stroke={cheio(j) ? tema.main : tema.edge}
              strokeWidth={3}
              strokeDasharray={cheio(j) ? undefined : '8 6'}
              strokeLinejoin="round"
            />
          )
        })}
        <path
          d={caminho(geo.maior)}
          fill="none"
          stroke={tema.main}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      </svg>
      <TextoN1 left={geo.rotMenor[0]} top={geo.rotMenor[1]} tamanho={26} cor={tema.deep}>
        {`menor: área ${figura.area}`}
      </TextoN1>
      <TextoN1 left={geo.rotMaior[0]} top={geo.rotMaior[1]} tamanho={26} cor={tema.deep}>
        {`maior: área ${areaVista ?? '?'}`}
      </TextoN1>
      {cobrindo && aberta === null
        ? tiles.map((t, j) => (
            <button
              key={t.d}
              type="button"
              data-fg-alvo={aceso === j ? '' : undefined}
              aria-label={`Espaço ${j + 1} do maior, ${play.cobertos[j] ? 'coberto' : 'vazio'}`}
              onClick={() => coloca(j)}
              className="border-0 p-0"
              style={{
                ...em(t.left, t.top, t.w, t.h),
                background: !play.cobertos[j] && selCopia ? 'rgba(255,192,46,.35)' : 'transparent',
                clipPath: t.clip,
                cursor: 'pointer',
                zIndex: 6,
              }}
            />
          ))
        : null}
      {[0, 1, 2].map((i) => chip('menor', i))}
      {[0, 1, 2].map((i) => chip('maior', i))}
      {cobrindo ? (
        <>
          <RotuloN1
            left={PILHA[0] - 20}
            top={PILHA[1] - 34}
            largura={150}
            tamanho={17}
            cor={tema.deep}
            style={{ textAlign: 'center' }}
          >
            cópia do menor
          </RotuloN1>
          <span
            aria-hidden="true"
            style={{ ...em(PILHA[0] + 6, PILHA[1] + 6, PW, PH), opacity: 0.45, zIndex: 5 }}
          >
            {copia}
          </span>
          <button
            type="button"
            aria-label="Cópia do menor"
            aria-pressed={selCopia}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(tocaCopia)}
            className="border-0 bg-transparent p-0"
            style={{
              ...em(
                PILHA[0] + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                PILHA[1] + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                PW,
                PH,
              ),
              cursor: 'grab',
              touchAction: 'none',
              transform: arrastando ? 'scale(1.06) rotate(-3deg)' : undefined,
              filter: selCopia ? 'drop-shadow(0 0 6px #e8a317)' : undefined,
              zIndex: arrastando ? 50 : 9,
            }}
          >
            {copia}
          </button>
        </>
      ) : null}

      {/* O registro: lado, área e a área do maior, em linhas separadas */}
      <RotuloN1 left={RX} top={74} cor={tema.deep}>
        Registro
      </RotuloN1>
      <TextoN1 left={RX} top={100} tamanho={30} cor={corQ1(ligou)}>
        {ligou ? 'lado: × 2' : 'lado: × _'}
      </TextoN1>
      {m1 ? (
        <>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={146}
            texto="área: ×"
            tamanho={30}
            cor={corQ1(pronto)}
            indice={0}
            caixas={1}
            max={maximos[0] ?? 1}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="O fator da área"
          />
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={212}
            texto={`maior: ${ok(0) ? ARQ_SEMELHANCA_COPIAS : '_'} × ${figura.area} =`}
            tamanho={30}
            cor={corQ1(ok(0))}
            indice={1}
            caixas={String(areaMaior).length}
            max={maximos[1] ?? 2}
            valor={valor(1)}
            errada={marks.has('lacuna-1')}
            certa={ok(1)}
            disabled={parado || aberta !== 1}
            rotulo="A área do maior"
          />
        </>
      ) : (
        <LinhaQ1
          teclado={teclado}
          tema={tema}
          left={RX}
          top={150}
          texto="área do maior ="
          tamanho={30}
          cor={corQ1(ligou)}
          indice={0}
          caixas={String(areaMaior).length}
          max={maximos[0] ?? 2}
          valor={valor(0)}
          errada={marks.has('lacuna-0')}
          certa={ok(0)}
          disabled={parado || aberta !== 0}
          rotulo="A área do maior"
        />
      )}
      <span role="status" className="sr-only">
        {`Menor: lados ${menor.join(', ')}, área ${figura.area}. Maior: lados ${maior.join(', ')}. ${
          m1 ? `${cobertos.filter(Boolean).length} de 4 espaços cobertos.` : ''
        }`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={278}
        escala={0.85}
      />
    </QuadroAula>
  )
}

/** Os pares completos (para o fim, depois de passar): cada lado com o seu correspondente. */
function parCompleto(pares: readonly (number | null)[], figura: ArqSemelhancaFigura) {
  if (pares.every((b) => b !== null)) return pares
  const usados = new Set(pares.filter((b) => b !== null))
  return pares.map((b, a) => {
    if (b !== null) return b
    const livre = [0, 1, 2].find(
      (k) => !usados.has(k) && arqSemelhancaCorresponde({ figura }, a, k),
    )
    if (livre !== undefined) usados.add(livre)
    return livre ?? null
  })
}
