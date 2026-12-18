import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos da Canguru C (9º ano) do Arquiteto, todos numa área de 520 × 300. Os parâmetros vêm do conteúdo
 * e só repetem o que o enunciado diz; nenhum desenho mostra a resposta.
 */

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const p = (n: number) => Number(n.toFixed(1))
/** Cada item com a sua posição, para a chave do desenho (a posição não muda). */
const numerados = <T,>(xs: readonly T[]) => xs.map((item, posicao) => [item, posicao] as const)

const AMARELO = '#ffc02e'
const VERDE = '#16a34a'
const VERDE_CLARO = '#bbf0cb'
const VERMELHO = '#ef4444'
const ROSA = '#f368a6'
const ROXO = '#6d3bf5'
const PAPEL = '#fff7d6'
const GRADE = '#d6deea'

const CORES: Readonly<Record<string, string>> = {
  vermelha: VERMELHO,
  roxa: '#8b5cf6',
  amarela: '#facc15',
  verde: VERDE,
  azul: AZUL,
  laranja: '#f97316',
}
const cor = (nome: string | undefined) => CORES[nome ?? ''] ?? '#e2e8f0'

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

/** Uma seta reta com ponta, de (x1, y1) a (x2, y2). */
function Seta({
  x1,
  y1,
  x2,
  y2,
  corDaSeta = CINZA,
}: Readonly<{ x1: number; y1: number; x2: number; y2: number; corDaSeta?: string }>) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const ponta = (d: number) => `${p(x2 - 12 * Math.cos(a + d))} ${p(y2 - 12 * Math.sin(a + d))}`
  return (
    <path
      d={`M${x1} ${y1} L${x2} ${y2} M${ponta(-0.45)} L${x2} ${y2} L${ponta(0.45)}`}
      fill="none"
      stroke={corDaSeta}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Q1: bactérias em fila ao longo de um segmento, fora de escala. */
function Bacterias({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Txt x={260} y={36} size={18} fill={CINZA} weight={700}>
        visto no microscópio · fora de escala
      </Txt>
      <Txt x={40} y={90} size={20} anchor="start">
        {txt(v, 'cada', '')}
      </Txt>
      <path d="M66 98 V114" stroke={CINZA} strokeWidth={3} strokeLinecap="round" />
      {[40, 98, 156, 214, 426].map((x) => (
        <rect
          key={`b${x}`}
          x={x}
          y={120}
          width={52}
          height={26}
          rx={13}
          fill="#86efac"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <Txt x={340} y={142} size={32} fill={CINZA}>
        …
      </Txt>
      <path d="M40 166 H478 M40 156 V176 M478 156 V176" stroke={TINTA} strokeWidth={3} />
      <Txt x={259} y={200} size={22}>
        {txt(v, 'total', '')}
      </Txt>
      <Pergunta x={120} y={220} w={280} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q2: dois quadrados lado a lado, em escala pelas áreas, com a base toda marcada. */
function Quadrados({ v }: Readonly<{ v: Valores }>) {
  const [a1 = 1, a2 = 1] = lista<number>(v, 'areas', [50, 18])
  const k = 170 / Math.sqrt(Math.max(a1, a2, 1))
  const l1 = Math.sqrt(a1) * k
  const l2 = Math.sqrt(a2) * k
  const x0 = 260 - (l1 + l2) / 2
  const base = 212
  const unidade = txt(v, 'unidade', '')
  return (
    <>
      <rect
        x={p(x0)}
        y={p(base - l1)}
        width={p(l1)}
        height={p(l1)}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={p(x0 + l1)}
        y={p(base - l2)}
        width={p(l2)}
        height={p(l2)}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={p(x0 + l1 / 2)} y={p(base - l1 / 2 + 8)} size={24}>
        {`${a1} ${unidade}`}
      </Txt>
      <Txt x={p(x0 + l1 + l2 / 2)} y={p(base - l2 / 2 + 7)} size={20}>
        {`${a2} ${unidade}`}
      </Txt>
      <path
        d={`M${p(x0)} 236 H${p(x0 + l1 + l2)} M${p(x0)} 228 V244 M${p(x0 + l1 + l2)} 228 V244`}
        stroke={AZUL}
        strokeWidth={3}
      />
      <Txt x={260} y={276} size={28} fill={AZUL}>
        ?
      </Txt>
    </>
  )
}

/** Q3 e Q9: um valor, as etapas (uma depois da outra) e o valor do fim. O que tem "?" é a pergunta. */
function Etapas({ v }: Readonly<{ v: Valores }>) {
  const passos = lista<string>(v, 'passos', []).slice(0, 3)
  const caixa = (texto: string, y: number) =>
    texto.includes('?') ? (
      <Pergunta x={40} y={y} w={300} h={52} texto={texto} size={24} />
    ) : (
      <>
        <rect
          x={40}
          y={y}
          width={300}
          height={52}
          rx={14}
          fill={PAPEL}
          stroke={TINTA}
          strokeWidth={3}
        />
        <Txt x={190} y={y + 34} size={24}>
          {texto}
        </Txt>
      </>
    )
  return (
    <>
      {caixa(txt(v, 'inicio', ''), 18)}
      <Seta x1={190} y1={74} x2={190} y2={224} />
      {numerados(passos).map(([passo, k]) => {
        const y = 74 + (150 * (k + 1)) / (passos.length + 1)
        return (
          <g key={`p${k}`}>
            <circle cx={190} cy={p(y)} r={9} fill={ROSA} stroke={TINTA} strokeWidth={2.5} />
            <Txt x={214} y={p(y + 7)} size={21} anchor="start">
              {passo}
            </Txt>
          </g>
        )
      })}
      {caixa(txt(v, 'fim', ''), 230)}
    </>
  )
}

/** Q4: um mapa com ruas, o parque e a escala. */
function Mapa({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x={20}
        y={16}
        width={480}
        height={268}
        rx={12}
        fill="#eef2f7"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d="M22 108 H498 M318 18 V282" stroke="#9aa6bd" strokeWidth={18} />
      <path d="M22 108 H498 M318 18 V282" stroke="#fff" strokeWidth={12} />
      <path
        d="M66 150 L206 138 L252 186 L232 250 L92 258 L58 204Z"
        fill={VERDE_CLARO}
        stroke={VERDE}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Txt x={155} y={192} size={22}>
        parque
      </Txt>
      <Txt x={155} y={224} size={18} fill={CINZA}>
        {txt(v, 'area', '')}
      </Txt>
      <rect
        x={336}
        y={222}
        width={150}
        height={46}
        rx={10}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={411} y={251} size={17}>
        {txt(v, 'escala', '')}
      </Txt>
    </>
  )
}

/** Q5: circunferência de centro O; ângulo central AOB marcado e ângulo inscrito ACB com "?". */
function CirculoAngulo({ v }: Readonly<{ v: Valores }>) {
  const central = entre(num(v, 'central', 110), 20, 170)
  const cx = 190
  const cy = 150
  const r = 110
  const ponto = (graus: number, raio = r) => {
    const t = (graus * Math.PI) / 180
    return [p(cx + raio * Math.cos(t)), p(cy + raio * Math.sin(t))] as const
  }
  const [ax, ay] = ponto(90 + central / 2)
  const [bx, by] = ponto(90 - central / 2)
  const qx = cx
  const qy = cy - r
  const [oa1, oa2] = ponto(90 + central / 2, 28)
  const [ob1, ob2] = ponto(90 - central / 2, 28)
  const naC = (x: number, y: number) => {
    const t = Math.atan2(y - qy, x - qx)
    return [p(qx + 30 * Math.cos(t)), p(qy + 30 * Math.sin(t))] as const
  }
  const [ca1, ca2] = naC(ax, ay)
  const [cb1, cb2] = naC(bx, by)
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <path
        d={`M${ax} ${ay} L${cx} ${cy} L${bx} ${by}`}
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
      />
      <path
        d={`M${ax} ${ay} L${qx} ${qy} L${bx} ${by}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${oa1} ${oa2} A28 28 0 0 0 ${ob1} ${ob2}`}
        fill="none"
        stroke={ROXO}
        strokeWidth={3}
      />
      <path
        d={`M${cb1} ${cb2} A30 30 0 0 1 ${ca1} ${ca2}`}
        fill="none"
        stroke={AZUL}
        strokeWidth={3}
      />
      <Txt x={cx} y={cy + 56} size={20} fill={ROXO}>
        {`${central}°`}
      </Txt>
      <Txt x={qx} y={qy + 60} size={24} fill={AZUL}>
        ?
      </Txt>
      {[
        [ax, ay],
        [bx, by],
        [qx, qy],
        [cx, cy],
      ].map(([x, y]) => (
        <circle key={`c${x}-${y}`} cx={x} cy={y} r={5} fill={TINTA} />
      ))}
      <Txt x={ax - 16} y={ay + 24} size={20}>
        A
      </Txt>
      <Txt x={bx + 16} y={by + 24} size={20}>
        B
      </Txt>
      <Txt x={qx} y={qy - 10} size={20}>
        C
      </Txt>
      <Txt x={cx - 16} y={cy - 8} size={20}>
        O
      </Txt>
      <Txt x={340} y={110} size={19} anchor="start" fill={CINZA}>
        O: centro
      </Txt>
      <Txt x={340} y={144} size={19} anchor="start" fill={CINZA}>
        C no arco maior
      </Txt>
    </>
  )
}

/** Q6: plano cartesiano quadriculado (com negativos), os pontos dados e o quadro ao lado. */
function Plano({ v }: Readonly<{ v: Valores }>) {
  const [x0 = -4, y0 = -7] = lista<number>(v, 'de', [-4, -7])
  const [x1 = 8, y1 = 5] = lista<number>(v, 'ate', [8, 5])
  const lado = Math.min(240 / Math.max(1, x1 - x0), 240 / Math.max(1, y1 - y0))
  const px = (x: number) => p(30 + (x - x0) * lado)
  const py = (y: number) => p(30 + (y1 - y) * lado)
  const pontos = lista<readonly number[]>(v, 'pontos', [])
  const nomes = lista<string>(v, 'nomes', [])
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  const xs = contagem(x1 - x0 + 1).map((k) => x0 + k)
  const ys = contagem(y1 - y0 + 1).map((k) => y0 + k)
  const menos = (n: number) => (n < 0 ? `−${-n}` : String(n))
  return (
    <>
      {xs.map((x) => (
        <path
          key={`vx${x}`}
          d={`M${px(x)} ${py(y1)} V${py(y0)}`}
          stroke={GRADE}
          strokeWidth={1.5}
        />
      ))}
      {ys.map((y) => (
        <path
          key={`hy${y}`}
          d={`M${px(x0)} ${py(y)} H${px(x1)}`}
          stroke={GRADE}
          strokeWidth={1.5}
        />
      ))}
      <path
        d={`M${px(x0)} ${py(0)} H${px(x1)} M${px(0)} ${py(y0)} V${py(y1)}`}
        stroke={TINTA}
        strokeWidth={3}
      />
      {xs
        .filter((x) => x % 2 === 0 && x !== 0)
        .map((x) => (
          <Txt key={`tx${x}`} x={px(x)} y={py(0) - 6} size={16} fill={CINZA} weight={700}>
            {menos(x)}
          </Txt>
        ))}
      {ys
        .filter((y) => y % 2 === 0 && y !== 0)
        .map((y) => (
          <Txt
            key={`ty${y}`}
            x={px(0) - 5}
            y={py(y) + 6}
            size={16}
            anchor="end"
            fill={CINZA}
            weight={700}
          >
            {menos(y)}
          </Txt>
        ))}
      {numerados(pontos).map(([[x = 0, y = 0], k]) => (
        <g key={`pt${k}`}>
          <circle
            cx={px(x)}
            cy={py(y)}
            r={7}
            fill={k === 0 ? AZUL : ROSA}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={px(x) + 12} y={y < 0 ? py(y) + 24 : py(y) - 8} size={20} anchor="start">
            {nomes[k] ?? ''}
          </Txt>
        </g>
      ))}
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={300} y={70 + k * 36} size={20} anchor="start">
          {l}
        </Txt>
      ))}
      <Pergunta x={300} y={190} w={180} h={52} texto={txt(v, 'pergunta', '')} size={24} />
    </>
  )
}

/** Q7 e Q29: gráfico de colunas com o eixo de `inicio` a `fim`, de `passo` em `passo`. */
function Colunas({ v }: Readonly<{ v: Valores }>) {
  const numeros = lista<number>(v, 'numeros', []).slice(0, 8)
  const rotulos = lista<string>(v, 'rotulos', [])
  const inicio = num(v, 'inicio', 0)
  const fim = Math.max(inicio + 1, num(v, 'fim', 10))
  const passo = Math.max(1, num(v, 'passo', 1))
  const yDe = (n: number) => p(240 - ((entre(n, inicio, fim) - inicio) / (fim - inicio)) * 190)
  const marcas = contagem(Math.floor((fim - inicio) / passo) + 1).map((k) => inicio + k * passo)
  const vaga = 400 / Math.max(1, numeros.length)
  const largura = vaga * 0.55
  return (
    <>
      <Txt x={90} y={30} size={18} anchor="start" fill={CINZA}>
        {txt(v, 'eixo', '')}
      </Txt>
      {marcas.map((m) => (
        <g key={`m${m}`}>
          <path d={`M90 ${yDe(m)} H490`} stroke={GRADE} strokeWidth={1.5} />
          <Txt x={80} y={yDe(m) + 6} size={16} anchor="end" fill={CINZA} weight={700}>
            {String(m)}
          </Txt>
        </g>
      ))}
      {numerados(numeros).map(([n, k]) => (
        <g key={`c${k}`}>
          <rect
            x={p(90 + k * vaga + (vaga - largura) / 2)}
            y={yDe(n)}
            width={p(largura)}
            height={p(240 - yDe(n))}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={p(90 + k * vaga + vaga / 2)} y={266} size={18}>
            {rotulos[k] ?? ''}
          </Txt>
        </g>
      ))}
      <path d="M90 44 V240 H490" fill="none" stroke={TINTA} strokeWidth={3} />
    </>
  )
}

/** Q8: duas tábuas em escala, com as medidas. */
function Tabuas({ v }: Readonly<{ v: Valores }>) {
  const medidas = lista<number>(v, 'medidas', []).slice(0, 2)
  const k = 400 / Math.max(1, ...medidas)
  const unidade = txt(v, 'unidade', '')
  return (
    <>
      {numerados(medidas).map(([m, i]) => {
        const y = 62 + i * 88
        const w = p(m * k)
        return (
          <g key={`t${i}`}>
            <Txt x={p(60 + w / 2)} y={y - 10} size={20}>
              {`${m} ${unidade}`}
            </Txt>
            <rect
              x={60}
              y={y}
              width={w}
              height={40}
              rx={4}
              fill="#e9c48a"
              stroke="#8a5a2b"
              strokeWidth={3}
            />
            <path
              d={`M70 ${y + 14} H${p(60 + w * 0.45)} M${p(60 + w * 0.3)} ${y + 27} H${p(50 + w)}`}
              stroke="#c99a5a"
              strokeWidth={2}
            />
          </g>
        )
      })}
      <Pergunta x={50} y={222} w={420} h={50} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q10 e Q14: caixa em perspectiva com as três medidas; com `diagonal`, o palito tracejado. */
function Caixa({ v }: Readonly<{ v: Valores }>) {
  const [ma = 1, mb = 1, mc = 1] = lista<number>(v, 'medidas', [4, 3, 12])
  const a = Math.max(1, ma)
  const b = Math.max(1, mb)
  const c = Math.max(1, mc)
  const s = Math.min(240 / (a + 0.55 * b), 200 / (c + 0.4 * b))
  const w = a * s
  const h = c * s
  const dx = 0.55 * b * s
  const dy = -0.4 * b * s
  const x0 = 190 - (w + dx) / 2
  const yt = 150 - (dy + h) / 2
  const diagonal = v.diagonal === true
  const madeira = txt(v, 'cor', '') === 'madeira'
  const [frente, topo, lado] = madeira
    ? ['#e9c48a', '#f3d9ad', '#d4a865']
    : [AZUL_CLARO, '#e3ebfd', '#9fbaf5']
  const opacidade = diagonal ? 0.45 : 1
  const unidade = txt(v, 'unidade', '')
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  const pt = (x: number, y: number) => `${p(x)} ${p(y)}`
  return (
    <>
      <path
        d={`M${pt(x0, yt)} L${pt(x0 + w, yt)} L${pt(x0 + w + dx, yt + dy)} L${pt(x0 + dx, yt + dy)}Z`}
        fill={topo}
        fillOpacity={opacidade}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${pt(x0 + w, yt)} L${pt(x0 + w + dx, yt + dy)} L${pt(x0 + w + dx, yt + dy + h)} L${pt(x0 + w, yt + h)}Z`}
        fill={lado}
        fillOpacity={opacidade}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {diagonal ? (
        <path
          d={`M${pt(x0 + dx, yt + dy + h)} L${pt(x0, yt + h)} M${pt(x0 + dx, yt + dy + h)} L${pt(x0 + dx, yt + dy)} M${pt(x0 + dx, yt + dy + h)} L${pt(x0 + w + dx, yt + dy + h)}`}
          stroke={CINZA}
          strokeWidth={2}
          strokeDasharray="6 6"
        />
      ) : null}
      <rect
        x={p(x0)}
        y={p(yt)}
        width={p(w)}
        height={p(h)}
        fill={frente}
        fillOpacity={opacidade}
        stroke={TINTA}
        strokeWidth={3}
      />
      {diagonal ? (
        <>
          <path
            d={`M${pt(x0, yt + h)} L${pt(x0 + w + dx, yt + dy)}`}
            stroke={AZUL}
            strokeWidth={4}
            strokeDasharray="10 7"
            strokeLinecap="round"
          />
          <Txt x={p(x0 + (w + dx) / 2 - 18)} y={p(yt + (h + dy) / 2)} size={26} fill={AZUL}>
            ?
          </Txt>
        </>
      ) : null}
      <Txt x={p(x0 + w / 2)} y={p(yt + h + 26)} size={18}>
        {`${ma} ${unidade}`}
      </Txt>
      <Txt x={p(x0 - 10)} y={p(yt + h / 2 + 6)} size={18} anchor="end">
        {`${mc} ${unidade}`}
      </Txt>
      <Txt x={p(x0 + w + dx / 2 + 12)} y={p(yt + h + dy / 2 + 18)} size={18} anchor="start">
        {`${mb} ${unidade}`}
      </Txt>
      {numerados(linhas).map(([l, k]) =>
        l.includes('?') ? (
          <Pergunta key={`l${k}`} x={330} y={58 + k * 56} w={175} h={46} texto={l} size={20} />
        ) : (
          <Txt
            key={`l${k}`}
            x={334}
            y={90 + k * 56}
            size={k === 0 ? 21 : 18}
            anchor="start"
            fill={k === 0 ? TINTA : CINZA}
          >
            {l}
          </Txt>
        ),
      )}
    </>
  )
}

/** Q11: quadrado de lado a + b, cortado em quatro partes, com os lados marcados (sem as áreas). */
function QuadradoPartes({ v }: Readonly<{ v: Valores }>) {
  const a = txt(v, 'a', 'x')
  const b = txt(v, 'b', '4')
  const x0 = 170
  const y0 = 42
  const la = 158
  const lb = 72
  return (
    <>
      <rect x={x0} y={y0} width={la} height={la} fill={AZUL_CLARO} />
      <rect x={x0 + la} y={y0} width={lb} height={la} fill="#fde7c4" />
      <rect x={x0} y={y0 + la} width={la} height={lb} fill="#fde7c4" />
      <rect x={x0 + la} y={y0 + la} width={lb} height={lb} fill="#f9d0e4" />
      <path
        d={`M${x0 + la} ${y0} V${y0 + la + lb} M${x0} ${y0 + la} H${x0 + la + lb}`}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <rect
        x={x0}
        y={y0}
        width={la + lb}
        height={la + lb}
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={x0 + la / 2} y={y0 - 10} size={24}>
        {a}
      </Txt>
      <Txt x={x0 + la + lb / 2} y={y0 - 10} size={24}>
        {b}
      </Txt>
      <Txt x={x0 - 12} y={y0 + la / 2 + 8} size={24} anchor="end">
        {a}
      </Txt>
      <Txt x={x0 - 12} y={y0 + la + lb / 2 + 8} size={24} anchor="end">
        {b}
      </Txt>
      <Txt x={462} y={140} size={20} fill={CINZA}>
        lado:
      </Txt>
      <Txt x={462} y={172} size={24}>
        {`${a} + ${b}`}
      </Txt>
    </>
  )
}

/** Q12: o terreno retangular com a área, a largura em pergunta e a relação do comprimento. */
function Terreno({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x={180}
        y={40}
        width={300}
        height={140}
        rx={6}
        fill={VERDE_CLARO}
        stroke={VERDE}
        strokeWidth={4}
      />
      <Txt x={330} y={122} size={30}>
        {txt(v, 'area', '')}
      </Txt>
      <Pergunta x={20} y={88} w={148} h={46} texto={txt(v, 'lado', '')} size={19} />
      <path d="M180 198 H480 M180 190 V206 M480 190 V206" stroke={CINZA} strokeWidth={2.5} />
      <Txt x={330} y={234} size={19}>
        {txt(v, 'base', '')}
      </Txt>
    </>
  )
}

/** Q13: triângulo ABC em escala, com DE paralelo a BC e as medidas dadas. */
function TriParalela({ v }: Readonly<{ v: Valores }>) {
  const A = [150, 59] as const
  const B = [90, 250] as const
  const C = [390, 250] as const
  const D = [126, 135.4] as const
  const E = [246, 135.4] as const
  return (
    <>
      <path
        d={`M${A[0]} ${A[1]} L${B[0]} ${B[1]} L${C[0]} ${C[1]}Z`}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d={`M${D[0]} ${D[1]} L${E[0]} ${E[1]}`} stroke={AZUL} strokeWidth={4} />
      {[A, B, C, D, E].map(([x, y]) => (
        <circle key={`v${x}`} cx={x} cy={y} r={4.5} fill={TINTA} />
      ))}
      <Txt x={A[0]} y={A[1] - 12} size={20}>
        A
      </Txt>
      <Txt x={B[0] - 8} y={B[1] + 22} size={20} anchor="end">
        B
      </Txt>
      <Txt x={C[0] + 8} y={C[1] + 22} size={20} anchor="start">
        C
      </Txt>
      <Txt x={D[0] - 10} y={D[1] + 6} size={20} anchor="end">
        D
      </Txt>
      <Txt x={E[0] + 10} y={E[1] + 6} size={20} anchor="start">
        E
      </Txt>
      <Txt x={128} y={100} size={18} anchor="end">
        {`AD = ${txt(v, 'ad', '')}`}
      </Txt>
      <Txt x={100} y={196} size={18} anchor="end">
        {`DB = ${txt(v, 'db', '')}`}
      </Txt>
      <Txt x={190} y={160} size={18} fill={AZUL}>
        {`DE = ${txt(v, 'de', '')}`}
      </Txt>
      <Txt x={240} y={280} size={20} fill={AZUL}>
        BC = ?
      </Txt>
      <Txt x={440} y={112} size={18} fill={CINZA}>
        DE paralelo
      </Txt>
      <Txt x={440} y={136} size={18} fill={CINZA}>
        a BC
      </Txt>
    </>
  )
}

/** Q15: os cartões numerados e dois sorteados, virados. */
function Cartoes({ v }: Readonly<{ v: Valores }>) {
  const numeros = lista<number | string>(v, 'numeros', []).slice(0, 6)
  const x0 = 260 - (numeros.length * 72 - 16) / 2
  const verso = (x: number) => (
    <g key={`v${x}`}>
      <rect
        x={x}
        y={160}
        width={56}
        height={76}
        rx={8}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <rect
        x={x + 8}
        y={168}
        width={40}
        height={60}
        rx={5}
        fill="none"
        stroke="#fff"
        strokeWidth={2}
      />
    </g>
  )
  return (
    <>
      {numerados(numeros).map(([n, k]) => (
        <g key={`c${k}`}>
          <rect
            x={x0 + k * 72}
            y={24}
            width={56}
            height={76}
            rx={8}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={x0 + k * 72 + 28} y={74} size={30}>
            {String(n)}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={138} size={19} fill={CINZA}>
        sorteiam-se 2, sem devolver
      </Txt>
      {verso(60)}
      <Txt x={137} y={206} size={26}>
        +
      </Txt>
      {verso(150)}
      <Pergunta x={232} y={174} w={270} h={50} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q16: malha de caminhos de A (embaixo, à esquerda) até B, com um ponto fechado. */
function Malha({ v }: Readonly<{ v: Valores }>) {
  const largura = entre(num(v, 'largura', 3), 1, 6)
  const altura = entre(num(v, 'altura', 3), 1, 4)
  const lado = Math.min(62, 186 / Math.max(largura, altura))
  const ax = 100
  const ay = 250
  const [fx = -1, fy = -1] = lista<number>(v, 'fechado', [])
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  const X = ax + fx * lado
  const Y = ay - fy * lado
  return (
    <>
      {contagem(largura + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${ax + i * lado} ${ay} V${ay - altura * lado}`}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      {contagem(altura + 1).map((j) => (
        <path
          key={`h${j}`}
          d={`M${ax} ${ay - j * lado} H${ax + largura * lado}`}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <circle cx={ax} cy={ay} r={8} fill={AZUL} stroke={TINTA} strokeWidth={2.5} />
      <circle
        cx={ax + largura * lado}
        cy={ay - altura * lado}
        r={8}
        fill={VERDE}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={ax - 14} y={ay + 24} size={22} anchor="end">
        A
      </Txt>
      <Txt x={ax + largura * lado + 14} y={ay - altura * lado - 8} size={22} anchor="start">
        B
      </Txt>
      {fx >= 0 ? (
        <g>
          <circle cx={X} cy={Y} r={14} fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
          <path
            d={`M${X - 6} ${Y - 6} L${X + 6} ${Y + 6} M${X + 6} ${Y - 6} L${X - 6} ${Y + 6}`}
            stroke="#fff"
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      ) : null}
      {numerados(linhas).map(([l, k]) => (
        <Txt
          key={`l${k}`}
          x={340}
          y={78 + k * 34}
          size={20}
          anchor="start"
          fill={k === 2 ? VERMELHO : TINTA}
        >
          {l}
        </Txt>
      ))}
      <Pergunta x={330} y={196} w={170} h={50} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q17: tabela horizontal de duas linhas; a casa com "?" é a pergunta. */
function Tabela({ v }: Readonly<{ v: Valores }>) {
  const l1 = lista<string>(v, 'linha1', []).slice(0, 6)
  const l2 = lista<string>(v, 'linha2', []).slice(0, 6)
  const colunas = Math.max(l1.length, l2.length, 2)
  const primeira = 130
  const resto = 340 / (colunas - 1)
  const xDe = (k: number) => (k === 0 ? 25 : 25 + primeira + (k - 1) * resto)
  const wDe = (k: number) => (k === 0 ? primeira : resto)
  const casa = (texto: string, k: number, y: number, chave: string) => {
    const pergunta = texto === '?'
    return (
      <g key={chave}>
        <rect
          x={p(xDe(k))}
          y={y}
          width={p(wDe(k))}
          height={70}
          fill={k === 0 ? AZUL_CLARO : '#fff'}
          stroke={pergunta ? AZUL : TINTA}
          strokeWidth={pergunta ? 3.5 : 2.5}
          strokeDasharray={pergunta ? '10 8' : undefined}
        />
        <Txt x={p(xDe(k) + wDe(k) / 2)} y={y + 44} size={24} fill={pergunta ? AZUL : TINTA}>
          {texto}
        </Txt>
      </g>
    )
  }
  return (
    <>
      {numerados(l1).map(([t, k]) => casa(t, k, 56, `a${k}`))}
      {numerados(l2).map(([t, k]) => casa(t, k, 126, `b${k}`))}
      <Txt x={260} y={244} size={20} fill={CINZA}>
        {txt(v, 'legenda', '')}
      </Txt>
    </>
  )
}

/** Q18: os primeiros termos numerados, a regra e o termo pedido. */
function Sequencia({ v }: Readonly<{ v: Valores }>) {
  const termos = lista<string>(v, 'termos', []).slice(0, 5)
  return (
    <>
      {numerados(termos).map(([t, k]) => (
        <g key={`t${k}`}>
          <Txt x={75 + k * 86} y={44} size={16} fill={CINZA} weight={700}>
            {`${k + 1}º`}
          </Txt>
          <rect
            x={40 + k * 86}
            y={54}
            width={70}
            height={64}
            rx={10}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={75 + k * 86} y={98} size={30}>
            {t}
          </Txt>
        </g>
      ))}
      <Txt x={p(40 + termos.length * 86 + 26)} y={100} size={36} fill={CINZA}>
        …
      </Txt>
      <Txt x={260} y={168} size={20}>
        {txt(v, 'regra', '')}
      </Txt>
      <Pergunta x={130} y={200} w={260} h={52} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q19: disco com furo no centro, em escala, com os dois diâmetros. */
function Disco({ v }: Readonly<{ v: Valores }>) {
  const externo = Math.max(2, num(v, 'externo', 10))
  const interno = entre(num(v, 'interno', 6), 1, externo - 1)
  const R = 120
  const r = (R * interno) / externo
  const cx = 170
  const cy = 150
  const unidade = txt(v, 'unidade', '')
  return (
    <>
      <circle cx={cx} cy={cy} r={R} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={p(r)} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <path
        d={`M${cx} ${cy - R} V${cy + R}`}
        stroke={TINTA}
        strokeWidth={2}
        strokeDasharray="6 6"
      />
      <path
        d={`M${p(cx - r)} ${cy} H${p(cx + r)}`}
        stroke={AZUL}
        strokeWidth={3}
        strokeDasharray="8 6"
      />
      <Txt x={cx + 10} y={cy - R + 34} size={19} anchor="start">
        {`${externo} ${unidade}`}
      </Txt>
      <Txt x={p(cx - r / 2)} y={cy - 10} size={19} fill={AZUL}>
        {`${interno} ${unidade}`}
      </Txt>
      <Txt x={330} y={86} size={20} anchor="start">
        {`disco: ${externo} ${unidade}`}
      </Txt>
      <Txt x={330} y={118} size={20} anchor="start">
        {`furo: ${interno} ${unidade}`}
      </Txt>
      <Txt x={330} y={148} size={17} anchor="start" fill={CINZA}>
        (diâmetros)
      </Txt>
      <Pergunta x={316} y={186} w={190} h={50} texto={txt(v, 'pergunta', '')} size={19} />
    </>
  )
}

function Copo({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <>
      <path
        d={`M${x + 14} ${y - 6} L${x + 20} ${y - 22}`}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <path
        d={`M${x} ${y - 6} H${x + 26} L${x + 22} ${y + 30} H${x + 4}Z`}
        fill="#f97316"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </>
  )
}

function Pastel({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <path
      d={`M${x} ${y + 24} A22 22 0 0 1 ${x + 44} ${y + 24}Z`}
      fill="#f5c26b"
      stroke={TINTA}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  )
}

/** Q20: as compras da cantina (sucos e pastéis) e o total de cada uma. */
function Cantina({ v }: Readonly<{ v: Valores }>) {
  const compras = lista<readonly number[]>(v, 'compras', []).slice(0, 2)
  return (
    <>
      {numerados(compras).map(([[s = 0, q = 0, total = 0], k]) => {
        const y = 52 + k * 86
        const fimCopos = 40 + s * 34
        return (
          <g key={`c${k}`}>
            {contagem(s).map((i) => (
              <Copo key={`s${i}`} x={40 + i * 34} y={y} />
            ))}
            <Txt x={fimCopos + 12} y={y + 22} size={26}>
              +
            </Txt>
            {contagem(q).map((i) => (
              <Pastel key={`q${i}`} x={fimCopos + 30 + i * 50} y={y} />
            ))}
            <Txt x={fimCopos + 40 + q * 50} y={y + 24} size={26} anchor="start">
              {`= R$ ${total}`}
            </Txt>
          </g>
        )
      })}
      <Copo x={40} y={238} />
      <Txt x={76} y={256} size={18} anchor="start" fill={CINZA}>
        suco
      </Txt>
      <Pastel x={140} y={230} />
      <Txt x={192} y={256} size={18} anchor="start" fill={CINZA}>
        pastel
      </Txt>
      <Pergunta x={300} y={218} w={200} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q21: saco com balas misturadas, a legenda das cores e a pergunta. */
function Balas({ v }: Readonly<{ v: Valores }>) {
  const quantidades = lista<number>(v, 'quantidades', []).slice(0, 3)
  const nomes = lista<string>(v, 'nomes', [])
  const cores = lista<string>(v, 'cores', [])
  const todas = quantidades.flatMap((n, i) => contagem(entre(n, 0, 20)).map(() => i))
  const total = Math.max(1, todas.length)
  // uma ordem fixa e misturada: a posição k recebe a bala (k × 7) mod total
  const misturadas = contagem(Math.min(todas.length, 20)).map((k) => todas[(k * 7) % total] ?? 0)
  return (
    <>
      <path
        d="M70 60 Q36 226 150 226 Q264 226 230 60Z"
        fill="#f1e4d0"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M70 60 Q150 40 230 60" fill="none" stroke={TINTA} strokeWidth={3} />
      {numerados(misturadas).map(([i, k]) => (
        <circle
          key={`b${k}`}
          cx={96 + (k % 5) * 27}
          cy={98 + Math.floor(k / 5) * 30}
          r={12}
          fill={cor(cores[i])}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      {numerados(quantidades).map(([n, i]) => (
        <g key={`l${i}`}>
          <circle
            cx={300}
            cy={82 + i * 42}
            r={12}
            fill={cor(cores[i])}
            stroke={TINTA}
            strokeWidth={2}
          />
          <Txt x={322} y={89 + i * 42} size={21} anchor="start">
            {`${n} de ${nomes[i] ?? ''}`}
          </Txt>
        </g>
      ))}
      <Pergunta x={30} y={240} w={460} h={46} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q22: os lugares da chegada (o marcado com "?") e as pistas. */
function Corrida({ v }: Readonly<{ v: Valores }>) {
  const lugares = entre(num(v, 'lugares', 5), 1, 5)
  const marcado = num(v, 'marcado', 2)
  const pistas = lista<string>(v, 'pistas', []).slice(0, 5)
  return (
    <>
      {contagem(lugares).map((k) => {
        const y = 24 + k * 52
        return (
          <g key={`p${k}`}>
            <Txt x={48} y={y + 28} size={20} anchor="end">
              {`${k + 1}º`}
            </Txt>
            {k + 1 === marcado ? (
              <Pergunta x={58} y={y} w={130} h={40} texto="?" size={22} />
            ) : (
              <rect
                x={58}
                y={y}
                width={130}
                height={40}
                rx={10}
                fill="#fff"
                stroke={TINTA}
                strokeWidth={2.5}
              />
            )}
          </g>
        )
      })}
      <Txt x={230} y={44} size={18} anchor="start" fill={CINZA}>
        pistas
      </Txt>
      {numerados(pistas).map(([t, k]) => (
        <Txt key={`t${k}`} x={230} y={88 + k * 46} size={20} anchor="start">
          {t}
        </Txt>
      ))}
    </>
  )
}

/** Q23: parábola em U, fora de escala, sem o ponto mais baixo marcado. */
function Parabola({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Seta x1={50} y1={262} x2={494} y2={262} corDaSeta={TINTA} />
      <Seta x1={60} y1={276} x2={60} y2={22} corDaSeta={TINTA} />
      <Txt x={486} y={288} size={20}>
        x
      </Txt>
      <Txt x={76} y={34} size={20} anchor="start">
        y
      </Txt>
      <path
        d="M100 40 Q280 360 460 40"
        fill="none"
        stroke={AZUL}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Txt x={280} y={46} size={22}>
        {txt(v, 'expressao', '')}
      </Txt>
      <Txt x={420} y={246} size={16} fill={CINZA} weight={700}>
        fora de escala
      </Txt>
    </>
  )
}

/** Q24: planificação do cubo com as faces numeradas, a partir de [linha, coluna, número]. */
function Planificacao({ v }: Readonly<{ v: Valores }>) {
  const celulas = lista<readonly number[]>(v, 'celulas', []).slice(0, 6)
  const lado = 62
  const colunas = Math.max(1, ...celulas.map(([, c = 0]) => c + 1))
  const linhas = Math.max(1, ...celulas.map(([r = 0]) => r + 1))
  const x0 = 260 - (colunas * lado) / 2
  const y0 = 140 - (linhas * lado) / 2
  return (
    <>
      {numerados(celulas).map(([[r = 0, c = 0, n = 0], k]) => (
        <g key={`c${k}`}>
          <rect
            x={x0 + c * lado}
            y={y0 + r * lado}
            width={lado}
            height={lado}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={x0 + c * lado + lado / 2} y={y0 + r * lado + lado / 2 + 11} size={30}>
            {String(n)}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={282} size={18} fill={CINZA}>
        dobre pelas linhas e forme um cubo
      </Txt>
    </>
  )
}

/** Q25: os algarismos da dízima, com os que se repetem destacados. */
function Dizima({ v }: Readonly<{ v: Valores }>) {
  const algarismos = lista<string>(v, 'algarismos', []).slice(0, 6)
  const repete = Math.max(1, num(v, 'repete', 1))
  const [inteira = '0', ...decimais] = algarismos
  const xDe = (k: number) => 140 + k * 64
  const inicio = xDe(repete - 1)
  const fim = xDe(decimais.length) + 30
  const escrito = `${inteira},${decimais.join('')}…`
  return (
    <>
      <rect
        x={60}
        y={74}
        width={56}
        height={70}
        rx={8}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={88} y={122} size={34}>
        {inteira}
      </Txt>
      <Txt x={128} y={132} size={34}>
        ,
      </Txt>
      {numerados(decimais).map(([d, k]) => (
        <g key={`d${k}`}>
          <rect
            x={xDe(k)}
            y={74}
            width={56}
            height={70}
            rx={8}
            fill={k + 1 >= repete ? AZUL_CLARO : '#fff'}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={xDe(k) + 28} y={122} size={34}>
            {d}
          </Txt>
        </g>
      ))}
      <Txt x={xDe(decimais.length) + 20} y={124} size={36} fill={CINZA}>
        …
      </Txt>
      <path d={`M${inicio} 64 V56 H${fim} V64`} fill="none" stroke={AZUL} strokeWidth={3} />
      <Txt x={(inicio + fim) / 2} y={44} size={18} fill={AZUL}>
        {`o ${decimais[repete - 1] ?? ''} se repete para sempre`}
      </Txt>
      <Txt x={260} y={188} size={21}>
        {`inteiro × ${escrito} = inteiro`}
      </Txt>
      <Pergunta x={130} y={210} w={260} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** As casas de um 2 × 2 em volta: cima-esquerda, cima-direita, baixo-direita, baixo-esquerda. */
const LUGARES_2X2 = [
  [0, 0, 0],
  [1, 0, 1],
  [1, 1, 2],
  [0, 1, 3],
] as const

function Grade2({ x, y, casas }: Readonly<{ x: number; y: number; casas: readonly number[] }>) {
  return (
    <>
      {LUGARES_2X2.map(([c, r, k]) => (
        <rect
          key={`g${k}`}
          x={x + c * 70}
          y={y + r * 70}
          width={70}
          height={70}
          fill={casas[k] === 1 ? '#1f2937' : '#fff'}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
    </>
  )
}

/** Q26: um desenho 2 × 2 e o mesmo desenho girado um quarto de volta. */
function Azulejos({ v }: Readonly<{ v: Valores }>) {
  const exemplo = lista<number>(v, 'exemplo', [1, 0, 0, 0]).slice(0, 4)
  const girado = [exemplo[3] ?? 0, exemplo[0] ?? 0, exemplo[1] ?? 0, exemplo[2] ?? 0]
  return (
    <>
      <Grade2 x={60} y={60} casas={exemplo} />
      <Grade2 x={320} y={60} casas={girado} />
      <path
        d="M222 120 Q260 76 298 120"
        fill="none"
        stroke={ROXO}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M286 104 L298 120 L280 122"
        fill="none"
        stroke={ROXO}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={260} y={70} size={18} fill={ROXO}>
        ¼ de volta
      </Txt>
      <Txt x={260} y={170} size={30}>
        =
      </Txt>
      <Txt x={260} y={244} size={21}>
        {txt(v, 'legenda', '')}
      </Txt>
      <Txt x={260} y={276} size={18} fill={CINZA}>
        cada casa: preta ou branca
      </Txt>
    </>
  )
}

/** Q27: quadrado mágico 3 × 3; "-" é casa vazia e "?" é a pergunta. */
function Magico({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<string>(v, 'casas', []).slice(0, 9)
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  return (
    <>
      {numerados(casas).map(([t, k]) => {
        const x = 40 + (k % 3) * 74
        const y = 37 + Math.floor(k / 3) * 74
        const pergunta = t === '?'
        const vazia = t === '-'
        return (
          <g key={`c${k}`}>
            <rect
              x={x}
              y={y}
              width={74}
              height={74}
              fill={vazia ? '#f8fafc' : pergunta ? '#fff' : AZUL_CLARO}
              stroke={pergunta ? AZUL : TINTA}
              strokeWidth={pergunta ? 3.5 : 2.5}
              strokeDasharray={pergunta ? '10 8' : undefined}
            />
            {vazia ? null : (
              <Txt x={x + 37} y={y + 48} size={30} fill={pergunta ? AZUL : TINTA}>
                {t}
              </Txt>
            )}
          </g>
        )
      })}
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={300} y={120 + k * 34} size={20} anchor="start" fill={CINZA}>
          {l}
        </Txt>
      ))}
    </>
  )
}

/** Q28: casas vazias em volta de um círculo, as instruções e a pergunta. */
function Roda({ v }: Readonly<{ v: Valores }>) {
  const casas = entre(num(v, 'casas', 9), 3, 12)
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  return (
    <>
      <circle
        cx={150}
        cy={150}
        r={105}
        fill="none"
        stroke="#9aa6bd"
        strokeWidth={3}
        strokeDasharray="8 8"
      />
      {contagem(casas).map((k) => {
        const t = ((-90 + (360 * k) / casas) * Math.PI) / 180
        return (
          <circle
            key={`c${k}`}
            cx={p(150 + 105 * Math.cos(t))}
            cy={p(150 + 105 * Math.sin(t))}
            r={20}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3}
          />
        )
      })}
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={286} y={70 + k * 32} size={18} anchor="start">
          {l}
        </Txt>
      ))}
      <Pergunta x={280} y={186} w={226} h={50} texto={txt(v, 'pergunta', '')} size={19} />
    </>
  )
}

/** Q30: uma pessoa e o balão com a frase, e a pergunta do contraexemplo. */
function Frase({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  return (
    <>
      <circle cx={58} cy={110} r={26} fill="#fcd9b6" stroke={TINTA} strokeWidth={3} />
      <path
        d="M22 186 Q58 128 94 186Z"
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Txt x={58} y={214} size={20}>
        {txt(v, 'nome', '')}
      </Txt>
      <rect
        x={114}
        y={28}
        width={386}
        height={150}
        rx={20}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d="M115 98 L92 116 L115 124"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M116 101 V121" stroke="#fff" strokeWidth={5} />
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={136} y={76 + k * 38} size={21} anchor="start">
          {l}
        </Txt>
      ))}
      <Pergunta x={150} y={214} w={300} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

export const DESENHOS_ARQUITETO_CANGURU_C: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'arc-bacterias': Bacterias,
  'arc-quadrados': Quadrados,
  'arc-etapas': Etapas,
  'arc-mapa': Mapa,
  'arc-circulo-angulo': CirculoAngulo,
  'arc-plano': Plano,
  'arc-colunas': Colunas,
  'arc-tabuas': Tabuas,
  'arc-caixa': Caixa,
  'arc-quadrado-partes': QuadradoPartes,
  'arc-terreno': Terreno,
  'arc-tri-paralela': TriParalela,
  'arc-cartoes': Cartoes,
  'arc-malha': Malha,
  'arc-tabela': Tabela,
  'arc-sequencia': Sequencia,
  'arc-disco': Disco,
  'arc-cantina': Cantina,
  'arc-balas': Balas,
  'arc-corrida': Corrida,
  'arc-parabola': Parabola,
  'arc-planificacao': Planificacao,
  'arc-dizima': Dizima,
  'arc-azulejos': Azulejos,
  'arc-magico': Magico,
  'arc-roda': Roda,
  'arc-frase': Frase,
}
