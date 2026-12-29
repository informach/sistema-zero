import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos da Canguru B (8º ano) do Arquiteto, todos numa área de 520 × 300. Os parâmetros vêm do conteúdo
 * e só repetem o que o enunciado diz; nenhum desenho mostra a resposta.
 */

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const p = (n: number) => Number(n.toFixed(1))
/** Cada item com a sua posição, para a chave do desenho (a posição não muda). */
const numerados = <T,>(xs: readonly T[]) => xs.map((item, posicao) => [item, posicao] as const)
const menos = (n: number) => (n < 0 ? `−${-n}` : String(n))

const AMARELO = '#ffc02e'
const VERDE = '#16a34a'
const VERDE_ESCURO = '#0b7a54'
const VERMELHO = '#ef4444'
const ROSA = '#f368a6'
const ROSA_CLARO = '#fbd5e8'
const ROXO = '#8b5cf6'
const GRADE = '#d6deea'
const AGUA = '#cfe7ff'
const PAPEL = '#fffaf0'

/** Arco de (cx, cy), raio r, do ângulo a0 ao a1 (graus, sentido anti-horário, y para cima). */
function arco(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos((a0 * Math.PI) / 180),
    y0 = cy - r * Math.sin((a0 * Math.PI) / 180)
  const x1 = cx + r * Math.cos((a1 * Math.PI) / 180),
    y1 = cy - r * Math.sin((a1 * Math.PI) / 180)
  return `M${p(x0)} ${p(y0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${p(x1)} ${p(y1)}`
}
const naDirecao = (cx: number, cy: number, r: number, a: number) =>
  [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)] as const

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

/** Uma chave horizontal de x0 a x1, aberta para cima, na altura y. */
function Chave({ x0, x1, y }: Readonly<{ x0: number; x1: number; y: number }>) {
  return (
    <path
      d={`M${x0} ${y - 10} V${y} H${x1} V${y - 10}`}
      fill="none"
      stroke={CINZA}
      strokeWidth={3}
    />
  )
}

/** Q1: a reta com marcas à mesma distância, o 0, o 1 e o ponto P. */
function Reta({ v }: Readonly<{ v: Valores }>) {
  const marcas = entre(num(v, 'marcas', 13), 3, 20)
  const zero = entre(num(v, 'zero', 2), 0, marcas - 1)
  const um = entre(num(v, 'um', 6), 0, marcas - 1)
  const ponto = entre(num(v, 'ponto', 11), 0, marcas - 1)
  const passo = 440 / (marcas - 1)
  const xDe = (k: number) => p(40 + k * passo)
  return (
    <>
      <path d="M22 150 H498" stroke={TINTA} strokeWidth={4} />
      <path d="M488 142 L500 150 L488 158" fill="none" stroke={TINTA} strokeWidth={4} />
      <path d="M32 142 L20 150 L32 158" fill="none" stroke={TINTA} strokeWidth={4} />
      {contagem(marcas).map((k) => (
        <path key={`m${k}`} d={`M${xDe(k)} 136 V164`} stroke={TINTA} strokeWidth={3} />
      ))}
      <Txt x={xDe(zero)} y={198} size={28}>
        0
      </Txt>
      <Txt x={xDe(um)} y={198} size={28}>
        1
      </Txt>
      <circle cx={xDe(ponto)} cy={150} r={9} fill={AZUL} stroke={TINTA} strokeWidth={3} />
      <Txt x={xDe(ponto)} y={118} size={28} fill={AZUL}>
        P
      </Txt>
      <Txt x={260} y={262} size={19} fill={CINZA}>
        as marcas estão à mesma distância
      </Txt>
    </>
  )
}

