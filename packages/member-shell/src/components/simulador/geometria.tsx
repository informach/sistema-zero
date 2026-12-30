import {
  ensaioGeo,
  fmt,
  medir,
  meio,
  modosGeo,
  type Ponto,
  padrao,
} from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { RotateCcw } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { Tela } from './comum'
import { Registro } from './historico'

type Modo = (typeof modosGeo)[number]
const nomes: Record<Modo, string> = {
  triangulo: 'Triângulo e ponto médio',
  mediatriz: 'Mediatriz',
  bissetriz: 'Bissetriz',
  poligono: 'Polígono regular',
  circulo: 'Ângulos na circunferência',
  paralelas: 'Paralelas e transversal',
  quadrilatero: 'Paralelogramo',
  diagonal: 'Diagonais',
  cilindro: 'Cilindro',
  transformar: 'Reflexão em x = 8',
  compasso: 'Compasso e hexágono',
}
const rad = Math.PI / 180
const limite = (x: number, y: number): Ponto => [
  Math.max(0, Math.min(16, Math.round(x))),
  Math.max(0, Math.min(12, Math.round(y))),
]
const em = ([x, y]: Ponto) => `${x},${y}`
const ponto = (a: Ponto, b: Ponto, t: number): Ponto => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
]
function linha(a: Ponto, b: Ponto) {
  return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
}
type Construcao = [Ponto[], number, Modo]
export function Geometria(
  tela: Tela & {
    projeto?: {
      geo?: Construcao
      base?: Ponto[]
      fixo?: boolean
      mudar: (d: { geo: Construcao }) => void
    }
  },
) {
  const projeto = tela.projeto
  const id = useId()
  const salvo = ensaioGeo.safeParse(JSON.parse(tela.s.values.laboratorio ?? 'null')).data
  const [pontos, moverLocal] = useState<Ponto[]>(salvo?.[0] ?? padrao)
  const [quantidade, ladosLocal] = useState(salvo?.[1] ?? 5)
  const [tipo, trocarLocal] = useState<Modo>(salvo?.[2] ?? (tela.c.lab as Modo) ?? 'triangulo')
  const [p, n, modo] = projeto?.geo ?? [pontos, quantidade, tipo]
  const mover = (novos: Ponto[]) =>
    projeto ? projeto.mudar({ geo: [novos, n, modo] }) : moverLocal(novos)
  const lados = (q: number) => (projeto ? projeto.mudar({ geo: [p, q, modo] }) : ladosLocal(q))
  const trocar = (m: Modo) => (projeto ? projeto.mudar({ geo: [p, n, m] }) : trocarLocal(m))
  const alvo = useRef<number | null>(null)
  const [a, b, c] = p as [Ponto, Ponto, Ponto]
  const { ab, ac, bc, m, area, alfa, beta, gama } = medir(p)
  const d: Ponto = [a[0] + c[0] - b[0], a[1] + c[1] - b[1]]
  const quad = modo === 'quadrilatero' || modo === 'diagonal'
  const regular = modo === 'poligono' || modo === 'compasso'
  const vertices = Array.from(
    { length: n },
    (_, i): Ponto => [
      a[0] + ab * Math.cos((2 * Math.PI * i) / n + Math.atan2(b[1] - a[1], b[0] - a[0])),
      a[1] + ab * Math.sin((2 * Math.PI * i) / n + Math.atan2(b[1] - a[1], b[0] - a[0])),
    ],
  )
  const perpendicular: Ponto = [m[0] + a[1] - b[1], m[1] + b[0] - a[0]]
  const refletido = p.map(([x, y]): Ponto => [16 - x, y])
  const div = ponto(b, c, ab / (ab + ac || 1))
  const r = ab / (ac || 1),
    borda = ponto(a, c, r)
  const etiqueta = (s: string, q: Ponto) => (
    <text transform={`translate(${em(q)}) scale(1 -1)`} x=".35" y="-.36">
      {s}
    </text>
  )
  const medidas: Record<Modo, string> = {
    triangulo:
      'Ponto médio de AB = (' +
      m.map(fmt).join(' | ') +
      '). Área = ' +
      fmt(area) +
      ' u². Perímetro = ' +
      fmt(ab + bc + ac) +
      ' u.',
    mediatriz:
      'Diferença entre AC e BC = ' +
      fmt(Math.abs(ac - bc)) +
      (Math.abs(ac - bc) < 0.001
        ? ' u. C está sobre a mediatriz.'
        : ' u. Procure os pontos C em que essa diferença zera.'),
    bissetriz:
      'Ângulo BAC = ' +
      fmt(alfa) +
      '°. A semirreta divide em duas partes de ' +
      fmt(alfa / 2) +
      '°.',
    poligono: `Gire ${fmt(360 / n)}° a cada lado. Ângulo interno = ${fmt(180 - 360 / n)}°.`,
    compasso:
      'Abertura AB = ' +
      fmt(ab) +
      ' u. Corda entre vizinhos = ' +
      fmt(2 * ab * Math.sin(Math.PI / n)) +
      ' u.',
    circulo:
      'Centro A. Mova C na direção desejada. O arco menor de B a D mede ' +
      fmt(alfa) +
      '°. Com vértice no arco maior, o ângulo inscrito mede ' +
      fmt(alfa / 2) +
      '°.',
    paralelas:
      'AC corta as duas paralelas. Ângulos correspondentes = ' +
      fmt(alfa) +
      '°. Suplementar = ' +
      fmt(180 - alfa) +
      '°.',
    quadrilatero: `AB = CD e BC = DA. Área = ${fmt(area * 2)} u².`,
    diagonal: `As diagonais se cruzam no ponto médio (${meio(a, c).map(fmt).join(' | ')}).`,
    cilindro:
      'Raio AB e altura AC em cm. Volume = π × raio² × altura ≈ ' +
      fmt(Math.PI * ab * ab * ac) +
      ' cm³ ou ' +
      fmt((Math.PI * ab * ab * ac) / 1000) +
      ' L.',
    transformar: `A refletido = (${refletido[0]?.join(' | ')}). Confira a distância de cada par ao eixo.`,
  }
  function ajustar(i: number, x: number, y: number) {
    if (!tela.bloqueada && !(projeto?.fixo && i < 2))
      mover(p.map((q, j) => (j === i ? limite(x, y) : q)))
  }
  const ang =
    Math.atan2(b[1] - a[1], b[0] - a[0]) +
    ((Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * alfa) / 2) * rad
  const inscrito: Ponto = [a[0] - ab * Math.cos(ang), a[1] - ab * Math.sin(ang)]
  const fig = regular ? vertices : quad ? [...p, d] : p
  const ext = regular
    ? [...vertices, ...p]
    : modo === 'circulo'
      ? [...p, [a[0] - ab, a[1] - ab], [a[0] + ab, a[1] + ab]]
      : fig
  const xs = ext.map((q) => q[0]!),
    ys = ext.map((q) => q[1]!)
  const x0 = Math.min(0, ...xs) - 1.4,
    y0 = Math.min(0, ...ys) - 1.4,
    w = Math.max(16, ...xs) + 1.4 - x0,
    h = Math.max(12, ...ys) + 1.4 - y0
  return (
    <>
      <article>
        <strong>{nomes[modo]}</strong>
        <svg
          className="kz-plano"
          viewBox={[x0, -y0 - h, w, h].join(' ')}
          aria-label="Plano quadriculado. Arraste os pontos ou use as coordenadas."
          onPointerUp={() => {
            alvo.current = null
          }}
          onPointerCancel={() => {
            alvo.current = null
          }}
          onPointerMove={(e) => {
            const i = alvo.current,
              ctm = e.currentTarget.getScreenCTM()
            if (i === null || !ctm) return
            const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
            ajustar(i, q.x, -q.y)
          }}
        >
          <defs>
            <pattern id={id} width="1" height="1" patternUnits="userSpaceOnUse">
              <path
                d="M0 1V0H1"
                fill="none"
                stroke="currentColor"
                opacity=".24"
                strokeWidth=".05"
              />
            </pattern>
          </defs>
          <g transform="scale(1 -1)">
            <rect width="16" height="12" fill={`url(#${id})`} />
            <path d="M0 12V0H16" fill="none" stroke="currentColor" strokeWidth=".06" />
            <g className="kz-traco">
              {projeto?.base && (
                <polygon
                  points={projeto.base.map(em).join(' ')}
                  fill="none"
                  strokeDasharray=".25 .18"
                  opacity=".65"
                />
              )}
              {modo === 'circulo' ? (
                <>
                  <circle cx={a[0]} cy={a[1]} r={ab} />
                  {linha(a, b)}
                  {linha(a, borda)}
                </>
              ) : modo === 'paralelas' ? (
                <>
                  {linha(ponto(a, b, -3), ponto(a, b, 3))}
                  {linha(ponto(c, d, -3), ponto(c, d, 3))}
                </>
              ) : modo === 'cilindro' ? (
                <>
                  {linha(a, b)}
                  {linha(a, c)}
                </>
              ) : (
                <polygon points={fig.map(em).join(' ')} />
              )}
            </g>
            <g className="kz-traco kz-aux">
              {regular && (
                <>
                  <circle cx={a[0]} cy={a[1]} r={ab} />
                  {linha(a, b)}
                </>
              )}
              {modo === 'triangulo' && linha(c, m)}
              {modo === 'bissetriz' && linha(a, div)}
              {modo === 'mediatriz' &&
                linha(ponto(m, perpendicular, -4), ponto(m, perpendicular, 4))}
              {modo === 'paralelas' && linha(ponto(a, c, -2), ponto(a, c, 3))}
              {quad && (
                <>
                  {linha(a, c)}
                  {linha(b, d)}
                </>
              )}
              {modo === 'transformar' && (
                <>
                  {linha([8, 0], [8, 12])}
                  <polygon points={refletido.map(em).join(' ')} />
                </>
              )}
              {modo === 'circulo' && (
                <>
                  {linha(b, inscrito)}
                  {linha(inscrito, borda)}
                </>
              )}
            </g>
            {modo === 'circulo' && etiqueta('D', borda)}
            {quad && etiqueta('D', d)}
            {['triangulo', 'mediatriz'].includes(modo) && etiqueta('M', m)}
            {p.slice(0, regular ? 2 : 3).map(([x, y], i) => (
              <g
                className="kz-vertice"
                key={'ABC'[i]}
                onPointerDown={(e) => {
                  e.currentTarget.ownerSVGElement?.setPointerCapture(e.pointerId)
                  alvo.current = i
                }}
              >
                <circle cx={x} cy={y} r=".75" fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r=".29"
                  strokeWidth=".1"
                  stroke="var(--sz-surface)"
                  fill="var(--sz-action)"
                />
                {etiqueta('ABC'[i]!, [x, y])}
              </g>
            ))}
          </g>
        </svg>
        {modo === 'cilindro' && (
          <svg
            viewBox="0 0 160 104"
            height="104"
            aria-label="Cilindro proporcional ao raio e à altura"
          >
            <g
              className="kz-traco"
              strokeWidth="2"
              transform={
                'translate(80 52) scale(' +
                Math.min(58 / (ab || 1), 78 / (ac + 0.5 * ab || 1)) +
                ')'
              }
            >
              <path
                d={
                  'M' +
                  -ab +
                  ' ' +
                  -ac / 2 +
                  'v' +
                  ac +
                  'a' +
                  ab +
                  ' ' +
                  ab / 4 +
                  ' 0 0 0 ' +
                  2 * ab +
                  ' 0v' +
                  -ac
                }
              />
              <ellipse cy={-ac / 2} rx={ab} ry={ab / 4} />
            </g>
          </svg>
        )}
        <output>
          {!area && !regular ? 'Separe os três pontos e tire C da reta AB.' : medidas[modo]}
        </output>
      </article>
      <fieldset disabled={tela.bloqueada}>
        <legend>Construir</legend>
        {!tela.c.lab && (
          <select aria-label="Figura" value={modo} onChange={(e) => trocar(e.target.value as Modo)}>
            {modosGeo.map((x) => (
              <option key={x} value={x}>
                {nomes[x]}
              </option>
            ))}
          </select>
        )}
        <small>Arraste um ponto ou ajuste x e y. Cada quadrinho vale uma unidade.</small>
        {p.slice(0, regular ? 2 : 3).map(([x, y], i) => (
          <div className="kz-par" key={'ABC'[i]}>
            <b>{'ABC'[i]}</b>
            {[x, y].map((n, j) => (
              <label key={'xy'[j]}>
                {'xy'[j]}
                <input
                  type="number"
                  min={0}
                  max={j ? 12 : 16}
                  value={n}
                  aria-label={`${'ABC'[i]} ${'xy'[j]}`}
                  onChange={(e) => ajustar(i, j ? x : +e.target.value, j ? +e.target.value : y)}
                />
              </label>
            ))}
          </div>
        ))}
        {regular && (
          <label>
            Lados · {n}
            <input
              type="range"
              min="3"
              max="12"
              value={n}
              onChange={(e) => lados(+e.target.value)}
            />
          </label>
        )}
        <small>
          AB {fmt(ab)}
          {!regular && ` · AC ${fmt(ac)} · BC ${fmt(bc)}`}
        </small>
        {!regular && !!area && (
          <small>
            Ângulos ABC · {fmt(alfa)}° + {fmt(beta)}° + {fmt(gama)}°
          </small>
        )}
        <Comando
          icone={RotateCcw}
          onClick={() => {
            if (projeto) projeto.mudar({ geo: [padrao, 5, modo] })
            else {
              mover(padrao)
              lados(5)
            }
          }}
        >
          Repor figura
        </Comando>
        {!projeto && <Registro tela={tela} dados={[p, n, modo]} />}
      </fieldset>
    </>
  )
}
