import type { ReactNode } from 'react'
import {
  AZUL,
  AZUL_CLARO,
  CINZA,
  FORMAS,
  lista,
  num,
  TINTA,
  Txt,
  txt,
  type Valores,
} from './formas'

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

const AMARELO = '#ffc02e'
const ROSA = '#f368a6'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const PAPEL = '#fde7c4'

/**
 * Os desenhos que só a prova Mirim 2 · 2ª fase do Construtor usa (resposta em número), numa área
 * de 520 × 300. Os parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

/** A caixa tracejada da pergunta, onde a criança imagina o número. */
function Pergunta({
  x,
  y,
  w,
  h,
  children,
  size = 32,
}: Readonly<{ x: number; y: number; w: number; h: number; children: ReactNode; size?: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={x + w / 2} y={y + h / 2 + size * 0.36} size={size} fill={AZUL}>
        {children}
      </Txt>
    </>
  )
}

/** Os dias da viagem (cada um com sol e lua) e as horas a mais. */
function DiasHoras({ v }: Readonly<{ v: Valores }>) {
  const dias = entre(num(v, 'dias', 3), 1, 3),
    horas = num(v, 'horas', 5)
  const largura = dias * 112 + 44 + 124,
    x0 = 260 - largura / 2,
    xr = x0 + dias * 112 + 44
  return (
    <>
      {contagem(dias).map((i) => {
        const x = x0 + i * 112
        return (
          <g key={`dia${i}`}>
            <rect
              x={x}
              y={26}
              width={100}
              height={136}
              rx={14}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <path
              d={`M${x + 2} 94 H${x + 98} V148 q0 12 -12 12 H${x + 14} q-12 0 -12 -12Z`}
              fill="#33415c"
            />
            <g transform={`translate(${x + 50} 62) scale(1.05)`}>{FORMAS.sol}</g>
            <g transform={`translate(${x + 50} 124) scale(0.9)`}>{FORMAS.lua}</g>
            <Txt x={x + 50} y={190} size={24}>
              1 dia
            </Txt>
          </g>
        )
      })}
      <Txt x={xr - 22} y={108} size={44}>
        +
      </Txt>
      <circle cx={xr + 62} cy={84} r={56} fill={AZUL_CLARO} stroke={TINTA} strokeWidth={3.5} />
      {contagem(12).map((i) => {
        const a = (i * 30 * Math.PI) / 180
        return (
          <path
            key={`marca${i}`}
            d={`M${(xr + 62 + 46 * Math.sin(a)).toFixed(1)} ${(84 - 46 * Math.cos(a)).toFixed(1)} L${(xr + 62 + 52 * Math.sin(a)).toFixed(1)} ${(84 - 52 * Math.cos(a)).toFixed(1)}`}
            stroke={TINTA}
            strokeWidth={3}
          />
        )
      })}
      <path
        d={`M${xr + 62} 84 V48 M${xr + 62} 84 L${xr + 86} 98`}
        stroke={TINTA}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Txt x={xr + 62} y={190} size={24}>
        {`${horas} horas`}
      </Txt>
      <Pergunta x={110} y={212} w={300} h={76}>
        ao todo: ? horas
      </Pergunta>
    </>
  )
}

/** Segmentos do algarismo de relógio digital, numa casa de 36 × 64 com o canto em (0, 0). */
const SEGMENTOS: Readonly<Record<string, string>> = {
  a: 'M5 0 H31',
  b: 'M36 5 V27',
  c: 'M36 37 V59',
  d: 'M5 64 H31',
  e: 'M0 37 V59',
  f: 'M0 5 V27',
  g: 'M5 32 H31',
}
const ACESOS: Readonly<Record<string, string>> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
}

function Algarismo({ x, y, d }: Readonly<{ x: number; y: number; d: string }>) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[...(ACESOS[d] ?? '')].map((s) => (
        <path key={s} d={SEGMENTOS[s]} stroke={VERMELHO} strokeWidth={8} strokeLinecap="round" />
      ))}
    </g>
  )
}