/** Q2: a barra da escola, partida em duas, e a barra de uma das partes, partida de novo. */
function Barras({ v }: Readonly<{ v: Valores }>) {
  const p1 = entre(num(v, 'p1', 45), 10, 90)
  const p2 = entre(num(v, 'p2', 30), 10, 90)
  const [a1 = '', b1 = ''] = lista<string>(v, 'rotulos1', [])
  const [a2 = '', b2 = ''] = lista<string>(v, 'rotulos2', [])
  const x0 = 40,
    w = 440
  const c1 = p(x0 + (w * p1) / 100)
  const c2 = p(x0 + (w * p2) / 100)
  return (
    <>
      <Txt x={260} y={34} size={22}>
        {txt(v, 'barra1', '')}
      </Txt>
      <rect
        x={x0}
        y={50}
        width={c1 - x0}
        height={60}
        fill={ROSA_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={c1}
        y={50}
        width={x0 + w - c1}
        height={60}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={p((x0 + c1) / 2)} y={88} size={20}>
        {`${a1} ${p1}%`}
      </Txt>
      <Txt x={p((c1 + x0 + w) / 2)} y={88} size={20} fill={CINZA}>
        {b1}
      </Txt>
      <path
        d={`M${x0} 112 L${x0} 178 M${c1} 112 L${x0 + w} 178`}
        stroke={CINZA}
        strokeWidth={2.5}
        strokeDasharray="7 7"
      />
      <rect
        x={x0}
        y={180}
        width={c2 - x0}
        height={60}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={c2}
        y={180}
        width={x0 + w - c2}
        height={60}
        fill={ROSA_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={p((x0 + c2) / 2)} y={218} size={20}>
        {`${a2} ${p2}%`}
      </Txt>
      <Txt x={p((c2 + x0 + w) / 2)} y={218} size={20} fill={CINZA}>
        {b2}
      </Txt>
      <Txt x={260} y={280} size={19} fill={CINZA}>
        {txt(v, 'barra2', '')}
      </Txt>
    </>
  )
}

/** Q3: uma fileira de quadrados para cada grupo e a chave dos quadrados a mais. */
function Razao({ v }: Readonly<{ v: Valores }>) {
  const a = entre(num(v, 'a', 3), 1, 6)
  const b = entre(num(v, 'b', 5), 1, 6)
  const [na = '', nb = ''] = lista<string>(v, 'nomes', [])
  const lado = 52,
    x0 = 170,
    passo = lado + 8
  return (
    <>
      <Txt x={150} y={92} size={22} anchor="end">
        {na}
      </Txt>
      {contagem(a).map((k) => (
        <rect
          key={`a${k}`}
          x={x0 + k * passo}
          y={58}
          width={lado}
          height={lado}
          rx={6}
          fill={AZUL_CLARO}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={150} y={172} size={22} anchor="end">
        {nb}
      </Txt>
      {contagem(b).map((k) => (
        <rect
          key={`b${k}`}
          x={x0 + k * passo}
          y={138}
          width={lado}
          height={lado}
          rx={6}
          fill={ROSA_CLARO}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      {b > a ? (
        <>
          <path
            d={`M${x0 + a * passo} 204 V216 H${x0 + b * passo - 8} V204`}
            fill="none"
            stroke={ROSA}
            strokeWidth={3}
          />
          <Txt x={x0 + ((a + b) / 2) * passo - 4} y={246} size={22} fill="#b0145e">
            {txt(v, 'diferenca', '')}
          </Txt>
        </>
      ) : null}
      <Txt x={260} y={286} size={18} fill={CINZA}>
        todos os quadrados valem o mesmo número de pessoas
      </Txt>
    </>
  )
}

/** Q4: o número inteiro numa barra e as duas metades em aberto. */
function Metade({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x={60}
        y={36}
        width={400}
        height={80}
        rx={12}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={260} y={92} size={44}>
        {txt(v, 'numero', '')}
      </Txt>
      <path d="M157 118 V150 M363 118 V150" stroke={CINZA} strokeWidth={3} strokeDasharray="6 6" />
      <Txt x={148} y={142} size={17} fill={CINZA} anchor="end">
        metade
      </Txt>
      <Txt x={372} y={142} size={17} fill={CINZA} anchor="start">
        metade
      </Txt>
      <Pergunta x={60} y={152} w={194} h={72} texto="?" size={36} />
      <Pergunta x={266} y={152} w={194} h={72} texto="?" size={36} />
      <Txt x={260} y={270} size={20} fill={CINZA}>
        {txt(v, 'nota', '')}
      </Txt>
    </>
  )
}

/** Q5: duas paralelas e o bico entre elas, em escala, com os dois ângulos dados e o x. */
function Bico({ v }: Readonly<{ v: Valores }>) {
  const a = entre(num(v, 'a', 40), 20, 70)
  const b = entre(num(v, 'b', 65), 20, 75)
  const yr = 50,
    ys = 250
  const px = 330,
    py = 140
  const ax = px - (py - yr) / Math.tan((a * Math.PI) / 180)
  const bx = px - (ys - py) / Math.tan((b * Math.PI) / 180)
  const [la, lay] = naDirecao(ax, yr, 62, -a / 2)
  const [lb, lby] = naDirecao(bx, ys, 60, b / 2)
  const [lx, lxy] = naDirecao(px, py, 46, (360 - a + b) / 2)
  return (
    <>
      <path d={`M24 ${yr} H496 M24 ${ys} H496`} stroke={TINTA} strokeWidth={4} />
      <Txt x={36} y={yr - 12} size={24} anchor="start">
        r
      </Txt>
      <Txt x={36} y={ys - 12} size={24} anchor="start">
        s
      </Txt>
      <path
        d={`M${p(ax)} ${yr} L${px} ${py} L${p(bx)} ${ys}`}
        fill="none"
        stroke={CINZA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <path d={arco(ax, yr, 36, -a, 0)} fill="none" stroke={AZUL} strokeWidth={4} />
      <Txt x={p(la + 18)} y={p(lay + 8)} size={22} fill={AZUL}>
        {`${a}°`}
      </Txt>
      <path d={arco(bx, ys, 34, 0, b)} fill="none" stroke={VERDE_ESCURO} strokeWidth={4} />
      <Txt x={p(lb + 20)} y={p(lby + 8)} size={22} fill={VERDE_ESCURO}>
        {`${b}°`}
      </Txt>
      <path d={arco(px, py, 28, 180 - a, 180 + b)} fill="none" stroke="#b0145e" strokeWidth={4} />
      <Txt x={p(lx - 4)} y={p(lxy + 9)} size={26} fill="#b0145e">
        x
      </Txt>
      <Txt x={490} y={ys + 34} size={18} fill={CINZA} anchor="end">
        r e s são paralelas
      </Txt>
    </>
  )
}

/** Q6: o plano cartesiano com malha (eixos com negativos) e o polígono pelos pontos dados. */
function Plano({ v }: Readonly<{ v: Valores }>) {
  const [xmin = -4, xmax = 6] = lista<number>(v, 'x', [-4, 6])
  const [ymin = -1, ymax = 7] = lista<number>(v, 'y', [-1, 7])
  const nx = entre(xmax - xmin, 2, 12),
    ny = entre(ymax - ymin, 2, 10)
  const s = Math.min(30, 300 / nx, 240 / ny)
  const gx = 36,
    gy = 272
  const xDe = (x: number) => p(gx + (x - xmin) * s)
  const yDe = (y: number) => p(gy - (y - ymin) * s)
  const pontos = lista<readonly number[]>(v, 'pontos', []).slice(0, 4)
  const nomes = lista<string>(v, 'nomes', [])
  const pts = pontos.map((pt) => [xDe(pt[0] ?? 0), yDe(pt[1] ?? 0)] as const)
  const cx = pts.reduce((t, [x]) => t + x, 0) / Math.max(1, pts.length)
  const cy = pts.reduce((t, [, y]) => t + y, 0) / Math.max(1, pts.length)
  const xd = gx + nx * s + 30
  return (
    <>
      {contagem(nx + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${p(gx + i * s)} ${gy} V${p(gy - ny * s)}`}
          stroke={GRADE}
          strokeWidth={1.5}
        />
      ))}
      {contagem(ny + 1).map((j) => (
        <path
          key={`h${j}`}
          d={`M${gx} ${p(gy - j * s)} H${p(gx + nx * s)}`}
          stroke={GRADE}
          strokeWidth={1.5}
        />
      ))}
      <path
        d={`M${gx} ${yDe(0)} H${p(gx + nx * s)} M${xDe(0)} ${gy} V${p(gy - ny * s)}`}
        stroke={TINTA}
        strokeWidth={3}
      />
      {contagem(nx + 1)
        .map((i) => xmin + i)
        .filter((x) => x !== 0 && x % 2 !== 0)
        .map((x) => (
          <Txt key={`nx${x}`} x={xDe(x)} y={yDe(0) + 20} size={16} fill={CINZA}>
            {menos(x)}
          </Txt>
        ))}
      {contagem(ny + 1)
        .map((j) => ymin + j)
        .filter((y) => y !== 0 && y % 2 === 0)
        .map((y) => (
          <Txt key={`ny${y}`} x={xDe(0) - 8} y={yDe(y) + 6} size={16} fill={CINZA} anchor="end">
            {menos(y)}
          </Txt>
        ))}
      <Txt x={xDe(0) - 8} y={yDe(0) + 20} size={16} fill={CINZA} anchor="end">
        0
      </Txt>
      <path
        d={`${pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x} ${y}`).join(' ')}Z`}
        fill={AZUL}
        fillOpacity={0.15}
        stroke={AZUL}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {numerados(pts).map(([[x, y], k]) => {
        const dx = x - cx,
          dy = y - cy
        const d = Math.hypot(dx, dy) || 1
        return (
          <g key={`p${k}`}>
            <circle cx={x} cy={y} r={7} fill={AZUL} stroke={TINTA} strokeWidth={2.5} />
            <Txt x={p(x + (dx / d) * 22)} y={p(y + (dy / d) * 22 + 7)} size={20}>
              {nomes[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      {numerados(pontos).map(([pt, k]) => (
        <Txt key={`t${k}`} x={xd} y={70 + k * 36} size={20} anchor="start">
          {`${nomes[k] ?? ''}(${menos(pt[0] ?? 0)}, ${menos(pt[1] ?? 0)})`}
        </Txt>
      ))}
      <Pergunta x={xd - 6} y={196} w={132} h={48} texto="área: ?" size={20} />
    </>
  )
}

/** Q7: gráfico de colunas com eixo, linhas de grade e o número em cima de cada coluna. */
function Colunas({ v }: Readonly<{ v: Valores }>) {
  const numeros = lista<number>(v, 'numeros', []).slice(0, 8)
  const rotulos = lista<string>(v, 'rotulos', [])
  const topo = Math.max(1, ...numeros) + 1
  const x0 = 80,
    y0 = 236,
    alto = 180
  const u = alto / topo
  const larg = 400 / Math.max(1, numeros.length)
  return (
    <>
      {contagem(topo + 1).map((k) => (
        <g key={`g${k}`}>
          <path d={`M${x0} ${p(y0 - k * u)} H480`} stroke={GRADE} strokeWidth={1.5} />
          <Txt x={x0 - 10} y={p(y0 - k * u + 6)} size={16} fill={CINZA} anchor="end">
            {k}
          </Txt>
        </g>
      ))}
      <path d={`M${x0} 40 V${y0} H484`} fill="none" stroke={TINTA} strokeWidth={3} />
      {numerados(numeros).map(([n, k]) => {
        const x = x0 + k * larg + larg * 0.2
        return (
          <g key={`c${k}`}>
            <rect
              x={p(x)}
              y={p(y0 - n * u)}
              width={p(larg * 0.6)}
              height={p(n * u)}
              fill={AZUL}
              stroke={TINTA}
              strokeWidth={2.5}
            />
            <Txt x={p(x + larg * 0.3)} y={p(y0 - n * u - 8)} size={18}>
              {n}
            </Txt>
            <Txt x={p(x + larg * 0.3)} y={y0 + 24} size={20}>
              {rotulos[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Txt x={x0 - 10} y={26} size={18} fill={CINZA} anchor="start">
        {txt(v, 'eixoY', '')}
      </Txt>
      <Txt x={280} y={290} size={18} fill={CINZA}>
        {txt(v, 'eixoX', '')}
      </Txt>
    </>
  )
}

/** Um nó da árvore de fatores. */
function No({ x, y, n, fill }: Readonly<{ x: number; y: number; n: number; fill: string }>) {
  return (
    <>
      <circle cx={x} cy={y} r={32} fill={fill} stroke={TINTA} strokeWidth={3} />
      <Txt x={x} y={y + 10} size={28}>
        {n}
      </Txt>
    </>
  )
}

/** Q8: a árvore de fatores, com a raiz, dois filhos e quatro netos. */
function Fatores({ v }: Readonly<{ v: Valores }>) {
  const raiz = num(v, 'raiz', 144)
  const filhos = lista<number>(v, 'filhos', []).slice(0, 2)
  const netos = lista<number>(v, 'netos', []).slice(0, 4)
  const xf = [160, 360]
  const xn = [100, 220, 300, 420]
  return (
    <>
      {numerados(filhos).map(([, k]) => (
        <path key={`l${k}`} d={`M260 72 L${xf[k] ?? 0} 128`} stroke={CINZA} strokeWidth={3} />
      ))}
      {numerados(netos).map(([, k]) => (
        <path
          key={`m${k}`}
          d={`M${xf[Math.floor(k / 2)] ?? 0} 180 L${xn[k] ?? 0} 222`}
          stroke={CINZA}
          strokeWidth={3}
        />
      ))}
      <No x={260} y={48} n={raiz} fill={AMARELO} />
      {numerados(filhos).map(([n, k]) => (
        <g key={`f${k}`}>
          <No x={xf[k] ?? 0} y={154} n={n} fill={AZUL_CLARO} />
        </g>
      ))}
      {numerados(netos).map(([n, k]) => (
        <g key={`n${k}`}>
          <No x={xn[k] ?? 0} y={250} n={n} fill="#fff" />
        </g>
      ))}
    </>
  )
}

/** Q9: um triângulo fora de escala com os três ângulos escritos (esquerda, direita, topo). */
function Triangulo({ v }: Readonly<{ v: Valores }>) {
  const [e = '', d = '', t = ''] = lista<string>(v, 'angulos', [])
  return (
    <>
      <path
        d="M80 250 L440 250 L300 60Z"
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path d={arco(80, 250, 34, 0, 40.8)} fill="none" stroke={AZUL} strokeWidth={3} />
      <path d={arco(440, 250, 34, 126.4, 180)} fill="none" stroke={AZUL} strokeWidth={3} />
      <path d={arco(300, 60, 34, 220.8, 306.4)} fill="none" stroke={AZUL} strokeWidth={3} />
      <Txt x={140} y={240} size={24}>
        {e}
      </Txt>
      <Txt x={386} y={240} size={24}>
        {d}
      </Txt>
      <Txt x={288} y={136} size={22}>
        {t}
      </Txt>
      <Txt x={30} y={40} size={18} fill={CINZA} anchor="start">
        fora de escala
      </Txt>
    </>
  )
}

/** Q10: uma caixa de vidro em perspectiva, com as três medidas (comprimento, largura, altura). */
function Caixa({ v }: Readonly<{ v: Valores }>) {
  const [c = '', l = '', a = ''] = lista<string>(v, 'medidas', [])
  const dx = 90,
    dy = 66
  return (
    <>
      <path
        d={`M110 110 L${110 + dx} ${110 - dy} H${350 + dx} V${250 - dy} L350 250 H110Z`}
        fill={AGUA}
        fillOpacity={0.7}
      />
      <path
        d={`M110 250 L${110 + dx} ${250 - dy} H${350 + dx} M${110 + dx} ${250 - dy} V${110 - dy}`}
        fill="none"
        stroke={CINZA}
        strokeWidth={2}
        strokeDasharray="6 6"
      />
      <path
        d={`M110 110 L${110 + dx} ${110 - dy} H${350 + dx} L350 110 M350 250 L${350 + dx} ${250 - dy} V${110 - dy}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect x={110} y={110} width={240} height={140} fill="none" stroke={TINTA} strokeWidth={4} />
      <Txt x={230} y={282} size={22}>
        {c}
      </Txt>
      <Txt x={98} y={188} size={22} anchor="end">
        {a}
      </Txt>
      <Txt x={410} y={238} size={22} anchor="start">
        {l}
      </Txt>
    </>
  )
}

/** Q11 e Q16: uma tabela com cabeçalho e as células em ordem, linha por linha. */
function Tabela({ v }: Readonly<{ v: Valores }>) {
  const colunas = lista<string>(v, 'colunas', []).slice(0, 6)
  const n = Math.max(1, colunas.length)
  const celulas = lista<string>(v, 'celulas', [])
  const linhas = Math.min(3, Math.ceil(celulas.length / n))
  const w = 460 / n,
    h = 58
  const y0 = (300 - (linhas + 1) * h) / 2
  return (
    <>
      {numerados(colunas).map(([c, k]) => (
        <g key={`c${k}`}>
          <rect
            x={p(30 + k * w)}
            y={p(y0)}
            width={p(w)}
            height={h}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={p(30 + k * w + w / 2)} y={p(y0 + h / 2 + 7)} size={20}>
            {c}
          </Txt>
        </g>
      ))}
      {contagem(linhas * n).map((i) => {
        const k = i % n,
          l = Math.floor(i / n)
        const y = y0 + (l + 1) * h
        return (
          <g key={`t${i}`}>
            <rect
              x={p(30 + k * w)}
              y={p(y)}
              width={p(w)}
              height={h}
              fill={k ? '#fff' : PAPEL}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={p(30 + k * w + w / 2)} y={p(y + h / 2 + 8)} size={22} weight={k ? 800 : 700}>
              {celulas[i] ?? ''}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Q12: a linha do tempo em dois trechos, com os pintores de cada trecho. */
function LinhaTempo({ v }: Readonly<{ v: Valores }>) {
  const [t1 = '', t2 = ''] = lista<string>(v, 'trechos', [])
  const [n1 = 6, n2 = 4] = lista<number>(v, 'pintores', [])
  const trechos = [
    { x: 40, w: 190, n: entre(n1, 1, 6), t: t1 },
    { x: 240, w: 240, n: entre(n2, 1, 6), t: t2 },
  ]
  return (
    <>
      {numerados(trechos).map(([tr, k]) => (
        <g key={`t${k}`}>
          {contagem(tr.n).map((i) => (
            <g key={`p${i}`}>
              <Pessoa
                x={tr.x + tr.w / 2 + (i - (tr.n - 1) / 2) * 28}
                y={62}
                r={11}
                fill={k ? ROSA_CLARO : AMARELO}
              />
            </g>
          ))}
          <rect
            x={tr.x}
            y={106}
            width={tr.w}
            height={62}
            rx={10}
            fill={k ? '#fff' : AZUL_CLARO}
            stroke={k ? AZUL : TINTA}
            strokeWidth={3.5}
            strokeDasharray={k ? '10 8' : undefined}
          />
          <Txt x={tr.x + tr.w / 2} y={146} size={24} fill={k ? AZUL : TINTA}>
            {tr.t}
          </Txt>
          <Txt x={tr.x + tr.w / 2} y={200} size={19} fill={CINZA}>
            {`${tr.n} pintores`}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={270} size={19} fill={CINZA}>
        {txt(v, 'nota', '')}
      </Txt>
    </>
  )
}

/** Q13: a malha quadriculada com o polígono pelos pontos dados. */
function Malha({ v }: Readonly<{ v: Valores }>) {
  const [ac = 8, al = 7] = lista<number>(v, 'ate', [8, 7])
  const colunas = entre(ac, 2, 10),
    linhas = entre(al, 2, 8)
  const s = Math.min(34, 300 / colunas, 240 / linhas)
  const x0 = 60,
    y0 = 266
  const pontos = lista<readonly number[]>(v, 'pontos', []).slice(0, 8)
  const pts = pontos.map((pt) => [p(x0 + (pt[0] ?? 0) * s), p(y0 - (pt[1] ?? 0) * s)] as const)
  const xd = x0 + colunas * s + 40
  return (
    <>
      {contagem(colunas + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${p(x0 + i * s)} ${y0} V${p(y0 - linhas * s)}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {contagem(linhas + 1).map((j) => (
        <path
          key={`h${j}`}
          d={`M${x0} ${p(y0 - j * s)} H${p(x0 + colunas * s)}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      <path
        d={`${pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x} ${y}`).join(' ')}Z`}
        fill={AZUL_CLARO}
        fillOpacity={0.8}
        stroke={AZUL}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {numerados(pts).map(([[x, y], k]) => (
        <circle key={`p${k}`} cx={x} cy={y} r={6} fill={AZUL} stroke={TINTA} strokeWidth={2} />
      ))}
      <rect x={xd} y={60} width={s} height={s} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={xd + s + 12} y={p(60 + s / 2 + 7)} size={20} anchor="start">
        1 cm
      </Txt>
      <Txt x={xd} y={136} size={18} fill={CINZA} anchor="start">
        cada quadradinho
      </Txt>
      <Txt x={xd} y={160} size={18} fill={CINZA} anchor="start">
        tem 1 cm de lado
      </Txt>
      <Pergunta x={xd - 4} y={196} w={124} h={48} texto="área: ?" size={20} />
    </>
  )
}

/** Q14: a pista em escala: duas retas e duas meias circunferências, com o diâmetro marcado. */
function Pista({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M110 70 H410 A60 60 0 0 1 410 190 H110 A60 60 0 0 1 110 70Z"
        fill="#d7f0dd"
        stroke="#c2410c"
        strokeWidth={10}
      />
      <path d="M410 70 V190" stroke={AZUL} strokeWidth={3} strokeDasharray="8 6" />
      <circle cx={410} cy={70} r={5} fill={AZUL} />
      <circle cx={410} cy={190} r={5} fill={AZUL} />
      <Txt x={398} y={137} size={22} fill={AZUL} anchor="end">
        {txt(v, 'diametro', '')}
      </Txt>
      <Txt x={260} y={40} size={22}>
        {txt(v, 'reta', '')}
      </Txt>
      <Txt x={260} y={236} size={22}>
        {txt(v, 'reta', '')}
      </Txt>
      <Txt x={260} y={282} size={19} fill={CINZA}>
        cada curva é meia circunferência · π ≈ 3,14
      </Txt>
    </>
  )
}

/** Q15: a fila de cadeiras, os nomes e a regra. */
function Cadeiras({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'cadeiras', 5), 2, 6)
  const nomes = lista<string>(v, 'nomes', []).slice(0, 6)
  const passo = 440 / n
  const passoNome = 440 / Math.max(1, nomes.length)
  return (
    <>
      <rect
        x={60}
        y={18}
        width={400}
        height={44}
        rx={12}
        fill="#fee2e2"
        stroke={VERMELHO}
        strokeWidth={3}
      />
      <Txt x={260} y={48} size={20} fill="#b91c1c">
        {txt(v, 'regra', '')}
      </Txt>
      {contagem(n).map((k) => {
        const x = 40 + k * passo + passo / 2
        return (
          <g key={`c${k}`}>
            <rect
              x={x - 28}
              y={86}
              width={56}
              height={50}
              rx={6}
              fill={ROXO}
              fillOpacity={0.25}
              stroke={TINTA}
              strokeWidth={3}
            />
            <rect
              x={x - 32}
              y={136}
              width={64}
              height={14}
              rx={4}
              fill={ROXO}
              fillOpacity={0.5}
              stroke={TINTA}
              strokeWidth={3}
            />
            <path d={`M${x - 26} 150 V184 M${x + 26} 150 V184`} stroke={TINTA} strokeWidth={4} />
          </g>
        )
      })}
      {numerados(nomes).map(([nome, k]) => {
        const x = 40 + k * passoNome + passoNome / 2
        return (
          <g key={`n${k}`}>
            <rect
              x={x - 38}
              y={222}
              width={76}
              height={40}
              rx={20}
              fill={k < 2 ? AMARELO : '#fff'}
              stroke={TINTA}
              strokeWidth={2.5}
            />
            <Txt x={x} y={249} size={19}>
              {nome}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Q17: a turma num retângulo, dois círculos que se cruzam e quem fica fora. */
function Venn({ v }: Readonly<{ v: Valores }>) {
  const [n1 = '', n2 = ''] = lista<string>(v, 'nomes', [])
  return (
    <>
      <rect
        x={20}
        y={16}
        width={480}
        height={272}
        rx={14}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <circle
        cx={205}
        cy={164}
        r={92}
        fill={AZUL}
        fillOpacity={0.14}
        stroke={AZUL}
        strokeWidth={4}
      />
      <circle
        cx={315}
        cy={164}
        r={92}
        fill={VERDE}
        fillOpacity={0.16}
        stroke={VERDE_ESCURO}
        strokeWidth={4}
      />
      <Txt x={160} y={56} size={20} fill="#1343b8">
        {n1}
      </Txt>
      <Txt x={360} y={56} size={20} fill={VERDE_ESCURO}>
        {n2}
      </Txt>
      <Txt x={260} y={176} size={34} fill={AZUL}>
        ?
      </Txt>
      <Txt x={36} y={276} size={18} anchor="start">
        {txt(v, 'total', '')}
      </Txt>
      <Txt x={484} y={276} size={18} anchor="end" fill={CINZA}>
        {txt(v, 'fora', '')}
      </Txt>
    </>
  )
}

/** Q18: o calendário de um mês, começando no dia da semana dado, e a pergunta ao lado. */
function Calendario({ v }: Readonly<{ v: Valores }>) {
  const comeca = entre(num(v, 'comeca', 0), 0, 6)
  const dias = entre(num(v, 'dias', 31), 28, 31)
  const semana = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
  const w = 40,
    h = 36,
    x0 = 20,
    y0 = 70
  return (
    <>
      <Txt x={x0 + (7 * w) / 2} y={32} size={24}>
        {txt(v, 'mes', '')}
      </Txt>
      {numerados(semana).map(([d, k]) => (
        <Txt key={`s${k}`} x={x0 + k * w + w / 2} y={60} size={18} fill={CINZA}>
          {d}
        </Txt>
      ))}
      {contagem(dias).map((i) => {
        const pos = i + comeca
        const x = x0 + (pos % 7) * w,
          y = y0 + Math.floor(pos / 7) * h
        return (
          <g key={`d${i}`}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill={i === 0 ? AMARELO : '#fff'}
              stroke={GRADE}
              strokeWidth={2}
            />
            <Txt x={x + w / 2} y={y + 24} size={17} weight={i === 0 ? 800 : 600}>
              {i + 1}
            </Txt>
          </g>
        )
      })}
      <Pergunta x={318} y={124} w={186} h={60} texto={txt(v, 'pergunta', '')} size={18} />
    </>
  )
}

/** Q19: o número em casas, com os algarismos escondidos tracejados. */
function Numero({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<string>(v, 'casas', []).slice(0, 5)
  const n = Math.max(1, casas.length)
  const passo = 100
  const x0 = 260 - (n * passo - 20) / 2
  return (
    <>
      {numerados(casas).map(([c, k]) => {
        const escondida = c === '■'
        return (
          <g key={`c${k}`}>
            <rect
              x={x0 + k * passo}
              y={50}
              width={80}
              height={104}
              rx={12}
              fill={escondida ? AZUL_CLARO : '#fff'}
              stroke={escondida ? AZUL : TINTA}
              strokeWidth={escondida ? 3.5 : 4}
              strokeDasharray={escondida ? '10 8' : undefined}
            />
            <Txt x={x0 + k * passo + 40} y={124} size={56} fill={escondida ? AZUL : TINTA}>
              {c}
            </Txt>
          </g>
        )
      })}
      <Pergunta x={150} y={200} w={220} h={56} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q20: a máquina (entra e sai) e a tabela, com as saídas que faltam em aberto. */
function Maquina({ v }: Readonly<{ v: Valores }>) {
  const entradas = lista<number>(v, 'entradas', []).slice(0, 6)
  const saidas = lista<number>(v, 'saidas', [])
  const n = Math.max(1, entradas.length)
  const w = 360 / n
  return (
    <>
      <path d="M60 70 H150 M370 70 H460" stroke={CINZA} strokeWidth={4} />
      <path
        d="M140 60 L152 70 L140 80 M450 60 L462 70 L450 80"
        fill="none"
        stroke={CINZA}
        strokeWidth={4}
      />
      <Txt x={96} y={54} size={18} fill={CINZA}>
        entra
      </Txt>
      <Txt x={418} y={54} size={18} fill={CINZA}>
        sai
      </Txt>
      <rect
        x={160}
        y={30}
        width={200}
        height={80}
        rx={16}
        fill={ROXO}
        fillOpacity={0.2}
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={260} y={78} size={22}>
        mesma regra
      </Txt>
      {['entra', 'sai'].map((rot, l) => (
        <g key={rot}>
          <rect
            x={30}
            y={150 + l * 56}
            width={100}
            height={56}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={80} y={185 + l * 56} size={20}>
            {rot}
          </Txt>
          {contagem(n).map((k) => {
            const valor = l ? saidas[k] : entradas[k]
            const falta = valor === undefined
            return (
              <g key={`${rot}${k}`}>
                <rect
                  x={p(130 + k * w)}
                  y={150 + l * 56}
                  width={p(w)}
                  height={56}
                  fill="#fff"
                  stroke={TINTA}
                  strokeWidth={3}
                />
                <Txt
                  x={p(130 + k * w + w / 2)}
                  y={187 + l * 56}
                  size={24}
                  fill={falta ? AZUL : TINTA}
                >
                  {falta ? '?' : valor}
                </Txt>
              </g>
            )
          })}
        </g>
      ))}
    </>
  )
}

/** Q21: o pote de balas misturadas e a contagem de cada sabor. */
function Pote({ v }: Readonly<{ v: Valores }>) {
  const sabores = lista<string>(v, 'sabores', []).slice(0, 3)
  const quantos = lista<number>(v, 'quantos', []).slice(0, 3)
  const cores = [VERMELHO, ROXO, '#facc15']
  // Mistura fixa: uma bala de cada sabor por vez, enquanto o sabor tiver balas.
  const mistura = contagem(12).flatMap((volta) =>
    numerados(quantos)
      .filter(([q]) => volta < entre(q, 0, 12))
      .map(([, k]) => k),
  )
  return (
    <>
      <path
        d="M58 70 H242 V250 Q242 272 220 272 H80 Q58 272 58 250Z"
        fill="#eef3fb"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect
        x={48}
        y={50}
        width={204}
        height={22}
        rx={8}
        fill={CINZA}
        stroke={TINTA}
        strokeWidth={3}
      />
      {numerados(mistura).map(([s, i]) => (
        <circle
          key={`b${i}`}
          cx={84 + (i % 6) * 26 + (Math.floor(i / 6) % 2) * 8}
          cy={250 - Math.floor(i / 6) * 28}
          r={12}
          fill={cores[s] ?? '#e2e8f0'}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      {numerados(sabores).map(([nome, k]) => (
        <g key={`s${k}`}>
          <circle
            cx={300}
            cy={110 + k * 56}
            r={14}
            fill={cores[k] ?? '#e2e8f0'}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={326} y={118 + k * 56} size={22} anchor="start">
            {`${quantos[k] ?? 0} de ${nome}`}
          </Txt>
        </g>
      ))}
      <Txt x={288} y={50} size={18} fill={CINZA} anchor="start">
        tudo misturado
      </Txt>
    </>
  )
}

/** Q22 e Q30: um cartão com título e linhas de texto. */
function Cartao({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', []).slice(0, 5)
  return (
    <>
      <rect
        x={30}
        y={18}
        width={460}
        height={262}
        rx={18}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={260} y={60} size={24} fill={AZUL}>
        {txt(v, 'titulo', '')}
      </Txt>
      <path d="M60 76 H460" stroke={GRADE} strokeWidth={2} />
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={58} y={116 + k * 42} size={22} anchor="start">
          {l}
        </Txt>
      ))}
    </>
  )
}

/** Q23: as primeiras piscinas quadradas com a borda de ladrilhos e a contagem de cada borda. */
function Piscinas({ v }: Readonly<{ v: Valores }>) {
  const lados = lista<number>(v, 'lados', []).slice(0, 3)
  const bordas = lista<number>(v, 'bordas', [])
  const c = 22
  const larguras = lados.map((n) => (entre(n, 1, 4) + 2) * c)
  const total = larguras.reduce((t, w) => t + w, 0) + 60 * Math.max(0, lados.length - 1)
  const inicio = (520 - total) / 2
  const xs = larguras.map((_, k) => inicio + larguras.slice(0, k).reduce((t, w) => t + w + 60, 0))
  return (
    <>
      {numerados(lados).map(([n, k]) => {
        const m = entre(n, 1, 4) + 2
        const x0 = xs[k] ?? 0
        const y0 = 190 - m * c
        return (
          <g key={`p${k}`}>
            {contagem(m * m).map((i) => {
              const a = i % m,
                b = Math.floor(i / m)
              const borda = a === 0 || b === 0 || a === m - 1 || b === m - 1
              return (
                <rect
                  key={`q${i}`}
                  x={x0 + a * c}
                  y={y0 + b * c}
                  width={c}
                  height={c}
                  fill={borda ? AMARELO : '#7dd3fc'}
                  stroke={TINTA}
                  strokeWidth={1.5}
                />
              )
            })}
            <Txt x={x0 + (m * c) / 2} y={224} size={19} fill={CINZA}>
              {`lado ${n}`}
            </Txt>
            <Txt x={x0 + (m * c) / 2} y={254} size={20}>
              {`borda: ${bordas[k] ?? ''}`}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={288} size={17} fill={CINZA}>
        azul: a piscina · amarelo: a borda
      </Txt>
    </>
  )
}

/** Q24: um exemplo de soma e o produto dela, e a pergunta. */
function Parcelas({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Txt x={260} y={56} size={20} fill={CINZA}>
        um exemplo
      </Txt>
      <Txt x={260} y={110} size={36}>
        {txt(v, 'soma', '')}
      </Txt>
      <Txt x={260} y={164} size={30} fill={CINZA}>
        {txt(v, 'produto', '')}
      </Txt>
      <Pergunta x={120} y={202} w={280} h={58} texto={txt(v, 'pergunta', '')} size={24} />
    </>
  )
}

/** Q25: a vista de cima, com quantos cubos há em cada pilha, e a seta da frente. */
function Vista({ v }: Readonly<{ v: Valores }>) {
  const alturas = lista<readonly number[]>(v, 'alturas', []).slice(0, 4)
  const linhas = Math.max(1, alturas.length)
  const colunas = Math.max(1, ...alturas.map((l) => l.length))
  const c = Math.min(66, 200 / linhas)
  const x0 = 260 - (colunas * c) / 2,
    y0 = 40
  const base = y0 + linhas * c
  return (
    <>
      <Txt x={260} y={30} size={17} fill={CINZA}>
        atrás
      </Txt>
      {numerados(alturas).map(([linha, l]) =>
        numerados(linha).map(([n, k]) => (
          <g key={`q${l}-${k}`}>
            <rect
              x={p(x0 + k * c)}
              y={p(y0 + l * c)}
              width={p(c)}
              height={p(c)}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={p(x0 + k * c + c / 2)} y={p(y0 + l * c + c / 2 + 11)} size={32}>
              {n}
            </Txt>
          </g>
        )),
      )}
      <path
        d={`M260 ${p(base + 50)} V${p(base + 14)} M250 ${p(base + 26)} L260 ${p(base + 14)} L270 ${p(base + 26)}`}
        fill="none"
        stroke={AZUL}
        strokeWidth={4}
      />
      <Txt x={278} y={p(base + 44)} size={20} fill={AZUL} anchor="start">
        frente
      </Txt>
      <Txt x={500} y={140} size={17} fill={CINZA} anchor="end">
        vista de cima
      </Txt>
    </>
  )
}

/** Q26: as casas da senha, as teclas e um exemplo que vale. */
function Senha({ v }: Readonly<{ v: Valores }>) {
  const casas = entre(num(v, 'casas', 4), 2, 6)
  const teclas = lista<string>(v, 'teclas', []).slice(0, 5)
  const x0 = 260 - (casas * 80 - 16) / 2
  const t0 = 260 - ((teclas.length - 1) * 84) / 2
  return (
    <>
      {contagem(casas).map((k) => (
        <rect
          key={`c${k}`}
          x={x0 + k * 80}
          y={34}
          width={64}
          height={80}
          rx={12}
          fill="#fff"
          stroke={AZUL}
          strokeWidth={3.5}
          strokeDasharray="10 8"
        />
      ))}
      {numerados(teclas).map(([t, k]) => (
        <g key={`t${k}`}>
          <circle cx={t0 + k * 84} cy={174} r={30} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
          <Txt x={t0 + k * 84} y={185} size={30}>
            {t}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={262} size={20} fill={CINZA}>
        {`um exemplo que vale: ${txt(v, 'exemplo', '').split('').join(' ')}`}
      </Txt>
    </>
  )
}

/** Q27: a mesa redonda com os lugares; uma pessoa e as duas vizinhas destacadas. */
function Mesa({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'lugares', 12), 4, 16)
  return (
    <>
      <circle cx={300} cy={150} r={80} fill="#fde7c4" stroke={TINTA} strokeWidth={4} />
      {contagem(n).map((k) => {
        const [x, y] = naDirecao(300, 150, 114, 90 - (k * 360) / n)
        const cor = k === 0 ? AMARELO : k === 1 || k === n - 1 ? ROSA : AZUL_CLARO
        return (
          <circle
            key={`l${k}`}
            cx={p(x)}
            cy={p(y)}
            r={16}
            fill={cor}
            stroke={TINTA}
            strokeWidth={2.5}
          />
        )
      })}
      <circle cx={34} cy={60} r={12} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={54} y={67} size={18} anchor="start">
        uma pessoa
      </Txt>
      <circle cx={34} cy={100} r={12} fill={ROSA} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={54} y={107} size={18} anchor="start">
        as vizinhas
      </Txt>
      <Txt x={300} y={158} size={20} fill={CINZA}>
        {`${n} lugares`}
      </Txt>
    </>
  )
}

/** Q28: a parede, o chão, a escada antes (cheia) e depois (tracejada), em escala. */
function Escada({ v }: Readonly<{ v: Valores }>) {
  const k = 80
  const chao = 250,
    parede = 420
  const pe1 = p(parede - 0.7 * k),
    topo1 = p(chao - 2.4 * k)
  const pe2 = p(parede - 1.5 * k),
    topo2 = p(chao - 2 * k)
  return (
    <>
      <rect
        x={parede}
        y={30}
        width={22}
        height={chao - 30}
        fill={GRADE}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d={`M150 ${chao} H480`} stroke={TINTA} strokeWidth={4} />
      <path
        d={`M${pe1} ${chao} L${parede} ${topo1}`}
        stroke="#c2410c"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path
        d={`M${pe2} ${chao} L${parede} ${topo2}`}
        stroke="#c2410c"
        strokeWidth={5}
        strokeDasharray="10 8"
        strokeLinecap="round"
      />
      <Chave x0={pe2} x1={pe1} y={266} />
      <Chave x0={pe1} x1={parede} y={266} />
      <Txt x={p((pe2 + pe1) / 2)} y={290} size={18} fill={CINZA}>
        {txt(v, 'escorrega', '')}
      </Txt>
      <Txt x={p((pe1 + parede) / 2)} y={290} size={18}>
        {txt(v, 'pe', '')}
      </Txt>
      <Txt x={30} y={60} size={20} anchor="start">
        {`escada: ${txt(v, 'escada', '')}`}
      </Txt>
      <path d="M30 98 H80" stroke="#c2410c" strokeWidth={8} strokeLinecap="round" />
      <Txt x={92} y={105} size={18} anchor="start">
        antes
      </Txt>
      <path
        d="M30 136 H80"
        stroke="#c2410c"
        strokeWidth={5}
        strokeDasharray="10 8"
        strokeLinecap="round"
      />
      <Txt x={92} y={143} size={18} anchor="start">
        depois
      </Txt>
    </>
  )
}

/** Q29: a barra de chocolate em quadradinhos e o primeiro corte tracejado. */
function Chocolate({ v }: Readonly<{ v: Valores }>) {
  const linhas = entre(num(v, 'linhas', 4), 1, 6)
  const colunas = entre(num(v, 'colunas', 6), 2, 8)
  const corte = entre(num(v, 'corte', 2), 1, colunas - 1)
  const c = Math.min(50, 400 / colunas, 200 / linhas)
  const x0 = 260 - (colunas * c) / 2,
    y0 = 56
  return (
    <>
      {contagem(linhas * colunas).map((i) => (
        <rect
          key={`q${i}`}
          x={p(x0 + (i % colunas) * c)}
          y={p(y0 + Math.floor(i / colunas) * c)}
          width={p(c)}
          height={p(c)}
          rx={4}
          fill="#8b5a3c"
          stroke="#4a2a17"
          strokeWidth={3}
        />
      ))}
      <path
        d={`M${p(x0 + corte * c)} ${y0 - 14} V${p(y0 + linhas * c + 14)}`}
        stroke={VERMELHO}
        strokeWidth={4}
        strokeDasharray="10 7"
      />
      <Txt x={p(x0 + corte * c)} y={y0 - 22} size={18} fill="#b91c1c">
        1º corte
      </Txt>
      <Txt x={260} y={p(y0 + linhas * c + 32)} size={18} fill={CINZA}>
        {`${linhas} × ${colunas} quadradinhos`}
      </Txt>
    </>
  )
}

export const DESENHOS_ARQUITETO_CANGURU_B: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'arb-reta': Reta,
  'arb-barras': Barras,
  'arb-razao': Razao,
  'arb-metade': Metade,
  'arb-bico': Bico,
  'arb-plano': Plano,
  'arb-colunas': Colunas,
  'arb-fatores': Fatores,
  'arb-triangulo': Triangulo,
  'arb-caixa': Caixa,
  'arb-tabela': Tabela,
  'arb-linha-tempo': LinhaTempo,
  'arb-malha': Malha,
  'arb-pista': Pista,
  'arb-cadeiras': Cadeiras,
  'arb-venn': Venn,
  'arb-calendario': Calendario,
  'arb-numero': Numero,
  'arb-maquina': Maquina,
  'arb-pote': Pote,
  'arb-cartao': Cartao,
  'arb-piscinas': Piscinas,
  'arb-parcelas': Parcelas,
  'arb-vista': Vista,
  'arb-senha': Senha,
  'arb-mesa': Mesa,
  'arb-escada': Escada,
  'arb-chocolate': Chocolate,
}
