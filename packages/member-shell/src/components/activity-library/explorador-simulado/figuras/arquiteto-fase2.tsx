import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos da 2ª fase da OBMEP 2 do Arquiteto, todos numa área de 520 × 300. Os parâmetros vêm do conteúdo
 * e só repetem o que o enunciado diz; nenhum desenho mostra a resposta.
 */

const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const r1 = (x: number) => Math.round(x * 10) / 10

const LINHA_CLARA = '#9aa6be'
const GRADE = '#7d9be8'

/** Uma seta reta de `de` até `para`, com a ponta em `para`. */
function Seta({
  de,
  para,
}: Readonly<{ de: readonly [number, number]; para: readonly [number, number] }>) {
  const [x1, y1] = de
  const [x2, y2] = para
  const a = Math.atan2(y2 - y1, x2 - x1)
  const bx = x2 - 13 * Math.cos(a),
    by = y2 - 13 * Math.sin(a)
  const px = 8 * Math.sin(a),
    py = 8 * Math.cos(a)
  return (
    <path
      d={`M${x1} ${y1} L${x2} ${y2} M${r1(bx + px)} ${r1(by - py)} L${x2} ${y2} L${r1(bx - px)} ${r1(by + py)}`}
      fill="none"
      stroke={CINZA}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Uma etiqueta de preço (com o furo do barbante) no retângulo dado. */
function Etiqueta({
  x,
  y,
  w,
  h,
  children,
}: Readonly<{ x: number; y: number; w: number; h: number; children: ReactNode }>) {
  return (
    <>
      <path
        d={`M${x + 28} ${y} H${x + w} V${y + h} H${x + 28} L${x} ${y + h / 2}Z`}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={x + 22} cy={y + h / 2} r={6} fill="none" stroke={TINTA} strokeWidth={2.5} />
      {children}
    </>
  )
}

/** Um cartão com até duas linhas de texto. */
function Cartao({ x, y, linhas }: Readonly<{ x: number; y: number; linhas: readonly string[] }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={200}
        height={90}
        rx={14}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      {linhas.slice(0, 2).map((linha, i) => (
        <Txt key={linha} x={x + 100} y={y + 38 + i * 30} size={24}>
          {linha}
        </Txt>
      ))}
    </>
  )
}

/** O preço na etiqueta, os dois descontos em ordem e a etiqueta final em aberto. */
function Descontos({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Etiqueta x={30} y={40} w={170} h={90}>
        <Txt x={128} y={88} size={36}>
          {num(v, 'preco', 200)}
        </Txt>
        <Txt x={128} y={116} size={20} fill={CINZA} weight={700}>
          {txt(v, 'moeda', 'reais')}
        </Txt>
      </Etiqueta>
      <Seta de={[212, 85]} para={[278, 85]} />
      <Cartao x={290} y={40} linhas={lista<string>(v, 'primeiro', ['20% de', 'desconto'])} />
      <Seta de={[390, 138]} para={[390, 164]} />
      <Cartao x={290} y={172} linhas={lista<string>(v, 'segundo', ['mais 10%', 'à vista'])} />
      <Seta de={[278, 217]} para={[212, 217]} />
      <Etiqueta x={30} y={172} w={170} h={90}>
        <Txt x={128} y={233} size={46} fill={AZUL}>
          ?
        </Txt>
      </Etiqueta>
    </>
  )
}

/** Um ingresso com o canhoto picotado, o tipo e o preço. */
function Ingresso({ x, tipo, preco }: Readonly<{ x: number; tipo: string; preco: string }>) {
  const y = 24
  return (
    <>
      <rect
        x={x}
        y={y}
        width={200}
        height={90}
        rx={10}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${x + 52} ${y + 8} V${y + 82}`}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeDasharray="6 6"
      />
      <circle cx={x + 26} cy={y + 45} r={9} fill="#fff" stroke={TINTA} strokeWidth={2.5} />
      <Txt x={x + 126} y={y + 38} size={24}>
        {tipo}
      </Txt>
      <Txt x={x + 126} y={y + 72} size={26} fill={AZUL}>
        {preco}
      </Txt>
    </>
  )
}

/** Os dois ingressos e a plateia lotada, em fileiras de 10. */
function Ingressos({ v }: Readonly<{ v: Valores }>) {
  const moeda = txt(v, 'moeda', 'reais')
  const lugares = entre(num(v, 'lugares', 50), 1, 60)
  return (
    <>
      <Ingresso x={40} tipo="inteira" preco={`${num(v, 'inteira', 30)} ${moeda}`} />
      <Ingresso x={280} tipo="meia" preco={`${num(v, 'meia', 15)} ${moeda}`} />
      {contagem(lugares).map((i) => (
        <rect
          key={i}
          x={40 + (i % 10) * 26}
          y={146 + Math.floor(i / 10) * 22}
          width={20}
          height={16}
          rx={4}
          fill={AZUL}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      <Txt x={326} y={196} size={26} anchor="start">
        {`${lugares} lugares`}
      </Txt>
      <Txt x={326} y={228} size={20} anchor="start" fill={CINZA} weight={700}>
        sessão lotada
      </Txt>
    </>
  )
}

/** Uma roda de pessoas, cada uma ligada a todas as outras por uma linha. */
function Roda({ cx, cy, n, r }: Readonly<{ cx: number; cy: number; n: number; r: number }>) {
  const pts = contagem(n).map((k) => {
    const a = ((-90 + (k * 360) / n) * Math.PI) / 180
    return [Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))] as const
  })
  return (
    <>
      {pts.flatMap(([x1, y1], i) =>
        pts
          .slice(i + 1)
          .map(([x2, y2]) => (
            <path
              key={`${x1},${y1}-${x2},${y2}`}
              d={`M${x1} ${y1} L${x2} ${y2}`}
              stroke={LINHA_CLARA}
              strokeWidth={3}
            />
          )),
      )}
      {pts.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={14} fill={AZUL} stroke={TINTA} strokeWidth={3} />
      ))}
    </>
  )
}

/** Duas rodas pequenas de pessoas, com o número de pessoas e de apertos de cada uma. */
function Apertos({ v }: Readonly<{ v: Valores }>) {
  const rodas = lista<number>(v, 'rodas', [3, 4])
    .slice(0, 2)
    .map((n) => entre(Math.floor(n), 2, 6))
  return (
    <>
      {rodas.map((n, k) => {
        const cx = rodas.length === 1 ? 260 : 130 + k * 250
        return (
          <g key={`${n}-${cx}`}>
            <Roda cx={cx} cy={n <= 3 ? 128 : 118} n={n} r={n <= 3 ? 64 : 80} />
            <Txt x={cx} y={238} size={24}>
              {`${n} pessoas`}
            </Txt>
            <Txt x={cx} y={268} size={20} fill={CINZA} weight={700}>
              {`${(n * (n - 1)) / 2} apertos`}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** A planta quadriculada com as medidas, a seta da ampliação e o retângulo ampliado, sem medidas. */
function Ampliacao({ v }: Readonly<{ v: Valores }>) {
  const c = entre(num(v, 'comprimento', 4), 1, 8)
  const l = entre(num(v, 'largura', 3), 1, 8)
  const k = entre(num(v, 'vezes', 3), 2, 4)
  const u = txt(v, 'unidade', 'cm')
  const s = Math.max(4, Math.min(16, Math.floor(200 / (c * k)), Math.floor(150 / (l * k))))
  const cy = 154
  const w = c * s,
    h = l * s
  const x0 = 90,
    y0 = cy - h / 2
  const W = w * k,
    H = h * k
  const X0 = 290,
    Y0 = cy - H / 2
  return (
    <>
      <rect x={x0} y={y0} width={w} height={h} fill={AZUL_CLARO} />
      {contagem(c - 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${x0 + (i + 1) * s} ${y0} V${y0 + h}`}
          stroke={GRADE}
          strokeWidth={1.5}
        />
      ))}
      {contagem(l - 1).map((i) => (
        <path
          key={`h${i}`}
          d={`M${x0} ${y0 + (i + 1) * s} H${x0 + w}`}
          stroke={GRADE}
          strokeWidth={1.5}
        />
      ))}
      <rect x={x0} y={y0} width={w} height={h} fill="none" stroke={TINTA} strokeWidth={3} />
      <Txt x={x0 + w / 2} y={y0 + h + 26} size={20} weight={700}>
        {`${c} ${u}`}
      </Txt>
      <Txt x={x0 - 10} y={cy + 7} size={20} anchor="end" weight={700}>
        {`${l} ${u}`}
      </Txt>
      <Txt x={x0 + w / 2} y={262} size={22} fill={CINZA}>
        planta
      </Txt>
      <Txt x={220} y={122} size={18} fill={CINZA} weight={700}>
        cada medida
      </Txt>
      <Txt x={220} y={146} size={24} fill={AZUL}>
        {`× ${k}`}
      </Txt>
      <Seta de={[178, 162]} para={[266, 162]} />
      <rect x={X0} y={Y0} width={W} height={H} fill="#eef3fe" stroke={TINTA} strokeWidth={3} />
      <Txt x={X0 + W / 2} y={262} size={22} fill={CINZA}>
        ampliada
      </Txt>
    </>
  )
}