/** O cartão com algarismos de relógio digital e a meia volta que ele vai dar. */
function CartaoGirado({ v }: Readonly<{ v: Valores }>) {
  const numero = txt(v, 'numero', '1986').slice(0, 4)
  const n = numero.length,
    x0 = 125 - (n * 36 + (n - 1) * 14) / 2
  return (
    <>
      <rect
        x={20}
        y={70}
        width={210}
        height={124}
        rx={16}
        fill="#1f2937"
        stroke={TINTA}
        strokeWidth={4}
      />
      {[...numero].map((d, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: o algarismo na sua casa do cartão
        <Algarismo key={`alg${i}`} x={x0 + i * 50} y={100} d={d} />
      ))}
      <Txt x={125} y={232} size={22} fill={CINZA}>
        o cartão
      </Txt>
      <path
        d="M236 112 C262 40 318 40 336 104"
        fill="none"
        stroke={AZUL}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M322 98 L338 120 L350 94Z"
        fill={AZUL}
        stroke={AZUL}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Txt x={288} y={36} size={22} fill={AZUL}>
        meia volta
      </Txt>
      <Pergunta x={300} y={130} w={204} h={110} size={40}>
        ? ? ? ?
      </Pergunta>
      <Txt x={402} y={276} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'o que se lê')}
      </Txt>
    </>
  )
}

/** Uma criança diz uma frase que vale "para todo número"; embaixo, os exemplos que ela viu. */
function Afirmacao({ v }: Readonly<{ v: Valores }>) {
  const fala = lista<string>(v, 'fala', ['Todo número de dois algarismos', 'é ímpar!']).slice(0, 3)
  const exemplos = lista<number>(v, 'exemplos', [27, 45, 63]).slice(0, 3)
  return (
    <>
      <g transform="translate(62 176)">
        <circle r={30} fill="#f6d8ae" stroke={TINTA} strokeWidth={4} />
        <path d="M-40 106 q0 -68 40 -68 q40 0 40 68z" fill={AZUL} stroke={TINTA} strokeWidth={4} />
      </g>
      <Txt x={62} y={130} size={22} fill={CINZA}>
        {txt(v, 'nome', 'Leo')}
      </Txt>
      <path
        d="M146 14 H496 q12 0 12 12 V120 q0 12 -12 12 H170 L112 156 L140 128 q-6 -4 -6 -10 V26 q0 -12 12 -12Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {fala.map((linha, k) => (
        <Txt key={linha} x={321} y={52 + k * 32 + (3 - fala.length) * 16} size={24}>
          {linha}
        </Txt>
      ))}
      {contagem(exemplos.length).map((i) => (
        <g key={`ex${i}`}>
          <rect
            x={146 + i * 70}
            y={148}
            width={60}
            height={50}
            rx={10}
            fill={PAPEL}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={176 + i * 70} y={182} size={28}>
            {exemplos[i]}
          </Txt>
        </g>
      ))}
      <Txt x={146 + exemplos.length * 70} y={170} size={19} fill={CINZA} anchor="start">
        {txt(v, 'legenda', 'o que ele testou:')}
      </Txt>
      <Txt x={146 + exemplos.length * 70} y={192} size={19} fill={CINZA} anchor="start">
        {txt(v, 'legenda2', 'todos ímpares')}
      </Txt>
      <Pergunta x={140} y={214} w={368} h={72} size={28}>
        {txt(v, 'pergunta', 'o menor que desmente: ?')}
      </Pergunta>
    </>
  )
}

