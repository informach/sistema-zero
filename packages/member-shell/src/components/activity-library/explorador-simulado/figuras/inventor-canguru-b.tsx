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

/**
 * Os desenhos que só o Canguru B adaptado do Inventor usa, todos numa área de 520 × 300. Os
 * parâmetros vêm do conteúdo (só o que o enunciado já diz); nenhum desenho mostra a resposta.
 */

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const p = (n: number) => Number(n.toFixed(1))

const AMARELO = '#ffc02e'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const PAPEL = '#fde7c4'
const GRADE = '#d6deea'
const AGUA = '#3b9cf0'

const CORES: Readonly<Record<string, string>> = {
  vermelha: VERMELHO,
  vermelho: VERMELHO,
  laranja: '#f97316',
  amarela: '#facc15',
  verde: VERDE,
  azul: AZUL,
  roxa: '#8b5cf6',
  preta: '#334155',
  branca: '#ffffff',
}
const cor = (nome: string | undefined) => CORES[nome ?? ''] ?? '#e2e8f0'
/** Cada item com a sua posição, para a chave do desenho (a posição não muda). */
const numerados = <T,>(xs: readonly T[]) => xs.map((item, posicao) => [item, posicao] as const)
const menos = (n: number) => (n < 0 ? `−${-n}` : String(n))

/** Um quadro de texto com tracejado azul, para a pergunta. */
function Pergunta({
  x,
  y,
  w,
  h,
  texto,
  size = 22,
}: Readonly<{ x: number; y: number; w: number; h: number; texto: string; size?: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3.5}
        strokeDasharray="10 8"
      />
      <Txt x={x + w / 2} y={y + h / 2 + size * 0.35} size={size} fill={AZUL}>
        {texto}
      </Txt>
    </>
  )
}

/** Q1: termômetro de −10 a 15 com a marca dada e as linhas do enunciado ao lado. */
function Termometro({ v }: Readonly<{ v: Valores }>) {
  const marca = entre(num(v, 'marca', -4), -10, 15)
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  const yDe = (g: number) => 150 - g * 9
  const ym = yDe(marca)
  return (
    <>
      <rect
        x={96}
        y={18}
        width={48}
        height={240}
        rx={24}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect x={110} y={ym} width={20} height={262 - ym} fill={VERMELHO} />
      <circle cx={120} cy={262} r={24} fill={VERMELHO} stroke={TINTA} strokeWidth={4} />
      {contagem(26).map((k) => {
        const g = k - 10
        const y = yDe(g)
        const grande = g % 5 === 0
        return (
          <g key={`g${k}`}>
            <path d={`M144 ${y} H${grande ? 164 : 154}`} stroke={TINTA} strokeWidth={2.5} />
            {grande ? (
              <Txt x={170} y={y + 6} size={18} anchor="start">
                {menos(g)}
              </Txt>
            ) : null}
          </g>
        )
      })}
      <path d={`M40 ${ym} H104`} stroke={AZUL} strokeWidth={4} />
      <Txt x={52} y={ym - 10} size={18} fill={AZUL}>
        {txt(v, 'rotuloMarca', '6 h')}
      </Txt>
      {numerados(linhas).map(([l, k]) => {
        const ultima = k === linhas.length - 1 && l.includes('?')
        return ultima ? (
          <Pergunta key={`l${k}`} x={244} y={56 + k * 66} w={250} h={52} texto={l} />
        ) : (
          <Txt key={`l${k}`} x={250} y={90 + k * 66} size={24} anchor="start">
            {l}
          </Txt>
        )
      })}
    </>
  )
}