/** A caixa em perspectiva (arestas escondidas tracejadas), com as três medidas e os cantos A (embaixo) e
 * B (no alto, oposto). */
function Caixa({ v }: Readonly<{ v: Valores }>) {
  const c = entre(num(v, 'comprimento', 4), 1, 20)
  const l = entre(num(v, 'largura', 3), 1, 20)
  const a = entre(num(v, 'altura', 12), 1, 30)
  const u = Math.min(30, 220 / (a + 0.45 * l), 200 / (c + 0.6 * l))
  const w = r1(c * u),
    h = r1(a * u)
  const dx = r1(0.6 * l * u),
    dy = r1(0.45 * l * u)
  const x0 = r1(250 - (w + dx) / 2),
    y0 = r1(26 + dy + h)
  const p = (x: number, y: number) => `${r1(x)} ${r1(y)}`
  const fl = [x0, y0] as const
  const fr = [x0 + w, y0] as const
  const tl = [x0, y0 - h] as const
  const tr = [x0 + w, y0 - h] as const
  const atr = [x0 + w + dx, y0 - h - dy] as const
  const atl = [x0 + dx, y0 - h - dy] as const
  const abr = [x0 + w + dx, y0 - dy] as const
  const abl = [x0 + dx, y0 - dy] as const
  return (
    <>
      <path
        d={`M${p(...tl)} L${p(...tr)} L${p(...atr)} L${p(...atl)}Z`}
        fill="#e4ecfd"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${p(...fr)} L${p(...abr)} L${p(...atr)} L${p(...tr)}Z`}
        fill="#a9c0f7"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={x0}
        y={y0 - h}
        width={w}
        height={h}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${p(...abl)} L${p(...fl)} M${p(...abl)} L${p(...abr)} M${p(...abl)} L${p(...atl)}`}
        stroke={CINZA}
        strokeWidth={2}
        strokeDasharray="6 6"
        fill="none"
      />
      <circle cx={fl[0]} cy={fl[1]} r={6} fill={AZUL} stroke={TINTA} strokeWidth={2} />
      <circle cx={atr[0]} cy={atr[1]} r={6} fill={AZUL} stroke={TINTA} strokeWidth={2} />
      <Txt x={fl[0] - 12} y={fl[1] + 8} size={26} anchor="end" fill={AZUL}>
        A
      </Txt>
      <Txt x={atr[0] + 12} y={atr[1] + 8} size={26} anchor="start" fill={AZUL}>
        B
      </Txt>
      <Txt x={x0 + w / 2} y={y0 + 26} size={20} weight={700}>
        {`${c} cm`}
      </Txt>
      <Txt x={x0 + w + dx / 2 + 12} y={y0 - dy / 2 + 14} size={20} anchor="start" weight={700}>
        {`${l} cm`}
      </Txt>
      <Txt x={x0 - 12} y={y0 - h / 2 + 7} size={20} anchor="end" weight={700}>
        {`${a} cm`}
      </Txt>
    </>
  )
}

