import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos da 2ª fase da OBMEP 3 do Visionário, todos numa área de 520 × 300. Os parâmetros vêm do
 * conteúdo e só repetem o que o enunciado diz; nenhum desenho mostra a resposta.
 */

const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const r1 = (x: number) => Math.round(x * 10) / 10

const LINHA_CLARA = '#9aa6be'
const FECHADO = '#dc2626'

/** Uma seta reta de `de` até `para`, com a ponta em `para`. */
function Seta({
  de,
  para,
}: Readonly<{ de: readonly [number, number]; para: readonly [number, number] }>) {
  const [x1, y1] = de
  const [x2, y2] = para
  const a = Math.atan2(y2 - y1, x2 - x1)
  const bx = x2 - 11 * Math.cos(a),
    by = y2 - 11 * Math.sin(a)
  const px = 7 * Math.sin(a),
    py = 7 * Math.cos(a)
  return (
    <path
      d={`M${x1} ${y1} L${x2} ${y2} M${r1(bx + px)} ${r1(by - py)} L${x2} ${y2} L${r1(bx - px)} ${r1(by + py)}`}
      fill="none"
      stroke={CINZA}
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Um cartão com o valor da dívida, ou em branco (tracejado) com um ponto de interrogação. */
function CartaoDoMes({
  x,
  y,
  valor,
  moeda,
}: Readonly<{ x: number; y: number; valor: number | null; moeda: string }>) {
  if (valor === null)
    return (
      <>
        <rect
          x={x}
          y={y}
          width={92}
          height={64}
          rx={12}
          fill="#fff"
          stroke={AZUL}
          strokeWidth={3}
          strokeDasharray="8 6"
        />
        <Txt x={x + 46} y={y + 45} size={34} fill={AZUL}>
          ?
        </Txt>
      </>
    )
  return (
    <>
      <rect
        x={x}
        y={y}
        width={92}
        height={64}
        rx={12}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x + 46} y={y + 35} size={26}>
        {valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
      </Txt>
      <Txt x={x + 46} y={y + 55} size={14} fill={CINZA} weight={700}>
        {moeda}
      </Txt>
    </>
  )
}

/** Os dois planos em fileiras: o mês 0, a regra, o mês 1 e o mês 2 em aberto. */
function Juros({ v }: Readonly<{ v: Valores }>) {
  // Acima de 999 o valor vem em texto (o teto dos números das figuras).
  const inicial = Number(txt(v, 'inicial', '')) || num(v, 'inicial', 1000)
  const acrescimo = num(v, 'acrescimo', 120)
  const taxa = num(v, 'taxa', 10)
  const moeda = txt(v, 'moeda', 'reais')
  const xs = [118, 258, 398] as const
  const fileiras = [
    {
      y: 52,
      nome: 'plano A',
      tipo: 'juros simples',
      regra: `+${acrescimo}`,
      mes1: inicial + acrescimo,
    },
    {
      y: 178,
      nome: 'plano B',
      tipo: 'juros compostos',
      regra: `+${taxa}%`,
      mes1: inicial * (1 + taxa / 100),
    },
  ]
  return (
    <>
      {xs.map((x, i) => (
        <Txt key={x} x={x + 46} y={34} size={18} fill={CINZA} weight={700}>
          {`mês ${i}`}
        </Txt>
      ))}
      {fileiras.map((f) => (
        <g key={f.nome}>
          <Txt x={8} y={f.y + 30} size={22} anchor="start">
            {f.nome}
          </Txt>
          <Txt x={8} y={f.y + 52} size={13} anchor="start" fill={CINZA} weight={700}>
            {f.tipo}
          </Txt>
          <CartaoDoMes x={xs[0]} y={f.y} valor={inicial} moeda={moeda} />
          <CartaoDoMes x={xs[1]} y={f.y} valor={f.mes1} moeda={moeda} />
          <CartaoDoMes x={xs[2]} y={f.y} valor={null} moeda={moeda} />
          {xs.slice(0, -1).map((x) => (
            <g key={x}>
              <Txt x={x + 116} y={f.y + 22} size={15} fill={AZUL}>
                {f.regra}
              </Txt>
              <Seta de={[x + 98, f.y + 40]} para={[x + 134, f.y + 40]} />
            </g>
          ))}
        </g>
      ))}
    </>
  )
}

/** A grade de ruas com A, B, o cruzamento fechado P e as direções permitidas. */
function Grade({ v }: Readonly<{ v: Valores }>) {
  const m = entre(Math.floor(num(v, 'largura', 4)), 1, 6)
  const n = entre(Math.floor(num(v, 'altura', 3)), 1, 5)
  const [px, py] = lista<number>(v, 'fechado', [2, 1])
  const s = Math.min(64, Math.floor(260 / m), Math.floor(190 / n))
  const x0 = 62,
    yb = 228
  const X = (i: number) => x0 + i * s
  const Y = (j: number) => yb - j * s
  const fx = X(entre(px ?? 2, 0, m)),
    fy = Y(entre(py ?? 1, 0, n))
  return (
    <>
      {contagem(m).flatMap((i) =>
        contagem(n).map((j) => (
          <rect
            key={`${i}-${j}`}
            x={X(i) + 7}
            y={Y(j + 1) + 7}
            width={s - 14}
            height={s - 14}
            rx={6}
            fill={AZUL_CLARO}
          />
        )),
      )}
      {contagem(m + 1).map((i) => (
        <path key={`v${i}`} d={`M${X(i)} ${Y(0)} V${Y(n)}`} stroke={CINZA} strokeWidth={3} />
      ))}
      {contagem(n + 1).map((j) => (
        <path key={`h${j}`} d={`M${X(0)} ${Y(j)} H${X(m)}`} stroke={CINZA} strokeWidth={3} />
      ))}
      <circle cx={X(0)} cy={Y(0)} r={9} fill={AZUL} stroke={TINTA} strokeWidth={2.5} />
      <circle cx={X(m)} cy={Y(n)} r={9} fill={AZUL} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={X(0) - 14} y={Y(0) + 24} size={24} anchor="end" fill={AZUL}>
        A
      </Txt>
      <Txt x={X(m) + 14} y={Y(n) - 6} size={24} anchor="start" fill={AZUL}>
        B
      </Txt>
      <circle cx={fx} cy={fy} r={13} fill="#fff" stroke={FECHADO} strokeWidth={3} />
      <path
        d={`M${fx - 6} ${fy - 6} L${fx + 6} ${fy + 6} M${fx + 6} ${fy - 6} L${fx - 6} ${fy + 6}`}
        stroke={FECHADO}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Txt x={fx + 17} y={fy - 10} size={22} anchor="start" fill={FECHADO}>
        P
      </Txt>
      <Txt x={(X(0) + X(m)) / 2} y={yb + 34} size={17} fill={CINZA} weight={700}>
        {`${m} quarteirões`}
      </Txt>
      <g transform={`translate(26 ${(Y(0) + Y(n)) / 2}) rotate(-90)`}>
        <Txt x={0} y={0} size={17} fill={CINZA} weight={700}>
          {`${n} quarteirões`}
        </Txt>
      </g>
      <Seta de={[388, 96]} para={[440, 96]} />
      <Seta de={[470, 122]} para={[470, 70]} />
      <Txt x={430} y={152} size={17} weight={700}>
        só para a direita
      </Txt>
      <Txt x={430} y={174} size={17} weight={700}>
        ou para cima
      </Txt>
      <circle cx={392} cy={214} r={11} fill="#fff" stroke={FECHADO} strokeWidth={3} />
      <path
        d="M387 209 L397 219 M397 209 L387 219"
        stroke={FECHADO}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Txt x={412} y={220} size={17} anchor="start" weight={700}>
        fechado
      </Txt>
    </>
  )
}

/** Os cantos de um polígono regular de `lados` lados, com um canto apontado para `inicio` graus. */
function cantos(cx: number, cy: number, r: number, lados: number, inicio: number) {
  return contagem(lados).map((k) => {
    const a = ((inicio + (k * 360) / lados) * Math.PI) / 180
    return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))] as const
  })
}