/** Q2: uma barra dividida em partes iguais, com algumas pintadas. */
function Barra({ v }: Readonly<{ v: Valores }>) {
  const partes = entre(num(v, 'partes', 8), 1, 12)
  const pintadas = entre(num(v, 'pintadas', 3), 0, partes)
  const w = 460 / partes
  return (
    <>
      <Txt x={260} y={60} size={26}>
        {txt(v, 'rotulo', '')}
      </Txt>
      {contagem(partes).map((k) => (
        <rect
          key={`p${k}`}
          x={30 + k * w}
          y={100}
          width={w}
          height={90}
          fill={k < pintadas ? AMARELO : '#fff'}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <rect x={30} y={100} width={460} height={90} fill="none" stroke={TINTA} strokeWidth={5} />
      <path
        d={`M30 210 V222 H${30 + pintadas * w} V210`}
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
      />
      <Txt x={30 + (pintadas * w) / 2} y={250} size={22} fill={CINZA}>
        {txt(v, 'legenda', '')}
      </Txt>
      <Txt x={260} y={288} size={18} fill={CINZA}>
        {txt(v, 'nota', 'pintado: os que vão de bicicleta')}
      </Txt>
    </>
  )
}

/** Q3: a planta da escola com a quadra medida e a escala. */
function Planta({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x={20}
        y={20}
        width={480}
        height={200}
        rx={6}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path d="M20 120 H150 M150 20 V220" stroke={TINTA} strokeWidth={3} />
      <Txt x={85} y={78} size={18} fill={CINZA}>
        salas
      </Txt>
      <Txt x={85} y={178} size={18} fill={CINZA}>
        pátio
      </Txt>
      <rect x={190} y={70} width={280} height={130} fill="#d7f0dd" stroke={VERDE} strokeWidth={3} />
      <path d="M330 70 V200" stroke="#fff" strokeWidth={3} />
      <circle cx={330} cy={135} r={26} fill="none" stroke="#fff" strokeWidth={3} />
      <Txt x={260} y={142} size={20} fill="#0b7a54">
        quadra
      </Txt>
      <path d="M190 46 H470 M190 38 V54 M470 38 V54" stroke={AZUL} strokeWidth={3} />
      <rect x={292} y={32} width={76} height={28} fill="#fff" />
      <Txt x={330} y={53} size={22} fill={AZUL}>
        {txt(v, 'medida', '14 cm')}
      </Txt>
      <Txt x={260} y={258} size={24}>
        {txt(v, 'escala', 'escala 1 : 200')}
      </Txt>
      <Txt x={260} y={288} size={19} fill={CINZA}>
        {txt(v, 'legenda', '')}
      </Txt>
    </>
  )
}

/** Uma pessoa pequena (cabeça e corpo). */
function Pessoa({ x, y, r, fill }: Readonly<{ x: number; y: number; r: number; fill: string }>) {
  return (
    <>
      <circle cx={x} cy={y - r * 0.5} r={r * 0.55} fill={fill} stroke={TINTA} strokeWidth={2} />
      <path
        d={`M${x - r} ${y + r * 1.1} Q${x} ${y - r * 0.2} ${x + r} ${y + r * 1.1}Z`}
        fill={fill}
        stroke={TINTA}
        strokeWidth={2}
      />
    </>
  )
}

/** Q4: o recado em rodadas: a placa com o nome de quem manda, a 1ª e a 2ª rodada, e as seguintes em aberto. */
function Rodadas({ v }: Readonly<{ v: Valores }>) {
  const cada = entre(num(v, 'cada', 3), 2, 3)
  const ys1 = contagem(cada).map((k) => 60 + k * 80)
  const filhos = contagem(cada * cada)
  return (
    <>
      <rect
        x={2}
        y={118}
        width={94}
        height={44}
        rx={14}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={49} y={147} size={20}>
        {txt(v, 'nome', 'Debinha')}
      </Txt>
      {numerados(ys1).map(([y, k]) => (
        <g key={`a${k}`}>
          <path d={`M97 140 L134 ${y}`} stroke={CINZA} strokeWidth={2.5} />
          <Pessoa x={152} y={y} r={14} fill={AZUL_CLARO} />
        </g>
      ))}
      {filhos.map((k) => {
        const pai = ys1[Math.floor(k / cada)] ?? 0
        const x = 214 + (k % cada) * 30
        return (
          <g key={`b${k}`}>
            <path d={`M168 ${pai} L${x} ${pai + 22}`} stroke={GRADE} strokeWidth={2} />
            <Pessoa x={x} y={pai + 30} r={10} fill="#bfe3cf" />
          </g>
        )
      })}
      <Txt x={152} y={290} size={18} fill={CINZA}>
        1ª rodada
      </Txt>
      <Txt x={258} y={290} size={18} fill={CINZA}>
        2ª rodada
      </Txt>
      <Txt x={350} y={150} size={44} fill={CINZA}>
        …
      </Txt>
      <Txt x={352} y={290} size={18} fill={CINZA}>
        3ª rodada
      </Txt>
      <Pergunta x={404} y={110} w={100} h={64} texto="?" size={36} />
      <Txt x={454} y={290} size={18} fill={AZUL}>
        4ª rodada
      </Txt>
    </>
  )
}

/** Um arco do ângulo entre as direções a0 e a1 (graus, anti-horário a partir da direita). */
function arco(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos((a0 * Math.PI) / 180),
    y0 = cy - r * Math.sin((a0 * Math.PI) / 180)
  const x1 = cx + r * Math.cos((a1 * Math.PI) / 180),
    y1 = cy - r * Math.sin((a1 * Math.PI) / 180)
  return `M${p(x0)} ${p(y0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${p(x1)} ${p(y1)}`
}
const naDirecao = (cx: number, cy: number, r: number, a: number) =>
  [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)] as const

/** Q5: duas ruas paralelas cortadas por uma avenida, com o ângulo dado em cima e o ? embaixo. */
function Paralelas({ v }: Readonly<{ v: Valores }>) {
  const a = entre(num(v, 'angulo', 65), 30, 80)
  const yc = 100,
    yb = 220,
    xb = 200
  const xc = xb + (yb - yc) / Math.tan((a * Math.PI) / 180)
  const [xt, yt] = naDirecao(xc, yc, 80, a)
  const [xf, yf] = naDirecao(xb, yb, 40, a + 180)
  const [lx, ly] = naDirecao(xc, yc, 64, a / 2)
  const [qx, qy] = naDirecao(xb, yb, 52, (a + 180) / 2)
  return (
    <>
      <path d={`M20 ${yc} H500 M20 ${yb} H500`} stroke={TINTA} strokeWidth={5} />
      <path d={`M${p(xf)} ${p(yf)} L${p(xt)} ${p(yt)}`} stroke={CINZA} strokeWidth={5} />
      <path d={arco(xc, yc, 36, 0, a)} fill="none" stroke={AZUL} strokeWidth={4} />
      <Txt x={p(lx + 14)} y={p(ly + 6)} size={24} fill={AZUL}>
        {`${a}°`}
      </Txt>
      <path d={arco(xb, yb, 30, a, 180)} fill="none" stroke="#b0145e" strokeWidth={4} />
      <Txt x={p(qx)} y={p(qy + 8)} size={28} fill="#b0145e">
        ?
      </Txt>
      <Txt x={490} y={yc - 12} size={18} fill={CINZA} anchor="end">
        rua de cima
      </Txt>
      <Txt x={490} y={yb - 12} size={18} fill={CINZA} anchor="end">
        rua de baixo
      </Txt>
      <Txt x={p(xt + 10)} y={p(yt + 6)} size={18} fill={CINZA} anchor="start">
        avenida
      </Txt>
      <Txt x={260} y={290} size={18} fill={CINZA}>
        as duas ruas são paralelas
      </Txt>
    </>
  )
}

/** Q6: malha do 1º quadrante com dois pontos nomeados, ligados por um caminho tracejado. */
function Plano({ v }: Readonly<{ v: Valores }>) {
  const [ac = 8, al = 7] = lista<number>(v, 'ate', [8, 7])
  const colunas = entre(ac, 2, 10),
    linhas = entre(al, 2, 8)
  const s = Math.min(42, 300 / colunas, 230 / linhas)
  const x0 = 46,
    y0 = 262
  const pontos = lista<readonly number[]>(v, 'pontos', []).slice(0, 3)
  const nomes = lista<string>(v, 'nomes', [])
  const xy = (pt: readonly number[] | undefined) =>
    [x0 + (pt?.[0] ?? 0) * s, y0 - (pt?.[1] ?? 0) * s] as const
  const [ax, ay] = xy(pontos[0])
  const [bx, by] = xy(pontos[1])
  const xd = x0 + colunas * s + 26
  return (
    <>
      {contagem(colunas + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${x0 + i * s} ${y0} V${y0 - linhas * s}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {contagem(linhas + 1).map((j) => (
        <path
          key={`h${j}`}
          d={`M${x0} ${y0 - j * s} H${x0 + colunas * s}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      <path
        d={`M${x0} ${y0} H${x0 + colunas * s + 10} M${x0} ${y0} V${y0 - linhas * s - 10}`}
        stroke={TINTA}
        strokeWidth={3}
      />
      {contagem(colunas + 1).map((i) => (
        <Txt key={`nx${i}`} x={x0 + i * s} y={y0 + 24} size={16} fill={CINZA}>
          {i}
        </Txt>
      ))}
      {contagem(linhas).map((j) => (
        <Txt key={`ny${j}`} x={x0 - 14} y={y0 - (j + 1) * s + 6} size={16} fill={CINZA}>
          {j + 1}
        </Txt>
      ))}
      {pontos.length >= 2 ? (
        <path
          d={`M${ax} ${ay} L${bx} ${by}`}
          stroke="#f97316"
          strokeWidth={4}
          strokeDasharray="4 10"
          strokeLinecap="round"
        />
      ) : null}
      {numerados(pontos).map(([pt, k]) => {
        const [x, y] = xy(pt)
        return (
          <g key={`p${k}`}>
            <circle cx={x} cy={y} r={9} fill={k ? VERDE : AZUL} stroke={TINTA} strokeWidth={3} />
            <Txt
              x={k ? x - 12 : x + 12}
              y={k ? y - 12 : y + 26}
              size={18}
              anchor={k ? 'end' : 'start'}
              fill={k ? '#0b7a54' : AZUL}
            >
              {nomes[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      {numerados(pontos).map(([pt, k]) => (
        <Txt key={`t${k}`} x={xd} y={60 + k * 34} size={19} anchor="start">
          {`${nomes[k] ?? ''}: (${pt[0] ?? 0}, ${pt[1] ?? 0})`}
        </Txt>
      ))}
      <Pergunta x={xd - 4} y={136} w={150} h={48} texto="banco: ?" size={20} />
    </>
  )
}

/** Q7: gráfico de colunas com escala de 1 em 1. */
function Colunas({ v }: Readonly<{ v: Valores }>) {
  const numeros = lista<number>(v, 'numeros', []).slice(0, 8)
  const rotulos = lista<string>(v, 'rotulos', [])
  const topo = Math.max(1, ...numeros) + 1
  const x0 = 70,
    y0 = 246,
    h = 190,
    w = 420 / Math.max(1, numeros.length)
  return (
    <>
      <Txt x={14} y={26} size={20} anchor="start" fill={CINZA}>
        {txt(v, 'titulo', '')}
      </Txt>
      {contagem(topo + 1).map((g) => {
        const y = y0 - (g * h) / topo
        return (
          <g key={`g${g}`}>
            <path d={`M${x0} ${y} H500`} stroke={GRADE} strokeWidth={2} />
            <Txt x={x0 - 10} y={y + 6} size={16} anchor="end" fill={CINZA}>
              {g}
            </Txt>
          </g>
        )
      })}
      {numerados(numeros).map(([n, k]) => {
        const hh = (n * h) / topo
        return (
          <g key={`c${k}`}>
            {hh > 0 ? (
              <rect
                x={x0 + k * w + w * 0.2}
                y={y0 - hh}
                width={w * 0.6}
                height={hh}
                fill={AZUL}
                stroke={TINTA}
                strokeWidth={3}
              />
            ) : null}
            <Txt x={x0 + k * w + w / 2} y={y0 + 24} size={18}>
              {rotulos[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <path d={`M${x0} 40 V${y0} H500`} fill="none" stroke={TINTA} strokeWidth={3} />
      <Txt x={260} y={292} size={17} fill={CINZA}>
        {txt(v, 'legenda', 'cada linha da grade vale 1 gol')}
      </Txt>
    </>
  )
}

/** Q8: os alunos em bolinhas, em fileiras de 12. */
function Alunos({ v }: Readonly<{ v: Valores }>) {
  const total = entre(num(v, 'total', 36), 1, 48)
  return (
    <>
      <Txt x={260} y={36} size={26}>
        {`${total} alunos`}
      </Txt>
      {contagem(total).map((k) => (
        <circle
          key={`a${k}`}
          cx={51 + (k % 12) * 38}
          cy={80 + Math.floor(k / 12) * 46}
          r={14}
          fill={AZUL_CLARO}
          stroke={AZUL}
          strokeWidth={3}
        />
      ))}
      <Txt x={260} y={250} size={22}>
        {txt(v, 'legenda', '')}
      </Txt>
      <Txt x={260} y={282} size={19} fill={CINZA}>
        {txt(v, 'nota', 'sem sobrar ninguém')}
      </Txt>
    </>
  )
}

/** Uma caixa de papelão e um peso com rótulo, para a balança. */
function Caixa({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <>
      <rect
        x={x - 17}
        y={y - 30}
        width={34}
        height={30}
        rx={3}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <path d={`M${x - 17} ${y - 20} H${x + 17}`} stroke="#c08a4a" strokeWidth={2} />
    </>
  )
}
function Peso({ x, y, texto }: Readonly<{ x: number; y: number; texto: string }>) {
  return (
    <>
      <path
        d={`M${x - 26} ${y} L${x - 20} ${y - 38} H${x + 20} L${x + 26} ${y}Z`}
        fill="#64748b"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Txt x={x} y={y - 12} size={17} fill="#fff">
        {texto}
      </Txt>
    </>
  )
}

/** Q9: balança de dois pratos em equilíbrio: caixas e pesos à esquerda, pesos à direita. */
function Balanca({ v }: Readonly<{ v: Valores }>) {
  const caixas = entre(num(v, 'caixas', 4), 0, 6)
  const esquerda = lista<string>(v, 'esquerda', []).slice(0, 2)
  const direita = lista<string>(v, 'direita', []).slice(0, 3)
  const prato = (cx: number) => (
    <path
      d={`M${cx - 104} 176 H${cx + 104} Q${cx} 206 ${cx - 104} 176Z`}
      fill={PAPEL}
      stroke={TINTA}
      strokeWidth={3}
    />
  )
  const larguraEsq = caixas * 38 + esquerda.length * 58
  const xEsq = 130 - larguraEsq / 2
  return (
    <>
      <path d="M260 70 V262 M200 262 H320" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <path d="M130 70 H390" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <circle cx={260} cy={70} r={9} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <path
        d="M130 70 L56 176 M130 70 L204 176 M390 70 L316 176 M390 70 L464 176"
        stroke={CINZA}
        strokeWidth={2.5}
      />
      {prato(130)}
      {prato(390)}
      {contagem(caixas).map((k) => (
        <Caixa key={`c${k}`} x={xEsq + 19 + k * 38} y={176} />
      ))}
      {numerados(esquerda).map(([t, k]) => (
        <Peso key={`e${k}`} x={xEsq + caixas * 38 + 29 + k * 58} y={176} texto={t} />
      ))}
      {numerados(direita).map(([t, k]) => (
        <Peso key={`d${k}`} x={390 - (direita.length - 1) * 31 + k * 62} y={176} texto={t} />
      ))}
      <Txt x={260} y={36} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'a balança está em equilíbrio')}
      </Txt>
      <Txt x={120} y={240} size={18} fill={CINZA}>
        caixas iguais
      </Txt>
    </>
  )
}

/** Q10: o cartão da receita, a caixa de leite e o pedido. */
function Receita({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x={20}
        y={30}
        width={300}
        height={150}
        rx={14}
        fill="#fffbeb"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={170} y={74} size={22} fill={CINZA}>
        receita
      </Txt>
      <Txt x={170} y={124} size={22}>
        {txt(v, 'receita', '')}
      </Txt>
      <path
        d="M380 90 L400 60 H460 L480 90 V250 H380Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path d="M380 90 H480 M412 60 V42 H448 V60" fill="none" stroke={TINTA} strokeWidth={3} />
      <rect
        x={390}
        y={130}
        width={80}
        height={60}
        rx={8}
        fill={AZUL_CLARO}
        stroke={AZUL}
        strokeWidth={2.5}
      />
      <Txt x={430} y={154} size={18} fill={AZUL}>
        leite
      </Txt>
      <Txt x={430} y={180} size={20}>
        {txt(v, 'caixa', '1 litro')}
      </Txt>
      <Pergunta x={70} y={212} w={200} h={56} texto={txt(v, 'pedido', '6 bolos')} size={26} />
    </>
  )
}

/** Q11: um táxi e a tabela de preços, com o total da corrida. */
function Taxi({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  return (
    <>
      <path
        d="M30 190 V150 Q30 140 42 138 L80 132 L110 96 H190 L226 132 L250 136 Q262 140 262 152 V190Z"
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path
        d="M118 104 H150 V132 H90Z M160 104 H186 L214 132 H160Z"
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <rect
        x={124}
        y={78}
        width={52}
        height={18}
        rx={4}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <circle cx={84} cy={192} r={22} fill={TINTA} />
      <circle cx={84} cy={192} r={9} fill="#cbd5e1" />
      <circle cx={210} cy={192} r={22} fill={TINTA} />
      <circle cx={210} cy={192} r={9} fill="#cbd5e1" />
      <path d="M20 216 H276" stroke={CINZA} strokeWidth={3} />
      <rect
        x={300}
        y={40}
        width={200}
        height={130}
        rx={14}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={400} y={72} size={20} fill={CINZA}>
        preços
      </Txt>
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={400} y={110 + k * 40} size={22}>
          {l}
        </Txt>
      ))}
      <Txt x={400} y={226} size={26}>
        {txt(v, 'total', '')}
      </Txt>
      <Txt x={150} y={268} size={20} fill={CINZA}>
        {txt(v, 'pergunta', 'quantos km?')}
      </Txt>
    </>
  )
}

/** Uma torneira pingando, com a ponta em (x, y). */
function Torneira({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <>
      <path
        d={`M${x - 20} ${y - 22} H${x + 2} Q${x + 8} ${y - 22} ${x + 8} ${y - 14} V${y} H${x - 4} V${y - 12} H${x - 20}Z`}
        fill="#94a3b8"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path
        d={`M${x + 2} ${y + 4} V${y + 26}`}
        stroke={AGUA}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  )
}

/** Q12: dois tanques iguais, com 4 e 6 torneiras, e o tempo de cada um. */
function Torneiras({ v }: Readonly<{ v: Valores }>) {
  const torneiras = lista<number>(v, 'torneiras', [4, 6]).slice(0, 2)
  const tempos = lista<string>(v, 'tempos', [])
  return (
    <>
      {numerados(torneiras).map(([n, t]) => {
        const cx = 130 + t * 260
        const k = entre(n, 1, 8)
        return (
          <g key={`t${t}`}>
            {contagem(k).map((i) => (
              <Torneira key={`r${i}`} x={cx - (k - 1) * 18 + i * 36} y={80} />
            ))}
            <path
              d={`M${cx - 110} 130 V240 H${cx + 110} V130`}
              fill="#eaf4ff"
              stroke={TINTA}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <Txt x={cx} y={200} size={30} fill={(tempos[t] ?? '').includes('?') ? AZUL : TINTA}>
              {tempos[t] ?? ''}
            </Txt>
            <Txt x={cx} y={276} size={20} fill={CINZA}>
              {`${k} torneiras`}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={30} size={18} fill={CINZA}>
        {txt(v, 'legenda', 'tanques iguais, torneiras iguais')}
      </Txt>
    </>
  )
}

/** Q13: trapézio com as duas bases e a distância entre elas tracejada. */
function Trapezio({ v }: Readonly<{ v: Valores }>) {
  const [b1 = 10, b2 = 6] = lista<number>(v, 'bases', [10, 6])
  const h = num(v, 'altura', 4)
  const u = txt(v, 'unidade', 'm')
  const e = Math.min(36, 400 / Math.max(1, b1), 170 / Math.max(1, h))
  const W = b1 * e,
    w = entre(b2, 0, b1) * e,
    H = h * e
  const x0 = 260 - W / 2,
    yb = 240,
    xt = 260 - w / 2
  return (
    <>
      <path
        d={`M${x0} ${yb} H${x0 + W} L${xt + w} ${yb - H} H${xt}Z`}
        fill="#d7f0dd"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path d={`M${xt} ${yb - H} V${yb}`} stroke={AZUL} strokeWidth={3} strokeDasharray="8 6" />
      <rect x={xt} y={yb - 16} width={16} height={16} fill="none" stroke={AZUL} strokeWidth={2} />
      <Txt x={xt + 26} y={yb - H / 2 + 8} size={22} fill={AZUL} anchor="start">
        {`${h} ${u}`}
      </Txt>
      <Txt x={260} y={yb + 32} size={24}>
        {`${b1} ${u}`}
      </Txt>
      <Txt x={260} y={yb - H - 12} size={24}>
        {`${b2} ${u}`}
      </Txt>
    </>
  )
}

/** Q14: uma roda com o diâmetro marcado e as linhas do enunciado ao lado. */
function Roda({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  return (
    <>
      <circle cx={150} cy={150} r={110} fill="none" stroke={TINTA} strokeWidth={14} />
      <circle cx={150} cy={150} r={100} fill="none" stroke={CINZA} strokeWidth={2} />
      {contagem(12).map((k) => {
        const [x, y] = naDirecao(150, 150, 100, k * 30 + 15)
        return <path key={`r${k}`} d={`M150 150 L${p(x)} ${p(y)}`} stroke={GRADE} strokeWidth={2} />
      })}
      <path d="M40 150 H260" stroke={AZUL} strokeWidth={4} />
      <path
        d="M40 150 l12 -8 M40 150 l12 8 M260 150 l-12 -8 M260 150 l-12 8"
        stroke={AZUL}
        strokeWidth={4}
      />
      <rect x={104} y={116} width={92} height={28} rx={6} fill="#fff" />
      <Txt x={150} y={138} size={22} fill={AZUL}>
        {txt(v, 'diametro', '60 cm')}
      </Txt>
      {numerados(linhas).map(([l, k]) =>
        l.includes('?') ? (
          <Pergunta key={`l${k}`} x={296} y={60 + k * 66} w={210} h={52} texto={l} size={22} />
        ) : (
          <Txt key={`l${k}`} x={306} y={94 + k * 66} size={26} anchor="start">
            {l}
          </Txt>
        ),
      )}
    </>
  )
}

/** Q15: os cartões e as três casas vazias do número. */
function Cartoes({ v }: Readonly<{ v: Valores }>) {
  const cartoes = lista<number>(v, 'cartoes', []).slice(0, 6)
  const casas = lista<string>(v, 'casas', []).slice(0, 4)
  return (
    <>
      {numerados(cartoes).map(([c, k]) => {
        const x = 260 - (cartoes.length * 80) / 2 + k * 80 + 8
        return (
          <g key={`c${k}`}>
            <rect
              x={x}
              y={20}
              width={64}
              height={84}
              rx={10}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 32} y={78} size={44}>
              {c}
            </Txt>
          </g>
        )
      })}
      {numerados(casas).map(([c, k]) => {
        const x = 260 - (casas.length * 120) / 2 + k * 120 + 16
        return (
          <g key={`s${k}`}>
            <rect
              x={x}
              y={130}
              width={88}
              height={96}
              rx={12}
              fill="#fff"
              stroke={AZUL}
              strokeWidth={3.5}
              strokeDasharray="10 8"
            />
            <Txt x={x + 44} y={252} size={18} fill={CINZA}>
              {c}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={290} size={18} fill={CINZA}>
        {txt(v, 'legenda', 'cada cartão uma vez só; não começa com 0')}
      </Txt>
    </>
  )
}

/** Q16: a tabela vazia dos dois dados, 6 por 6. */
function Dados({ v }: Readonly<{ v: Valores }>) {
  const [a = 'azul', b = 'vermelho'] = lista<string>(v, 'dados', ['azul', 'vermelho'])
  const s = 34,
    x0 = 110,
    y0 = 46
  return (
    <>
      <Txt x={x0 + 4 * s} y={32} size={18} fill={cor(a)}>
        {`dado ${a}`}
      </Txt>
      <Txt x={52} y={y0 + 4 * s} size={18} fill={cor(b)}>
        dado
      </Txt>
      <Txt x={52} y={y0 + 4 * s + 22} size={18} fill={cor(b)}>
        {b}
      </Txt>
      <rect x={x0} y={y0} width={s} height={s} fill={GRADE} stroke={TINTA} strokeWidth={2} />
      <Txt x={x0 + s / 2} y={y0 + 24} size={18}>
        +
      </Txt>
      {contagem(36).map((k) => (
        <rect
          key={`c${k}`}
          x={x0 + ((k % 6) + 1) * s}
          y={y0 + (Math.floor(k / 6) + 1) * s}
          width={s}
          height={s}
          fill="#fff"
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {contagem(6).map((k) => (
        <g key={`h${k}`}>
          <rect
            x={x0 + (k + 1) * s}
            y={y0}
            width={s}
            height={s}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={2}
          />
          <Txt x={x0 + (k + 1.5) * s} y={y0 + 24} size={18}>
            {k + 1}
          </Txt>
          <rect
            x={x0}
            y={y0 + (k + 1) * s}
            width={s}
            height={s}
            fill="#fecaca"
            stroke={TINTA}
            strokeWidth={2}
          />
          <Txt x={x0 + s / 2} y={y0 + (k + 1) * s + 24} size={18}>
            {k + 1}
          </Txt>
        </g>
      ))}
      <rect x={x0} y={y0} width={7 * s} height={7 * s} fill="none" stroke={TINTA} strokeWidth={3} />
      <Pergunta x={378} y={120} w={130} h={54} texto={txt(v, 'pergunta', 'soma 8: ?')} size={20} />
    </>
  )
}

/** Q17: três conjuntos com os números de cada parte e um ? no meio. */
function Venn({ v }: Readonly<{ v: Valores }>) {
  const [n1 = '', n2 = '', n3 = ''] = lista<string>(v, 'nomes', [])
  const [s1 = 0, s2 = 0, s3 = 0] = lista<number>(v, 'so', [])
  const [p12 = 0, p13 = 0, p23 = 0] = lista<number>(v, 'pares', [])
  const r = 82
  return (
    <>
      <circle
        cx={205}
        cy={112}
        r={r}
        fill={AZUL}
        fillOpacity={0.14}
        stroke={AZUL}
        strokeWidth={4}
      />
      <circle
        cx={315}
        cy={112}
        r={r}
        fill={VERDE}
        fillOpacity={0.16}
        stroke="#0b7a54"
        strokeWidth={4}
      />
      <circle
        cx={260}
        cy={200}
        r={r}
        fill="#f97316"
        fillOpacity={0.14}
        stroke="#c2410c"
        strokeWidth={4}
      />
      <Txt x={14} y={40} size={22} anchor="start" fill="#1343b8">
        {n1}
      </Txt>
      <Txt x={14} y={66} size={18} anchor="start" fill="#1343b8">
        {txt(v, 'nota', '')}
      </Txt>
      <Txt x={506} y={40} size={22} anchor="end" fill="#0b7a54">
        {n2}
      </Txt>
      <Txt x={100} y={272} size={22} fill="#c2410c">
        {n3}
      </Txt>
      <Txt x={160} y={108} size={24}>
        {s1}
      </Txt>
      <Txt x={360} y={108} size={24}>
        {s2}
      </Txt>
      <Txt x={260} y={254} size={24}>
        {s3}
      </Txt>
      <Txt x={260} y={86} size={24}>
        {p12}
      </Txt>
      <Txt x={214} y={182} size={24}>
        {p13}
      </Txt>
      <Txt x={306} y={182} size={24}>
        {p23}
      </Txt>
      <Txt x={260} y={152} size={30} fill={AZUL}>
        ?
      </Txt>
    </>
  )
}

/** Q18: as primeiras contas do colar, numeradas, e a conta perguntada. */
function Colar({ v }: Readonly<{ v: Valores }>) {
  const cores = lista<string>(v, 'cores', []).slice(0, 8)
  const mostrar = entre(num(v, 'mostrar', 12), 1, 12)
  const n = Math.max(1, cores.length)
  return (
    <>
      <path d="M14 100 H412" stroke={CINZA} strokeWidth={3} />
      {contagem(mostrar).map((k) => (
        <g key={`c${k}`}>
          <circle
            cx={30 + k * 31}
            cy={100}
            r={13}
            fill={cor(cores[k % n])}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={30 + k * 31} y={138} size={16} fill={CINZA}>
            {k + 1}
          </Txt>
        </g>
      ))}
      <Txt x={30 + mostrar * 31 + 14} y={110} size={36} fill={CINZA}>
        …
      </Txt>
      <circle
        cx={470}
        cy={100}
        r={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3.5}
        strokeDasharray="6 5"
      />
      <Txt x={470} y={109} size={24} fill={AZUL}>
        ?
      </Txt>
      <Txt x={470} y={142} size={18} fill={AZUL}>
        {txt(v, 'pergunta', '87ª')}
      </Txt>
      <Txt x={260} y={42} size={20} fill={CINZA}>
        a ordem das cores, que se repete:
      </Txt>
      {numerados(cores).map(([c, k]) => {
        const x = 20 + (k % 3) * 166,
          y = 204 + Math.floor(k / 3) * 44
        return (
          <g key={`l${k}`}>
            <circle cx={x + 12} cy={y - 7} r={11} fill={cor(c)} stroke={TINTA} strokeWidth={2} />
            <Txt x={x + 30} y={y} size={20} anchor="start">
              {`${k + 1}ª ${c}`}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Q19: o número com uma casa tracejada e as condições ao lado. */
function Algarismo({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  const antes = txt(v, 'antes', '3'),
    depois = txt(v, 'depois', '52')
  return (
    <>
      <rect
        x={20}
        y={70}
        width={250}
        height={120}
        rx={16}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={70} y={152} size={64}>
        {antes}
      </Txt>
      <rect
        x={100}
        y={92}
        width={60}
        height={78}
        rx={8}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3.5}
        strokeDasharray="8 6"
      />
      <Txt x={130} y={146} size={40} fill={AZUL}>
        ■
      </Txt>
      <Txt x={214} y={152} size={64}>
        {depois}
      </Txt>
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={292} y={116 + k * 50} size={22} anchor="start">
          {l}
        </Txt>
      ))}
      <Txt x={260} y={260} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'o ■ é um algarismo de 0 a 9')}
      </Txt>
    </>
  )
}

/** Q20: duas linhas do tempo, uma por sinal, com as primeiras marcas e reticências. */
function LinhaTempo({ v }: Readonly<{ v: Valores }>) {
  const ate = entre(num(v, 'ate', 30), 6, 40)
  const passos = lista<number>(v, 'passos', [6, 8]).slice(0, 2)
  const marcas = lista<number>(v, 'marcas', [3, 2])
  const nomes = lista<string>(v, 'nomes', ['azul', 'vermelho'])
  const x0 = 120,
    x1 = 476
  const xDe = (t: number) => x0 + ((x1 - x0) * t) / ate
  return (
    <>
      {numerados(passos).map(([s, k]) => {
        const y = 84 + k * 110
        const c = cor(nomes[k])
        const m = entre(marcas[k] ?? 1, 1, 6)
        return (
          <g key={`s${k}`}>
            <Txt x={14} y={y + 7} size={20} anchor="start" fill={c}>
              {nomes[k] ?? ''}
            </Txt>
            <Txt x={14} y={y + 33} size={16} anchor="start" fill={CINZA}>
              {`a cada ${s} min`}
            </Txt>
            <path d={`M${x0} ${y} H${x1}`} stroke={TINTA} strokeWidth={3} />
            {contagem(ate + 1).map((t) => (
              <path
                key={`t${t}`}
                d={`M${p(xDe(t))} ${y - (t % 2 ? 4 : 7)} V${y + (t % 2 ? 4 : 7)}`}
                stroke={CINZA}
                strokeWidth={t % 2 ? 1.5 : 2}
              />
            ))}
            {contagem(m).map((i) => (
              <g key={`m${i}`}>
                <circle
                  cx={p(xDe(i * s))}
                  cy={y}
                  r={11}
                  fill={c}
                  stroke={TINTA}
                  strokeWidth={2.5}
                />
                <Txt x={p(xDe(i * s))} y={y - 20} size={18} fill={c}>
                  {i * s}
                </Txt>
              </g>
            ))}
            <Txt x={p(xDe((m - 1) * s) + 46)} y={y - 12} size={30} fill={CINZA}>
              …
            </Txt>
          </g>
        )
      })}
      <path d={`M${x0} 256 H${x1}`} stroke={GRADE} strokeWidth={2} />
      {[0, 10, 20, 30]
        .filter((t) => t <= ate)
        .map((t) => (
          <Txt key={`n${t}`} x={p(xDe(t))} y={280} size={16} fill={CINZA}>
            {`${t} min`}
          </Txt>
        ))}
    </>
  )
}

/** Uma meia desenhada com o pé para a direita, com o topo em (x, y). */
function Meia({ x, y, fill }: Readonly<{ x: number; y: number; fill: string }>) {
  return (
    <path
      d={`M${x} ${y} H${x + 26} V${y + 40} Q${x + 26} ${y + 50} ${x + 36} ${y + 50} H${x + 44} Q${x + 54} ${y + 50} ${x + 54} ${y + 62} Q${x + 54} ${y + 72} ${x + 42} ${y + 72} H${x + 12} Q${x} ${y + 72} ${x} ${y + 58}Z`}
      fill={fill}
      stroke={TINTA}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  )
}

/** Q21: a gaveta com as meias de cada cor e o objetivo embaixo. */
function Gaveta({ v }: Readonly<{ v: Valores }>) {
  const cores = lista<string>(v, 'cores', []).slice(0, 3)
  const quantas = lista<number>(v, 'quantas', [])
  return (
    <>
      <rect
        x={20}
        y={20}
        width={480}
        height={190}
        rx={12}
        fill="#f3e3c8"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect
        x={210}
        y={186}
        width={100}
        height={14}
        rx={7}
        fill="#c08a4a"
        stroke={TINTA}
        strokeWidth={2}
      />
      {numerados(cores).map(([c, k]) => {
        const cx = 100 + k * 160
        const q = quantas[k] ?? 0
        return (
          <g key={`m${k}`}>
            <Meia x={cx - 46} y={34} fill={cor(c)} />
            <Meia x={cx - 14} y={46} fill={cor(c)} />
            <Txt x={cx} y={160} size={24}>
              {`${q} ${q === 1 ? c : c === 'azul' ? 'azuis' : `${c}s`}`}
            </Txt>
          </g>
        )
      })}
      <Pergunta x={90} y={228} w={340} h={56} texto={txt(v, 'meta', '')} size={22} />
    </>
  )
}

/** Q22: a tabela vazia de possibilidades e as pistas ao lado. */
function TabelaLogica({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', []).slice(0, 5)
  const esportes = lista<string>(v, 'esportes', []).slice(0, 5)
  const pistas = lista<string>(v, 'pistas', []).slice(0, 7)
  const x0 = 10,
    wn = 58,
    wc = 62,
    y0 = 34,
    hh = 44
  return (
    <>
      {numerados(esportes).map(([e, k]) => (
        <Txt key={`e${k}`} x={x0 + wn + k * wc + wc / 2} y={y0 + 28} size={16}>
          {e}
        </Txt>
      ))}
      {numerados(nomes).map(([n, r]) => (
        <g key={`n${r}`}>
          <Txt x={x0 + 4} y={y0 + hh * (r + 1) + 29} size={18} anchor="start">
            {n}
          </Txt>
          {numerados(esportes).map(([, k]) => (
            <rect
              key={`c${k}`}
              x={x0 + wn + k * wc}
              y={y0 + hh * (r + 1)}
              width={wc}
              height={hh}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={2}
            />
          ))}
        </g>
      ))}
      <rect
        x={330}
        y={30}
        width={182}
        height={200}
        rx={12}
        fill="#fffbeb"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={421} y={58} size={18} fill={CINZA}>
        pistas
      </Txt>
      {numerados(pistas).map(([l, k]) => (
        <Txt key={`p${k}`} x={340} y={92 + k * 28} size={16} anchor="start">
          {l}
        </Txt>
      ))}
      <Txt x={260} y={286} size={17} fill={CINZA}>
        cada um faz um esporte diferente
      </Txt>
    </>
  )
}

/** Q23: filas de quadrados feitas de palitos, com a quantidade de palitos de cada uma. */
function Palitos({ v }: Readonly<{ v: Valores }>) {
  const casos = lista<number>(v, 'casos', [1, 2, 3])
    .slice(0, 3)
    .map((c) => entre(c, 1, 4))
  const s = 44
  const inicios = casos.map((_, k) => 30 + casos.slice(0, k).reduce((a, c) => a + c * s + 50, 0))
  const palito = (x1: number, y1: number, x2: number, y2: number, key: string) => (
    <g key={key}>
      <path
        d={`M${x1} ${y1} L${x2} ${y2}`}
        stroke="#c08a4a"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <circle cx={x2} cy={y2} r={4} fill={VERMELHO} />
    </g>
  )
  return (
    <>
      {numerados(casos).map(([n, k]) => {
        const x0 = inicios[k] ?? 0,
          y0 = 70
        return (
          <g key={`c${k}`}>
            {contagem(n).map((i) => palito(x0 + i * s + 4, y0, x0 + (i + 1) * s - 4, y0, `t${i}`))}
            {contagem(n).map((i) =>
              palito(x0 + i * s + 4, y0 + s, x0 + (i + 1) * s - 4, y0 + s, `b${i}`),
            )}
            {contagem(n + 1).map((i) =>
              palito(x0 + i * s, y0 + 4, x0 + i * s, y0 + s - 4, `v${i}`),
            )}
            <Txt x={x0 + (n * s) / 2} y={156} size={18} fill={CINZA}>
              {`${n} ${n === 1 ? 'quadrado' : 'quadrados'}`}
            </Txt>
            <Txt x={x0 + (n * s) / 2} y={184} size={20}>
              {`${3 * n + 1} palitos`}
            </Txt>
          </g>
        )
      })}
      <Pergunta
        x={140}
        y={220}
        w={240}
        h={52}
        texto={txt(v, 'pergunta', '25 quadrados: ?')}
        size={22}
      />
    </>
  )
}

/** Q24: tabela de preço, lanches vendidos e arrecadação, com casas vazias para completar. */
function Tabela({ v }: Readonly<{ v: Valores }>) {
  const colunas = lista<string>(v, 'colunas', []).slice(0, 3)
  const precos = lista<string>(v, 'precos', []).slice(0, 5)
  const lanches = lista<string>(v, 'lanches', [])
  const larguras = [130, 150, 190]
  const xs = [30, 160, 310]
  const y0 = 16,
    h = 40
  return (
    <>
      {numerados(colunas).map(([c, k]) => (
        <g key={`h${k}`}>
          <rect
            x={xs[k]}
            y={y0}
            width={larguras[k]}
            height={h}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={(xs[k] ?? 0) + (larguras[k] ?? 0) / 2} y={y0 + 28} size={20}>
            {c}
          </Txt>
        </g>
      ))}
      {numerados(precos).map(([pr, r]) => (
        <g key={`r${r}`}>
          {numerados([pr, lanches[r] ?? '', '']).map(([t, k]) => (
            <g key={`c${k}`}>
              <rect
                x={xs[k]}
                y={y0 + h * (r + 1)}
                width={larguras[k]}
                height={h}
                fill="#fff"
                stroke={TINTA}
                strokeWidth={2}
              />
              <Txt x={(xs[k] ?? 0) + (larguras[k] ?? 0) / 2} y={y0 + h * (r + 1) + 28} size={20}>
                {t}
              </Txt>
            </g>
          ))}
        </g>
      ))}
      <Txt x={260} y={290} size={17} fill={CINZA}>
        {txt(v, 'legenda', 'cada real a mais: 5 lanches a menos')}
      </Txt>
    </>
  )
}

/** As posições (coluna, fileira) da planificação em escada. */
const ESCADA = [
  [0, 0],
  [1, 0],
  [1, 1],
  [2, 1],
  [2, 2],
  [3, 2],
] as const

/** Q25: planificação do cubo em escada, com uma figura em cada face. */
function Planificacao({ v }: Readonly<{ v: Valores }>) {
  const faces = lista<string>(v, 'faces', []).slice(0, 6)
  const s = 80,
    x0 = 110,
    y0 = 24
  return (
    <>
      {numerados(ESCADA).map(([[c, r], k]) => (
        <g key={`f${k}`}>
          <rect
            x={x0 + c * s}
            y={y0 + r * s}
            width={s}
            height={s}
            fill={k % 2 ? '#fff' : PAPEL}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <g transform={`translate(${x0 + c * s + s / 2} ${y0 + r * s + s / 2}) scale(1.4)`}>
            {FORMAS[faces[k] ?? ''] ?? null}
          </g>
        </g>
      ))}
      <Txt x={110} y={280} size={18} fill={CINZA}>
        {txt(v, 'legenda', 'dobre nas linhas')}
      </Txt>
    </>
  )
}

/** Q26: um cadeado com as casas da senha vazias e as pistas ao lado. */
function Cadeado({ v }: Readonly<{ v: Valores }>) {
  const casas = entre(num(v, 'casas', 3), 1, 5)
  const pistas = lista<string>(v, 'pistas', []).slice(0, 7)
  return (
    <>
      <path
        d="M70 120 V80 A60 60 0 0 1 190 80 V120"
        fill="none"
        stroke="#94a3b8"
        strokeWidth={18}
      />
      <rect
        x={30}
        y={116}
        width={200}
        height={150}
        rx={18}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={4}
      />
      {contagem(casas).map((k) => (
        <g key={`c${k}`}>
          <rect
            x={130 - (casas * 54) / 2 + k * 54 + 4}
            y={160}
            width={46}
            height={62}
            rx={8}
            fill="#fff"
            stroke={AZUL}
            strokeWidth={3}
            strokeDasharray="7 5"
          />
          <Txt x={130 - (casas * 54) / 2 + k * 54 + 27} y={203} size={30} fill={AZUL}>
            ?
          </Txt>
        </g>
      ))}
      <rect
        x={262}
        y={26}
        width={248}
        height={240}
        rx={12}
        fill="#fffbeb"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={386} y={58} size={18} fill={CINZA}>
        pistas
      </Txt>
      {numerados(pistas).map(([l, k]) => (
        <Txt key={`p${k}`} x={276} y={96 + k * 34} size={19} anchor="start">
          {l}
        </Txt>
      ))}
    </>
  )
}

/** Os cantos do pentágono (em unidades, y para cima), com os ângulos 110, 100, 120, 95 e 115. */
const PENTAGONO = [
  [0, 0],
  [220, 0],
  [250, 167],
  [112, 283],
  [-46, 126],
] as const

/** Q27: pentágono com quatro ângulos marcados e o ? no quinto. */
function Pentagono({ v }: Readonly<{ v: Valores }>) {
  const angulos = lista<number>(v, 'angulos', []).slice(0, 4)
  const s = 0.86,
    tx = 168,
    ty = 270
  const pts = PENTAGONO.map(([x, y]) => [tx + x * s, ty - y * s] as const)
  const cx = pts.reduce((a, [x]) => a + x, 0) / pts.length
  const cy = pts.reduce((a, [, y]) => a + y, 0) / pts.length
  const rotulos = ['?', ...angulos.map((a) => `${a}°`)]
  return (
    <>
      <path
        d={`${numerados(pts)
          .map(([[x, y], k]) => `${k ? 'L' : 'M'}${p(x)} ${p(y)}`)
          .join(' ')}Z`}
        fill="#ddd3fb"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {numerados(pts).map(([[x, y], k]) => {
        const dx = cx - x,
          dy = cy - y,
          d = Math.hypot(dx, dy) || 1
        const lx = x + (dx / d) * 50,
          ly = y + (dy / d) * 50
        const pergunta = rotulos[k] === '?'
        return (
          <g key={`a${k}`}>
            <circle
              cx={p(x + (dx / d) * 18)}
              cy={p(y + (dy / d) * 18)}
              r={5}
              fill={pergunta ? AZUL : '#6d3bf5'}
            />
            <Txt x={p(lx)} y={p(ly + 8)} size={pergunta ? 28 : 22} fill={pergunta ? AZUL : TINTA}>
              {rotulos[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Txt x={460} y={150} size={18} fill={CINZA}>
        pentágono
      </Txt>
    </>
  )
}

/** Q28: cubo 3 × 3 × 3 em perspectiva, apoiado no chão, com as faces de fora pintadas. */
function Cubo({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'lado', 3), 2, 4)
  const s = 108 / n,
    cx = 180,
    cy = 146
  const P = (x: number, y: number, z: number) =>
    [p(cx + (x - y) * 0.866 * s), p(cy + (x + y) * 0.5 * s - z * s)] as const
  const quad = (a: readonly (readonly [number, number, number])[], key: string, fill: string) => (
    <path
      key={key}
      d={`${numerados(a)
        .map(([[x, y, z], k]) => `${k ? 'L' : 'M'}${P(x, y, z).join(' ')}`)
        .join(' ')}Z`}
      fill={fill}
      stroke={TINTA}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  )
  const [, chaoY] = P(n, n, 0)
  const linhas = lista<string>(v, 'linhas', []).slice(0, 4)
  return (
    <>
      <ellipse cx={cx} cy={chaoY + 2} rx={150} ry={18} fill="#e2e8f0" />
      {contagem(n * n).map((k) => {
        const i = k % n,
          j = Math.floor(k / n)
        return quad(
          [
            [i, j, n],
            [i + 1, j, n],
            [i + 1, j + 1, n],
            [i, j + 1, n],
          ],
          `t${k}`,
          '#93c5fd',
        )
      })}
      {contagem(n * n).map((k) => {
        const j = k % n,
          z = Math.floor(k / n)
        return quad(
          [
            [n, j, z],
            [n, j + 1, z],
            [n, j + 1, z + 1],
            [n, j, z + 1],
          ],
          `d${k}`,
          AZUL_CLARO,
        )
      })}
      {contagem(n * n).map((k) => {
        const i = k % n,
          z = Math.floor(k / n)
        return quad(
          [
            [i, n, z],
            [i + 1, n, z],
            [i + 1, n, z + 1],
            [i, n, z + 1],
          ],
          `e${k}`,
          '#bfd3fb',
        )
      })}
      <Txt x={cx} y={chaoY + 36} size={17} fill={CINZA}>
        chão
      </Txt>
      {numerados(linhas).map(([l, k]) => (
        <Txt
          key={`l${k}`}
          x={330}
          y={80 + k * 30 + (k >= 2 ? 30 : 0)}
          size={20}
          anchor="start"
          fill={k >= 2 ? CINZA : TINTA}
        >
          {l}
        </Txt>
      ))}
      <Txt x={330} y={230} size={19} anchor="start" fill={CINZA}>
        {`${n * n * n} cubinhos`}
      </Txt>
    </>
  )
}

/** Q29: tabuleiro de xadrez com casas tiradas (tracejadas) e um dominó ao lado. */
function Tabuleiro({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'lado', 6), 2, 8)
  const tiradas = lista<readonly number[]>(v, 'tiradas', [])
  const fora = new Set(tiradas.map(([r = -1, c = -1]) => `${r}-${c}`))
  const s = Math.min(40, 240 / n),
    x0 = 30,
    y0 = 30
  return (
    <>
      {contagem(n * n).map((k) => {
        const r = Math.floor(k / n),
          c = k % n
        const tirada = fora.has(`${r}-${c}`)
        return (
          <rect
            key={`c${k}`}
            x={x0 + c * s + (tirada ? 4 : 0)}
            y={y0 + r * s + (tirada ? 4 : 0)}
            width={tirada ? s - 8 : s}
            height={tirada ? s - 8 : s}
            fill={tirada ? 'none' : (r + c) % 2 ? '#fff' : '#334155'}
            stroke={tirada ? CINZA : TINTA}
            strokeWidth={tirada ? 2 : 1.5}
            strokeDasharray={tirada ? '5 4' : undefined}
          />
        )
      })}
      <rect x={x0} y={y0} width={n * s} height={n * s} fill="none" stroke={TINTA} strokeWidth={3} />
      <Txt x={400} y={70} size={20}>
        um dominó
      </Txt>
      <rect
        x={400 - s}
        y={90}
        width={2 * s}
        height={s}
        rx={6}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d={`M400 90 V${90 + s}`} stroke={TINTA} strokeWidth={2} />
      <Txt x={400} y={168} size={18} fill={CINZA}>
        cobre 2 casas vizinhas
      </Txt>
      <rect
        x={320}
        y={206}
        width={26}
        height={26}
        fill="none"
        stroke={CINZA}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <Txt x={356} y={226} size={18} fill={CINZA} anchor="start">
        casa tirada
      </Txt>
    </>
  )
}

/** Q30: o bloco que se repete, duas vezes, com reticências e a pergunta. */
function Sequencia({ v }: Readonly<{ v: Valores }>) {
  const bloco = lista<number>(v, 'bloco', []).slice(0, 6)
  const todos = [...bloco, ...bloco]
  const w = 40
  return (
    <>
      <rect
        x={14}
        y={66}
        width={bloco.length * w + 2}
        height={66}
        rx={10}
        fill="none"
        stroke={AZUL}
        strokeWidth={3}
      />
      <Txt x={15 + (bloco.length * w) / 2} y={52} size={18} fill={AZUL}>
        o bloco que se repete
      </Txt>
      {numerados(todos).map(([n, k]) => (
        <g key={`n${k}`}>
          <rect
            x={18 + k * w}
            y={74}
            width={w - 6}
            height={50}
            rx={8}
            fill={k < bloco.length ? AZUL_CLARO : '#fff'}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={18 + k * w + (w - 6) / 2} y={109} size={26}>
            {n}
          </Txt>
        </g>
      ))}
      <Txt x={18 + todos.length * w + 22} y={110} size={36} fill={CINZA}>
        …
      </Txt>
      <Pergunta x={70} y={190} w={380} h={60} texto={txt(v, 'pergunta', '')} size={24} />
    </>
  )
}

export const DESENHOS_INVENTOR_CANGURU_B: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'inb-termometro': Termometro,
  'inb-barra': Barra,
  'inb-planta': Planta,
  'inb-rodadas': Rodadas,
  'inb-paralelas': Paralelas,
  'inb-plano': Plano,
  'inb-colunas': Colunas,
  'inb-alunos': Alunos,
  'inb-balanca': Balanca,
  'inb-receita': Receita,
  'inb-taxi': Taxi,
  'inb-torneiras': Torneiras,
  'inb-trapezio': Trapezio,
  'inb-roda': Roda,
  'inb-cartoes': Cartoes,
  'inb-dados': Dados,
  'inb-venn': Venn,
  'inb-colar': Colar,
  'inb-algarismo': Algarismo,
  'inb-linha-tempo': LinhaTempo,
  'inb-gaveta': Gaveta,
  'inb-tabela-logica': TabelaLogica,
  'inb-palitos': Palitos,
  'inb-tabela': Tabela,
  'inb-planificacao': Planificacao,
  'inb-cadeado': Cadeado,
  'inb-pentagono': Pentagono,
  'inb-cubo': Cubo,
  'inb-tabuleiro': Tabuleiro,
  'inb-sequencia': Sequencia,
}
