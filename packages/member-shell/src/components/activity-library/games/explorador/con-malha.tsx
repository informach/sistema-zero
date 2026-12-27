'use client'

import { cantoDaFigura, tamanhoDoLado } from '@sistemazero/core/activity-games'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  BotaoCon,
  CAIXA,
  CON_LARGURA,
  Contador,
  contar,
  ERRO,
  Numero,
  type PropsDoCon,
  Rotulo,
  troca,
} from './con-pecas'
import { BALOO, COR } from './m1-pecas'

type P = readonly [number, number]
const dentroDe = (colunas: number, linhas: number, alto: number) =>
  Math.floor(Math.min((CON_LARGURA - 36) / colunas, alto / linhas, 60))

/** A malha de quadradinhos (ou só os pontos dela), com o desenho por cima. */
function Malha({
  colunas,
  linhas,
  lado,
  pontos = false,
  rotulo,
  children,
}: Readonly<{
  /** Quantos riscos cabem na largura e na altura. */
  colunas: number
  linhas: number
  lado: number
  pontos?: boolean
  rotulo: string
  children?: ReactNode
}>) {
  const w = colunas * lado
  const h = linhas * lado
  return (
    <svg
      width={w + 28}
      height={h + 28}
      viewBox={`-14 -14 ${w + 28} ${h + 28}`}
      role="img"
      aria-label={rotulo}
    >
      <rect
        x={-12}
        y={-12}
        width={w + 24}
        height={h + 24}
        rx={14}
        fill="#fff"
        stroke={COR.borda}
        strokeWidth={3}
      />
      {contar(colunas + 1).map((c) => (
        <line
          key={`c${c}`}
          x1={c * lado}
          x2={c * lado}
          y1={0}
          y2={h}
          stroke="#d5dfef"
          strokeWidth={2}
        />
      ))}
      {contar(linhas + 1).map((l) => (
        <line
          key={`l${l}`}
          x1={0}
          x2={w}
          y1={l * lado}
          y2={l * lado}
          stroke="#d5dfef"
          strokeWidth={2}
        />
      ))}
      {pontos
        ? contar((colunas + 1) * (linhas + 1)).map((i) => (
            <circle
              key={i}
              cx={(i % (colunas + 1)) * lado}
              cy={Math.floor(i / (colunas + 1)) * lado}
              r={4.5}
              fill="#94a3b8"
            />
          ))
        : null}
      {children}
    </svg>
  )
}
const caminho = (f: readonly P[], lado: number) =>
  f.map(([x, y]) => `${x * lado},${y * lado}`).join(' ')