/** Um polígono regular solto, com o ângulo interno de um canto marcado com um ponto de interrogação. */
function PoligonoComAngulo({
  cx,
  cy,
  r,
  lados,
  inicio,
}: Readonly<{ cx: number; cy: number; r: number; lados: number; inicio: number }>) {
  const pts = cantos(cx, cy, r, lados, inicio)
  const [vx, vy] = pts[0] ?? [cx, cy]
  const [ax, ay] = pts[1] ?? [cx, cy]
  const [bx, by] = pts[lados - 1] ?? [cx, cy]
  const dir = (x: number, y: number) => {
    const d = Math.hypot(x - vx, y - vy) || 1
    return [(x - vx) / d, (y - vy) / d] as const
  }
  const [ux, uy] = dir(ax, ay)
  const [wx, wy] = dir(bx, by)
  const ra = 20
  const bis = dir(vx + ux + wx, vy + uy + wy)
  return (
    <>
      <path
        d={`M${pts.map(([x, y]) => `${x} ${y}`).join(' L')}Z`}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${r1(vx + ra * ux)} ${r1(vy + ra * uy)} A${ra} ${ra} 0 0 ${ux * wy - uy * wx > 0 ? 1 : 0} ${r1(vx + ra * wx)} ${r1(vy + ra * wy)}`}
        fill="none"
        stroke={AZUL}
        strokeWidth={3}
      />
      <Txt x={r1(vx + 38 * bis[0])} y={r1(vy + 38 * bis[1] + 9)} size={26} fill={AZUL}>
        ?
      </Txt>
    </>
  )
}

/** Quatro quadrados num canto, um hexágono regular e um pentágono regular soltos. */
function Ladrilhos({ v }: Readonly<{ v: Valores }>) {
  const [l1, l2, l3] = lista<string>(v, 'pecas', [
    'quadrados num canto',
    'hexágono regular',
    'pentágono regular',
  ])
  const q = 56
  const cx = 92,
    cy = 132
  return (
    <>
      {[
        [cx - q, cy - q],
        [cx, cy - q],
        [cx - q, cy],
        [cx, cy],
      ].map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={q}
          height={q}
          fill={AZUL_CLARO}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <circle cx={cx} cy={cy} r={7} fill={AZUL} stroke={TINTA} strokeWidth={2} />
      <PoligonoComAngulo cx={268} cy={132} r={64} lados={6} inicio={180} />
      <PoligonoComAngulo cx={432} cy={138} r={64} lados={5} inicio={126} />
      {[
        [92, l1],
        [268, l2],
        [432, l3],
      ].map(([x, rotulo]) => {
        const palavras = String(rotulo ?? '').split(' ')
        const meio = Math.floor(palavras.length / 2)
        const linhas =
          palavras.length > 2
            ? [palavras.slice(0, meio).join(' '), palavras.slice(meio).join(' ')]
            : [palavras.join(' ')]
        return (
          <g key={String(x)}>
            {linhas.map((linha, i) => (
              <Txt key={linha} x={Number(x)} y={238 + i * 22} size={17} fill={CINZA} weight={700}>
                {linha}
              </Txt>
            ))}
          </g>
        )
      })}
    </>
  )
}

/** Um gráfico de pontos das notas (0 a `max`), com o eixo, os números e um ponto por aluno. */
function GraficoDePontos({
  y,
  nome,
  notas,
  max,
}: Readonly<{ y: number; nome: string; notas: readonly number[]; max: number }>) {
  const x0 = 110,
    x1 = 492
  const X = (nota: number) => r1(x0 + ((x1 - x0) * nota) / max)
  const vistas = new Map<number, number>()
  return (
    <>
      <Txt x={10} y={y - 34} size={21} anchor="start">
        {nome}
      </Txt>
      <path d={`M${x0 - 10} ${y} H${x1 + 10}`} stroke={TINTA} strokeWidth={3} />
      {contagem(max + 1).map((k) => (
        <g key={k}>
          <path d={`M${X(k)} ${y} V${y + 7}`} stroke={TINTA} strokeWidth={2.5} />
          <Txt x={X(k)} y={y + 25} size={15} fill={CINZA} weight={700}>
            {String(k)}
          </Txt>
        </g>
      ))}
      {notas.map((nota) => {
        const k = vistas.get(nota) ?? 0
        vistas.set(nota, k + 1)
        return (
          <circle
            key={`${nota}-${k}`}
            cx={X(nota)}
            cy={y - 13 - k * 19}
            r={8}
            fill={AZUL}
            stroke={TINTA}
            strokeWidth={2}
          />
        )
      })}
    </>
  )
}

/** As notas das duas turmas em gráficos de pontos, um embaixo do outro. */
function Turmas({ v }: Readonly<{ v: Valores }>) {
  const max = entre(Math.floor(num(v, 'max', 10)), 1, 20)
  const limpa = (xs: readonly number[]) =>
    xs.filter((x) => Number.isFinite(x) && x >= 0 && x <= max).slice(0, 12)
  return (
    <>
      <GraficoDePontos
        y={118}
        nome="turma A"
        notas={limpa(lista<number>(v, 'turmaA', []))}
        max={max}
      />
      <GraficoDePontos
        y={252}
        nome="turma B"
        notas={limpa(lista<number>(v, 'turmaB', []))}
        max={max}
      />
    </>
  )
}

/** As colunas das visualizações nos primeiros dias e a coluna do dia seguinte em aberto. */
function Video({ v }: Readonly<{ v: Valores }>) {
  const inicio = num(v, 'inicio', 100)
  const dias = entre(Math.floor(num(v, 'dias', 3)), 1, 4)
  const base = 226
  const passo = 400 / (dias + 1)
  const alturas = contagem(dias).map((d) => 24 * 2 ** d)
  return (
    <>
      <path d={`M40 ${base} H480`} stroke={TINTA} strokeWidth={3} />
      {alturas.map((h, d) => {
        const x = r1(60 + d * passo + (passo - 64) / 2)
        return (
          <g key={`coluna-${h}`}>
            <rect
              x={x}
              y={base - h}
              width={64}
              height={h}
              rx={6}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 32} y={base - h - 10} size={20}>
              {(inicio * 2 ** d).toLocaleString('pt-BR')}
            </Txt>
            <Txt x={x + 32} y={base + 26} size={18} fill={CINZA} weight={700}>
              {`dia ${d}`}
            </Txt>
          </g>
        )
      })}
      {(() => {
        const x = r1(60 + dias * passo + (passo - 64) / 2)
        return (
          <>
            <rect
              x={x}
              y={base - 176}
              width={64}
              height={176}
              rx={6}
              fill="#fff"
              stroke={AZUL}
              strokeWidth={3.5}
              strokeDasharray="10 8"
            />
            <Txt x={x + 32} y={base - 76} size={34} fill={AZUL}>
              ?
            </Txt>
            <Txt x={x + 32} y={base + 26} size={18} fill={CINZA} weight={700}>
              {`dia ${dias}`}
            </Txt>
          </>
        )
      })()}
      <Txt x={260} y={288} size={18} fill={CINZA} weight={700}>
        pelo modelo, cada dia dobra
      </Txt>
    </>
  )
}

/** Uma moeda vista de cima: cara (azul) ou coroa (branca). */
function Moeda({ x, y, r, cara }: Readonly<{ x: number; y: number; r: number; cara: boolean }>) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={cara ? AZUL : '#fff'} stroke={TINTA} strokeWidth={3} />
      <circle
        cx={x}
        cy={y}
        r={r - 7}
        fill="none"
        stroke={cara ? '#fff' : LINHA_CLARA}
        strokeWidth={2}
        opacity={cara ? 0.55 : 1}
      />
    </>
  )
}

/** A fila de moedas no começo, a jogada marcada por uma chave e a fila depois da jogada. */
function Moedas({ v }: Readonly<{ v: Valores }>) {
  const n = entre(Math.floor(num(v, 'moedas', 5)), 3, 7)
  const [de, ate] = lista<number>(v, 'bloco', [2, 4])
  const ini = entre(Math.floor(de ?? 2), 1, n)
  const fim = entre(Math.floor(ate ?? ini + 2), ini, n)
  const passo = 64
  const X = (i: number) => r1(282 + (i - (n - 1) / 2) * passo)
  const xa = X(ini - 1) - 26,
    xb = X(fim - 1) + 26
  return (
    <>
      {contagem(n).map((i) => (
        <g key={i}>
          <Txt x={X(i)} y={22} size={15} fill={CINZA} weight={700}>
            {String(i + 1)}
          </Txt>
          <Moeda x={X(i)} y={58} r={24} cara />
          <Moeda x={X(i)} y={198} r={24} cara={i + 1 < ini || i + 1 > fim} />
        </g>
      ))}
      <Txt x={8} y={64} size={17} anchor="start" fill={CINZA} weight={700}>
        começo
      </Txt>
      <Txt x={8} y={204} size={17} anchor="start" fill={CINZA} weight={700}>
        depois
      </Txt>
      <path
        d={`M${xa} 88 V96 H${xb} V88 M${(xa + xb) / 2} 96 V102`}
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={(xa + xb) / 2} y={124} size={18} weight={700}>
        uma jogada: vira 3 seguidas
      </Txt>
      <Seta de={[(xa + xb) / 2, 134]} para={[(xa + xb) / 2, 166]} />
      <Moeda x={176} y={262} r={13} cara />
      <Txt x={196} y={268} size={17} anchor="start" weight={700}>
        cara
      </Txt>
      <Moeda x={300} y={262} r={13} cara={false} />
      <Txt x={320} y={268} size={17} anchor="start" weight={700}>
        coroa
      </Txt>
    </>
  )
}

export const DESENHOS_VISIONARIO_FASE2: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'vf2-juros': Juros,
  'vf2-grade': Grade,
  'vf2-ladrilhos': Ladrilhos,
  'vf2-turmas': Turmas,
  'vf2-video': Video,
  'vf2-moedas': Moedas,
}