/** Uma ficha vista de cima, do lado azul ou do branco. */
function Ficha({ x, y, r, azul }: Readonly<{ x: number; y: number; r: number; azul: boolean }>) {
  return <circle cx={x} cy={y} r={r} fill={azul ? AZUL : '#fff'} stroke={TINTA} strokeWidth={3} />
}

/** A fila de fichas no começo, os dois lados de uma ficha e a regra da jogada. */
function Fichas({ v }: Readonly<{ v: Valores }>) {
  const total = entre(num(v, 'total', 10), 2, 12)
  const vira = entre(num(v, 'vira', 2), 1, 9)
  const passo = Math.min(44, 440 / total)
  return (
    <>
      {contagem(total).map((i) => (
        <Ficha
          key={i}
          x={r1(260 + (i - (total - 1) / 2) * passo)}
          y={62}
          r={Math.min(17, passo / 2 - 3)}
          azul
        />
      ))}
      <Txt x={260} y={116} size={20} fill={CINZA} weight={700}>
        no começo, todas com o azul para cima
      </Txt>
      <Txt x={150} y={172} size={20} weight={700}>
        cada ficha
      </Txt>
      <Ficha x={105} y={212} r={22} azul />
      <Ficha x={195} y={212} r={22} azul={false} />
      <path
        d="M136 206 H164 M156 199 L164 206 L156 213 M164 220 H136 M144 213 L136 220 L144 227"
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={105} y={264} size={20} fill={CINZA} weight={700}>
        azul
      </Txt>
      <Txt x={195} y={264} size={20} fill={CINZA} weight={700}>
        branco
      </Txt>
      <rect
        x={290}
        y={150}
        width={200}
        height={124}
        rx={14}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={390} y={188} size={22} weight={700}>
        cada jogada vira
      </Txt>
      <Txt x={390} y={218} size={22} weight={700}>
        exatamente
      </Txt>
      <Txt x={390} y={254} size={28} fill={AZUL}>
        {`${vira} fichas`}
      </Txt>
    </>
  )
}

export const DESENHOS_ARQUITETO_FASE2: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'ars-descontos': Descontos,
  'ars-ingressos': Ingressos,
  'ars-apertos': Apertos,
  'ars-ampliacao': Ampliacao,
  'ars-caixa': Caixa,
  'ars-fichas': Fichas,
}