/** Desenhar ligando os pontos: a figura pedida, a ampliada ou outra com a mesma área. */
export function QuadroDesenhar({ q, v, travado, parado, mudar }: PropsDoCon<'desenhar'>) {
  const fixo = travado || parado
  const lado = dentroDe(q.colunas - 1, q.linhas - 1, parado ? 420 : 356)
  const pontos = v.map((i): P => [i % q.colunas, Math.floor(i / q.colunas)])
  const fechada = v.length > 3 && v.at(-1) === v[0]
  const tocar = (i: number) => {
    if (fechada) return
    if (i === v.at(-1)) mudar(v.slice(0, -1))
    else if (i === v[0] && v.length > 2) mudar([...v, i])
    else if (!v.includes(i) && v.length < 12) mudar([...v, i])
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <Malha
          colunas={q.colunas - 1}
          linhas={q.linhas - 1}
          lado={lado}
          pontos
          rotulo="Malha para desenhar"
        >
          {q.modelo ? (
            <polygon
              points={caminho(q.modelo, lado)}
              fill="#93c5fd"
              stroke="#1d4ed8"
              strokeWidth={5}
              strokeLinejoin="round"
            />
          ) : null}
          {fechada ? (
            <polygon
              points={caminho(pontos.slice(0, -1), lado)}
              fill="#fdba7499"
              stroke="#c2410c"
              strokeWidth={6}
              strokeLinejoin="round"
            />
          ) : (
            <polyline
              points={caminho(pontos, lado)}
              fill="none"
              stroke="#c2410c"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {pontos.map(([x, y], i) => (
            <circle
              // biome-ignore lint/suspicious/noArrayIndexKey: o ponto é o lugar dele no desenho
              key={i}
              cx={x * lado}
              cy={y * lado}
              r={i === 0 && !fechada ? 12 : 8}
              fill={i === 0 && !fechada ? COR.amarelo : '#c2410c'}
              stroke="#c2410c"
              strokeWidth={4}
            />
          ))}
        </Malha>
        {fixo
          ? null
          : contar(q.colunas * q.linhas).map((i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ponto da coluna ${(i % q.colunas) + 1}, linha ${Math.floor(i / q.colunas) + 1}`}
                aria-pressed={v.includes(i)}
                onClick={() => tocar(i)}
                className="absolute cursor-pointer border-0 bg-transparent p-0"
                style={{
                  left: 14 + (i % q.colunas) * lado - lado / 2,
                  top: 14 + Math.floor(i / q.colunas) * lado - lado / 2,
                  width: lado,
                  height: lado,
                }}
              />
            ))}
      </div>
      {parado ? null : (
        <div className="flex items-center gap-3">
          <BotaoCon
            claro
            rotulo="Desfazer o último ponto"
            disabled={!v.length}
            onClick={() => mudar(v.slice(0, -1))}
          >
            Desfazer
          </BotaoCon>
          <BotaoCon claro rotulo="Apagar o desenho" disabled={!v.length} onClick={() => mudar([])}>
            Apagar tudo
          </BotaoCon>
        </div>
      )}
    </div>
  )
}

const CANTOS = ['reto', 'menor que o reto', 'maior que o reto'] as const
/** O desenho de cada canto: reto (com o quadradinho), mais fechado e mais aberto. */
function Abertura({ canto }: Readonly<{ canto: number }>) {
  return (
    <svg width={32} height={32} viewBox="0 0 32 32" aria-hidden="true" className="block">
      <path
        d={['M8 4V25H28', 'M22 5L6 25H28', 'M3 8L14 25H30'][canto]}
        fill="none"
        stroke={COR.tinta}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {canto === 0 ? (
        <path d="M8 16H17V25" fill="none" stroke={COR.tinta} strokeWidth={2.5} />
      ) : null}
    </svg>
  )
}
/** O esquadro em cada canto da figura. */
export function QuadroEsquadro({ q, v, travado, parado, marks, mudar }: PropsDoCon<'esquadro'>) {
  const [escolhido, escolher] = useState<number | null>(null)
  const fixo = travado || parado
  const lado = dentroDe(q.colunas - 1, q.linhas - 1, parado ? 420 : 350)
  const apontado = v.findIndex((_, i) => marks.has(`canto-${i}`))
  const canto = escolhido ?? (apontado >= 0 ? apontado : Math.max(0, v.indexOf(-1)))
  const n = q.figura.length
  const ponto = (i: number) => q.figura[(i + n) % n] as P
  const giro = (de: P, para: P) => (Math.atan2(para[1] - de[1], para[0] - de[0]) * 180) / Math.PI
  const [x, y] = ponto(canto)
  // O esquadro encosta num lado do canto e abre para dentro da figura.
  const depois = giro(ponto(canto), ponto(canto + 1))
  const antes = giro(ponto(canto), ponto(canto - 1))
  const abre = (((antes - depois) % 360) + 360) % 360
  const paraDentro = abre < 180 ? 1 : -1
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <Malha colunas={q.colunas - 1} linhas={q.linhas - 1} lado={lado} rotulo="A figura na malha">
          <polygon
            points={caminho(q.figura, lado)}
            fill="#bfdbfe"
            stroke="#1d4ed8"
            strokeWidth={6}
            strokeLinejoin="round"
          />
          {fixo ? null : (
            <g
              transform={`translate(${x * lado} ${y * lado}) rotate(${depois}) scale(1 ${paraDentro})`}
              style={{ pointerEvents: 'none' }}
            >
              <path
                d="M0 0H96V22H22V96H0Z"
                fill="#facc15d9"
                stroke="#854d0e"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <path d="M32 22V32H22" fill="none" stroke="#854d0e" strokeWidth={3} />
            </g>
          )}
        </Malha>
        {q.figura.map(([c, l], i) => {
          const dito = v[i] ?? -1
          const errado = marks.has(`canto-${i}`)
          const daqui = !fixo && canto === i
          return (
            <button
              key={`${c}-${l}`}
              type="button"
              aria-label={`Canto ${i + 1}${dito >= 0 ? `, ${CANTOS[dito]}` : ''}`}
              aria-pressed={daqui}
              disabled={fixo}
              onClick={() => escolher(i)}
              className={cn('absolute grid place-items-center border-0 p-0', errado && 'fg-wrong')}
              style={{
                ...BALOO,
                left: 14 + c * lado - 24,
                top: 14 + l * lado - 24,
                width: 48,
                height: 48,
                borderRadius: 99,
                fontSize: 22,
                color: COR.tinta,
                cursor: fixo ? 'default' : 'pointer',
                background: dito < 0 ? '#ffffffd9' : ['#86efac', '#fde68a', '#fdba74'][dito],
                boxShadow: errado
                  ? ERRO
                  : daqui
                    ? `0 0 0 5px ${COR.amarelo}, inset 0 0 0 3px ${COR.tinta}`
                    : `inset 0 0 0 3px ${COR.ilha}`,
              }}
            >
              {dito < 0 ? i + 1 : <Abertura canto={dito} />}
            </button>
          )
        })}
      </div>
      {parado ? (
        <div className="flex items-center gap-6">
          {CANTOS.map((nome, k) => (
            <span key={nome} className="flex items-center gap-2">
              <Abertura canto={k} />
              <Rotulo tamanho={20}>{nome}</Rotulo>
            </span>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3" role="group" aria-label={`O canto ${canto + 1} é`}>
          {CANTOS.map((nome, k) => (
            <BotaoCon
              key={nome}
              rotulo={nome}
              aceso={v[canto] === k}
              onClick={() => {
                mudar(troca(v, canto, k))
                const vazio = v.findIndex((d, i) => d < 0 && i !== canto)
                escolher(vazio >= 0 ? vazio : canto)
              }}
              style={{ fontSize: 21 }}
            >
              {nome}
            </BotaoCon>
          ))}
        </div>
      )}
    </div>
  )
}

/** Do mesmo canto, as linhas que cortam o polígono em triângulos. */
export function QuadroDividir({ q, v, travado, parado, mudar }: PropsDoCon<'dividir'>) {
  const fixo = travado || parado
  const raio = 186
  const vertice = (i: number) => {
    const a = (i / q.lados) * 2 * Math.PI - Math.PI / 2
    return [raio * Math.cos(a), raio * Math.sin(a)] as const
  }
  const cortes = [1, ...[...v].sort((a, b) => a - b), q.lados - 1]
  return (
    <div className="relative mx-auto" style={{ width: 430, height: 430 }}>
      <svg
        width={430}
        height={430}
        viewBox="-215 -215 430 430"
        role="img"
        aria-label={`Figura de ${q.lados} lados com ${v.length} linhas`}
      >
        {cortes.slice(0, -1).map((c, i) => (
          <polygon
            key={c}
            points={[0, ...contar((cortes[i + 1] ?? c) - c + 1).map((k) => c + k)]
              .map((k) => vertice(k).join(','))
              .join(' ')}
            fill={
              v.length
                ? ['#bfdbfe', '#fed7aa', '#bbf7d0', '#e9d5ff', '#fecdd3', '#fef08a'][i % 6]
                : '#e2e8f0'
            }
          />
        ))}
        <polygon
          points={contar(q.lados)
            .map((k) => vertice(k).join(','))
            .join(' ')}
          fill="none"
          stroke={COR.tinta}
          strokeWidth={6}
          strokeLinejoin="round"
        />
        {v.map((k) => {
          const [x1, y1] = vertice(0)
          const [x2, y2] = vertice(k)
          return (
            <line
              key={k}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#c2410c"
              strokeWidth={7}
              strokeLinecap="round"
            />
          )
        })}
      </svg>
      {contar(q.lados).map((i) => {
        const [x, y] = vertice(i)
        const serve = i >= 2 && i <= q.lados - 2
        const on = v.includes(i)
        return (
          <button
            key={i}
            type="button"
            aria-label={
              i === 0 ? 'Canto de onde as linhas saem' : `Canto ${i + 1}${on ? ', ligado' : ''}`
            }
            aria-pressed={on}
            disabled={fixo || !serve}
            onClick={() => mudar(on ? v.filter((k) => k !== i) : [...v, i])}
            className="absolute border-0 p-0"
            style={{
              left: 215 + x - 25,
              top: 215 + y - 25,
              width: 50,
              height: 50,
              borderRadius: 99,
              cursor: serve && !fixo ? 'pointer' : 'default',
              background: i === 0 ? '#c2410c' : on ? COR.amarelo : '#fff',
              boxShadow: `inset 0 0 0 4px ${i === 0 ? '#7c2d12' : serve ? COR.ilha : COR.borda}`,
            }}
          />
        )
      })}
    </div>
  )
}

/** O triângulo de cada metade, pelo canto que ela enche (em cima à esquerda e seguindo o relógio). */
const CANTOS_CHEIOS: readonly (readonly P[])[] = [
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
  ],
  [
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 1],
    [0, 1],
  ],
]
/** Juntar as metades de quadradinho de duas em duas. */
export function QuadroMetades({ q, v, travado, parado, mudar }: PropsDoCon<'metades'>) {
  const fixo = travado || parado
  const lado = dentroDe(q.colunas, q.linhas, 400)
  const canto = (c: number) => CANTOS_CHEIOS[c] ?? []
  const tocar = (i: number) => {
    const onde = v.indexOf(i)
    if (onde < 0) return mudar([...v, i])
    // Tocar numa metade já juntada separa o par inteiro.
    const par = onde - (onde % 2)
    mudar(v.filter((_, k) => k !== par && k !== par + 1))
  }
  return (
    <div className="relative mx-auto" style={{ width: q.colunas * lado + 28 }}>
      <Malha colunas={q.colunas} linhas={q.linhas} lado={lado} rotulo="A casinha na malha">
        {q.cheias.map((casa) => (
          <rect
            key={casa}
            x={(casa % q.colunas) * lado}
            y={Math.floor(casa / q.colunas) * lado}
            width={lado}
            height={lado}
            fill="#93c5fd"
            stroke="#1d4ed8"
            strokeWidth={3}
          />
        ))}
        {q.metades.map(([casa, c], i) => {
          const onde = v.indexOf(i)
          const x = casa % q.colunas
          const y = Math.floor(casa / q.colunas)
          // O número do par fica no meio do pedaço pintado, e não em cima do corte.
          const meio = (k: 0 | 1) => canto(c).reduce((t, p) => t + p[k], 0) / 3
          return (
            <g key={casa}>
              <polygon
                points={canto(c)
                  .map(([dx, dy]) => `${(x + dx) * lado},${(y + dy) * lado}`)
                  .join(' ')}
                fill={
                  onde < 0
                    ? '#e2e8f0'
                    : (['#fdba74', '#86efac', '#d8b4fe', '#fda4af', '#fde047'][
                        Math.floor(onde / 2) % 5
                      ] ?? '')
                }
                stroke="#1d4ed8"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {onde < 0 ? null : (
                <text
                  x={(x + meio(0)) * lado}
                  y={(y + meio(1)) * lado + 8}
                  textAnchor="middle"
                  fontSize={22}
                  fontWeight={800}
                  fill={COR.tinta}
                >
                  {Math.floor(onde / 2) + 1}
                </text>
              )}
            </g>
          )
        })}
      </Malha>
      {q.metades.map(([casa], i) => {
        const onde = v.indexOf(i)
        return (
          <button
            key={casa}
            type="button"
            aria-label={`Metade ${i + 1}${onde < 0 ? '' : `, no par ${Math.floor(onde / 2) + 1}`}`}
            aria-pressed={onde >= 0}
            disabled={fixo}
            onClick={() => tocar(i)}
            className="absolute border-0 bg-transparent p-0"
            style={{
              left: 14 + (casa % q.colunas) * lado,
              top: 14 + Math.floor(casa / q.colunas) * lado,
              width: lado,
              height: lado,
              cursor: fixo ? 'default' : 'pointer',
              boxShadow:
                onde >= 0 && onde === v.length - 1 && v.length % 2
                  ? `inset 0 0 0 5px ${COR.amarelo}`
                  : undefined,
            }}
          />
        )
      })}
    </div>
  )
}

/** Dar a volta na figura, lado por lado; o tamanho aparece no lado já andado. */
export function QuadroVolta({ q, v, travado, parado, mudar }: PropsDoCon<'volta'>) {
  const fixo = travado || parado
  const lado = dentroDe(q.colunas - 1, q.linhas - 1, 400)
  const n = q.figura.length
  const centroX = q.figura.reduce((t, p) => t + p[0], 0) / n
  const centroY = q.figura.reduce((t, p) => t + p[1], 0) / n
  return (
    <div className="relative mx-auto" style={{ width: (q.colunas - 1) * lado + 28 }}>
      <Malha colunas={q.colunas - 1} linhas={q.linhas - 1} lado={lado} rotulo="A figura na malha">
        <polygon
          points={caminho(q.figura, lado)}
          fill="#bbf7d0"
          stroke="#64748b"
          strokeWidth={5}
          strokeLinejoin="round"
        />
        {v.map((i) => {
          const [a, b] = [q.figura[i] as P, q.figura[(i + 1) % n] as P]
          return (
            <line
              key={i}
              x1={a[0] * lado}
              y1={a[1] * lado}
              x2={b[0] * lado}
              y2={b[1] * lado}
              stroke="#ea580c"
              strokeWidth={11}
              strokeLinecap="round"
            />
          )
        })}
      </Malha>
      {q.figura.map((a, i) => {
        const b = q.figura[(i + 1) % n] as P
        const deitado = a[1] === b[1]
        const on = v.includes(i)
        const tamanho = tamanhoDoLado([b[0] - a[0], b[1] - a[1]])
        const meio: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const largura = deitado ? Math.max(56, tamanho * lado) : 52
        const altura = deitado ? 52 : Math.max(56, tamanho * lado)
        return (
          <button
            key={`${a[0]}-${a[1]}`}
            type="button"
            aria-label={`Lado ${i + 1}${on ? `, ${tamanho} ${q.unidade}` : ''}`}
            aria-pressed={on}
            disabled={fixo}
            onClick={() => mudar(on ? v.filter((k) => k !== i) : [...v, i])}
            className="absolute grid place-items-center border-0 bg-transparent p-0"
            style={{
              left: 14 + meio[0] * lado - largura / 2,
              top: 14 + meio[1] * lado - altura / 2,
              width: largura,
              height: altura,
              cursor: fixo ? 'default' : 'pointer',
            }}
          >
            {on ? (
              <span
                className="grid place-items-center"
                style={{
                  minWidth: 42,
                  height: 42,
                  borderRadius: 99,
                  background: '#fff',
                  boxShadow: 'inset 0 0 0 3px #ea580c',
                  transform: deitado
                    ? `translateY(${meio[1] < centroY ? -4 : 4}px)`
                    : `translateX(${meio[0] < centroX ? -4 : 4}px)`,
                }}
              >
                <Numero tamanho={23}>{tamanho}</Numero>
              </span>
            ) : null}
          </button>
        )
      })}
      {v.length < n && !parado ? (
        <Rotulo tamanho={18} style={{ display: 'block', textAlign: 'center', paddingTop: 6 }}>
          Toque em cada lado da volta.
        </Rotulo>
      ) : null}
    </div>
  )
}

/** Canteiros diferentes com a mesma cerca. */
export function QuadroCanteiros({ q, v, parado, marks, mudar }: PropsDoCon<'canteiros'>) {
  const largura = Math.floor(CON_LARGURA / q.quantos) - 10
  const maior = q.volta / 2
  const lado = Math.floor(Math.min((largura - 44) / (maior - 1), 34))
  return (
    <div className="flex items-stretch justify-center gap-2.5">
      {contar(q.quantos).map((i) => {
        const [w, h] = [v[i * 2] ?? 1, v[i * 2 + 1] ?? 1]
        const errado = marks.has(`canteiro-${i}`)
        const muda = (k: 0 | 1, n: number) => () => mudar(troca(v, i * 2 + k, n))
        return (
          <div
            key={i}
            role="group"
            aria-label={`Canteiro ${i + 1}: ${w} por ${h} metros`}
            className={cn('flex flex-col items-center gap-3 p-3', errado && 'fg-wrong')}
            style={{ ...CAIXA, width: largura, ...(errado ? { boxShadow: ERRO } : {}) }}
          >
            <Rotulo tamanho={18}>canteiro {i + 1}</Rotulo>
            <span className="grid place-items-center" style={{ height: (maior - 1) * lado + 34 }}>
              <svg
                width={w * lado + 12}
                height={h * lado + 12}
                viewBox={`-6 -6 ${w * lado + 12} ${h * lado + 12}`}
                aria-hidden="true"
              >
                <rect width={w * lado} height={h * lado} fill="#bbf7d0" />
                {contar(w - 1).map((k) => (
                  <line
                    key={`w${k}`}
                    x1={(k + 1) * lado}
                    x2={(k + 1) * lado}
                    y2={h * lado}
                    stroke="#4ade80"
                    strokeWidth={2}
                  />
                ))}
                {contar(h - 1).map((k) => (
                  <line
                    key={`h${k}`}
                    y1={(k + 1) * lado}
                    y2={(k + 1) * lado}
                    x2={w * lado}
                    stroke="#4ade80"
                    strokeWidth={2}
                  />
                ))}
                <rect
                  width={w * lado}
                  height={h * lado}
                  fill="none"
                  stroke="#92400e"
                  strokeWidth={7}
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            {(['largura', 'altura'] as const).map((nome, k) => {
              const n = k ? h : w
              return (
                <div key={nome} className="flex flex-col items-center gap-0.5">
                  <Rotulo tamanho={16}>{nome}</Rotulo>
                  {parado ? (
                    <Numero tamanho={26}>{n}</Numero>
                  ) : (
                    <Contador
                      nome={`${nome} do canteiro ${i + 1}`}
                      disabled={false}
                      menos={n > 1 ? muda(k as 0 | 1, n - 1) : null}
                      mais={n < maior ? muda(k as 0 | 1, n + 1) : null}
                    >
                      <Numero tamanho={28} style={{ width: 40, textAlign: 'center' }}>
                        {n}
                      </Numero>
                    </Contador>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

/** Uma foto (morro, sol e casa), esticada do tamanho que a medida diz. */
function Foto({ largura, altura }: Readonly<{ largura: number; altura: number }>) {
  return (
    <svg
      width={largura}
      height={altura}
      viewBox="0 0 60 40"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ borderRadius: 6 }}
    >
      <rect width="60" height="40" fill="#bae6fd" />
      <circle cx="48" cy="9" r="5" fill="#facc15" />
      <path d="M0 40V28Q16 12 32 27T60 24V40Z" fill="#4ade80" />
      <path d="M14 22h13v12H14z" fill="#fff7ed" />
      <path d="M12 23l8.500-8 8.500 8z" fill="#ef4444" />
    </svg>
  )
}
/** Qual foto seguiu a mesma regra nas duas medidas? */
export function QuadroFotos({ q, v, travado, parado, marks, mudar }: PropsDoCon<'fotos'>) {
  const fixo = travado || parado
  const maior = Math.max(...q.fotos.map(([w]) => w))
  const alta = Math.max(...q.fotos.map(([, h]) => h))
  const u = Math.floor(
    Math.min(620 / (q.fotos.length * (maior + 1.2)), 150 / alta, 200 / q.original[1], 38),
  )
  const medidas = ([w, h]: P) => (
    <Rotulo tamanho={18}>
      {w} por {h}
    </Rotulo>
  )
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-center gap-5 px-6 py-4" style={CAIXA}>
        <span className="flex flex-col gap-1">
          <Rotulo tamanho={20} cor={COR.ilhaEscura}>
            A primeira foto
          </Rotulo>
          {medidas(q.original)}
        </span>
        <Foto largura={q.original[0] * u} altura={q.original[1] * u} />
      </div>
      <div
        className="flex items-stretch justify-center gap-3"
        role="group"
        aria-label="Fotos para escolher"
      >
        {q.fotos.map((foto, i) => {
          const on = v[0] === i
          const errado = marks.has(`foto-${i}`)
          return (
            <button
              key={foto.join()}
              type="button"
              aria-label={`Foto ${i + 1}, ${foto[0]} por ${foto[1]}`}
              aria-pressed={on}
              disabled={fixo}
              onClick={() => mudar([i])}
              className={cn(
                'flex flex-col items-center justify-end gap-3 border-0 p-3 active:translate-y-1',
                errado && 'fg-wrong',
              )}
              style={{
                minWidth: 140,
                borderRadius: 20,
                cursor: fixo ? 'default' : 'pointer',
                background: on ? COR.amareloClaro : '#fff',
                boxShadow: errado
                  ? ERRO
                  : `inset 0 0 0 3px ${on ? '#e8a317' : COR.ilhaLinha}, 0 5px 0 ${on ? '#e8a317' : COR.ilhaLinha}`,
              }}
            >
              <Foto largura={foto[0] * u} altura={foto[1] * u} />
              {medidas(foto)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const MOVIMENTOS = ['espelhou', 'deslizou', 'girou'] as const
/** A bandeira antes e depois: o que ela fez? */
export function QuadroMovimentos({
  q,
  v,
  travado,
  parado,
  marks,
  mudar,
}: PropsDoCon<'movimentos'>) {
  const fixo = travado || parado
  const opcoes = q.casos.includes(2) ? [0, 1, 2] : [0, 1]
  const bandeira = (cor: string) => (
    <>
      <line
        x1={-18}
        y1={-34}
        x2={-18}
        y2={36}
        stroke={COR.tinta}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d="M-15 -34L24 -18L-15 -2Z"
        fill={cor}
        stroke={COR.tinta}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </>
  )
  return (
    <div className="grid grid-cols-2 gap-3">
      {q.casos.map((caso, i) => {
        const errado = marks.has(`caso-${i}`)
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: os casos são fixos
            key={i}
            role="group"
            aria-label={`Caso ${i + 1}`}
            className={cn('flex flex-col items-center gap-2 p-3', errado && 'fg-wrong')}
            style={{ ...CAIXA, ...(errado ? { boxShadow: ERRO } : {}) }}
          >
            <svg
              width={300}
              height={118}
              viewBox="0 0 300 118"
              role="img"
              aria-label="A bandeira antes e depois"
            >
              <g transform="translate(74 58)">{bandeira('#60a5fa')}</g>
              <path
                d="M134 58h30m-10-9l10 9-10 9"
                fill="none"
                stroke={COR.cinzaTexto}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <g
                transform={`translate(${caso === 0 ? 222 : 228} 58)${caso === 0 ? ' scale(-1 1)' : caso === 2 ? ' rotate(90)' : ''}`}
              >
                {bandeira('#fb923c')}
              </g>
            </svg>
            <span className="flex gap-2">
              {opcoes.map((k) => (
                <BotaoCon
                  key={k}
                  rotulo={`Caso ${i + 1}: ${MOVIMENTOS[k]}`}
                  aceso={v[i] === k}
                  disabled={fixo}
                  onClick={() => mudar(troca(v, i, k))}
                  style={{ fontSize: 20, opacity: 1, minHeight: 50, padding: '4px 12px' }}
                >
                  {MOVIMENTOS[k]}
                </BotaoCon>
              ))}
            </span>
          </div>
        )
      })}
    </div>
  )
}
