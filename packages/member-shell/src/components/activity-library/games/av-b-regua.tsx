'use client'

import { faiscaBorderSides } from '@sistemazero/core/activity-games'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  CartasDoCanvas,
  Encolhe,
  FormigaSvg,
  Maiuscula,
  m,
  palavra,
  TINTA,
  u,
  useDepois,
  useTreme,
  VERDE,
} from './av-b-pecas'
import { type FaiscaAvGameProps, PlacaDoZappy, placaAberta } from './faisca-av-kit'

/**
 * 08 · A régua quebrada (protótipo V08).
 * - Régua: a régua começa no meio (no 3, no 4); a fita (ou o lápis) vai de `from` a `to`. A
 *   criança toca nos pulinhos entre as marcas embaixo do objeto (cada um acende e conta) e escolhe a
 *   carta. No brinquedo do cartão não há cartas.
 * - Contorno: a volta da formiga nas duas figuras de quatro quadradinhos, depois da placa.
 */

/** Uma unidade da régua, em px (como no canvas). */
const U = 110
/** As beiradas: só o bico quebrado à esquerda e o fim da régua à direita (no celular cada px conta). */
const ESQ = 56
const DIR = 44
const TOPO = 150
const BASE = 254

export function ReguaAv({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaAvGameProps<'regua'>) {
  const { start, end, from, to } = config
  const lapis = config.object === 'lapis'
  const n = end - start
  const X = (value: number) => ESQ + (value - start) * U
  const largura = X(end) + DIR
  const hops = play.hops
  const toy = mode === 'toy'
  const still = mode === 'still'
  const [fora, tremer] = useTreme<number>()
  const depois = useDepois()
  const xa = X(from)
  const xb = X(to)

  function pulo(index: number) {
    if (disabled || still) return
    if (hops.includes(index)) {
      onSay('Esse pulinho já contou!')
      return
    }
    const valor = start + index
    if (valor < from || valor >= to) {
      tremer(index)
      onSay(`Esse pulinho fica fora ${lapis ? 'do lápis' : 'da fita'}.`)
      return
    }
    const next = [...hops, index]
    onPlay({ ...play, hops: next })
    onSay(String(next.length))
    const todos = to - from
    const dentro = next.filter((hop) => start + hop >= from && start + hop < to).length
    if (dentro === todos)
      depois(
        () =>
          onSay(
            toy
              ? 'Você contou os pulinhos! Agora escolha no cartão.'
              : `Contou ${palavra(todos)} pulinhos! Agora toque na carta.`,
          ),
        700,
      )
  }

  const corpo = `M${ESQ - 46} ${TOPO} L${X(end) + 40} ${TOPO} L${X(end) + 40} ${BASE} L${ESQ - 46} ${BASE} L${ESQ - 30} ${BASE - 20} L${ESQ - 54} ${BASE - 44} L${ESQ - 28} ${BASE - 66} L${ESQ - 50} ${TOPO + 16} Z`
  const marcas = Array.from(
    { length: n + 1 },
    (_, i) => `M${X(start + i)} ${TOPO} L${X(start + i)} ${TOPO + 40}`,
  ).join(' ')
  const acesos = hops
    .map((hop) => {
      const a = X(start + hop)
      const b = a + U
      return `M${a + 3} ${TOPO + 3} L${b - 3} ${TOPO + 3} L${b - 3} ${TOPO + 44} L${a + 3} ${TOPO + 44} Z`
    })
    .join(' ')
  const guias = `M${xa} ${lapis ? 86 : 82} L${xa} ${TOPO} M${xb} ${lapis ? 64 : 82} L${xb} ${TOPO}`
  const y1 = 40
  const y2 = 88
  const pb = xb - 70
  let risca = ''
  for (let x = xa + 30; x < xb - 10; x += 40) risca += `M${x} 48 l14 22 `
  const errada = play.answer !== null && marks.has(`carta-${play.answer}`) ? play.answer : null

  return (
    <div className="flex w-full flex-col items-center gap-8 py-2">
      <Encolhe
        largura={largura}
        altura={262}
        label={`Régua quebrada do ${start} ao ${end}. ${lapis ? 'O lápis' : 'A fita'} vai do ${from} ao ${to}.`}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${largura} 262`}
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path d={corpo} fill="#ffd666" stroke="#b98100" strokeWidth="4" strokeLinejoin="round" />
          {acesos ? <path d={acesos} fill="#bfe8d0" /> : null}
          <path d={marcas} stroke={TINTA} strokeWidth="4" strokeLinecap="round" />
          <path d={guias} stroke={TINTA} strokeWidth="3" strokeDasharray="6 7" fill="none" />
          {lapis ? (
            <>
              <path
                d={`M${xa + 34} ${y1} L${pb} ${y1} L${pb} ${y2} L${xa + 34} ${y2} Z`}
                fill="#ffc02e"
                stroke={TINTA}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d={`M${pb} ${y1} L${xb} ${y1 + 24} L${pb} ${y2} Z`}
                fill="#f2c9a0"
                stroke={TINTA}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d={`M${xb - 22} ${y1 + 16} L${xb} ${y1 + 24} L${xb - 22} ${y1 + 32} Z`}
                fill={TINTA}
              />
              <path
                d={`M${xa} ${y1} L${xa + 34} ${y1} L${xa + 34} ${y2} L${xa} ${y2} Z`}
                fill="#f368a6"
                stroke={TINTA}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <rect
                x={xa}
                y={36}
                width={xb - xa}
                height={46}
                rx={8}
                fill="#f8b4cf"
                stroke="#e07aa6"
                strokeWidth="4"
              />
              {risca ? <path d={risca} stroke="#e07aa6" strokeWidth="3" fill="none" /> : null}
            </>
          )}
          {hops.map((hop) => {
            const a = X(start + hop)
            const b = a + U
            return (
              <path
                key={hop}
                d={`M${a + 4} ${TOPO - 2} Q ${a + U / 2} ${TOPO - 66} ${b - 4} ${TOPO - 2}`}
                stroke={VERDE.main}
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        {Array.from({ length: n + 1 }, (_, i) => {
          const valor = start + i
          return (
            <span
              key={valor}
              aria-hidden="true"
              className="sz-display absolute rounded-full text-center font-extrabold"
              style={{
                left: u(X(valor) - 30),
                top: u(202),
                width: u(60),
                height: u(50),
                fontSize: u(36),
                lineHeight: u(50),
                color: TINTA,
                zIndex: 3,
                boxShadow: errada === valor ? 'inset 0 0 0 4px #cf3f36' : 'none',
              }}
            >
              {valor}
            </span>
          )
        })}
        {Array.from({ length: n }, (_, index) => {
          const on = hops.includes(index)
          const ordem = hops.indexOf(index) + 1
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: o pulinho é a posição
              key={index}
              type="button"
              aria-label={`Pulinho do ${start + index} ao ${start + index + 1}`}
              aria-pressed={on}
              disabled={disabled || still}
              onClick={() => pulo(index)}
              className={cn('absolute', fora === index && 'fg-wrong')}
              style={{
                // O alvo vai do lápis até as marcas: no celular a régua encolhe e o dedo precisa de lugar.
                left: u(X(start + index)),
                top: u(20),
                width: u(U),
                height: u(180),
                zIndex: 5,
              }}
            >
              <span
                className="sz-display absolute left-1/2 box-border rounded-full text-center font-extrabold text-white"
                style={{
                  top: u(74),
                  width: u(44),
                  height: u(44),
                  marginLeft: u(-22),
                  fontSize: u(26),
                  lineHeight: u(38),
                  background: on ? VERDE.main : 'rgba(255,255,255,.6)',
                  border: `${u(3)} ${on ? 'solid' : 'dashed'} ${VERDE.main}`,
                }}
              >
                {on ? ordem : ''}
              </span>
            </button>
          )
        })}
      </Encolhe>
      {toy || still || !config.options ? null : (
        <CartasDoCanvas
          options={config.options}
          value={play.answer}
          disabled={disabled}
          marks={marks}
          passou={false}
          onPick={(answer) => (onDecide ?? onPlay)({ ...play, answer })}
        />
      )}
    </div>
  )
}

// ── A volta da formiga ────────────────────────────────────────────────────────────────────

const UC = 120

type Lado = Readonly<{
  x: number
  y: number
  lado: number
  px: number
  py: number
  h: boolean
  /** A área de toque (invisível), em unidades da figura: ver `alvoDoLado`. */
  alvo: readonly (readonly [number, number])[]
}>

/** Quanto a área de toque de um lado vai para fora da figura e para dentro dela. */
const FORA = 54
const DENTRO = 58

/** Para fora (n) e no sentido do relógio (t), de cada lado: 0 cima, 1 direita, 2 baixo, 3 esquerda. */
const EIXOS = [
  { n: [0, -1], t: [1, 0], s: [0, 0] },
  { n: [1, 0], t: [0, 1], s: [1, 0] },
  { n: [0, 1], t: [-1, 0], s: [1, 1] },
  { n: [-1, 0], t: [0, -1], s: [0, 1] },
] as const

/**
 * A área de toque de um lado: um traço bem mais grosso que o desenhado (FORA para fora, DENTRO
 * para dentro), cortado em cada ponta pela vizinha. Seguindo reto, o corte é reto; num canto, é a
 * diagonal de 45° que passa pelo canto, então dois lados vizinhos nunca disputam o mesmo ponto.
 */
function alvoDoLado(
  tem: (x: number, y: number) => boolean,
  x: number,
  y: number,
  lado: number,
): [number, number][] {
  const { n, t, s } = EIXOS[lado] ?? EIXOS[0]
  // Na ponta: canto para fora (+1), reto (0) ou canto para dentro (-1).
  const ponta = (sinal: number) => {
    const vx = x + sinal * t[0]
    const vy = y + sinal * t[1]
    if (tem(vx + n[0], vy + n[1])) return -1
    return tem(vx, vy) ? 0 : 1
  }
  const ini = ponta(-1)
  const fim = ponta(1)
  const L = UC
  const sx = (x + s[0]) * UC
  const sy = (y + s[1]) * UC
  const ponto = (a: number, r: number): [number, number] => [
    sx + a * t[0] + r * n[0],
    sy + a * t[1] + r * n[1],
  ]
  return [
    ponto(-ini * FORA, FORA),
    ponto(L + fim * FORA, FORA),
    ponto(L - fim * DENTRO, -DENTRO),
    ponto(ini * DENTRO, -DENTRO),
  ]
}

/** Os lados da borda em volta da figura, no sentido do relógio, a partir do canto de cima. */
function ladosEmVolta(cells: readonly (readonly [number, number])[]): Lado[] {
  let w = 0
  let h = 0
  for (const [x, y] of cells) {
    w = Math.max(w, x + 1)
    h = Math.max(h, y + 1)
  }
  const dentro = new Set(cells.map(([cx0, cy0]) => `${cx0},${cy0}`))
  const tem = (tx: number, ty: number) => dentro.has(`${tx},${ty}`)
  const cx = w / 2
  const cy = h / 2
  const inicio = Math.atan2(-cy, -cx)
  return faiscaBorderSides(cells as [number, number][])
    .map((item) => {
      const [x, y, lado] = item.split(',').map(Number) as [number, number, number]
      const mx = lado === 1 ? x + 1 : lado === 3 ? x : x + 0.5
      const my = lado === 0 ? y : lado === 2 ? y + 1 : y + 0.5
      const angulo = (Math.atan2(my - cy, mx - cx) - inicio + Math.PI * 4) % (Math.PI * 2)
      return {
        x,
        y,
        lado,
        h: lado === 0 || lado === 2,
        px: (lado === 1 ? x + 1 : x) * UC,
        py: (lado === 2 ? y + 1 : y) * UC,
        alvo: alvoDoLado(tem, x, y, lado),
        angulo,
      }
    })
    .sort((a, b) => a.angulo - b.angulo)
    .map(({ angulo: _angulo, ...rest }) => rest)
}

/** “o quadrado” → “do quadrado”; “a fila” → “da fila”. */
const doNome = (name: string) =>
  name.startsWith('o ')
    ? `do ${name.slice(2)}`
    : name.startsWith('a ')
      ? `da ${name.slice(2)}`
      : `de ${name}`

export function ContornoAv({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  round,
}: FaiscaAvGameProps<'contorno'>) {
  const still = mode === 'still'
  const placa = placaAberta(config, round)
  const [piscar, setPiscar] = useState(false)
  const depois = useDepois()
  const figuras = config.figures.map((figure) => {
    let w = 0
    let h = 0
    for (const [x, y] of figure.cells) {
      w = Math.max(w, x + 1)
      h = Math.max(h, y + 1)
    }
    return { ...figure, w: w * UC, h: h * UC, lados: ladosEmVolta(figure.cells) }
  })
  const [f0, f1] = figuras
  const altura = Math.max(f0?.h ?? 0, f1?.h ?? 0)
  // Larga (como no protótipo): as duas lado a lado, a contagem do quadrado à esquerda e a da fila
  // embaixo. Estreita (celular): uma em cima da outra, cada contagem embaixo da sua figura, longe da
  // formiga, para os lados ficarem maiores no dedo.
  const larga = (() => {
    const pos = [
      { x: 210, y: 60 + (altura - (f0?.h ?? 0)) / 2 },
      { x: 210 + (f0?.w ?? 0) + 110, y: 60 + (altura - (f1?.h ?? 0)) / 2 },
    ]
    const tags = [
      { x: (pos[0]?.x ?? 0) - 140, y: (pos[0]?.y ?? 0) + (f0?.h ?? 0) / 2 - 34 },
      { x: (pos[1]?.x ?? 0) + (f1?.w ?? 0) - 120, y: (pos[1]?.y ?? 0) + (f1?.h ?? 0) + 52 },
    ]
    return {
      pos,
      tags,
      largura: Math.max(1000, (pos[1]?.x ?? 0) + (f1?.w ?? 0) + 50),
      altura: Math.max(60 + altura + 50, (tags[1]?.y ?? 0) + 76),
    }
  })()
  const estreita = (() => {
    const largura = Math.max(f0?.w ?? 0, f1?.w ?? 0) + 160
    const pos: { x: number; y: number }[] = []
    const tags: { x: number; y: number }[] = []
    let y = 80
    let altura = 0
    for (const figura of figuras) {
      pos.push({ x: 80, y })
      if (largura - 160 - figura.w >= 200) {
        // Cabe a contagem do lado (o quadrado): a figura não fica mais alta.
        tags.push({ x: largura - 80 - 65, y: y + figura.h / 2 - 34 })
        altura = y + figura.h + 80
        y += figura.h + 160
      } else {
        tags.push({ x: 80 + figura.w - 65, y: y + figura.h + 84 })
        altura = y + figura.h + 84 + 68 + 12
        y += figura.h + 84 + 68 + 160
      }
    }
    return { pos, tags, largura, altura }
  })()
  const contados = (fi: number) => play.sides.filter(([g]) => g === fi)
  const completo = (fi: number) => contados(fi).length === (figuras[fi]?.lados.length ?? 0)

  function lado(fi: number, item: Lado) {
    if (disabled || still) return
    if (placa) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    const ja = play.sides.some(
      ([g, x, y, l]) => g === fi && x === item.x && y === item.y && l === item.lado,
    )
    if (ja) {
      onSay('Esse lado já contou!')
      return
    }
    const sides = [...play.sides, [fi, item.x, item.y, item.lado] as const]
    setPiscar(false)
    onPlay({ ...play, sides })
    const figura = figuras[fi]
    const k = sides.filter(([g]) => g === fi).length
    if (!figura || k < figura.lados.length) {
      onSay(String(k))
      return
    }
    const outro = 1 - fi
    const outra = figuras[outro]
    const outroCompleto = sides.filter(([g]) => g === outro).length === (outra?.lados.length ?? 0)
    if (outroCompleto && f0 && f1)
      onSay(
        `A volta ${doNome(figura.name)}: ${k}! ${Maiuscula(palavra(f0.lados.length))} e ${palavra(f1.lados.length)}. Toque na figura de volta maior.`,
      )
    else
      onSay(
        `A volta ${doNome(figura.name)} tem ${k} pedacinhos! Agora ${outra?.name ?? 'a outra'}.`,
      )
  }

  function escolher(fi: number) {
    if (disabled || still) return
    if (placa) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    if (!completo(0) || !completo(1)) {
      setPiscar(true)
      depois(() => setPiscar(false), 2400)
      onSay('Conte a volta toda primeiro. Toque nos lados que piscam.')
      return
    }
    // Contou as duas: tocar na figura decide (o palco confere).
    ;(onDecide ?? onPlay)({ ...play, pick: fi })
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="min-h-[88px] w-full">
        <PlacaDoZappy
          config={config}
          round={round}
          onSay={onSay}
          disabled={disabled}
          mostre="Mostre! Toque em cada lado da borda das duas figuras."
          entaoMostre="Então mostre! Toque em cada lado da borda. A formiga conta a volta."
        />
      </div>
      <Encolhe
        largura={larga.largura}
        altura={larga.altura}
        estreito={{ largura: estreita.largura, altura: estreita.altura }}
      >
        {figuras.map((figura, fi) => {
          const pw = larga.pos[fi] ?? { x: 0, y: 0 }
          const pn = estreita.pos[fi] ?? { x: 0, y: 0 }
          const tw = larga.tags[fi] ?? { x: 0, y: 0 }
          const tn = estreita.tags[fi] ?? { x: 0, y: 0 }
          const lit = contados(fi)
          const ultimo = lit.at(-1)
          const formiga =
            figura.lados.find(
              (item) =>
                ultimo && item.x === ultimo[1] && item.y === ultimo[2] && item.lado === ultimo[3],
            ) ?? figura.lados[0]
          const out = formiga && (formiga.lado === 1 || formiga.lado === 2) ? 1 : -1
          const ax = formiga
            ? formiga.h
              ? formiga.px + UC / 2 - 23
              : formiga.px + (out > 0 ? 30 : -76)
            : 0
          const ay = formiga
            ? formiga.h
              ? formiga.py + (out > 0 ? 30 : -76)
              : formiga.py + UC / 2 - 23
            : 0
          const treme = marks.has(`figura-${fi}`)
          return (
            <div key={figura.id}>
              {/* A figura e o que anda com ela: a origem muda na arrumação estreita. */}
              <div className="absolute" style={{ left: m(pw.x, pn.x), top: m(pw.y, pn.y) }}>
                <div
                  aria-hidden="true"
                  className="absolute"
                  style={{
                    left: 0,
                    top: 0,
                    width: u(figura.w),
                    height: u(figura.h),
                    background: VERDE.borda,
                    boxShadow: `inset 0 0 0 ${u(3)} ${VERDE.deep}`,
                  }}
                >
                  {figura.cells.map(([x, y]) => (
                    <span
                      key={`${x},${y}`}
                      className="absolute box-border"
                      style={{
                        left: u(x * UC),
                        top: u(y * UC),
                        width: u(UC),
                        height: u(UC),
                        border: `${u(3)} solid ${VERDE.linha}`,
                      }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label={`Escolher ${figura.name}`}
                  disabled={disabled || still}
                  onClick={() => escolher(fi)}
                  className={cn('absolute rounded-xl', treme && 'fg-wrong')}
                  style={{
                    left: 0,
                    top: 0,
                    width: u(figura.w),
                    height: u(figura.h),
                    zIndex: 4,
                  }}
                />
                {figura.lados.map((item, i) => {
                  const ordem = lit.findIndex(
                    ([, x, y, l]) => x === item.x && y === item.y && l === item.lado,
                  )
                  const on = ordem >= 0
                  const pisca = piscar && !on
                  // A área de toque é o traço grosso (`alvo`), recortado com clip-path: o botão
                  // ocupa a caixa dele, mas só o recorte recebe o dedo.
                  const xs = item.alvo.map(([px]) => px)
                  const ys = item.alvo.map(([, py]) => py)
                  const box = {
                    x: Math.min(...xs),
                    y: Math.min(...ys),
                    w: Math.max(...xs) - Math.min(...xs),
                    h: Math.max(...ys) - Math.min(...ys),
                  }
                  const recorte = item.alvo
                    .map(
                      ([px, py]) =>
                        `${(((px - box.x) / box.w) * 100).toFixed(2)}% ${(((py - box.y) / box.h) * 100).toFixed(2)}%`,
                    )
                    .join(', ')
                  const meio = item.h
                    ? { x: item.px + UC / 2 - box.x, y: item.py - box.y }
                    : { x: item.px - box.x, y: item.py + UC / 2 - box.y }
                  const barra = item.h
                    ? { x: meio.x - (UC - 28) / 2, y: meio.y - 5, w: UC - 28, h: 10 }
                    : { x: meio.x - 5, y: meio.y - (UC - 28) / 2, w: 10, h: UC - 28 }
                  return (
                    <button
                      key={`${item.x},${item.y},${item.lado}`}
                      type="button"
                      aria-label={`Lado ${i + 1} da borda ${doNome(figura.name)}`}
                      aria-pressed={on}
                      disabled={disabled || still}
                      onClick={() => lado(fi, item)}
                      className={cn(
                        'absolute',
                        pisca && 'animate-pulse',
                        // Volta contada: o dedo passa para a figura (escolher).
                        completo(fi) && 'pointer-events-none',
                      )}
                      style={{
                        left: u(box.x),
                        top: u(box.y),
                        width: u(box.w),
                        height: u(box.h),
                        clipPath: `polygon(${recorte})`,
                        zIndex: 6,
                      }}
                    >
                      <span
                        className="absolute"
                        style={{
                          left: u(barra.x),
                          top: u(barra.y),
                          width: u(barra.w),
                          height: u(barra.h),
                          borderRadius: u(5),
                          background: on
                            ? VERDE.main
                            : pisca
                              ? '#ffc02e'
                              : 'color-mix(in srgb, var(--fg-ilha-escura, #0a6e3c) 25%, transparent)',
                        }}
                      />
                      {on ? (
                        <span
                          className="sz-display absolute rounded-full text-center font-extrabold text-white"
                          style={{
                            left: u(meio.x - 19),
                            top: u(meio.y - 19),
                            width: u(38),
                            height: u(38),
                            fontSize: u(24),
                            lineHeight: u(38),
                            background: VERDE.main,
                          }}
                        >
                          {ordem + 1}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
                <span
                  className="pointer-events-none absolute transition-[left,top] duration-300"
                  style={{
                    left: u(ax),
                    top: u(ay),
                    width: u(46),
                    height: u(46),
                    zIndex: 8,
                  }}
                >
                  <FormigaSvg size="100%" />
                </span>
              </div>
              <div
                role="status"
                aria-label={`Volta ${doNome(figura.name)}: ${lit.length}`}
                className="sz-display absolute flex items-center justify-center bg-white font-extrabold"
                style={{
                  left: m(tw.x - 65, tn.x - 65),
                  top: m(tw.y, tn.y),
                  width: u(130),
                  height: u(68),
                  gap: u(8),
                  borderRadius: u(24),
                  fontSize: u(40),
                  color: VERDE.deep,
                  boxShadow: `0 0 0 ${u(3)} ${completo(fi) ? VERDE.main : '#d6deea'}, 0 ${u(6)} 0 ${u(3)} #b9c6d9`,
                }}
              >
                <span className="flex" style={{ width: u(40), height: u(40) }}>
                  <FormigaSvg size="100%" />
                </span>
                {lit.length}
              </div>
            </div>
          )
        })}
      </Encolhe>
    </div>
  )
}