/** Cartões de dados (número grande e o que ele é) e a pergunta. */
function Cartoes({ v }: Readonly<{ v: Valores }>) {
  const valores = lista<string | number>(v, 'valores', ['240', '96', '6']).slice(0, 3)
  const legendas = lista<string>(v, 'legendas', [])
  const n = valores.length,
    w = 160,
    gap = 14,
    x0 = 260 - (n * w + (n - 1) * gap) / 2
  const cores = [AZUL_CLARO, PAPEL, '#bfe3cf']
  return (
    <>
      {contagem(n).map((i) => {
        const x = x0 + i * (w + gap)
        return (
          <g key={`cartao${i}`}>
            <rect
              x={x}
              y={20}
              width={w}
              height={150}
              rx={16}
              fill={cores[i % 3]}
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + w / 2} y={96} size={46}>
              {valores[i]}
            </Txt>
            <Txt x={x + w / 2} y={146} size={18} fill={CINZA}>
              {legendas[i] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Pergunta x={80} y={200} w={360} h={84} size={30}>
        {txt(v, 'pergunta', 'quantos? ?')}
      </Pergunta>
    </>
  )
}

/** A conta armada, com as casas do milhar à unidade e o resultado em branco. */
function ContaArmada({ v }: Readonly<{ v: Valores }>) {
  const cima = txt(v, 'cima', '5003').slice(0, 4).padStart(4, ' ')
  const baixo = txt(v, 'baixo', '2748').slice(0, 4).padStart(4, ' ')
  const s = 72,
    x0 = 160
  return (
    <>
      {['M', 'C', 'D', 'U'].map((casa, i) => (
        <Txt key={casa} x={x0 + i * s + s / 2} y={34} size={22} fill={CINZA}>
          {casa}
        </Txt>
      ))}
      {[cima, baixo].map((linha, k) =>
        [...linha].map((d, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: o algarismo na sua casa da conta
          <Txt key={`l${k}c${i}`} x={x0 + i * s + s / 2} y={96 + k * 70} size={58}>
            {d.trim()}
          </Txt>
        )),
      )}
      <Txt x={x0 - 40} y={164} size={58}>
        {txt(v, 'sinal', '−')}
      </Txt>
      <path
        d={`M${x0 - 70} 190 H${x0 + 4 * s + 6}`}
        stroke={TINTA}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {contagem(4).map((i) => (
        <g key={`r${i}`}>
          <rect
            x={x0 + i * s + 6}
            y={206}
            width={s - 12}
            height={78}
            rx={12}
            fill="#fff"
            stroke={AZUL}
            strokeWidth={4}
            strokeDasharray="10 8"
          />
          <Txt x={x0 + i * s + s / 2} y={260} size={44} fill={AZUL}>
            ?
          </Txt>
        </g>
      ))}
    </>
  )
}

/** O teatro visto de cima: o palco e as fileiras de cadeiras, com reticências no meio. */
function Teatro({ v }: Readonly<{ v: Valores }>) {
  const cadeiras = num(v, 'cadeiras', 46),
    fileiras = num(v, 'fileiras', 23)
  const xs = [...contagem(7).map((i) => 150 + i * 32), 410, 442]
  const ys = [...contagem(4).map((j) => 66 + j * 30), 216]
  return (
    <>
      <rect
        x={140}
        y={10}
        width={330}
        height={30}
        rx={8}
        fill={ROSA}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={305} y={33} size={20} fill="#fff">
        palco
      </Txt>
      {ys.map((y) =>
        xs.map((x) => (
          <rect
            key={`c${x}-${y}`}
            x={x}
            y={y}
            width={24}
            height={20}
            rx={6}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={2.5}
          />
        )),
      )}
      {ys.map((y) => (
        <Txt key={`p${y}`} x={386} y={y + 17} size={26} fill={CINZA}>
          …
        </Txt>
      ))}
      <Txt x={305} y={198} size={30} fill={CINZA}>
        ⋮
      </Txt>
      <path d="M126 66 V236" stroke={TINTA} strokeWidth={3.5} />
      <path d="M120 66 H132 M120 236 H132" stroke={TINTA} strokeWidth={3.5} />
      <Txt x={112} y={146} size={24} anchor="end">
        {`${fileiras}`}
      </Txt>
      <Txt x={112} y={172} size={20} fill={CINZA} anchor="end">
        fileiras
      </Txt>
      <path d="M150 252 H466" stroke={TINTA} strokeWidth={3.5} />
      <path d="M150 246 V258 M466 246 V258" stroke={TINTA} strokeWidth={3.5} />
      <Txt x={308} y={286} size={24}>
        {`${cadeiras} cadeiras em cada fileira`}
      </Txt>
    </>
  )
}

/** Um polígono regular com os cantos marcados e, tracejada, uma diagonal de exemplo. */
function Poligono({ v }: Readonly<{ v: Valores }>) {
  const lados = entre(num(v, 'lados', 6), 3, 10)
  const diagonais = lista<readonly number[]>(v, 'diagonais', [[0, 2]])
  const cx = 160,
    cy = 150,
    r = 118
  const ponto = (k: number) => {
    const a = ((-90 + (360 * k) / lados) * Math.PI) / 180
    return [Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))] as const
  }
  const cantos = contagem(lados).map(ponto)
  return (
    <>
      <path
        d={`M${cantos.map(([x, y]) => `${x} ${y}`).join(' L')}Z`}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {diagonais.map(([a = 0, b = 2]) => {
        const [x1, y1] = ponto(a),
          [x2, y2] = ponto(b)
        return (
          <path
            key={`d${a}-${b}`}
            d={`M${x1} ${y1} L${x2} ${y2}`}
            stroke={AZUL}
            strokeWidth={5}
            strokeDasharray="12 8"
            strokeLinecap="round"
          />
        )
      })}
      {cantos.map(([x, y]) => (
        <circle
          key={`v${x}-${y}`}
          cx={x}
          cy={y}
          r={9}
          fill={AMARELO}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={410} y={60} size={24} fill={AZUL}>
        {txt(v, 'legenda', 'tracejada:')}
      </Txt>
      <Txt x={410} y={90} size={24} fill={AZUL}>
        {txt(v, 'legenda2', 'uma diagonal')}
      </Txt>
      <Pergunta x={304} y={130} w={208} h={96} size={30}>
        {txt(v, 'pergunta', 'diagonais: ?')}
      </Pergunta>
    </>
  )
}

/** A reta de 0 a 1 em partes iguais, só com o 0 e o 1 escritos. */
function Reta({ v }: Readonly<{ v: Valores }>) {
  const partes = entre(num(v, 'partes', 12), 2, 24)
  const xa = 40,
    xb = 480,
    y = 120
  return (
    <>
      <Txt x={260} y={46} size={24} fill={CINZA}>
        {`de 0 a 1, em ${partes} partes iguais`}
      </Txt>
      <path
        d={`M${xa - 12} ${y} H${xb + 12}`}
        stroke={TINTA}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {contagem(partes + 1).map((i) => {
        const x = xa + ((xb - xa) * i) / partes,
          ponta = i === 0 || i === partes
        return (
          <path
            key={`t${i}`}
            d={`M${x.toFixed(1)} ${y - (ponta ? 22 : 14)} V${y + (ponta ? 22 : 14)}`}
            stroke={TINTA}
            strokeWidth={ponta ? 5 : 3.5}
          />
        )
      })}
      <Txt x={xa} y={y + 56} size={32}>
        0
      </Txt>
      <Txt x={xb} y={y + 56} size={32}>
        1
      </Txt>
      <Pergunta x={100} y={204} w={320} h={80} size={30}>
        {`${txt(v, 'marca', '¾')} fica no tracinho: ?`}
      </Pergunta>
    </>
  )
}

function Etiqueta({
  x,
  y,
  children,
  pergunta,
}: Readonly<{ x: number; y: number; children: ReactNode; pergunta?: boolean }>) {
  return (
    <>
      <path
        d={`M${x} ${y + 40} L${x + 26} ${y} H${x + 136} V${y + 80} H${x + 26}Z`}
        fill={pergunta ? '#fff' : AMARELO}
        stroke={pergunta ? AZUL : TINTA}
        strokeWidth={pergunta ? 5 : 3.5}
        strokeDasharray={pergunta ? '12 9' : undefined}
        strokeLinejoin="round"
      />
      <circle
        cx={x + 18}
        cy={y + 40}
        r={6}
        fill="#fff"
        stroke={pergunta ? AZUL : TINTA}
        strokeWidth={3}
      />
      <Txt x={x + 80} y={y + 50} size={pergunta ? 40 : 26} fill={pergunta ? AZUL : TINTA}>
        {children}
      </Txt>
    </>
  )
}

/** O preço na etiqueta e as mudanças, uma depois da outra, até o preço de agora. */
function Etiquetas({ v }: Readonly<{ v: Valores }>) {
  const passos = lista<string>(v, 'passos', ['sobe 25%', 'baixa 25%']).slice(0, 2)
  const xs = [8, 192, 376]
  return (
    <>
      <Txt x={260} y={36} size={24} fill={CINZA}>
        {txt(v, 'legenda', 'o preço da camiseta')}
      </Txt>
      <Etiqueta x={xs[0] ?? 14} y={110}>
        {txt(v, 'inicio', '80 reais')}
      </Etiqueta>
      {contagem(passos.length).map((k) => {
        const x = (xs[k] ?? 0) + 136
        return (
          <g key={`passo${k}`}>
            <path
              d={`M${x + 6} 150 H${x + 30}`}
              stroke={TINTA}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <path
              d={`M${x + 28} 141 L${x + 42} 150 L${x + 28} 159Z`}
              fill={TINTA}
              stroke={TINTA}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <rect x={x - 38} y={70} width={124} height={32} rx={16} fill={k ? ROSA : VERDE} />
            <Txt x={x + 24} y={93} size={20} fill="#fff">
              {passos[k]}
            </Txt>
            <Etiqueta x={xs[k + 1] ?? 0} y={110} pergunta>
              ?
            </Etiqueta>
          </g>
        )
      })}
      <Txt x={(xs[2] ?? 376) + 80} y={226} size={22} fill={AZUL}>
        agora
      </Txt>
    </>
  )
}

/** As ruas em malha, da casa (embaixo à esquerda) à escola (em cima à direita), com uma esquina fechada. */
function Ruas({ v }: Readonly<{ v: Valores }>) {
  const colunas = entre(num(v, 'colunas', 3), 1, 4),
    linhas = entre(num(v, 'linhas', 3), 1, 3)
  const [fi = -1, fj = -1] = lista<number>(v, 'fechada', [])
  const p = Math.min(72, Math.floor(220 / linhas), Math.floor(240 / colunas)),
    x0 = 150,
    y0 = 258
  const xe = x0 + colunas * p,
    ye = y0 - linhas * p
  return (
    <>
      {contagem(linhas + 1).map((j) => (
        <path
          key={`h${j}`}
          d={`M${x0} ${y0 - j * p} H${xe}`}
          stroke="#cbd5e1"
          strokeWidth={16}
          strokeLinecap="round"
        />
      ))}
      {contagem(colunas + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${x0 + i * p} ${y0} V${ye}`}
          stroke="#cbd5e1"
          strokeWidth={16}
          strokeLinecap="round"
        />
      ))}
      {contagem(colunas + 1).map((i) =>
        contagem(linhas + 1).map((j) => {
          const fechado = i === fi && j === fj
          return (
            <g key={`e${i}-${j}`}>
              <circle
                cx={x0 + i * p}
                cy={y0 - j * p}
                r={11}
                fill={fechado ? VERMELHO : '#fff'}
                stroke={TINTA}
                strokeWidth={3.5}
              />
              {fechado ? (
                <path
                  d={`M${x0 + i * p - 6} ${y0 - j * p - 6} l12 12 m0 -12 l-12 12`}
                  stroke="#fff"
                  strokeWidth={3}
                />
              ) : null}
            </g>
          )
        }),
      )}
      <path
        d={`M${x0 - 100} ${y0 - 6} L${x0 - 70} ${y0 - 34} L${x0 - 40} ${y0 - 6}Z`}
        fill="#c2410c"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={x0 - 94}
        y={y0 - 6}
        width={48}
        height={36}
        rx={4}
        fill={ROSA}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x0 - 70} y={y0 - 44} size={22} fill={CINZA}>
        casa
      </Txt>
      <g transform={`translate(${xe + 74} ${ye + 26})`}>
        <rect
          x={-32}
          y={-22}
          width={64}
          height={50}
          rx={5}
          fill={AMARELO}
          stroke={TINTA}
          strokeWidth={3}
        />
        <path
          d="M-38 -22 L0 -44 L38 -22Z"
          fill="#1343b8"
          stroke={TINTA}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Txt x={0} y={54} size={22} fill={CINZA}>
          escola
        </Txt>
      </g>
      <path
        d={`M${xe + 22} ${y0} H${xe + 70}`}
        stroke={AZUL}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d={`M${xe + 64} ${y0 - 9} L${xe + 78} ${y0} L${xe + 64} ${y0 + 9}Z`}
        fill={AZUL}
        stroke={AZUL}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${xe + 104} ${y0} V${y0 - 48}`}
        stroke={AZUL}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d={`M${xe + 95} ${y0 - 42} L${xe + 104} ${y0 - 56} L${xe + 113} ${y0 - 42}Z`}
        fill={AZUL}
        stroke={AZUL}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </>
  )
}

const COR_DA_BOLA: Readonly<Record<string, string>> = {
  vermelha: VERMELHO,
  azul: AZUL,
  verde: VERDE,
  amarela: AMARELO,
  rosa: ROSA,
}
const PLURAL: Readonly<Record<string, string>> = {
  vermelha: 'vermelhas',
  azul: 'azuis',
  verde: 'verdes',
  amarela: 'amarelas',
  rosa: 'rosas',
}

/** A caixa com bolas de cores (contadas no enunciado), que se tiram sem olhar. */
function CaixaBolas({ v }: Readonly<{ v: Valores }>) {
  const cores = lista<string>(v, 'cores', ['vermelha', 'azul', 'verde']).slice(0, 4)
  const quantas = lista<number>(v, 'quantas', [7, 4, 3])
  const bolas = cores
    .flatMap((cor, k) => contagem(entre(quantas[k] ?? 0, 0, 10)).map(() => cor))
    .slice(0, 21)
  return (
    <>
      <rect
        x={16}
        y={56}
        width={304}
        height={230}
        rx={18}
        fill="#e8c597"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect x={125} y={70} width={86} height={14} rx={7} fill="#8a5a1f" />
      {contagem(bolas.length).map((i) => (
        <circle
          key={`b${i}`}
          cx={48 + (i % 7) * 40}
          cy={124 + Math.floor(i / 7) * 52}
          r={18}
          fill={COR_DA_BOLA[bolas[i] ?? ''] ?? AZUL}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={168} y={38} size={22} fill={CINZA}>
        tira sem olhar
      </Txt>
      {cores.map((cor, k) => (
        <g key={cor}>
          <circle
            cx={352}
            cy={78 + k * 44}
            r={14}
            fill={COR_DA_BOLA[cor] ?? AZUL}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={374} y={87 + k * 44} size={24} anchor="start">
            {`${quantas[k] ?? 0} ${PLURAL[cor] ?? cor}`}
          </Txt>
        </g>
      ))}
      <Pergunta x={340} y={214} w={168} h={72} size={28}>
        tirar: ?
      </Pergunta>
    </>
  )
}

/** A partilha em barras iguais: quantas barras cada um tem, o que vem a mais e o total. */
function Partilha({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['Ana', 'Bia', 'Caio']).slice(0, 3)
  const barras = lista<number>(v, 'barras', [1, 2, 2])
  const extras = lista<number>(v, 'extras', [0, 0, 20])
  const u = 84
  return (
    <>
      {nomes.map((nome, k) => {
        const y = 30 + k * 86,
          b = entre(barras[k] ?? 1, 1, 3),
          mais = extras[k] ?? 0
        return (
          <g key={nome}>
            <Txt x={16} y={y + 40} size={28} anchor="start">
              {nome}
            </Txt>
            {contagem(b).map((i) => (
              <rect
                key={`u${i}`}
                x={100 + i * u}
                y={y}
                width={u}
                height={60}
                rx={8}
                fill={AZUL_CLARO}
                stroke={TINTA}
                strokeWidth={3.5}
              />
            ))}
            {mais ? (
              <g>
                <rect
                  x={100 + b * u + 4}
                  y={y}
                  width={70}
                  height={60}
                  rx={8}
                  fill={AMARELO}
                  stroke={TINTA}
                  strokeWidth={3.5}
                />
                <Txt x={100 + b * u + 39} y={y + 40} size={28}>
                  {`+${mais}`}
                </Txt>
              </g>
            ) : null}
          </g>
        )
      })}
      <path
        d="M366 30 Q400 30 400 146 Q400 262 366 262"
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path d="M400 146 H416" stroke={TINTA} strokeWidth={4} />
      <Txt x={462} y={160} size={44}>
        {num(v, 'total', 140)}
      </Txt>
      <Txt x={462} y={196} size={20} fill={CINZA}>
        juntos
      </Txt>
    </>
  )
}

/** Os desenhos da prova do Construtor (fase2), numa área de 520 × 300. */
export const DESENHOS_CONSTRUTOR_FASE2: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'co2-dias-horas': DiasHoras,
  'co2-cartao-girado': CartaoGirado,
  'co2-afirmacao': Afirmacao,
  'co2-cartoes': Cartoes,
  'co2-conta-armada': ContaArmada,
  'co2-teatro': Teatro,
  'co2-poligono': Poligono,
  'co2-reta': Reta,
  'co2-etiquetas': Etiquetas,
  'co2-ruas': Ruas,
  'co2-caixa-bolas': CaixaBolas,
  'co2-partilha': Partilha,
}
